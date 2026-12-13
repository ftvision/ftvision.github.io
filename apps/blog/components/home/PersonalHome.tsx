import { Fragment } from 'react';
import { education, socialLinks, workExperience, xHandle } from '@/components/about/aboutData';
import { SITE_AUTHOR } from '@/lib/constants';
import { getRecentEssays } from '@/lib/essays';
import { localizePathname, type Language } from '@/lib/i18n/language';
import { translate } from '@/lib/i18n/translations';
import { getPeriodicsByType } from '@/lib/periodics';
import { getAllSeries } from '@/lib/series';
import type { EssayMeta, PeriodicMeta, SeriesMeta } from '@/types/content';
import { HomeScene } from './HomeScene';
import './home.css';

const dateFormat = (language: Language) =>
  new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

// React owns the words and letters. The cat can measure and nudge them
// without rewriting hydrated text nodes. Spaces stay ordinary wrap points.
function PaperLink({ href, children, label }: { href: string; children: string; label?: string }) {
  const external = href.startsWith('https://');
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      hrefLang={href.startsWith('/zh/') ? 'zh' : undefined}
      aria-label={label ?? children}
    >
      {children.split(' ').map((word, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="word" aria-hidden="true">
            {Array.from(word, (char, j) => (
              <span key={j} className="letter">
                {char}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </a>
  );
}

// These are topic captions for the two original Chinese issues. New issues
// can use their own titles without requiring another homepage edit.
const issueCaptions = new Map([
  ['digest-017', { en: '017 · Clang & text editors', zh: '017 · Clang 与文本编辑器' }],
  ['digest-016', { en: '016 · DALL·E & Rust', zh: '016 · DALL·E 与 Rust' }],
]);

const lists = {
  essays: { id: 'latest', title: 'home.writing', path: '/essays/' },
  series: { id: 'series', title: 'nav.series', path: '/series/' },
  digest: { id: 'digest', title: 'periodic.type.digest', path: '/periodics/' },
} as const;

function ReadingList({
  language,
  section,
  items,
}: {
  language: Language;
  section: keyof typeof lists;
  items: Pick<EssayMeta | SeriesMeta | PeriodicMeta, 'slug' | 'title' | 'date'>[];
}) {
  const { id, title: titleKey, path: base } = lists[section];
  const title = translate(language, titleKey);
  const digest = section === 'digest';
  // The original Digest issues are only published in Chinese.
  const path = localizePathname(base, digest ? 'zh' : language);
  const suffix = digest && language === 'en' ? ' (Chinese)' : '';
  const essayDate = dateFormat(language);
  return (
    <section className="reading" aria-labelledby={id} hidden={digest}>
      <h2 id={id}>
        <PaperLink href={path} label={title + suffix}>
          {title}
        </PaperLink>
      </h2>
      <ul role="list">
        {items.map(({ slug, title, date }) => {
          const published = new Date(date);
          const year = String(published.getUTCFullYear());
          const caption = digest ? issueCaptions.get(slug)?.[language] : undefined;
          const label = caption
            ? translate(language, 'periodic.type.digest') + ' ' + caption
            : title;
          const when = section === 'series' ? year : essayDate.format(published);
          return (
            <li key={slug}>
              <PaperLink href={path + slug + '/'} label={label + suffix}>
                {caption ?? title}
              </PaperLink>
              <time
                className="years"
                dateTime={section === 'series' ? year : published.toISOString().slice(0, 10)}
              >
                {when}
              </time>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ReadingDrum({
  language,
  series,
  digests,
}: {
  language: Language;
  series: SeriesMeta[];
  digests: PeriodicMeta[];
}) {
  const zh = language === 'zh';
  const front = <ReadingList language={language} section="series" items={series} />;
  if (!digests.length) return front;
  return (
    <div className="reading-drum">
      {front}
      <ReadingList language={language} section="digest" items={digests} />
      <button
        type="button"
        className="drum-toggle"
        aria-label={zh ? '显示文摘' : 'Show Digest'}
        data-show-series={zh ? '显示系列' : 'Show Series'}
        hidden
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 6.2V4c0-.85.65-1.4 1.5-1.4h8c.85 0 1.5.55 1.5 1.4v2.2M2 8h12M2.5 9.8V12c0 .85.65 1.4 1.5 1.4h8c.85 0 1.5-.55 1.5-1.4V9.8" />
        </svg>
      </button>
    </div>
  );
}

// Keep job titles and degrees compact on the homepage.
const shortTitles = new Map([
  ['Software Engineer, Commodity Trading Platform', 'Software Engineer, Commodities'],
  ['软件工程师，大宗商品交易平台', '大宗商品软件工程师'],
]);
const degrees = new Map([
  ['认知心理学博士', '认知心理学博士'],
  ['实验心理学学士', '实验心理学学士'],
  ['Ph.D. Cognitive Psychology', 'PhD in Cognitive Psychology'],
  ['B.S. Experimental Psychology', 'BS in Experimental Psychology'],
]);

function RecordRow({
  language,
  entry,
  degree = false,
}: {
  language: Language;
  entry: Pick<(typeof education.en)[number], 'title' | 'organization' | 'dateRange'>;
  degree?: boolean;
}) {
  const [start, end] = entry.dateRange.replace(' 至今', ' - present').split(' - ');
  const year = (date: string) => {
    if (date === 'present') return language === 'zh' ? '至今' : 'Present';
    if (!date.includes('/')) return <time dateTime={date}>{date}</time>;
    const [month, y] = date.split('/');
    return <time dateTime={`${y}-${month}`}>{y}</time>;
  };
  return (
    <li>
      <div>
        <span className="unit">{entry.organization}</span>
        <span className="detail">
          {(degree ? degrees : shortTitles).get(entry.title) ?? entry.title}
        </span>
      </div>
      <span className="years">
        {!degree && <>{year(start)} – </>}
        {year(end)}
      </span>
    </li>
  );
}

export function PersonalHome({ language }: { language: Language }) {
  const zh = language === 'zh';
  const published = { language, includeDrafts: false };
  const essays = getRecentEssays(3, published);
  // Feature the paired reading lists on both homepages. The full Chinese
  // catalogue, including Chinese-only series, is linked from the heading.
  const series = getAllSeries(published).filter((item) => !zh || item.translationOf);
  const digests = getPeriodicsByType('digest', { language: 'zh', includeDrafts: false }).slice(
    0,
    series.length,
  );
  const intro = translate(language, 'home.intro');
  // Keep Chinese phrases and their punctuation together. English spaces
  // remain real wrap points between the units that react to Mochi's paws.
  const words = zh ? intro.split(/(?<=[，。])/u) : intro.split(/( +)/);
  return (
    <HomeScene language={language} name={zh ? SITE_AUTHOR.nameZh : SITE_AUTHOR.name}>
      <div className="profile">
        <section aria-labelledby="about">
          <h2 id="about">
            <PaperLink
              href={localizePathname('/about/', language)}
              label={zh ? '关于杨斐曈' : 'About Feitong Yang'}
            >
              {translate(language, 'nav.about')}
            </PaperLink>
          </h2>
          <p>
            {words.map((word, i) =>
              word.trim() ? (
                <span key={i} className="unit">
                  {word}
                </span>
              ) : (
                word
              ),
            )}
          </p>
        </section>
        <ReadingList language={language} section="essays" items={essays} />
        <ReadingDrum language={language} series={series} digests={digests} />
        <section aria-labelledby="work">
          <h2 id="work">
            <span className="unit">{translate(language, 'home.work')}</span>
          </h2>
          <ul role="list">
            {workExperience[language].slice(0, 4).map((entry) => (
              <RecordRow language={language} key={entry.organization} entry={entry} />
            ))}
          </ul>
        </section>
        <section aria-labelledby="education">
          <h2 id="education">
            <span className="unit">{translate(language, 'home.education')}</span>
          </h2>
          <ul role="list">
            {education[language]
              .filter((entry) => degrees.has(entry.title))
              .map((entry) => (
                <RecordRow language={language} key={entry.title} entry={entry} degree />
              ))}
          </ul>
        </section>
        <section aria-labelledby="elsewhere">
          <h2 id="elsewhere">
            <span className="unit">{translate(language, 'home.elsewhere')}</span>
          </h2>
          <ul role="list" className="social-links">
            <li>
              <PaperLink href={socialLinks.x}>{`X, @${xHandle}`}</PaperLink>
            </li>
            <li>
              <PaperLink href={socialLinks.linkedin}>{`LinkedIn, ${SITE_AUTHOR.name}`}</PaperLink>
            </li>
          </ul>
        </section>
      </div>
    </HomeScene>
  );
}
