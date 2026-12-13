import { MDXRemote } from 'next-mdx-remote/rsc';
import type { Essay } from '@/types/content';
import { getEssayReadingDepth } from '@/lib/essay-reading';
import { essayPath, getEssayEdition, nextEssay } from '@/lib/ink-essays';
import { DepthControls, DepthProvider, InkDepth } from './InkDepth';
import { InkReadingPage } from './InkReadingPage';
import { getInkComponents, getInkOptions } from './mdx';

export function InkEssay({ essay }: { essay: Essay }) {
  const { lang, content } = essay;
  const alternate = getEssayEdition(essay);
  const next = nextEssay(essay);
  const readingDepth = getEssayReadingDepth(essay.slug);
  const page = (
    <InkReadingPage
      work={essay}
      section="essays"
      indexLabel={lang === 'zh' ? '所有文章' : 'All essays'}
      translation={alternate && essayPath(alternate)}
      next={next && { href: essayPath(next), title: next.title }}
      controls={readingDepth && <DepthControls readingDepth={readingDepth} lang={lang} />}
    >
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
    </InkReadingPage>
  );
  return readingDepth ? (
    <DepthProvider defaultPass={readingDepth.defaultPass}>{page}</DepthProvider>
  ) : (
    page
  );
}
