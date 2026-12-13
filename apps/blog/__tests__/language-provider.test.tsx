import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider, useLanguage } from '@/lib/i18n/context';
import { getResolvedLanguage, LANGUAGE_KEY } from '@/lib/i18n/language';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ replace }),
}));

describe('LanguageProvider', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
  });

  afterEach(() => {
    replace.mockClear();
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
  });

  it.each([
    ['/zh/', 'en', 'zh'],
    ['/', 'zh', 'en'],
    ['/zh/periodics/new-issue/?from=home#notes', 'en', 'zh'],
  ])('respects %s even when the saved preference is %s', (url, saved, expected) => {
    window.history.replaceState(null, '', url);
    localStorage.setItem(LANGUAGE_KEY, saved);

    const { result } = renderHook(useLanguage, { wrapper: LanguageProvider });

    expect(replace).not.toHaveBeenCalled();
    expect(result.current.language).toBe(expected);
    expect(getResolvedLanguage()).toBe(expected);
    expect(document.documentElement.lang).toBe(expected);
    expect(document.documentElement.dataset.language).toBe(expected);
  });

  it('still applies an explicit language switch', () => {
    const { result } = renderHook(useLanguage, { wrapper: LanguageProvider });

    act(() => result.current.toggleLanguage());

    expect(result.current.getLocalizedPath('/')).toBe('/zh/');
    expect(document.documentElement.lang).toBe('zh');
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('zh');
  });
});
