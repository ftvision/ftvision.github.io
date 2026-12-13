/** @vitest-environment jsdom */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/(en)/page';
import { getRecentEssays } from '@/lib/essays';
import { getPeriodicsByType } from '@/lib/periodics';
import { getAllSeries } from '@/lib/series';

vi.mock('@/lib/essays', () => ({
  getRecentEssays: vi.fn(() => [{ slug: 'new-essay', title: 'A new essay', date: '2026-01-01' }]),
}));
vi.mock('@/lib/periodics', () => ({
  getPeriodicsByType: vi.fn(() => [
    { slug: 'new-issue', title: 'Digest 018', date: '2026-01-02' },
    { slug: 'old-issue', title: 'Digest 017', date: '2026-01-01' },
  ]),
}));
vi.mock('@/lib/series', () => ({
  getAllSeries: vi.fn(() => [{ slug: 'paper-list', title: 'A reading list', date: '2017-01-01' }]),
}));

describe('English homepage without canvas', () => {
  it('keeps the author and the five sections in reading order', () => {
    render(<HomePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Feitong Yang');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'About',
      'Latest writing',
      'Series',
      'Work',
      'Education',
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
