/** @vitest-environment jsdom */
import { render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/(en)/page';
import ZhPage from '@/app/(zh)/zh/page';
import { getRecentEssays, type GetEssaysOptions } from '@/lib/essays';
import { getPeriodicsByType, type GetPeriodicsOptions } from '@/lib/periodics';
import { getAllSeries, type GetSeriesOptions } from '@/lib/series';

vi.mock('@/lib/essays', () => ({
  getRecentEssays: vi.fn((_count: number, { language }: GetEssaysOptions = {}) =>
    language === 'zh'
      ? [{ slug: 'new-essay-zh', title: '新文章', date: '2026-01-01' }]
      : [{ slug: 'new-essay', title: 'A new essay', date: '2026-01-01' }],
  ),
}));
vi.mock('@/lib/periodics', () => ({
  getPeriodicsByType: vi.fn((_type: string, { language }: GetPeriodicsOptions = {}) =>
    language === 'zh'
      ? [
          { slug: 'new-issue', title: 'Digest 018', date: '2026-01-02' },
          { slug: 'old-issue', title: 'Digest 017', date: '2026-01-01' },
        ]
      : [],
  ),
}));
vi.mock('@/lib/series', () => ({
  getAllSeries: vi.fn(({ language }: GetSeriesOptions = {}) =>
    language === 'zh'
      ? [
          { slug: 'original', title: '中文原创系列', date: '2026-01-01' },
          {
            slug: 'paper-list-zh',
            translationOf: 'paper-list',
            title: '论文清单',
            date: '2017-01-01',
          },
        ]
      : [{ slug: 'paper-list', title: 'A reading list', date: '2017-01-01' }],
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('English homepage without canvas', () => {
  it('keeps the author and the sections in reading order', () => {
    render(<HomePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Feitong Yang');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'About',
      'Latest writing',
      'Series',
      'Work',
      'Education',
      'Elsewhere',
    ]);
    expect(screen.getByRole('link', { name: /About Feitong/ })).toHaveAttribute('href', '/about/');
    const jobs = within(screen.getByRole('region', { name: 'Work' })).getAllByRole('listitem');
    const employers = ['OpenAI', 'Fundamental Research Labs', 'Citadel', 'Google'];
    expect(jobs).toHaveLength(employers.length);
    employers.forEach((name, i) => expect(jobs[i]).toHaveTextContent(name));
    expect(jobs[0]).toHaveTextContent('Member of Technical Staff');
    expect(jobs[0]).toHaveTextContent('2026 – Present');
    expect(jobs[1]).toHaveTextContent('2024 – 2026');
    expect(jobs[0].querySelector('time')).toHaveAttribute('datetime', '2026');
    expect(screen.getByRole('region', { name: 'Education' })).toHaveTextContent(
      'Peking University',
    );
  });

  it('keeps the series links when no digests are published', () => {
    vi.mocked(getPeriodicsByType).mockReturnValueOnce([]);
    const { container } = render(<HomePage />);
    expect(screen.getByRole('region', { name: 'Series' })).toBeVisible();
    expect(container.querySelector('.drum-toggle')).toBeNull();
  });

  it('uses published records and preserves calendar dates in all time zones', () => {
    const { container } = render(<HomePage />);
    const published = { language: 'en', includeDrafts: false };
    expect(getRecentEssays).toHaveBeenCalledWith(3, published);
    expect(getAllSeries).toHaveBeenCalledWith(published);
    expect(getPeriodicsByType).toHaveBeenCalledWith('digest', {
      language: 'zh',
      includeDrafts: false,
    });
    expect(screen.getByText('Jan 2, 2026').closest('section')).toHaveAttribute('hidden');
    expect(container.querySelector('a[href="/zh/periodics/new-issue/"]')).toHaveAccessibleName(
      'Digest 018 (Chinese)',
    );
    expect(container.querySelector('a[href="/zh/periodics/old-issue/"]')).toBeNull();
    const writing = within(screen.getByRole('region', { name: 'Latest writing' }));
    const series = within(screen.getByRole('region', { name: 'Series' }));
    expect(writing.getByRole('link', { name: 'A new essay' })).toHaveAttribute(
      'href',
      '/essays/new-essay/',
    );
    expect(writing.getByText('Jan 1, 2026')).toHaveAttribute('datetime', '2026-01-01');
    expect(series.getByRole('link', { name: 'A reading list' })).toHaveAttribute(
      'href',
      '/series/paper-list/',
    );
    expect(series.getByText('2017')).toHaveAttribute('datetime', '2017');
  });
});

describe('Server-rendered Chinese homepage', () => {
  function renderChineseHome() {
    const html = renderToStaticMarkup(<ZhPage />);
    const fragment = document.createRange().createContextualFragment(html);
    const container = fragment.querySelector<HTMLElement>('[lang="zh-Hans"]')!;
    return { container, home: within(container) };
  }

  it('shows the same sections and current work history in Chinese', () => {
    const { home } = renderChineseHome();
    expect(home.getByRole('heading', { level: 1 })).toHaveTextContent('杨斐曈');
    expect(home.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      '关于',
      '最近文章',
      '系列',
      '工作',
      '教育',
      '在别处',
    ]);
    const jobs = within(home.getByRole('region', { name: '工作' })).getAllByRole('listitem');
    expect(jobs[0]).toHaveTextContent('OpenAI');
    expect(jobs[0]).toHaveTextContent('2026 – 至今');
    expect(jobs[1]).toHaveTextContent('Fundamental Research Labs');
    expect(jobs[1]).toHaveTextContent('创始工程师');
    expect(jobs[1]).toHaveTextContent('2024 – 2026');
    expect(home.getByRole('region', { name: '教育' })).toHaveTextContent('北京大学');
  });

  it('uses Chinese catalogue records, dates and links before hydration', () => {
    const { container, home } = renderChineseHome();
    const published = { language: 'zh', includeDrafts: false };
    expect(getRecentEssays).toHaveBeenCalledWith(3, published);
    expect(getAllSeries).toHaveBeenCalledWith(published);
    expect(getPeriodicsByType).toHaveBeenCalledWith('digest', published);
    expect(home.getByRole('link', { name: 'Switch to English' })).toHaveAttribute('href', '/');
    expect(home.getByRole('link', { name: /关于杨斐曈/ })).toHaveAttribute('href', '/zh/about/');
    const writing = within(home.getByRole('region', { name: '最近文章' }));
    expect(writing.getByRole('link', { name: '新文章' })).toHaveAttribute(
      'href',
      '/zh/essays/new-essay-zh/',
    );
    expect(writing.getByText('2026年1月1日')).toHaveAttribute('datetime', '2026-01-01');
    const series = within(home.getByRole('region', { name: '系列' }));
    expect(series.getByRole('link', { name: '系列' })).toHaveAttribute('href', '/zh/series/');
    expect(series.getByRole('link', { name: '论文清单' })).toHaveAttribute(
      'href',
      '/zh/series/paper-list-zh/',
    );
    expect(series.getByText('2017')).toHaveAttribute('datetime', '2017');
    expect(series.queryByRole('link', { name: '中文原创系列' })).toBeNull();
    expect(home.getByText('2026年1月2日').closest('section')).toHaveAttribute('hidden');
    expect(container.querySelector('a[href="/zh/periodics/new-issue/"]')).toHaveAttribute(
      'aria-label',
      'Digest 018',
    );
    expect(container.querySelector('a[href="/zh/periodics/old-issue/"]')).toBeNull();
  });
});
