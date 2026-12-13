import { InkIcon } from '@/components/essay/ink/InkIcon';
import { essayArchive, essayPath } from '@/lib/ink-essays';
import type { Language } from '@/types/content';

export interface EssaysIndexPageProps {
  language?: Language;
}

export function EssaysIndexPage({ language = 'en' }: EssaysIndexPageProps) {
  const zh = language === 'zh';
  const date = new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

  return (
    <div className="archive">
      <header className="the-top">
        <a className="home-link" href={zh ? '/zh/' : '/'}>
          Feitong Yang
        </a>
        <h1 className="type-display">{zh ? '文章' : 'Essays'}</h1>
        <a
          className="page-lang tool"
          href={zh ? '/essays/' : '/zh/essays/'}
          hrefLang={zh ? 'en' : 'zh'}
          aria-label={zh ? 'English · Essays' : '中文 · 文章'}
        >
          <InkIcon name="translate" />
        </a>
      </header>
      {Array.from(essayArchive(language), ([year, rows]) => (
        <section className="years" key={year}>
          <h2 className="type-h2">{year}</h2>
          {rows.map(({ essay, alternate }) => (
            <div className="year-row" key={essay.slug}>
              <a className="work" lang={essay.lang} href={essayPath(essay)}>
                {essay.title}
              </a>
              <time dateTime={essay.date}>
                {date.format(new Date(essay.date))}
              </time>
              {alternate && (
                <a
                  className="alt tool"
                  href={essayPath(alternate)}
                  hrefLang={alternate.lang}
                  aria-label={`${alternate.lang === 'zh' ? '中文' : 'English'} · ${alternate.title}`}
                >
                  <InkIcon name="translate" />
                </a>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
