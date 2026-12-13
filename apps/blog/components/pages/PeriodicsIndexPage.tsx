import { InkArchiveHeader } from '@/components/essay/ink/InkArchiveHeader';
import { digestCaption } from '@/lib/digest-captions';
import { translate, type Language } from '@/lib/i18n';
import { collectionPath, periodicArchive } from '@/lib/ink-collections';
import './collections.css';

export interface PeriodicsIndexPageProps {
  language?: Language;
}

export function PeriodicsIndexPage({ language = 'en' }: PeriodicsIndexPageProps) {
  const zh = language === 'zh';
  const issues = periodicArchive(language);
  const date = new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const years = new Map<string, typeof issues>();
  for (const row of issues) {
    const year = row.work.date.slice(0, 4);
    if (!years.has(year)) years.set(year, []);
    years.get(year)!.push(row);
  }
  const allChinese = !zh && issues.length > 0 && issues.every(({ work }) => work.lang === 'zh');
  return (
    <div className="archive digest-list">
      <InkArchiveHeader language={language} section="periodics" />
      {!issues.length && <p>{translate(language, 'periodics.empty')}</p>}
      {Array.from(years, ([year, rows], i) => (
        <section className="years" key={year}>
          <h2 className="type-h2">
            {year}
            {allChinese && i === 0 && <span>Notes in Chinese</span>}
          </h2>
          {rows.map(({ work }) => {
            const caption = digestCaption(work.slug, language);
            return (
              <div key={work.slug} className="year-row">
                <a
                  className="work"
                  href={collectionPath(work)}
                  hrefLang={work.lang}
                  aria-label={caption ? `${work.title} · ${caption.topic}` : work.title}
                >
                  {caption ? (
                    <>
                      <span className="issue">{caption.issue}</span>
                      {caption.topic}
                    </>
                  ) : (
                    work.title
                  )}
                </a>
                <time dateTime={work.date}>{date.format(new Date(work.date))}</time>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
