/**
 * Timeline Utilities
 *
 * Helper functions for creating period configurations and assigners
 * for the TimelineMap component.
 */

import type { TimelinePeriod, PeriodAssigner, TimelineCategory, TimelineCategoryInternal } from '@/types/timeline';

/**
 * Default color tokens used for auto-assignment.
 * Uses design system data colors plus accent.
 */
const DEFAULT_COLORS = [
  'var(--color-data-1)',
  'var(--color-data-2)',
  'var(--color-data-3)',
  'var(--color-data-4)',
  'var(--color-data-5)',
  'var(--color-data-6)',
  'var(--color-accent-primary)',
];

/**
 * Creates a default period assigner that uses period ranges.
 * Finds the period whose range contains the given year.
 *
 * @param periods - Array of period configurations
 * @returns PeriodAssigner function
 */
export function createDefaultPeriodAssigner(periods: TimelinePeriod[]): PeriodAssigner {
  return (year: number): string => {
    const period = periods.find(p => year >= p.startYear && year <= p.endYear);
    return period?.id ?? periods[periods.length - 1]?.id ?? '';
  };
}

/**
 * Resolves category colors by auto-assigning from default tokens
 * when color is not explicitly provided.
 *
 * @param categories - Array of category configurations
 * @returns Array of categories with resolved colors and yIndex
 */
export function resolveCategories(categories: TimelineCategory[]): TimelineCategoryInternal[] {
  return categories.map((category, index) => ({
    ...category,
    yIndex: index,
    resolvedColor: category.color ?? DEFAULT_COLORS[index % DEFAULT_COLORS.length],
  }));
}

/**
 * Category with resolved color - minimal interface for lookup functions
 */
interface CategoryWithColor {
  id: string;
  name: string;
  resolvedColor: string;
}

/**
 * Gets the resolved color for a category by ID.
 *
 * @param categories - Array of categories with resolved colors
 * @param categoryId - ID to look up
 * @returns CSS color string
 */
export function getCategoryColor(
  categories: CategoryWithColor[],
  categoryId: string
): string {
  const category = categories.find(c => c.id === categoryId);
  return category?.resolvedColor ?? DEFAULT_COLORS[0];
}

/**
 * Gets the display name for a category by ID.
 *
 * @param categories - Array of categories
 * @param categoryId - ID to look up
 * @returns Display name or the ID if not found
 */
export function getCategoryName(
  categories: CategoryWithColor[],
  categoryId: string
): string {
  const category = categories.find(c => c.id === categoryId);
  return category?.name ?? categoryId;
}
