import type { Metadata } from 'next';
import { PersonalHome } from '@/components/home/PersonalHome';
import { SITE_AUTHOR } from '@/lib/constants';
import { getRecentEssays } from '@/lib/essays';
import { getAllSeries } from '@/lib/series';

export const metadata: Metadata = {
  title: { absolute: SITE_AUTHOR.name },
  description:
    'Feitong Yang builds AI agents and developer tools and writes about how people and machines think.',
};

export default function Page() {
  const published = { language: 'en', includeDrafts: false } as const;
  return <PersonalHome essays={getRecentEssays(3, published)} series={getAllSeries(published)} />;
}
