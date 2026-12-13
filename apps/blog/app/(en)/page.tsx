import type { Metadata } from 'next';
import { PersonalHome } from '@/components/home/PersonalHome';
import { SITE_AUTHOR } from '@/lib/constants';
import { getRecentEssays } from '@/lib/essays';
import { getPeriodicsByType } from '@/lib/periodics';
import { getAllSeries } from '@/lib/series';

export const metadata: Metadata = {
  title: { absolute: SITE_AUTHOR.name },
  description:
    'Feitong Yang builds AI agents and developer tools and writes about how people and machines think.',
};

export default function Page() {
  const published = { language: 'en', includeDrafts: false } as const;
  const series = getAllSeries(published);
  const digests = getPeriodicsByType('digest', { language: 'zh', includeDrafts: false });
  return (
    <PersonalHome
      essays={getRecentEssays(3, published)}
      series={series}
      digests={digests.slice(0, series.length)}
    />
  );
}
