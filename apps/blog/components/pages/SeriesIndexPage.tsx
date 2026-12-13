import { InkArchiveHeader } from '@/components/essay/ink/InkArchiveHeader';
import { InkIcon } from '@/components/essay/ink/InkIcon';
import { getSeriesCategoryLabel, SERIES_CATEGORIES } from '@/lib/constants';
import { collectionPath, seriesArchive } from '@/lib/ink-collections';
import { translate, type Language } from '@/lib/i18n';
import type { SeriesMeta } from '@/types/content';
import './collections.css';

export interface SeriesIndexPageProps {
  language?: Language;
}

// Marginal sketches belong to a work, regardless of its edition.
function Sketch({ work }: { work: SeriesMeta }) {
  const slug = work.translationOf ?? work.slug;
  let lines;
  if (slug === 'econ-100') {
    lines = (
      <>
        <path d="M5 4Q4.6 14 5.4 29Q14 28.6 35 29M9 9Q24 10 31 26" />
        <path className="accent" d="M9 25C15 22 23 21 31 5.2M26 7.8l5.5-3-.3 5.9" />
        <path className="soft" d="M21.1 16.2v2m.1 3v1.8m0 2.7v1" />
      </>
    );
  } else if (slug === 'vision-100') {
    lines = (
      <>
        <path d="M2.4 18.8C10.6 5.6 25 5 37.8 17.7Q21.4 33.5 2.4 18.8ZM8 8.4l-1.5-2m8 0L14 3m7.1 2.5.4-3.2M28 7l1.2-2.7" />
        <path
          className="accent"
          d="M19.7 10.3C29.2 10.6 28.3 25 20.3 25.5C10.7 25.8 10.1 10.5 19.7 10.3Z"
        />
        <path
          fill="currentColor"
          stroke="none"
          d="M21 14.5C18 14.2 15.8 17.1 17.3 20C19 23.2 24.3 21.5 23.5 17.7C21.7 18.9 19.9 17.1 21 14.5Z"
        />
      </>
    );
  } else if (slug === 'psych-writing-zh') {
    lines = (
      <>
        <path d="M10 31l1.4-6C2.6 15 8 3.5 20.1 4.2Q30 4.7 30 14l3.9 6-4.1 1-1.2 6.1q-2.5 1-6.9-.3l-.2 4.4" />
        <path
          className="accent"
          d="M11.8 15.5C14 10 21 8 22 11.9C23.3 16.5 14.3 21 15 15.5C15.7 9 25.4 8 26.5 14M13 21Q14 19.5 16.5 19"
        />
      </>
    );
  } else {
    lines = (
      <>
        <path d="M5 5.7Q13 4 19.4 8.5Q27 4 35 5.1L34.4 26Q28 24.9 19 28.8Q12 25 4.7 26ZM19.4 9 19 28M8.2 10.2q4.1 0 7.1 1.6M8.1 14.5q4-.1 6.6 1.3" />
        <path className="accent" d="M25 6.1 25 18l2.6-2.6 2.9 1.8-.1-12" />
      </>
    );
  }
  return (
    <svg className="sketch" viewBox="0 0 40 34" aria-hidden="true">
      {lines}
    </svg>
  );
}

function scope(work: SeriesMeta, language: Language) {
  const zh = language === 'zh';
  switch (work.translationOf ?? work.slug) {
    case 'econ-100':
      return zh
        ? '从经典论文到工作论文，按研究领域梳理。'
        : 'Classics and working papers by field.';
    case 'vision-100':
      return zh
        ? 'Yury Petrov 选编，按研究主题整理。'
        : 'Yury Petrov’s selections by topic.';
    case 'reading-digest-zh':
      return zh
        ? '工作和学习中读过的文章、教程与技术笔记。'
        : 'Notes on articles, talks and tutorials.';
    case 'psych-writing-zh':
      return zh
        ? '从视觉、记忆到意识，写在知乎上的心理学文章。'
        : 'Psychology essays published on Zhihu.';
    default:
      return work.description;
  }
}

export function SeriesIndexPage({ language = 'en' }: SeriesIndexPageProps) {
  const rows = seriesArchive(language);
  return (
    <div className="archive series-shelf">
      <InkArchiveHeader language={language} section="series" />
      {!rows.length && <p>{translate(language, 'series.empty')}</p>}
      {SERIES_CATEGORIES.map((category) => {
        const group = rows.filter(({ work }) => work.category === category);
        if (!group.length) return null;
        return (
          <section className="years" key={category}>
            <h2 className="type-h2">{getSeriesCategoryLabel(category, language)}</h2>
            {group.map(({ work, alternate }) => (
              <div key={work.slug} className="year-row">
                <Sketch work={work} />
                <a
                  className="work"
                  lang={work.lang}
                  hrefLang={work.lang}
                  href={collectionPath(work)}
                >
                  {work.title}
                </a>
                <time dateTime={work.date}>{work.date.slice(0, 4)}</time>
                {alternate && (
                  <a
                    className="alt tool"
                    href={collectionPath(alternate)}
                    hrefLang={alternate.lang}
                    aria-label={`${alternate.lang === 'zh' ? '中文' : 'English'} · ${alternate.title}`}
                  >
                    <InkIcon name="translate" />
                  </a>
                )}
                <p>{scope(work, language)}</p>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
