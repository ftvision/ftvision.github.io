import { InkLayout } from '@/components/essay/ink/InkLayout';

export default function SeriesLayout({ children }: { children: React.ReactNode }) {
  return <InkLayout lang="zh">{children}</InkLayout>;
}
