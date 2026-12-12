import { Fragment } from 'react';
import { education, workExperience } from '@/components/about/aboutData';
import { SITE_AUTHOR } from '@/lib/constants';
import type { EssayMeta, SeriesMeta } from '@/types/content';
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
    <a href={href} aria-label={label ?? children}>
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

function ReadingList({
  section,
  items,
}: {
  section: 'essays' | 'series';
  items: Pick<EssayMeta | SeriesMeta, 'slug' | 'title' | 'date'>[];
}) {
  const writing = section === 'essays';
  const id = writing ? 'latest' : 'series';
  return (
    <section className="reading" aria-labelledby={id}>
      <h2 id={id}>
        <PaperLink href={`/${section}/`}>{writing ? 'Latest writing' : 'Series'}</PaperLink>
      </h2>
      <ul role="list">
        {items.map(({ slug, title, date }) => {
          const published = new Date(date);
          const year = String(published.getUTCFullYear());
          return (
            <li key={slug}>
              <PaperLink href={`/${section}/${slug}/`}>{title}</PaperLink>
              <time
                className="years"
                dateTime={writing ? published.toISOString().slice(0, 10) : year}
              >
                {writing ? essayDate.format(published) : year}
              </time>
            </li>
          );
        })}
      </ul>
    </section>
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
  entry: (typeof education.en)[number];
  degree?: boolean;
}) {
  const [start, end] = entry.dateRange.split(' - ');
  const year = (date: string) => {
    if (date === 'present') return 'Present';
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

export function PersonalHome({ essays, series }: { essays: EssayMeta[]; series: SeriesMeta[] }) {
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
        <ReadingList section="series" items={series} />
        <section aria-labelledby="work">
          <h2 id="work">
            <span className="unit">Work</span>
          </h2>
          <ul role="list">
            {workExperience.en.slice(0, 3).map((entry) => (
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
