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
 * Generate static paths for all periodics (handles both English content and Chinese-only redirects)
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
    return { title: 'Periodic Not Found' };
  }

  if (periodic.lang !== 'en') {
    return {
      title: 'Content in Chinese',
      robots: { index: false, follow: true },
    };
  }

  const alternates: Metadata['alternates'] = {
    canonical: `/periodics/${slug}/`,
    languages: {
      en: `/periodics/${slug}/`,
      'x-default': `/periodics/${slug}/`,
    },
  };

  const zhTranslation = getPeriodicTranslation(slug, 'zh');
  if (zhTranslation && zhTranslation.slug !== slug) {
    alternates.languages!['zh'] = `/zh/periodics/${zhTranslation.slug}/`;
  }

  const description =
    periodic.description || `${periodic.title} - Issue #${periodic.issue}`;

  return {
    title: periodic.title,
    description,
    openGraph: {
      title: periodic.title,
      description,
      type: 'article',
      publishedTime: periodic.date,
      tags: periodic.topics,
    },
    alternates,
  };
}

export default async function PeriodicPage({ params }: PeriodicPageProps) {
  const { slug } = await params;
  const periodic = getPeriodicBySlug(slug);

  // Content doesn't exist at all
  if (!periodic) {
    notFound();
  }

  if (periodic.lang !== 'en') {
    return <CollectionReader work={periodic} language="en" />;
  }
  const { title } = periodic;
  const urlPath = `/periodics/${slug}`;

  return (
    <>
      <JsonLd data={periodicPostingSchema(periodic, urlPath)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Periodics', url: '/periodics' },
          { name: title, url: urlPath },
        ])}
      />
      <CollectionReader work={periodic} language="en" />
    </>
  );
}
