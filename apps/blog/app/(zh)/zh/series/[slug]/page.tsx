import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CollectionReader } from '@/components/pages/CollectionReader';
import { getSeriesBySlug, getSeriesSlugs, getSeriesTranslation } from '@/lib/series';
import { JsonLd } from '@/components/seo';
import { breadcrumbSchema, seriesPageSchema } from '@/lib/jsonld';

interface SeriesPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Generate static paths for all series (handles both Chinese content and English-only redirects)
 */
export async function generateStaticParams() {
  const slugs = getSeriesSlugs();
  return slugs.map((slug) => ({ slug }));
}

/**
 * Generate metadata for the series page
 */
export async function generateMetadata({
  params,
}: SeriesPageProps): Promise<Metadata> {
  const { slug } = await params;
  const series = getSeriesBySlug(slug);

  if (!series) {
    return { title: '系列未找到' };
  }

  if (series.lang !== 'zh') {
    return {
      title: '英文内容',
      robots: { index: false, follow: true },
    };
  }

  const alternates: Metadata['alternates'] = {
    canonical: `/zh/series/${slug}/`,
    languages: {
      zh: `/zh/series/${slug}/`,
    },
  };

  const enTranslation = getSeriesTranslation(slug, 'en');
  if (enTranslation && enTranslation.slug !== slug) {
    alternates.languages!['en'] = `/series/${enTranslation.slug}/`;
    alternates.languages!['x-default'] = `/series/${enTranslation.slug}/`;
  } else {
    alternates.languages!['x-default'] = `/zh/series/${slug}/`;
  }

  return {
    title: series.title,
    description: series.description,
    openGraph: {
      title: series.title,
      description: series.description,
      type: 'article',
      publishedTime: series.date,
      modifiedTime: series.updated,
      tags: series.topics,
      locale: 'zh_CN',
    },
    alternates,
  };
}

export default async function ZhSeriesItemPage({ params }: SeriesPageProps) {
  const { slug } = await params;
  const series = getSeriesBySlug(slug);

  // Content doesn't exist at all
  if (!series) {
    notFound();
  }

  if (series.lang !== 'zh') {
    return <CollectionReader work={series} language="zh" />;
  }
  const { title } = series;
  const urlPath = `/zh/series/${slug}`;

  return (
    <>
      <JsonLd data={seriesPageSchema(series, urlPath)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: '首页', url: '/zh' },
          { name: '系列', url: '/zh/series' },
          { name: title, url: urlPath },
        ])}
      />
      <CollectionReader work={series} language="zh" />
    </>
  );
}
