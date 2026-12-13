'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { Language } from '@/types/content';
import { InkIcon } from './InkIcon';
import { bindReadingMenu } from './reading-menu';

type Props = {
  lang: Language;
  index: string;
  translation: string | null;
  indexLabel?: string;
  children?: ReactNode;
};

export function InkMenu({ lang, index, translation, children, indexLabel }: Props) {
  const rail = useRef<HTMLElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    bindReadingMenu(rail.current!, controller.signal);
    return () => controller.abort();
  }, [index, translation]);

  const zh = lang === 'zh';
  const contents = zh ? '目录' : 'Contents';
  const home = zh ? '首页' : 'Home';
  return (
    <aside id="rail" ref={rail}>
      <button
        id="more"
        aria-expanded="false"
        aria-controls="options"
        aria-label={zh ? '阅读菜单' : 'Reading menu'}
      >
        <svg viewBox="0 0 22 18" aria-hidden="true">
          <path d="M3.5 9h.1" />
          <path d="M11 9h.1" />
          <path d="M18.5 9h.1" />
        </svg>
      </button>
      <div id="options" hidden className={children ? undefined : 'plain'}>
        {children}
        <div id="contents" hidden>
          <button id="back">‹ {contents}</button>
          <nav aria-label={contents} />
        </div>
        <div className="bottom">
          <a className="home tool" href={zh ? '/zh/' : '/'} data-hint={home} aria-label={home}>
            <InkIcon name="home" />
          </a>
          <button
            id="tocButton"
            className="tool"
            aria-controls="contents"
            aria-expanded="false"
            aria-label={contents}
            data-hint={contents}
          >
            <InkIcon name="contents" />
          </button>
          <a
            id="noSections"
            className="tool"
            hidden
            href={index}
            data-hint={indexLabel ?? (zh ? '文章' : 'Essays')}
            aria-label={indexLabel ?? (zh ? '所有文章' : 'All essays')}
          >
            <InkIcon name="library" />
          </a>
          {translation && (
            <a
              id="language"
              className="tool"
              href={translation}
              hrefLang={zh ? 'en' : 'zh'}
              aria-label={zh ? '切换至英文' : 'Read in Chinese'}
            >
              <InkIcon name="translate" />
            </a>
          )}
        </div>
      </div>
      <svg className="holdmark" viewBox="0 0 30 30" aria-hidden="true" style={{ display: 'none' }}>
        <path pathLength="1" d="M17 2C8 1 1 9 2 17C3 26 13 29 21 26C31 22 30 6 18 3" />
      </svg>
    </aside>
  );
}
