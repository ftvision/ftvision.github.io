import type { ComponentProps, ReactNode } from 'react';
import * as graphics from '@/components/content/claude-science';
import type { ReferenceProps } from '@/components/content/Reference';
import { Comparison, CopyBlock, InkImage, InkPost, InkVideo } from './InkMedia';

export { InkProviders } from './InkProviders';
export { getInkOptions } from './ink-options';

type Children = { children?: ReactNode };
type HeadingProps = Children & { id?: string; minor?: boolean };

function Heading({ id, minor, children }: HeadingProps) {
  const Tag = minor ? 'h3' : 'h2';
  return (
    <div className={minor ? 'classic minor' : 'classic'}>
      <Tag id={id} className="type-h2">
        <a href={`#${encodeURIComponent(id ?? '')}`}>
          {children}
          <svg aria-hidden="true" viewBox="0 0 78 8" preserveAspectRatio="none">
            <path pathLength="1" d="M1 5.6Q21 2.1 48 3.4T77.3 4.9M10.5 6.4Q22 4.9 39 5.3" />
          </svg>
        </a>
      </Tag>
    </div>
  );
}

function Link({ href, ...props }: ComponentProps<'a'>) {
  const url = href?.replace(
    /^\.\/([\w-]+)\.mdx$/,
    (_, slug: string) => `${slug.endsWith('-zh') ? '/zh' : ''}/essays/${slug}/`
  );
  return (
    <a
      {...props}
      href={url}
      {...(/^https?:/.test(url ?? '') && { target: '_blank', rel: 'noopener noreferrer' })}
    />
  );
}

export function getInkComponents(lang: 'zh' | 'en') {
  const zh = lang === 'zh';
  function side(kind: string, fallback: string) {
    return function Side({ label, children }: Children & { label?: string }) {
      return (
        <div className={`comparison-part ${kind}`}>
          <span className="side-label">{label || fallback}</span>
          {children}
        </div>
      );
    };
  }

  return {
    h2: Heading,
    h3: (props: HeadingProps) => <Heading {...props} minor />,
    h4: (props: Children) => <h4 className="type-h4" {...props} />,
    a: Link,
    table: (props: ComponentProps<'table'>) => (
      <div className="table-scroll" tabIndex={0}>
        <table {...props} />
      </div>
    ),
    pre: ({ children }: Children) => <CopyBlock zh={zh}>{children}</CopyBlock>,
    Blockquote: (props: Children) => <blockquote {...props} />,
    Figure: (props: Children & { caption?: string }) => (
      <figure className="illustration">
        {props.children}
        {props.caption && <figcaption>{props.caption}</figcaption>}
      </figure>
    ),
    // Static export serves local figures directly.
    FigureImage: ({ src, alt }: ComponentProps<'img'>) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt ?? ''} decoding="async" />
    ),
    ZoomableImage: (props: Omit<ComponentProps<typeof InkImage>, 'zh'>) => (
      <InkImage {...props} zh={zh} />
    ),
    YouTube: (props: Omit<ComponentProps<typeof InkVideo>, 'zh'>) => <InkVideo {...props} zh={zh} />,
    XEmbed: ({ tweetId }: { tweetId: string }) => <InkPost tweetId={tweetId} zh={zh} />,
    ContrastPair: Comparison,
    ContrastPositive: side('positive', zh ? '奏效时' : 'When it worked'),
    ContrastNegative: side('negative', zh ? '没奏效时' : "When it didn't"),
    WideBlock: (props: Children) => <div className="wide-figure" {...props} />,
    ...Object.fromEntries(
      Object.entries(graphics).map(([name, Graphic]) => [
        name,
        () => (
          <div className="drawing" data-graphic={name}>
            <Graphic />
          </div>
        ),
      ])
    ),
    InkMarker: ({ number }: { number: string }) => (
      <>
        {'\u2060'}
        <sup>
          <button
            type="button"
            className="ref"
            id={`ref-${number}`}
            data-num={number}
            aria-label={`${zh ? '注释' : 'Note'} ${number}`}
            aria-controls={`note-${number}`}
            aria-expanded="true"
          >
            {number}
            <svg className="loop" viewBox="0 0 35 26" aria-hidden="true">
              <path
                className="round"
                pathLength="1"
                d="M23.6 2.8C14.5 1.5 2.4 6.2 2.5 14.6C2.6 21.7 13 24.9 23.4 21.8C30.1 19.8 34.6 14.4 32 8.5C29.6 3.1 20.9 2.2 14.5 4.5"
              />
              <path className="dash" pathLength="1" d="M19.9 24.1Q26.6 23.6 30.7 20.4" />
            </svg>
          </button>
        </sup>
      </>
    ),
    InkNote: ({ number, children }: Children & { number: string }) => (
      <aside className="note" role="note" id={`note-${number}`} data-num={number}>
        <small>{number}</small>
        {children}
      </aside>
    ),
    Reference: ({ id, citation, number }: ReferenceProps & { number: string }) => (
      <a className="citation" href={`#ref-${id}`} title={citation} aria-label={citation}>
        [{number}]
      </a>
    ),
    References: ({ title, children }: Children & { title?: string }) => (
      <>
        <Heading id="references-heading">{title || (zh ? '参考资料' : 'References')}</Heading>
        <div className="group">
          <ol className="sources">{children}</ol>
        </div>
      </>
    ),
    InkSource: ({ id, citation, url }: ReferenceProps) => (
      <li id={`ref-${id}`}>{url ? <Link href={url}>{citation}</Link> : citation}</li>
    ),
  };
}
