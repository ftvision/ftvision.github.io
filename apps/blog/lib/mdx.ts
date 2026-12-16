import GithubSlugger from 'github-slugger';
import type { TocItem } from '@/types/content';

// The chapter reader renders sections separately, so their anchors must be
// assigned in the order of the complete essay, including repeated headings.
export function extractHeadings(
  content: string,
  { minLevel = 2, maxLevel = 3 }: { minLevel?: number; maxLevel?: number } = {}
): TocItem[] {
  const slugger = new GithubSlugger();
  const headings: TocItem[] = [];
  for (const [, marks, text] of content.matchAll(/^(#{1,6})[ \t]+(.+)$/gm)) {
    const level = marks.length;
    if (level < minLevel || level > maxLevel) continue;
    const title = text.trim();
    headings.push({ id: slugger.slug(title), title, level });
  }
  return headings;
}
