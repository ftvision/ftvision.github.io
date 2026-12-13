import type { Metadata } from 'next';
import { PersonalHome } from '@/components/home/PersonalHome';
import { SITE_AUTHOR } from '@/lib/constants';

export const metadata: Metadata = {
  title: { absolute: SITE_AUTHOR.name },
  description:
    'Feitong Yang builds AI agents and developer tools and writes about how people and machines think.',
};

export default function Page() {
  return <PersonalHome language="en" />;
}
