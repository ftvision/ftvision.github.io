import type { ReactNode } from 'react';
import type { Language } from '@/types/content';
import { InkTransition } from './InkTransition';
import './type.css';
import './reader.css';
import './collection.css';

export function InkLayout({ children, lang }: { children: ReactNode; lang: Language }) {
  return (
    <div className="ink-reader" lang={lang === 'zh' ? 'zh-Hans' : lang}>
      <InkTransition />
      {children}
    </div>
  );
}
