import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CollectionReader } from '@/components/pages/CollectionReader';
import { getPeriodicBySlug, getPeriodicSlugs, getPeriodicTranslation } from '@/lib/periodics';
import { JsonLd } from '@/components/seo';
import { breadcrumbSchema, periodicPostingSchema } from '@/lib/jsonld';

interface PeriodicPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Generate static paths for all periodics (handles both Chinese content and English-only redirects)
 */
export async function generateStaticParams() {
  const slugs = getPeriodicSlugs();
  return slugs.map((slug) => ({ slug }));
}

/**
 * Generate metadata for the periodic page
 */
export async function generateMetadata({
  params,
}: PeriodicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const periodic = getPeriodicBySlug(slug);

  if (!periodic) {
    return { title: '文摘未找到' };
  }

  if (periodic.lang !== 'zh') {
    return {
      title: '英文内容',
      robots: { index: false, follow: true },
    };
  }

  const alternates: Metadata['alternates'] = {
    canonical: `/zh/periodics/${slug}/`,
    languages: {
      zh: `/zh/periodics/${slug}/`,
    },
  };

  const enTranslation = getPeriodicTranslation(slug, 'en');
  if (enTranslation && enTranslation.slug !== slug) {
    alternates.languages!['en'] = `/periodics/${enTranslation.slug}/`;
    alternates.languages!['x-default'] = `/periodics/${enTranslation.slug}/`;
  } else {
    alternates.languages!['x-default'] = `/zh/periodics/${slug}/`;
  }

  const description =
    periodic.description || `${periodic.title} - 第${periodic.issue}期`;

  return {
    title: periodic.title,
    description,
    openGraph: {
      title: periodic.title,
      description,
      type: 'article',
      publishedTime: periodic.date,
      tags: periodic.topics,
      locale: 'zh_CN',
    },
    alternates,
  };
}

export default async function ZhPeriodicPage({ params }: PeriodicPageProps) {
  const { slug } = await params;
  const periodic = getPeriodicBySlug(slug);

  // Content doesn't exist at all
  if (!periodic) {
    notFound();
  }

  if (periodic.lang !== 'zh') {
    return <CollectionReader work={periodic} language="zh" />;
  }
  const { title } = periodic;
  const urlPath = `/zh/periodics/${slug}`;

  return (
    <>
      <JsonLd data={periodicPostingSchema(periodic, urlPath)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: '首页', url: '/zh' },
          { name: '文摘', url: '/zh/periodics' },
          { name: title, url: urlPath },
        ])}
      />
      <CollectionReader work={periodic} language="zh" />
    </>
  );
}
