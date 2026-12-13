import { bindHold } from './reading-hold';

const within = (value: number, limit: number) => Math.max(12, Math.min(value, limit - 12));

export function bindReadingMenu(rail: HTMLElement, signal: AbortSignal) {
  const root = rail.closest<HTMLElement>('.ink-reader')!;
  const page = rail.parentElement!;
  const more = rail.querySelector<HTMLButtonElement>('#more')!;
  const menu = rail.querySelector<HTMLElement>('#options')!;
  const bottom = menu.querySelector<HTMLElement>('.bottom')!;
  const toc = menu.querySelector<HTMLElement>('#contents')!;
  const links = toc.querySelector('nav')!;
  const contents = menu.querySelector<HTMLButtonElement>('#tocButton')!;
  const translation = menu.querySelector<HTMLAnchorElement>('#language');
  const tray = root.querySelector<HTMLElement>('#tray')!;
  const depth = menu.querySelector<HTMLElement>('#depth');
  const moving = () => !root.classList.contains('still');
  const choices = () =>
    Array.from(menu.querySelectorAll<HTMLElement>('button,a')).filter(
      (el) => el.getClientRects().length
    );
  let dockAt = 0;
  let openedAt = 0;
  let returnTo: HTMLElement | null;

  // Use actual rendered IDs, including MDX's duplicate-heading suffixes.
  const chapters = Array.from(
    page.querySelectorAll<HTMLElement>('#essay .classic > [id], #essay .entry[id]')
  );
  links.replaceChildren(
    ...chapters.map((chapter, i) => {
      const link = document.createElement('a');
      const number = document.createElement('small');
      number.textContent = String(i + 1).padStart(2, '0');
      link.href = '#' + encodeURIComponent(chapter.id);
      link.classList.toggle('minor', chapter.matches('h3'));
      link.append(number, (chapter.querySelector('.statement') ?? chapter).textContent ?? '');
      return link;
    })
  );
  // Translated heading text (and thus its slug) differs. Use the position in
  // the rendered outline only for the immediate trip to the paired article.
  const chapterIndex = () => chapters.filter((el) => el.getBoundingClientRect().top <= 54).length - 1;
  if (translation) {
    const key = 'ink.translation';
    translation.addEventListener(
      'click',
      (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        try {
          sessionStorage.setItem(
            key,
            JSON.stringify({
              path: translation.pathname,
              chapter: chapterIndex(),
              at: Date.now(),
            })
          );
        } catch {
          /* Normal link navigation works without storage. */
        }
      },
      { signal }
    );
    try {
      const trip = JSON.parse(sessionStorage.getItem(key) || 'null');
      sessionStorage.removeItem(key);
      if (trip?.path === location.pathname && Date.now() - trip.at < 10000 && !location.hash) {
        const target = chapters[trip.chapter];
        if (target)
          document.fonts.ready.then(() =>
            requestAnimationFrame(() => {
              if (!signal.aborted && scrollY < 2) target.scrollIntoView({ block: 'start' });
            })
          );
      }
    } catch {
      /* Storage may be disabled. */
    }
  }
  contents.hidden = !chapters.length;
  menu.querySelector<HTMLElement>('#noSections')!.hidden = !!chapters.length;

  function dock() {
    page.classList.toggle('docked', scrollY >= dockAt);
  }
  function fit() {
    page.classList.toggle('inline', page.getBoundingClientRect().left < 66);
    page.classList.add('ready');
    dockAt = page.offsetTop - parseFloat(getComputedStyle(rail).top);
    dock();
  }
  function close(focus = false) {
    menu.hidden = true;
    more.setAttribute('aria-expanded', 'false');
    if (focus) more.focus({ preventScroll: true });
  }
  function open(index = false, point?: { x: number; y: number }) {
    if (!tray.hidden) toggleTray(false);
    menu.classList.toggle('show-index', index);
    menu.classList.toggle('hold-only', !!point && !!depth);
    bottom.hidden = index;
    toc.hidden = !index;
    more.setAttribute('aria-expanded', 'true');
    contents.setAttribute('aria-expanded', String(index));
    openedAt = scrollY;
    menu.hidden = false;
    menu.scrollTop = 0;
    const rect = more.getBoundingClientRect();
    let x = rect.right - menu.offsetWidth - (page.classList.contains('inline') ? 10 : 4);
    let y = rect.bottom + 2;
    if (point) {
      const item = depth?.querySelector('[aria-pressed=true]') ?? choices()[0];
      const r = item.getBoundingClientRect();
      x = point.x - menu.offsetWidth / 2;
      y = point.y - r.top - r.height / 2 + menu.getBoundingClientRect().top;
    }
    menu.style.left = within(x, innerWidth - menu.offsetWidth) + 'px';
    menu.style.top = within(y, innerHeight - menu.offsetHeight) + 'px';
    if (moving())
      menu.animate(
        [
          { opacity: 0.35, translate: point ? 'none' : '0 -3px' },
          { opacity: 1, translate: 'none' },
        ],
        { duration: 132, easing: 'ease-out' }
      );
    if (translation) {
      const url = new URL(translation.pathname, location.href);
      const params = new URL(location.href).searchParams;
      for (const key of ['depth', 'open', 'motion']) {
        if (params.has(key)) url.searchParams.set(key, params.get(key)!);
      }
      translation.href = url.href;
    }
  }
  function toggleTray(show: boolean, auto = false) {
    if (show) {
      if (!menu.hidden) close(true);
      returnTo = document.activeElement as HTMLElement;
    }
    tray.hidden = !show;
    fit();
    document.dispatchEvent(new Event('ink:change'));
    if (auto) return;
    if (!show) {
      const url = new URL(location.href);
      if (url.searchParams.has('type')) {
        url.searchParams.delete('type');
        history.replaceState(history.state, '', url);
      }
    }
    const focus = show ? tray.querySelector<HTMLElement>('[aria-pressed=true]') : returnTo || more;
    focus?.focus({ preventScroll: true });
  }

  const hold = bindHold({ root, menu, more, signal, open, close });
  more.addEventListener(
    'click',
    (event) => {
      if (event.detail && hold.suppressClick()) return;
      if (!menu.hidden) return close(true);
      open();
      if (!event.detail) choices()[0]?.focus({ preventScroll: true });
    },
    { signal }
  );
  contents.addEventListener(
    'click',
    () => {
      const current = Math.max(0, chapterIndex());
      links.querySelector('[aria-current]')?.removeAttribute('aria-current');
      const row = links.children[current] as HTMLElement;
      row.setAttribute('aria-current', 'location');
      open(true);
      links.scrollTop +=
        row.getBoundingClientRect().top -
        links.getBoundingClientRect().top +
        (row.offsetHeight - links.clientHeight) / 2;
      row.focus({ preventScroll: true });
    },
    { signal }
  );
  links.addEventListener(
    'click',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest('a');
      if (!link) return;
      close();
      const el = chapters[Array.from(links.children).indexOf(link)];
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
    },
    { signal }
  );
  toc.querySelector('#back')!.addEventListener(
    'click',
    () => {
      open();
      contents.focus({ preventScroll: true });
    },
    { signal }
  );
  depth?.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element).closest('button')) close(menu.contains(document.activeElement));
    },
    { signal }
  );
  tray.querySelector('#hide')!.addEventListener('click', () => toggleTray(false), { signal });
  document.addEventListener(
    'keydown',
    (e) => {
      const target = e.target;
      if (
        !(target instanceof HTMLElement) ||
        e.isComposing ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target.closest('textarea, input[type=text], [contenteditable], .drawing') ||
        document.querySelector('dialog[open]')
      )
        return;
      if (e.key === 'Escape') {
        hold.cancel();
        if (!menu.hidden) close(true);
        else if (!tray.hidden) toggleTray(false);
        else root.querySelector<HTMLButtonElement>('button.stop')?.click();
      } else if (e.key.toLowerCase() === 'a' && !e.repeat) {
        e.preventDefault();
        toggleTray(tray.hidden);
      } else if (tray.hidden && depth && /^[123]$/.test(e.key) && !e.repeat) {
        depth.querySelectorAll<HTMLButtonElement>('.mode')[+e.key - 1]?.click();
      } else if (!menu.hidden && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const items = choices();
        const i = items.indexOf(target);
        const down = e.key === 'ArrowDown';
        const next =
          i < 0 ? (down ? 0 : items.length - 1) : (i + (down ? 1 : -1) + items.length) % items.length;
        items[next].focus({ preventScroll: true });
        items[next].scrollIntoView({ block: 'nearest' });
      }
    },
    { signal }
  );
  const outside = (e: Event) => {
    if (!menu.hidden && !rail.contains(e.target as Node)) close();
  };
  document.addEventListener('focusin', outside, { signal });
  document.addEventListener('pointerdown', outside, { signal });
  document.addEventListener('ink:change', fit, { signal });
  const dismiss = () => {
    hold.cancel();
    if (!menu.hidden) close();
  };
  window.addEventListener('blur', dismiss, { signal });
  window.addEventListener(
    'resize',
    () => {
      dismiss();
      fit();
    },
    { signal }
  );
  window.addEventListener(
    'scroll',
    () => {
      // An anchor jump or focus change can deliver its scroll event after the
      // next click. Close only if the page moved since the menu opened.
      if (menu.hidden || openedAt !== scrollY) dismiss();
      dock();
    },
    { signal, passive: true }
  );
  fit();
  if (new URL(location.href).searchParams.get('type') === 'open') toggleTray(true, true);
}
