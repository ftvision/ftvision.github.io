import type { Language, PeriodicMeta, SeriesMeta } from '@/types/content';
import { localizePathname } from './i18n/language';
import { getAllPeriodics, getPeriodicTranslation } from './periodics';
import { getAllSeries, getSeriesTranslation } from './series';

type Work = SeriesMeta | PeriodicMeta;

export function collectionPath(work: Work) {
  const section = 'category' in work ? 'series' : 'periodics';
  return localizePathname(`/${section}/${work.slug}/`, work.lang);
}

export function otherEdition(work: Work) {
  const other = work.lang === 'en' ? 'zh' : 'en';
  const edition =
    'category' in work
      ? getSeriesTranslation(work.slug, other)
      : getPeriodicTranslation(work.slug, other);
  return edition && !edition.draft ? edition : null;
}

// Like Essays, show a work once. A missing translation links to the original.
export function archiveRows<T extends Work>(works: T[], language: Language) {
  return works.flatMap((work) => {
    const alternate = otherEdition(work);
    return work.lang !== language && alternate ? [] : [{ work, alternate }];
  });
}

export function seriesArchive(language: Language) {
  return archiveRows(getAllSeries({ includeDrafts: false }), language);
}

export function periodicArchive(language: Language) {
  return archiveRows(getAllPeriodics({ includeDrafts: false }), language);
}
