import type { EssayMeta, Language } from '@/types/content';
import { getAllEssays, getEssayMeta, getTranslation } from './essays';

export function essayPath(essay: EssayMeta): string {
  return `${essay.lang === 'zh' ? '/zh' : ''}/essays/${essay.slug}/`;
}

export function getEssayEdition(essay: EssayMeta): EssayMeta | null {
  const lang = essay.lang === 'zh' ? 'en' : 'zh';
  // Older translations predate the translationOf frontmatter.
  const slug =
    lang === 'zh' ? `${essay.slug}-zh` : essay.slug.replace(/-zh$/, '');
  const edition = getTranslation(essay.slug, lang) ?? getEssayMeta(slug);
  return edition?.lang === lang && !edition.draft ? edition : null;
}

interface ArchiveRow {
  essay: EssayMeta;
  alternate: EssayMeta | null;
}

/** One row per work. Keep single-language pieces reachable in both archives. */
export function essayArchive(language: Language) {
  const years = new Map<number, ArchiveRow[]>();
  for (const essay of getAllEssays({ includeDrafts: false })) {
    const alternate = getEssayEdition(essay);
    if (essay.lang !== language && alternate) continue;

    const year = new Date(essay.date).getUTCFullYear();
    const rows = years.get(year) ?? [];
    rows.push({ essay, alternate });
    years.set(year, rows);
  }
  return years;
}

export function nextEssay(essay: EssayMeta): EssayMeta | null {
  const essays = getAllEssays({ language: essay.lang, includeDrafts: false });
  const index = essays.findIndex(({ slug }) => slug === essay.slug);
  if (index < 0 || essays.length < 2) return null;
  return essays[(index + 1) % essays.length];
}
