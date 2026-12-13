import type { Metadata } from 'next';
import { AboutPage } from '@/components/pages';

export const metadata: Metadata = {
  title: 'About',
  description:
    'Feitong Yang’s résumé of failures and his past life as a cognitive psychologist at Peking University and Johns Hopkins.',
  alternates: {
    canonical: '/about/',
    languages: {
      en: '/about/',
      zh: '/zh/about/',
      'x-default': '/about/',
    },
  },
};

export default function Page() {
  return <AboutPage language="en" />;
}
