import type { ComponentProps, ReactNode } from 'react';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { InkReadingPage } from '@/components/essay/ink/InkReadingPage';
import { getInkComponents, getInkOptions } from '@/components/essay/ink/mdx';
import { Econ100Map } from '@/components/econ100';
import { Vision100Map } from '@/components/vision100';
import { collectionPath, otherEdition } from '@/lib/ink-collections';
import { getAllPeriodics, getPeriodicMeta } from '@/lib/periodics';
import { getAllSeries } from '@/lib/series';
import { digestCaption } from '@/lib/digest-captions';
import type { Periodic, Series, Language } from '@/types/content';
import '@/components/series/ink-maps.css';
import './collection-reader.css';

type Body = { children?: ReactNode };
type Section = Body & { title?: string; description?: ReactNode };
type Item = Section & {
  title: string;
  href: string;
  source?: string;
  label?: string;
  category?: string;
};

function Note({ title, href, category, children }: Item) {
  return (
    <section className="digest-note">
      <header>
        <h3 className="type-h3">
          <a href={href} target="_blank" rel="noopener noreferrer">
            {title}
            <span className="source-arrow" aria-hidden="true">
              ↗
            </span>
          </a>
        </h3>
        {category && <small>{category}</small>}
      </header>
      {children}
    </section>
  );
}

function ReadingItem({ title, href, description, label, source }: Item) {
  const issue = /^\/zh\/periodics\/([^/]+)\/?$/.exec(href);
  const original = issue ? getPeriodicMeta(issue[1]) : null;
  // The older hand-authored list also mentions unpublished issues.
  if (issue && (!original || original.draft)) return null;
  const external = /^https?:/.test(href);
  return (
    <div className="reading-item">
      <a
        href={original ? collectionPath(original) : href}
        {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
      >
        {title}
        {external && (
          <span className="source-arrow" aria-hidden="true">
            ↗
          </span>
        )}
      </a>
      {source && <small>{[label, source].filter(Boolean).join(' · ')}</small>}
      {description && <p>{description}</p>}
    </div>
  );
}

function components(lang: Language) {
  const ink = getInkComponents(lang);
  return {
    ...ink,
    Image: ink.FigureImage,
    DigestEntry: Note,
    EditorialGrid: ({ children }: Body) => <div className="reading-grid">{children}</div>,
    EditorialSection: ({ title, description, children }: Section) => (
      <section className="reading-section">
        {title && <h3 className="type-h3">{title}</h3>}
        {description && <p>{description}</p>}
        {children}
      </section>
    ),
    Item: ReadingItem,
    FeaturedCard: ReadingItem,
    Callout: ({ title, children }: Section) => (
      <aside className="reading-note">
        {title && <h3 className="type-h3">{title}</h3>}
        {children}
      </aside>
    ),
    Econ100Map: (props: ComponentProps<typeof Econ100Map>) => (
      <div className="drawing">
        <Econ100Map {...props} lang={lang} />
      </div>
    ),
    Vision100Map: (props: ComponentProps<typeof Vision100Map>) => (
      <div className="drawing">
        <Vision100Map {...props} lang={lang} />
      </div>
    ),
  };
}

export function CollectionReader({
  work,
  language,
}: {
  work: Periodic | Series;
  language: Language;
}) {
  const alternate = otherEdition(work);
  const { lang, content } = work;
  // A legacy slug may live under the wrong language prefix. Resolve to a
  // real edition even in the static export with scripts disabled.
  if (lang !== language) {
    const destination = alternate ?? work;
    const href = collectionPath(destination);
    return (
      <>
        <meta httpEquiv="refresh" content={`0;url=${href}`} />
        <a href={href} lang={destination.lang}>
          {destination.title}
        </a>
      </>
    );
  }
  const zh = lang === 'zh';
  const series = 'category' in work;
  const published = { language: lang, includeDrafts: false };
  const all = series ? getAllSeries(published) : getAllPeriodics(published);
  const position = all.findIndex((item) => item.slug === work.slug);
  const next = position >= 0 && all.length > 1 ? all[(position + 1) % all.length] : null;
  const label = series ? (zh ? '所有系列' : 'All series') : zh ? '所有文摘' : 'All issues';
  const caption = digestCaption(work.slug, lang);
  return (
    <InkReadingPage
      work={caption ? { ...work, title: work.title + ' · ' + caption.topic } : work}
      section={series ? 'series' : 'periodics'}
      indexLabel={label}
      translation={alternate && collectionPath(alternate)}
      next={next && { href: collectionPath(next), title: next.title }}
    >
      <div className="writing" id="opening">
        <MDXRemote
          source={content}
          components={components(lang)}
          options={{ mdxOptions: getInkOptions() }}
        />
      </div>
    </InkReadingPage>
  );
}
