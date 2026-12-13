'use client';

import { useEffect, useRef } from 'react';
import type { Language } from '@/types/content';

const settings = [
  ['size', '字号', 'Size', 14, 22, 0.25],
  ['lead', '行高', 'Line height', 1.4, 2.2, 0.01],
  ['tracking', '字距', 'Tracking', -0.5, 1.5, 0.1],
  ['gap', '段间距', 'Paragraphs', 10, 42, 1],
  ['step', '章节字号', 'Headings', 0.75, 3, 0.25],
  ['width', '栏宽上限', 'Width', 440, 700, 10],
] as const;

const fonts = {
  zh: { serif: '宋体', noto: 'Noto 宋', fang: '仿宋', kai: '楷体', sans: '苹方' },
  en: { serif: 'Serif', sans: 'Sans' },
};

type Preferences = Record<string, Record<string, number>>;

// CSS owns the default scale. Store only adjustments, per typeface and locale.
// Applying a shared link must not silently overwrite the reader's local choices.
function configure(tray: HTMLElement, lang: Language, signal: AbortSignal) {
  const root = tray.closest<HTMLElement>('.ink-reader')!;
  const buttons = Array.from(tray.querySelectorAll<HTMLButtonElement>('[data-font]'));
  const sliders = Array.from(tray.querySelectorAll<HTMLInputElement>('input[type=range]'));
  const notes = tray.querySelector<HTMLInputElement>('#allnotes')!;
  const motion = tray.querySelector<HTMLInputElement>('#motion')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'ink.essay.type.v1.' + lang;
  const prefs: Preferences = {};
  let face = 'serif';
  let animate = new URL(location.href).searchParams.get('motion') !== 'off';

  function load(query = new URLSearchParams()) {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key) || '{}');
    } catch {
      /* Storage is optional. */
    }
    const faces = Object.keys(fonts[lang]);
    const requested = query.get('face') ?? saved?.face;
    face = faces.includes(requested) ? requested : 'serif';
    for (const name of faces) {
      const values: Record<string, number> = {};
      for (const { id, min, max } of sliders) {
        const value = Number(name === face && query.has(id) ? query.get(id) : saved?.[name]?.[id]);
        if (value >= +min && value <= +max) values[id] = value;
      }
      prefs[name] = values;
    }
  }

  function apply() {
    root.dataset.face = face;
    root.classList.toggle('still', !animate || reduced.matches);
    motion.disabled = reduced.matches;
    motion.checked = animate && !reduced.matches;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.font === face));
    const css = getComputedStyle(root);
    for (const input of sliders) {
      const { id, min, max } = input;
      const base = parseFloat(css.getPropertyValue('--essay-' + id));
      if (prefs[face][id] === base) delete prefs[face][id];
      const unit = id === 'lead' ? '' : 'px';
      const value = prefs[face][id] ?? base;
      root.style.setProperty('--' + id, value === base ? '' : value + unit);
      const label = (id === 'step' ? +sliders[0].value + value : value) + unit;
      input.value = String(value);
      input.setAttribute('aria-valuetext', label);
      input.parentElement!.querySelector('output')!.value = label;
      input.style.setProperty('--fill', (100 * (value - +min)) / (+max - +min) + '%');
    }
    document.dispatchEvent(new Event('ink:change'));
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ face, ...prefs }));
    } catch {}
    const url = new URL(location.href);
    const params = url.searchParams;
    params.delete('face');
    params.delete('motion');
    for (const { id } of sliders) params.delete(id);
    if (face !== 'serif') params.set('face', face);
    if (!animate) params.set('motion', 'off');
    for (const [id, n] of Object.entries(prefs[face])) params.set(id, String(n));
    history.replaceState(history.state, '', url);
  }

  function adjust(change: () => void) {
    const anchor = Array.from(root.querySelectorAll('.group, .entry')).find(
      (el) => el.getBoundingClientRect().bottom > 48
    );
    const top = anchor?.getBoundingClientRect().top;
    change();
    apply();
    if (anchor && top !== undefined) window.scrollBy(0, anchor.getBoundingClientRect().top - top);
  }

  const toggleNotes = (detail: boolean) =>
    document.dispatchEvent(new CustomEvent('ink:notes', { detail }));
  document.addEventListener(
    'ink:note-state',
    (event) => {
      const { open, count } = (event as CustomEvent).detail;
      notes.disabled = count === 0;
      notes.checked = open === count && count > 0;
      notes.indeterminate = open > 0 && open < count;
    },
    { signal }
  );
  notes.addEventListener('change', () => toggleNotes(notes.checked), { signal });
  motion.addEventListener(
    'change',
    () => {
      animate = motion.checked;
      apply();
      save();
    },
    { signal }
  );
  for (const b of buttons) {
    b.addEventListener(
      'click',
      () => {
        adjust(() => {
          face = b.dataset.font!;
        });
        save();
      },
      { signal }
    );
  }
  for (const input of sliders) {
    input.addEventListener(
      'input',
      () =>
        adjust(() => {
          prefs[face][input.id] = +input.value;
        }),
      { signal }
    );
    input.addEventListener('change', save, { signal });
  }
  tray.querySelector('#reset')!.addEventListener(
    'click',
    () => {
      adjust(() => {
        for (const name of Object.keys(prefs)) prefs[name] = {};
        face = 'serif';
        animate = true;
        toggleNotes(lang === 'zh');
      });
      save();
    },
    { signal }
  );
  reduced.addEventListener('change', apply, { signal });
  window.addEventListener(
    'storage',
    (e) => {
      if (e.key === key) adjust(() => load());
    },
    { signal }
  );
  load(new URL(location.href).searchParams);
  apply();
  signal.addEventListener('abort', () => {
    for (const { id } of sliders) root.style.removeProperty('--' + id);
    root.classList.remove('still');
    delete root.dataset.face;
  });
}

export function InkPreferences({ lang }: { lang: Language }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    configure(ref.current!, lang, controller.signal);
    return () => controller.abort();
  }, [lang]);
  const zh = lang === 'zh';
  return (
    <aside id="tray" ref={ref} hidden aria-label={zh ? '排版' : 'Typography'}>
      <div className="head">
        <div className="fonts" role="group" aria-label={zh ? '正文字体' : 'Typeface'}>
          {Object.entries(fonts[lang]).map(([name, label]) => (
            <button key={name} data-font={name}>
              {label}
            </button>
          ))}
        </div>
        <button id="hide" aria-label={zh ? '关闭' : 'Close'}>
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="m3.5 3.5 11 11m-11 0 11-11" />
          </svg>
        </button>
      </div>
      <div className="sliders">
        {settings.map(
          ([id, cn, en, min, max, step]) =>
            (zh || (id !== 'tracking' && id !== 'step')) && (
              <label key={id}>
                {zh ? cn : en}
                <output htmlFor={id} />
                <input id={id} type="range" min={min} max={max} step={step} />
              </label>
            )
        )}
      </div>
      <div className="checks">
        <label>
          <input type="checkbox" id="allnotes" defaultChecked={zh} />
          {zh ? '展开旁注' : 'Show notes'}
        </label>
        <label>
          <input type="checkbox" id="motion" defaultChecked />
          {zh ? '小动效' : 'Motion'}
        </label>
        <button id="reset">{zh ? '恢复默认' : 'Reset'}</button>
      </div>
    </aside>
  );
}
