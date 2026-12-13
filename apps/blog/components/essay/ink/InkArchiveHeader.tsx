import { SITE_AUTHOR } from '@/lib/constants';
import { localizePathname, type Language } from '@/lib/i18n/language';
import { translate } from '@/lib/i18n/translations';
import { InkIcon } from './InkIcon';

const titles = {
  essays: 'nav.essays',
  series: 'nav.series',
  periodics: 'periodic.type.digest',
  about: 'nav.about',
} as const;

export function InkArchiveHeader({
  language,
  section,
}: {
  language: Language;
  section: keyof typeof titles;
}) {
  const other = language === 'zh' ? 'en' : 'zh';
  const title = titles[section];
  return (
    <header className="the-top">
      <a className="home-link" href={localizePathname('/', language)}>
        {SITE_AUTHOR.name}
      </a>
      <h1 className="type-display">{translate(language, title)}</h1>
      <a
        className="page-lang tool"
        href={localizePathname(`/${section}/`, other)}
        hrefLang={other}
        aria-label={`${other === 'zh' ? '中文' : 'English'} · ${translate(other, title)}`}
      >
        <InkIcon name="translate" />
      </a>
    </header>
  );
}
