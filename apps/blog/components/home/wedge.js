import { createMochi } from './mochi-art';
import { mountReadingDrum } from './reading-drum';
import { startMotion } from './mochi-motion';
import { clamp, onArc } from './geometry';

/** Bind the optional enhancements to one mounted homepage. */
export function mountHome(page, visit) {
  if (typeof ResizeObserver === 'undefined' || typeof CanvasRenderingContext2D === 'undefined')
    return;
  const header = page.querySelector('header');
  const cat = page.querySelector('.cat');
  const profile = page.querySelector('.profile');
  const meter = page.querySelector('.meter');
  const menu = page.querySelector('nav');
  const links = [...menu.querySelectorAll('a')];
  const close = menu.querySelector('.close');
  const delay = 110,
    fill = 540;

  const position = (el, x, y) => {
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  };
  const ctx = cat.querySelector('canvas').getContext('2d');
  const icon = menu.querySelector('.portrait').getContext('2d');
  if (!ctx || !icon) return;

  const controller = new AbortController();
  const { signal } = controller;
  function listen(target, type, listener, options) {
    target.addEventListener(type, listener, { ...options, signal });
  }
  const gesture = { press: null, origin: null, centers: [], targetWedge: -1 };
  let windupTimer, hintTimer, cueTimer, openTimer;
  meter.style.setProperty('--fill-time', fill + 'ms');
  menu.inert = true;
  const motion = startMotion({
    page,
    header,
    cat,
    menu,
    profile,
    gesture,
    listen,
    signal,
    art: createMochi(ctx, icon),
    ...(visit ?? mountReadingDrum(page, listen, signal)),
  });
  page.dataset.ready = '';

  function hint(visible) {
    clearTimeout(hintTimer);
    page.classList.toggle('show-hint', visible);
    if (visible) hintTimer = setTimeout(() => hint(false), 1650);
  }

  function cancel() {
    clearTimeout(cueTimer);
    clearTimeout(openTimer);
    page.classList.remove('holding');
    cat.classList.remove('ready');
    clearTimeout(windupTimer);
    if (gesture.press && menu.inert && cat.dataset.action === 'ready') motion.resume();
    gesture.press = null;
  }

  // Only the leaves turn. The little drawings and labels always face the reader.
  let dragged = null;
  const widthOfSlice = 56;

  function placeDial(px, py) {
    const w = page.clientWidth,
      h = page.clientHeight;
    const margin = 5,
      pivot = 24;
    let best;
    for (const turn of [0, 180, 90, -90, 45, -45, 135, -135]) {
      // Keep the hold point as the hub unless even the turned fan would clip.
      const extent = [-84, 84].map((a) => onArc(turn + a, 105));
      for (let a = -180; a <= 270; a += 90) if (Math.abs(a - turn) < 84) extent.push(onArc(a, 105));
      for (const a of [-56, 0, 56]) extent.push(onArc(turn + a, 114));
      const left = Math.min(-pivot, ...extent.map((p) => p.x));
      const right = Math.max(pivot, ...extent.map((p) => p.x));
      const top = Math.min(-pivot, ...extent.map((p) => p.y));
      const bottom = Math.max(pivot, ...extent.map((p) => p.y));
      const x = Math.round(clamp(px, margin - left, w - margin - right));
      const y = Math.round(clamp(py, margin - top, h - margin - bottom));
      const score =
        Math.hypot(px - x, py - y) +
        (turn === 0 ? 0 : turn === 180 ? 6 : Math.abs(turn) === 90 ? 9 : 14);
      if (!best || score < best.score) best = { x, y, turn, score };
    }
    const { x, y, turn } = best;
    gesture.origin = { x, y, turn };
    position(menu, x, y);
    const backwards = turn > 90 || turn < -45;
    gesture.centers = links.map((link, i) => {
      const angle = (i - 1) * widthOfSlice * (backwards ? -1 : 1);
      const p = onArc(turn + angle),
        lift = onArc(turn + angle, 3);
      // Keep the leaf axes exactly radial so adjacent click areas share an edge.
      position(link, p.x - 24, p.y - 24);
      for (const [key, value] of Object.entries({
        angle: turn + angle + 'deg',
        fold: -0.74 * angle + 'deg',
        dx: p.x + 'px',
        dy: p.y + 'px',
        'lift-x': lift.x + 'px',
        'lift-y': lift.y + 'px',
        i: Math.abs(i - 1),
      }))
        link.style.setProperty('--' + key, value);
      return { x: x + p.x, y: y + p.y, angle };
    });
    const crosses = (box) =>
      [...gesture.centers, gesture.origin].some((pt, i) => {
        const r = i === 3 ? 14 : 35;
        return (
          pt.x + r > box.left && pt.x - r < box.right && pt.y + r > box.top && pt.y - r < box.bottom
        );
      });
    header.classList.toggle('under-dial', crosses(header.getBoundingClientRect()));
    profile.toggleAttribute(
      'data-over',
      [...profile.children].some((el) => crosses(el.getBoundingClientRect())),
    );
  }

  function pick(index) {
    if (gesture.targetWedge === index) return;
    gesture.targetWedge = index;
    links.forEach((link, i) => link.toggleAttribute('data-picked', i === index));
    motion.aimAtWedge();
  }
  links.forEach((link, i) => {
    listen(link, 'pointerenter', () => pick(i));
    listen(link, 'pointerleave', () => pick(-1));
    listen(link, 'focus', () => pick(i));
    listen(link, 'blur', () => pick(-1));
  });
  // Test the same clipped region for direct taps and for a captured drag.
  // In a corner the hub can move inwards, so measure drift from the actual finger.
  function dragTarget(x, y) {
    if (!dragged || Math.hypot(dragged.x - x, dragged.y - y) < 18) return -1;
    return links.indexOf(document.elementFromPoint(x, y)?.closest('a.item'));
  }
  listen(
    page,
    'pointermove',
    (e) => {
      if (!menu.inert && dragged?.id === e.pointerId) pick(dragTarget(e.clientX, e.clientY));
    },
    { passive: true },
  );

  listen(
    page,
    'touchmove',
    (event) => {
      if (dragged && event.cancelable && event.touches.length === 1) event.preventDefault();
    },
    { passive: false },
  );
  function openAt(x, y, keyboard = false) {
    cancel();
    hint(false);
    placeDial(x, y);
    pick(-1);

    page.classList.add('navigating');
    header.inert = true;
    profile.inert = true;
    menu.inert = false;
    cat.setAttribute('aria-expanded', 'true');
    menu.classList.add('open');

    if (dragged) motion.pounce();
    else motion.stay();
    if (keyboard) links[0].focus({ preventScroll: true });
  }

  function dismiss(restore = false) {
    cancel();
    hint(false);
    dragged = null;
    if (menu.inert) return;
    pick(-1);
    cat.setAttribute('aria-expanded', 'false');
    if (restore) cat.focus({ preventScroll: true });
    menu.inert = true;
    menu.classList.remove('open');
    header.classList.remove('under-dial');
    header.inert = false;
    profile.removeAttribute('data-over');
    profile.inert = false;
    page.classList.remove('navigating');
    motion.resume();
  }

  function shortcut(keyboard) {
    const y = motion.position.y - page.scrollTop;
    openAt(motion.position.x, y + 154 < page.clientHeight ? y + 123 : y - 96, keyboard);
  }

  listen(page, 'pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || event.ctrlKey) return cancel();
    if (menu.contains(event.target)) return;
    const wasOpen = !menu.inert;
    if (wasOpen) dismiss();
    if (event.target.closest('a')) return;
    hint(false);
    const { clientX: x, clientY: y, pointerId: id } = event;
    gesture.press = {
      id,
      x,
      y,
      wasOpen,
      onCat:
        cat.contains(event.target) ||
        !!(
          Math.abs(motion.position.x - x) < 24 &&
          Math.abs(motion.position.y - page.scrollTop - y - 17) < 20
        ),
      touch: event.pointerType === 'touch',
    };
    page.setPointerCapture(id);
    const pad = meter.offsetWidth / 2 + 3;
    position(meter, clamp(x, pad, page.clientWidth - pad), clamp(y, pad, page.clientHeight - pad));
    windupTimer = setTimeout(motion.readyPet, 245);
    cueTimer = setTimeout(() => page.classList.add('holding'), delay);
    openTimer = setTimeout(() => {
      dragged = { id, x, y };
      openAt(x, y);
    }, delay + fill);
  });
  listen(page, 'pointermove', (event) => {
    if (gesture.press?.id !== event.pointerId) return;
    const drift = Math.hypot(event.clientX - gesture.press.x, event.clientY - gesture.press.y);
    if (drift > (gesture.press.touch ? 15 : 9)) cancel();
  });
  listen(page, 'pointerup', (event) => {
    if (dragged?.id === event.pointerId) {
      const index = dragTarget(event.clientX, event.clientY);
      dragged = null;
      pick(-1);
      if (index !== -1) links[index].click();
      return;
    }
    if (gesture.press?.id !== event.pointerId) return;
    const { onCat, wasOpen } = gesture.press;
    cancel();
    if (wasOpen) return;
    if (onCat) shortcut(false);
    else hint(true);
  });
  // A touch can synthesize a click on the new button under the lifted finger.
  // Only consume the gesture that opened it. Leave taps on the links native.
  listen(
    page,
    'touchend',
    (event) => {
      if (event.cancelable && !menu.inert && !menu.contains(event.target)) event.preventDefault();
    },
    { passive: false },
  );
  for (const name of ['pointercancel', 'lostpointercapture']) {
    listen(page, name, (event) => {
      if (gesture.press?.id === event.pointerId) cancel();
      if (dragged?.id === event.pointerId) {
        dragged = null;
        pick(-1);
      }
    });
  }
  listen(page, 'contextmenu', (event) => {
    if (gesture.press || (event.pointerType === 'touch' && !menu.contains(event.target)))
      event.preventDefault();
  });
  listen(cat, 'click', (event) => {
    // Pointer activation is handled on release. Native keyboard/AT clicks have zero detail.
    if (event.detail !== 0) return;
    if (menu.inert) shortcut(true);
    else dismiss(true);
  });
  listen(close, 'click', (event) => dismiss(event.detail === 0));
  listen(document, 'keydown', (event) => {
    if (event.key === 'Escape') {
      if (menu.inert) {
        cancel();
        motion.resume();
        return;
      }
      dismiss(menu.contains(document.activeElement));
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (menu.inert) {
      if (event.target === document.body && ['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        shortcut(true);
      }
      return;
    }
    if (event.key === 'Tab' && !menu.contains(event.target)) {
      event.preventDefault();
      (event.shiftKey ? close : links[0]).focus();
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
      return;
    event.preventDefault();
    const items = [...links, close];
    const index = items.indexOf(document.activeElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : (index + (['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1) + items.length) %
            items.length;
    items[next].focus({ preventScroll: true });
  });
  listen(menu, 'focusout', (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) dismiss();
  });
  listen(
    page,
    'scroll',
    () => {
      dismiss();
      motion.resetLook();
    },
    { passive: true },
  );
  listen(window, 'resize', () => dismiss());
  listen(window, 'blur', () => {
    cancel();
    dragged = null;
    pick(-1);
  });
  listen(window, 'pagehide', () => dismiss());
  listen(document, 'visibilitychange', () => {
    if (document.hidden) cancel();
  });

  return () => {
    controller.abort();
    clearTimeout(hintTimer);
    clearTimeout(cueTimer);
    clearTimeout(openTimer);
    clearTimeout(windupTimer);
    motion.dispose();
    header.inert = false;
    profile.inert = false;
    profile.removeAttribute('data-over');
    header.classList.remove('under-dial');
    page.classList.remove('navigating', 'holding', 'show-hint', 'no-pan');
    page.removeAttribute('data-ready');
    cat.setAttribute('aria-expanded', 'false');
    menu.classList.remove('open');
  };
}
