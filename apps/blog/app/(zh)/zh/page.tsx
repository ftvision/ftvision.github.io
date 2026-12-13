import type { Metadata } from 'next';
import { PersonalHome } from '@/components/home/PersonalHome';
import { SITE_AUTHOR } from '@/lib/constants';

export const metadata: Metadata = {
  title: { absolute: SITE_AUTHOR.nameZh },
  description: '杨斐曈，做 AI 智能体和开发者工具，写人和机器如何思考。',
  alternates: {
    canonical: '/zh/',
    languages: {
      en: '/',
      zh: '/zh/',
      'x-default': '/',
    },
  },
};

export default function ZhPage() {
  return <PersonalHome language="zh" />;
}
