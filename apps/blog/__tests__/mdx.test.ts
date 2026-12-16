import { renderToStaticMarkup } from 'react-dom/server';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { describe, expect, it } from 'vitest';
import { getInkComponents, getInkOptions } from '@/components/essay/ink/mdx';
import { extractHeadings } from '@/lib/mdx';
import type { Language } from '@/types/content';

async function render(source: string, language: Language = 'en', offset = 0) {
  const article = await MDXRemote({
    source,
    components: getInkComponents(language),
    options: { mdxOptions: getInkOptions(offset) },
  });
  const html = renderToStaticMarkup(article);
  return new DOMParser().parseFromString(html, 'text/html').body;
}

describe('MDX reader', () => {
  it('keeps chapter anchors aligned with duplicate headings', async () => {
    const source = '## One\n\n### 小结\n\n## One\n\n### 小结';
    const page = await render(source, 'zh');
    const headings = page.querySelectorAll('h2, h3');
    expect(Array.from(headings, (heading) => heading.id)).toEqual(
      extractHeadings(source).map(({ id }) => id)
    );
    for (const link of page.querySelectorAll('h2 a, h3 a')) {
      expect(decodeURIComponent(link.getAttribute('href')!)).toBe('#' + link.parentElement!.id);
    }
  });

  it('renders empty content without a placeholder', async () => {
    expect((await render('')).textContent).toBe('');
  });

  it('keeps heading syntax in fenced code out of the rendered menu', async () => {
    const page = await render('## Chapter\n\n~~~md\n## Example\n~~~');
    expect(page.querySelectorAll('h2')).toHaveLength(1);
    expect(page.querySelector('code')?.textContent).toContain('## Example');
  });

  it('renders numbered notes outside the paragraph, continuing from the preceding chapter', async () => {
    const page = await render('Text<Note>First</Note> and <Marginnote>Second</Marginnote>.', 'zh', 4);
    expect(page.querySelectorAll('p .ref')).toHaveLength(2);
    expect(page.querySelector('#ref-5')?.getAttribute('aria-controls')).toBe('note-5');
    expect(page.querySelector('.group > #note-5')?.textContent).toBe('5First');
    expect(page.querySelector('.group > #note-6')?.textContent).toBe('6Second');
  });

  it('numbers a repeated citation once and links to its source', async () => {
    const ref = '<Reference id="r" citation="Paper" url="https://example.org/paper" />';
    const page = await render('A' + ref + ' B' + ref + '\n\n<References />');
    expect(page.querySelectorAll('a[href="#ref-r"]')).toHaveLength(2);
    expect(page.querySelectorAll('li#ref-r')).toHaveLength(1);
    expect(page.querySelector('#ref-r a')?.textContent).toBe('Paper');
  });

  it('preserves tables and localizes links to the Chinese article', async () => {
    const page = await render('|Title|\n|---|\n|[中文](./ship-the-core-first-zh.mdx)|');
    expect(page.querySelector('.table-scroll table a')?.getAttribute('href')).toBe(
      '/zh/essays/ship-the-core-first-zh/'
    );
  });

  it.each([['en', 'Play video, '], ['zh', '播放视频，']] as const)(
    'renders the %s video poster before loading the player',
    async (language, label) => {
      const page = await render('<YouTube id="example" title="Demo" />', language);
      expect(page.querySelector('.poster')?.getAttribute('aria-label')).toBe(label + 'Demo');
      expect(page.querySelector('iframe')).toBeNull();
    }
  );
});
