import { Fragment } from 'react';
import { education, workExperience } from '@/components/about/aboutData';
import { SITE_AUTHOR } from '@/lib/constants';
import type { EssayMeta, PeriodicMeta, SeriesMeta } from '@/types/content';
import { HomeScene } from './HomeScene';
import './home.css';

const essayDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

// React owns the words and letters. The cat can measure and nudge them
// without rewriting hydrated text nodes. Spaces stay ordinary wrap points.
function PaperLink({ href, children, label }: { href: string; children: string; label?: string }) {
  return (
    <a
      href={href}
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
  ['digest-017', '017 · Clang & text editors'],
  ['digest-016', '016 · DALL·E & Rust'],
]);

const lists = {
  essays: { id: 'latest', title: 'Latest writing', path: '/essays/' },
  series: { id: 'series', title: 'Series', path: '/series/' },
  digest: { id: 'digest', title: 'Digest', path: '/zh/periodics/' },
};

function ReadingList({
  section,
  items,
}: {
  section: keyof typeof lists;
  items: Pick<EssayMeta | SeriesMeta | PeriodicMeta, 'slug' | 'title' | 'date'>[];
}) {
  const { id, title, path } = lists[section];
  const digest = section === 'digest';
  return (
    <section className="reading" aria-labelledby={id} hidden={digest}>
      <h2 id={id}>
        <PaperLink href={path} label={digest ? 'Digest (Chinese)' : title}>
          {title}
        </PaperLink>
      </h2>
      <ul role="list">
        {items.map(({ slug, title, date }) => {
          const published = new Date(date);
          const year = String(published.getUTCFullYear());
          const caption = digest ? issueCaptions.get(slug) : undefined;
          const label = caption ? 'Digest ' + caption : title;
          const when = section === 'series' ? year : essayDate.format(published);
          return (
            <li key={slug}>
              <PaperLink href={path + slug + '/'} label={digest ? label + ' (Chinese)' : label}>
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

function ReadingDrum({ series, digests }: { series: SeriesMeta[]; digests: PeriodicMeta[] }) {
  const front = <ReadingList section="series" items={series} />;
  if (!digests.length) return front;
  return (
    <div className="reading-drum">
      {front}
      <ReadingList section="digest" items={digests} />
      <button type="button" className="drum-toggle" aria-label="Show Digest" hidden>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 6.2V4c0-.85.65-1.4 1.5-1.4h8c.85 0 1.5.55 1.5 1.4v2.2M2 8h12M2.5 9.8V12c0 .85.65 1.4 1.5 1.4h8c.85 0 1.5-.55 1.5-1.4V9.8" />
        </svg>
      </button>
    </div>
  );
}

// The homepage uses short titles. Full roles, degrees and dates live in About.
const shortTitles = new Map([
  ['Software Engineer, Commodity Trading Platform', 'Software Engineer, Commodities'],
  ['Ph.D. Cognitive Psychology', 'PhD in Cognitive Psychology'],
  ['B.S. Experimental Psychology', 'BS in Experimental Psychology'],
]);

function RecordRow({
  entry,
  degree = false,
}: {
  entry: Pick<(typeof education.en)[number], 'title' | 'organization' | 'dateRange'>;
  degree?: boolean;
}) {
  const [start, end] = entry.dateRange.split(' - ');
  const year = (date: string) => {
    if (date === 'present') return 'Present';
    if (!date.includes('/')) return <time dateTime={date}>{date}</time>;
    const [month, y] = date.split('/');
    return <time dateTime={`${y}-${month}`}>{y}</time>;
  };
  return (
    <li>
      <div>
        <span className="unit">{entry.organization}</span>
        <span className="detail">{shortTitles.get(entry.title) ?? entry.title}</span>
      </div>
      <span className="years">
        {!degree && <>{year(start)} – </>}
        {year(end)}
      </span>
    </li>
  );
}

const intro =
  'I trained as a cognitive psychologist. Now I build AI agents and developer tools. I write about how people and machines think.';

export function PersonalHome({
  essays,
  series,
  digests,
}: {
  essays: EssayMeta[];
  series: SeriesMeta[];
  digests: PeriodicMeta[];
}) {
  return (
    <HomeScene name={SITE_AUTHOR.name}>
      <div className="profile">
        <section aria-labelledby="about">
          <h2 id="about">
            <PaperLink href="/about/" label="About Feitong Yang, full résumé">
              About
            </PaperLink>
          </h2>
          <p>
            {intro.split(' ').map((word, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span className="unit">{word}</span>
              </Fragment>
            ))}
          </p>
        </section>
        <ReadingList section="essays" items={essays} />
        <ReadingDrum series={series} digests={digests} />
        <section aria-labelledby="work">
          <h2 id="work">
            <span className="unit">Work</span>
          </h2>
          <ul role="list">
            {workExperience.en.slice(0, 4).map((entry) => (
              <RecordRow key={entry.organization} entry={entry} />
            ))}
          </ul>
        </section>
        <section aria-labelledby="education">
          <h2 id="education">
            <span className="unit">Education</span>
          </h2>
          <ul role="list">
            {education.en
              .filter((entry) => shortTitles.has(entry.title))
              .map((entry) => (
                <RecordRow key={entry.title} entry={entry} degree />
              ))}
          </ul>
        </section>
      </div>
    </HomeScene>
  );
}
