import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getEssayBySlug, getEssaySlugs } from '@/lib/essays';
import { getEssayEdition, essayPath } from '@/lib/ink-essays';
import { InkEssay } from '@/components/essay/ink/InkEssay';
import { JsonLd } from '@/components/seo';
import { breadcrumbSchema, essayPostingSchema } from '@/lib/jsonld';

interface ZhEssayPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Generate static paths for all essays (handles both Chinese content and English-only redirects)
 */
export async function generateStaticParams() {
  const slugs = getEssaySlugs();
  return slugs.map((slug) => ({ slug }));
}

/**
 * Generate metadata for the essay page
 */
export async function generateMetadata({
  params,
}: ZhEssayPageProps): Promise<Metadata> {
  const { slug } = await params;
  const essay = getEssayBySlug(slug);

  if (!essay) {
    return { title: '文章未找到' };
  }

  if (essay.lang !== 'zh') {
    return {
      title: '英文内容',
      robots: { index: false, follow: true },
    };
  }

  const alternates: Metadata['alternates'] = {
    canonical: `/zh/essays/${slug}/`,
    languages: {
      zh: `/zh/essays/${slug}/`,
    },
    types: {
      'text/markdown': `/zh/essays/${slug}/raw.md`,
    },
  };

  const enTranslation = getEssayEdition(essay);
  if (enTranslation && enTranslation.slug !== slug) {
    alternates.languages!['en'] = `/essays/${enTranslation.slug}/`;
    alternates.languages!['x-default'] = `/essays/${enTranslation.slug}/`;
  } else {
    alternates.languages!['x-default'] = `/zh/essays/${slug}/`;
  }

  const ogOverride = essay.image
    ? { openGraph: { images: [essay.image] }, twitter: { images: [essay.image] } }
    : {};

  return {
    title: essay.title,
    description: essay.description,
    openGraph: {
      title: essay.title,
      description: essay.description,
      type: 'article',
      publishedTime: essay.date,
      tags: essay.topics,
      locale: 'zh_CN',
      ...ogOverride.openGraph,
    },
    twitter: {
      card: 'summary_large_image',
      ...ogOverride.twitter,
    },
    alternates,
  };
}

export default async function ZhEssayPage({ params }: ZhEssayPageProps) {
  const { slug } = await params;
  const essay = getEssayBySlug(slug);

  // Content doesn't exist at all
  if (!essay) {
    notFound();
  }

  // Legacy links sometimes use a translated slug under the other locale.
  if (essay.lang !== 'zh') {
    const destination = getEssayEdition(essay) ?? essay;
    const href = essayPath(destination);
    return (
      <>
        <meta httpEquiv="refresh" content={`0;url=${href}`} />
        <a href={href} lang={destination.lang}>{destination.title}</a>
      </>
    );
  }

  const { title } = essay;
  const urlPath = `/zh/essays/${slug}`;

  return (
    <>
      <JsonLd data={essayPostingSchema(essay, urlPath)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: '首页', url: '/zh' },
          { name: '文章', url: '/zh/essays' },
          { name: title, url: urlPath },
        ])}
      />
      <InkEssay essay={essay} />
    </>
  );
}
