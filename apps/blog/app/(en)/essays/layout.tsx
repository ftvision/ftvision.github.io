import { InkLayout } from '@/components/essay/ink/InkLayout';

export default function EssaysLayout({ children }: { children: React.ReactNode }) {
  return <InkLayout lang="en">{children}</InkLayout>;
}
