import { MDXRemote } from 'next-mdx-remote/rsc';
import type { Essay, Language } from '@/types/content';
import { extractHeadings } from '@/lib/mdx';
import type { EssayReadingDepth } from '@/lib/essay-reading';
import { getInkComponents, getInkOptions } from './mdx';
import { DepthBody, DepthMenu } from './DepthReader';

export { DepthProvider } from './DepthReader';

export function DepthControls({
  readingDepth,
  lang,
}: {
  readingDepth: EssayReadingDepth;
  lang: Language;
}) {
  return <DepthMenu copy={readingDepth.passCopy} lang={lang} />;
}

// In the chaptered sidecars, the first heading introduces an index. The
// numbered headings following that index mirror the canonical essay's TOC.
// Keep the original IDs even in the outline so bookmarked chapters still work.
function splitChapters(source: string) {
  const [intro, , ...chapters] = source.split(/^#{2,3}[ \t]+.+$/m);
  const [last, ...ending] = (chapters.pop() ?? '').split(/^---[ \t]*$/m);
  if (last) chapters.push(last);
  return {
    opening: intro.trim().replace(/\n---$/, ''),
    chapters,
    closing: ending.join('\n---\n').trim(),
  };
}

export function InkDepth({ essay, readingDepth }: { essay: Essay; readingDepth: EssayReadingDepth }) {
  const { spine, argument } = readingDepth.passes;
  const components = getInkComponents(essay.lang);
  const render = (source: string, offset = 0) => (
    <MDXRemote
      source={source.trim()}
      components={components}
      options={{ mdxOptions: getInkOptions(offset) }}
    />
  );

  const full = splitChapters(essay.content);
  const condensed = splitChapters(argument ?? '');
  const [index, ...headings] = extractHeadings(essay.content);
  // Sidecars are also allowed to contain ordinary MDX without matching
  // chapters. In that case keep the three complete passes intact.
  if (
    !spine ||
    !argument ||
    !headings.length ||
    !essay.content.includes('className="commandment-index"') ||
    headings.length !== full.chapters.length ||
    headings.length !== condensed.chapters.length
  ) {
    return (
      <DepthBody
        lang={essay.lang}
        openings={{
          full: render(essay.content),
          argument: render(argument ?? essay.content),
          spine: render(spine ?? essay.content),
        }}
      />
    );
  }

  // Number notes by their original position, regardless of the open chapters.
  const noteCount = (text: string) => (text.match(/<(?:Note|Marginnote)\b/g) ?? []).length;
  let offset = noteCount(full.opening);
  const sections = headings.map(({ id, title }, i) => {
    const chapter = full.chapters[i];
    const section = {
      id,
      title: title.replace(/^\d+\.\s+/, ''),
      full: render(chapter, offset),
      argument: render(condensed.chapters[i], offset),
    };
    offset += noteCount(chapter);
    return section;
  });

  return (
    <DepthBody
      lang={essay.lang}
      index={index}
      openings={{
        full: render(full.opening),
        argument: render(condensed.opening),
        spine: render(splitChapters(spine).opening),
      }}
      sections={sections}
      closing={full.closing ? render(full.closing, offset) : null}
    />
  );
}
