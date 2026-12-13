'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type {
  TimelineItem,
  TimelineMapProps,
  TimelineCategoryInternal,
} from '@/types/timeline';
import { resolveCategories, createDefaultPeriodAssigner } from '@/lib/timeline-utils';
import { TimelineSubwayMap } from './TimelineSubwayMap';
import { TimelineTable } from './TimelineTable';

type ViewMode = 'map' | 'table';

/**
 * TimelineMap - Main container component for timeline visualizations
 *
 * Provides a subway map visualization of items organized by time periods
 * and categories, with toggle between map and table views.
 *
 * Set `hero={true}` to break out of the content column and span full viewport width.
 */
export function TimelineMap<T extends TimelineItem>({
  items,
  getCategory,
  categories: rawCategories,
  periods,
  getPeriod: customGetPeriod,
  title,
  subtitle,
  renderTooltip,
  tableColumns,
  hero: heroRequested = false,
  seriesLanguage,
  defaultView = 'map',
  className,
}: TimelineMapProps<T>) {
  // The reader centers its own chart. Only a standalone hero needs to
  // calculate a full-viewport offset on every resize.
  const hero = heroRequested && !seriesLanguage;
  const zh = seriesLanguage === 'zh';
  const [view, setView] = React.useState<ViewMode>(defaultView);
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = React.useState<string | null>(null);
  const filtered = !!(selectedPeriod || selectedCategory);
  function clearFilters() {
    setSelectedCategory(null);
    setSelectedPeriod(null);
  }

  // Hero mode: use JS to calculate exact offset for full-width breakout
  const heroRef = React.useRef<HTMLDivElement>(null);
  const [heroOffset, setHeroOffset] = React.useState(0);

  React.useLayoutEffect(() => {
    if (hero && heroRef.current) {
      const updateOffset = () => {
        const el = heroRef.current;
        if (!el) return;

        // Temporarily reset margin to get the true position
        el.style.marginLeft = '0px';

        // Force reflow to ensure measurement is accurate
        const rect = el.getBoundingClientRect();

        // Apply the new offset
        const newOffset = -rect.left;
        el.style.marginLeft = `${newOffset}px`;
        setHeroOffset(newOffset);
      };
      updateOffset();
      window.addEventListener('resize', updateOffset);
      return () => window.removeEventListener('resize', updateOffset);
    }
  }, [hero]);

  // Resolve categories with auto-assigned colors
  const categories: TimelineCategoryInternal[] = React.useMemo(
    () => resolveCategories(rawCategories),
    [rawCategories]
  );

  // Create period assigner
  const getPeriod = React.useMemo(
    () => customGetPeriod ?? createDefaultPeriodAssigner(periods),
    [customGetPeriod, periods]
  );

  // Filter items by category and/or period
  const filteredItems = React.useMemo(() => {
    let result = items;
    if (selectedCategory) {
      result = result.filter((item) => getCategory(item) === selectedCategory);
    }
    if (selectedPeriod) {
      result = result.filter((item) => getPeriod(item.year) === selectedPeriod);
    }
    return result;
  }, [items, selectedCategory, selectedPeriod, getCategory, getPeriod]);

  // Hero mode: break out of content column to full viewport width
  // Uses JS-calculated offset (heroOffset) to position precisely at viewport edge
  // relative z-10: ensures hero content appears above the ToC sidebar
  // bg-ground-primary: solid background to cover content underneath (like ToC)
  // px-4 md:px-6: matches EssayLayout padding for content alignment
  const heroClasses = hero
    ? 'relative z-10 bg-ground-primary w-screen px-4 md:px-6'
    : '';

  // Calculate stats
  const yearRange = items.length > 0
    ? {
        min: Math.min(...items.map((item) => item.year)),
        max: Math.max(...items.map((item) => item.year)),
      }
    : null;

  return (
    <div
      ref={hero ? heroRef : undefined}
      className={cn('timeline-map', heroClasses, className)}
      style={hero ? { marginLeft: heroOffset } : undefined}
    >
      {/* Header with view toggle */}
      <div className="timeline-header mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          {title && !seriesLanguage && (
            <h2 className="text-xl font-semibold text-figure-primary">{title}</h2>
          )}
          {subtitle && (
            <p className="text-sm text-figure-secondary">{subtitle}</p>
          )}
        </div>

        {/* View toggle */}
        <div className="timeline-modes flex rounded-md border border-border">
          <button
            type="button"
            onClick={() => setView('map')}
            className={cn(
              'px-4 py-2 text-sm font-medium transition-colors',
              view === 'map'
                ? 'bg-ground-secondary text-figure-primary'
                : 'text-figure-secondary hover:text-figure-primary'
            )}
            aria-pressed={view === 'map'}
          >
            {zh ? '图谱' : seriesLanguage ? 'Map' : 'Subway Map'}
          </button>
          <button
            type="button"
            onClick={() => setView('table')}
            className={cn(
              'px-4 py-2 text-sm font-medium transition-colors',
              view === 'table'
                ? 'bg-ground-secondary text-figure-primary'
                : 'text-figure-secondary hover:text-figure-primary'
            )}
            aria-pressed={view === 'table'}
          >
            {zh ? '表格' : 'Table'}
          </button>
        </div>
      </div>

      {/* Content */}
      {view === 'map' ? (
        <div className={cn('overflow-x-auto', !hero && '-mx-4 px-4 md:mx-0 md:px-0')}>
          <div className="timeline-canvas min-w-[700px] md:min-w-0">
            <TimelineSubwayMap
              seriesLanguage={seriesLanguage}
              items={filteredItems}
              getCategory={getCategory}
              getPeriod={(item) => getPeriod(item.year)}
              categories={categories}
              periods={periods}
              selectedPeriod={selectedPeriod}
              onPeriodClick={setSelectedPeriod}
              selectedCategory={selectedCategory}
              onCategoryClick={setSelectedCategory}
              renderTooltip={renderTooltip}
              title={
                title
                  ? `${title}${yearRange ? ` (${yearRange.min}-${yearRange.max})` : ''}`
                  : undefined
              }
            />
          </div>
          {/* Scroll hint on mobile */}
          <p className="timeline-hint mt-2 text-center text-xs text-figure-muted md:hidden">
            {zh ? '左右滑动查看图谱' : 'Scroll horizontally to explore the map'}
          </p>
        </div>
      ) : (
        <TimelineTable
          seriesLanguage={seriesLanguage}
          items={filteredItems}
          getCategory={getCategory}
          categories={categories}
          filterCategory={selectedCategory}
          filterPeriod={selectedPeriod}
          onClearFilters={seriesLanguage && filtered ? clearFilters : undefined}
          columns={tableColumns}
        />
      )}

      {/* Stats */}
      {seriesLanguage ? (
        view === 'map' && (
          <div className="timeline-stats" role="status">
            <span>
              {zh ? `${filteredItems.length} 篇论文` : `${filteredItems.length} ${filteredItems.length === 1 ? 'paper' : 'papers'}`}
            </span>
            {filtered ? (
              <button type="button" onClick={clearFilters}>
                {zh ? '清除筛选' : 'Clear filters'}
              </button>
            ) : (
              <>
                <span>{zh ? `${categories.length} 个主题` : `${categories.length} topics`}</span>
                {yearRange && <span>{yearRange.min} – {yearRange.max}</span>}
              </>
            )}
          </div>
        )
      ) : (
        <div className="mt-6 border-t border-border pt-4">
          <div className="flex flex-wrap gap-6 text-sm text-figure-secondary">
            <div>
              <span className="font-medium text-figure-primary">
                {filteredItems.length}
              </span>{' '}
              items shown
            </div>
            <div>
              <span className="font-medium text-figure-primary">
                {categories.length}
              </span>{' '}
              categories
            </div>
            {yearRange && (
              <div>
                Spanning{' '}
                <span className="font-medium text-figure-primary">
                  {yearRange.min}
                </span>
                {' - '}
                <span className="font-medium text-figure-primary">
                  {yearRange.max}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
