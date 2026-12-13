import type { ReactNode } from 'react';
import type { Language } from '@/types/content';
import { InkEndSign } from './InkEndSign';
import { InkIcon } from './InkIcon';
import { InkMenu } from './InkMenu';
import { InkPreferences } from './InkPreferences';
import { InkProviders } from './InkProviders';

type Props = {
  work: { slug: string; lang: Language; title: string; date: string };
  section: 'essays' | 'series' | 'periodics';
  indexLabel: string;
  translation: string | null;
  next?: { href: string; title: string } | null;
  controls?: ReactNode;
  children: ReactNode;
};

// The heading, menu and closing links share one measure. Each work
// supplies its own MDX and optional controls, including reading depth.
export function InkReadingPage({
  work,
  section,
  indexLabel,
  translation,
  next,
  controls,
  children,
}: Props) {
  const { lang, title, date, slug } = work;
  const zh = lang === 'zh';
  const index = `${zh ? '/zh' : ''}/${section}/`;
  return (
    <>
      <div className={`page ink-${section}`}>
        <InkMenu
          lang={lang}
          translation={translation}
          index={index}
          indexLabel={section === 'essays' ? undefined : indexLabel}
        >
          {controls}
        </InkMenu>
        <header className="title">
          <h1 className="type-display">{title}</h1>
          <time dateTime={date}>
            {new Date(date).toLocaleDateString(zh ? 'zh-CN' : 'en-GB', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            })}
          </time>
        </header>
        <article id="essay">
          <InkProviders lang={lang}>{children}</InkProviders>
        </article>
        <InkEndSign slug={slug} />
        <footer>
          <a className="index tool" href={index} data-hint={indexLabel} aria-label={indexLabel}>
            <InkIcon name="library" />
          </a>
          {next && (
            <a className="other" href={next.href}>
              <span>{next.title}</span>
              <InkIcon name="arrow" />
            </a>
          )}
        </footer>
      </div>
      <InkPreferences lang={lang} />
    </>
  );
}
