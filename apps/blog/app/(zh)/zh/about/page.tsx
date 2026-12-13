import type { Metadata } from 'next';
import { AboutPage } from '@/components/pages';

export const metadata: Metadata = {
  title: '关于',
  description: '杨斐曈的失败简历，以及在北大和约翰霍普金斯研究认知心理学的那些年。',
  alternates: {
    canonical: '/zh/about/',
    languages: {
      en: '/about/',
      zh: '/zh/about/',
      'x-default': '/about/',
    },
  },
};

export default function ZhAboutPage() {
  return <AboutPage language="zh" />;
}
