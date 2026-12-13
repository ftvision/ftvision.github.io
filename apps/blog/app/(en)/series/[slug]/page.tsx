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
 * Generate static paths for all series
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
    return { title: 'Series Not Found' };
  }

  if (series.lang !== 'en') {
    return {
      title: 'Content in Chinese',
      robots: { index: false, follow: true },
    };
  }

  const alternates: Metadata['alternates'] = {
    canonical: `/series/${slug}/`,
    languages: {
      en: `/series/${slug}/`,
      'x-default': `/series/${slug}/`,
    },
  };

  const zhTranslation = getSeriesTranslation(slug, 'zh');
  if (zhTranslation && zhTranslation.slug !== slug) {
    alternates.languages!['zh'] = `/zh/series/${zhTranslation.slug}/`;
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
    },
    alternates,
  };
}

export default async function SeriesItemPage({ params }: SeriesPageProps) {
  const { slug } = await params;
  const series = getSeriesBySlug(slug);

  // Content doesn't exist at all
  if (!series) {
    notFound();
  }

  if (series.lang !== 'en') {
    return <CollectionReader work={series} language="en" />;
  }
  const { title } = series;
  const urlPath = `/series/${slug}`;

  return (
    <>
      <JsonLd data={seriesPageSchema(series, urlPath)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Series', url: '/series' },
          { name: title, url: urlPath },
        ])}
      />
      <CollectionReader work={series} language="en" />
    </>
  );
}
