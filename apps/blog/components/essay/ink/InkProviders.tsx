'use client';

import { useEffect, type ReactNode } from 'react';

export function InkProviders({ lang, children }: { lang: 'en' | 'zh'; children: ReactNode }) {
  useEffect(() => {
    const article = document.getElementById('essay');
    if (!article) return;
    const wide = window.matchMedia('(min-width: 1230px)');
    let defaultOpen = lang === 'zh';
    const overrides = new Map<string, boolean>();

    function arrange() {
      if (!wide.matches) return;
      let previous = -Infinity;
      article?.querySelectorAll<HTMLElement>('.note:not([hidden])').forEach((note) => {
        const ref = document.getElementById(`ref-${note.dataset.num}`);
        if (!ref?.getClientRects().length || !note.parentElement) return;
        const top = note.parentElement.getBoundingClientRect().top;
        const start = Math.max(previous, ref.getBoundingClientRect().top - 1);
        note.style.setProperty('--note-top', `${Math.max(0, start - top)}px`);
        previous = start + note.offsetHeight + 16;
      });
    }

    function update() {
      let open = 0;
      let count = 0;
      article?.querySelectorAll<HTMLButtonElement>('button.ref').forEach((button) => {
        const note = document.getElementById(button.getAttribute('aria-controls')!);
        if (!note) return;
        const expanded = overrides.get(button.id) ?? defaultOpen;
        button.setAttribute('aria-expanded', String(expanded));
        note.hidden = !expanded;
        if (button.getClientRects().length) {
          count++;
          if (expanded) open++;
        }
      });
      document.dispatchEvent(new CustomEvent('ink:note-state', { detail: { count, open } }));
      arrange();
    }

    function toggle(event: MouseEvent) {
      const ref = event.target instanceof Element && event.target.closest('button.ref');
      if (!ref) return;
      const expanded = ref.getAttribute('aria-expanded') !== 'true';
      overrides.set(ref.id, expanded);
      update();
      if (expanded && !ref.closest('.still')) {
        const note = document.getElementById(ref.getAttribute('aria-controls')!);
        note?.animate([{ opacity: 0.58 }, { opacity: 1 }], { duration: 175, easing: 'ease-out' });
      }
    }
    function toggleAll(event: Event) {
      defaultOpen = (event as CustomEvent<boolean>).detail;
      overrides.clear();
      update();
    }
    const observer = new ResizeObserver(arrange);
    observer.observe(article);
    wide.addEventListener('change', arrange);
    article.addEventListener('click', toggle);
    document.addEventListener('ink:change', update);
    document.addEventListener('ink:notes', toggleAll);
    const frame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      wide.removeEventListener('change', arrange);
      article.removeEventListener('click', toggle);
      document.removeEventListener('ink:change', update);
      document.removeEventListener('ink:notes', toggleAll);
    };
  }, [lang]);

  return children;
}
