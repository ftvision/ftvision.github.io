'use client';

import { useEffect, useRef } from 'react';

// A pagereveal listener must be registered before the first paint, before React
// hydrates. Keep this parser script static and leave navigation to normal links.
const transition = String.raw`
(() => {
  const controller = new AbortController();
  const { signal } = controller;
  document.currentScript.turnController = controller;
  const root = document.documentElement;
  const list = path => /^\/(?:zh\/)?(?:essays|series|periodics)\/?$/.test(path);
  const onList = list(location.pathname);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const moving = () => !reduced.matches && !document.querySelector('.ink-reader.still') &&
    new URL(location.href).searchParams.get('motion') !== 'off';

  function previousRow() {
    try { return JSON.parse(sessionStorage.getItem('ink.row')); }
    catch { return null; }
  }

  if (onList) document.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const link = event.target.closest('a.work');
    if (!link) return;
    const { left, top, width, height } = link.getBoundingClientRect();
    try {
      sessionStorage.setItem('ink.row', JSON.stringify({
        list: location.pathname, article: link.pathname, at: Date.now(),
        left, top, width, height, viewport: innerWidth, scrollY
      }));
    } catch { /* Browser storage is optional. */ }
  }, { signal });

  function restore(other, row) {
    if (!onList || !other || other.origin !== location.origin) return;
    if (row?.list !== location.pathname || row.article !== other.pathname || row.viewport !== innerWidth) return;
    scrollTo(0, row.scrollY);
    const y = scrollY;
    // A late-loading font may rewrap a row and change the scroll range.
    if (y !== row.scrollY) document.fonts.ready.then(() => {
      if (scrollY === y) scrollTo(0, row.scrollY);
    });
  }

  function turn(vt, address, leaving) {
    const other = address && new URL(address);
    const row = previousRow();
    if (!leaving) restore(other, row);
    if (!vt) return;
    vt.ready.catch(error => { if (error.name !== 'AbortError') console.warn(error); });
    if (!other || other.origin !== location.origin || onList === list(other.pathname) ||
        !moving() || other.searchParams.get('motion') === 'off') return vt.skipTransition();

    const title = onList
      ? Array.from(document.querySelectorAll('a.work')).find(a => a.pathname === other.pathname)
      : document.querySelector('.title h1');
    if (!title) return vt.skipTransition();
    const box = title.getBoundingClientRect();
    // Avoid flying a title through paragraphs when returning from mid-essay.
    if (box.top < 0 || box.bottom > innerHeight || (onList && leaving && other.hash)) return vt.skipTransition();
    root.toggleAttribute('data-wrap', box.height > 32 || (row?.article === location.pathname && row.height > 32));
    root.dataset.turn = onList === leaving ? 'open' : 'back';
    title.style.viewTransitionName = 'ink-title';
    const clear = () => {
      title.style.removeProperty('view-transition-name');
      delete root.dataset.turn;
      delete root.dataset.wrap;
    };
    vt.finished.then(clear, clear);
  }

  addEventListener('pageswap', e => turn(e.viewTransition, e.activation?.entry?.url, true), { signal });
  addEventListener('pagereveal', e => turn(e.viewTransition, window.navigation?.activation?.from?.url, false), { signal });

  if (!('onpagereveal' in window) || !window.navigation) {
    document.addEventListener('DOMContentLoaded', () => {
      const row = previousRow();
      if (onList) return restore(document.referrer && new URL(document.referrer), row);
      const title = document.querySelector('.title h1');
      if (!title?.animate || !moving() || row?.article !== location.pathname || row.viewport !== innerWidth ||
          Date.now() - row.at > 1700 || scrollY || location.hash) return;
      const box = title.getBoundingClientRect();
      const scale = row.height > 32 || box.height > 32 ? 1 : row.width / box.width;
      title.animate([
        { transformOrigin: 'left center', transform: 'translate(' + (row.left - box.left) + 'px,' +
            (row.top - box.top) + 'px) scale(' + scale + ')' },
        { transformOrigin: 'left center', transform: 'none' },
      ], { duration: 305, easing: 'cubic-bezier(.26,.73,.24,1)' });
      document.getElementById('essay')?.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: 195, delay: 115, fill: 'backwards' });
    }, { signal });
  }
})();`;

type TurnScript = HTMLScriptElement & { turnController?: AbortController };

export function InkTransition() {
  const ref = useRef<TurnScript>(null);
  useEffect(() => {
    const script = ref.current!;
    // The HTML parser runs the initial script. React inserts an inert script
    // when arriving from another route via Next Link, so install it once here.
    if (!script.turnController || script.turnController.signal.aborted) {
      const mount: TurnScript = document.createElement('script');
      mount.textContent = transition;
      script.after(mount);
      script.turnController = mount.turnController;
      mount.remove();
    }
    return () => script.turnController?.abort();
  }, []);
  return <script ref={ref} dangerouslySetInnerHTML={{ __html: transition }} />;
}
