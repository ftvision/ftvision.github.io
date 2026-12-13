import { MDXRemote } from 'next-mdx-remote/rsc';
import type { Essay } from '@/types/content';
import { getEssayReadingDepth } from '@/lib/essay-reading';
import { essayPath, getEssayEdition, nextEssay } from '@/lib/ink-essays';
import { DepthControls, DepthProvider, InkDepth } from './InkDepth';
import { InkEndSign } from './InkEndSign';
import { InkIcon } from './InkIcon';
import { InkMenu } from './InkMenu';
import { InkPreferences } from './InkPreferences';
import { getInkComponents, getInkOptions, InkProviders } from './mdx';

export function InkEssay({ essay }: { essay: Essay }) {
  const { lang, title, date, content } = essay;
  const zh = lang === 'zh';
  const index = zh ? '/zh/essays/' : '/essays/';
  const all = zh ? '所有文章' : 'All essays';
  const alternate = getEssayEdition(essay);
  const next = nextEssay(essay);
  const readingDepth = getEssayReadingDepth(essay.slug);
  const page = (
    <div className="page">
      <InkMenu lang={lang} translation={alternate && essayPath(alternate)} index={index}>
        {readingDepth && <DepthControls readingDepth={readingDepth} lang={lang} />}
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
        <InkProviders lang={lang}>
          {readingDepth ? (
            <InkDepth essay={essay} readingDepth={readingDepth} />
          ) : (
            <div className="writing" id="opening">
              <MDXRemote
                source={content}
                components={getInkComponents(lang)}
                options={{ mdxOptions: getInkOptions() }}
              />
            </div>
          )}
        </InkProviders>
      </article>
      <InkEndSign slug={essay.slug} />
      <footer>
        <a className="index tool" href={index} data-hint={all} aria-label={all}>
          <InkIcon name="library" />
        </a>
        {next && (
          <a className="other" href={essayPath(next)}>
            <span>{next.title}</span>
            <InkIcon name="arrow" />
          </a>
        )}
      </footer>
    </div>
  );
  return (
    <>
      {readingDepth ? (
        <DepthProvider defaultPass={readingDepth.defaultPass}>{page}</DepthProvider>
      ) : (
        page
      )}
      <InkPreferences lang={lang} />
    </>
  );
}
