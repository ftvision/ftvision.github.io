type Origin = { x: number; y: number };
type Press = Origin & { id: number; target: HTMLElement; active: boolean; moved: boolean };
type Controls = {
  root: HTMLElement;
  menu: HTMLElement;
  more: HTMLButtonElement;
  signal: AbortSignal;
  open: (index: boolean, at: Origin) => void;
  close: () => void;
};

// Only the ellipsis and empty desktop margins accept a hold. Selecting text,
// following a link, and scrolling on a touch screen keep native behavior.
export function bindHold({ root, menu, more, signal, open, close }: Controls) {
  const ring = root.querySelector<SVGElement>('.holdmark')!;
  const depth = menu.querySelector<HTMLElement>('#depth');
  let press: Press | undefined;
  let timer: number;
  let preview: number;
  let suppress = false;

  function start() {
    if (!press) return;
    ring.style.display = 'none';
    root.classList.add('holding');
    press.active = true;
    press.target.setPointerCapture(press.id);
    open(false, press);
    menu.classList.add('dragging');
  }
  function finish() {
    const p = press;
    press = undefined;
    clearTimeout(timer);
    clearTimeout(preview);
    ring.style.display = 'none';
    root.classList.remove('holding');
    menu.classList.remove('dragging');
    menu.querySelector('.aim')?.classList.remove('aim');
    if (p?.target.hasPointerCapture(p.id)) p.target.releasePointerCapture(p.id);
    return p;
  }
  function cancel() {
    if (press && finish()?.active) close();
  }
  function pick(event: PointerEvent) {
    const rows = (depth ?? menu).querySelectorAll<HTMLElement>(
      depth ? '.mode' : '.bottom a, .bottom button'
    );
    const { clientX: x, clientY: y } = event;
    return Array.from(rows).find((el) => {
      const r = el.getBoundingClientRect();
      return y >= r.top && y < r.bottom && x >= r.left && x <= r.right;
    });
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      suppress = false;
      if (!menu.hidden) return;
      const trigger = more.contains(e.target as Node);
      const x = e.clientX,
        y = e.clientY;
      if (!trigger) {
        if (
          e.pointerType !== 'mouse' ||
          e.target !== root ||
          !getSelection()?.isCollapsed ||
          root.querySelector('#tray:not([hidden])')
        )
          return;
        const r = root.querySelector('article')!.getBoundingClientRect();
        if ((x > r.left - 40 && x < r.right + 6) || x >= document.documentElement.clientWidth - 4)
          return;
      }
      press = { x, y, id: e.pointerId, target: trigger ? more : root, active: false, moved: false };
      timer = window.setTimeout(start, 300);
      preview = window.setTimeout(() => {
        if (!press || press.active || root.classList.contains('still')) return;
        Object.assign(ring.style, { display: 'block', left: x + 'px', top: y + 'px' });
        ring.firstElementChild!.animate(
          [
            { strokeDasharray: '1', strokeDashoffset: 1 },
            { strokeDasharray: '1', strokeDashoffset: 0 },
          ],
          { duration: 185 }
        );
      }, 115);
    },
    { signal }
  );
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!press || press.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) {
        if (press.target !== more && !press.active) return cancel();
        press.moved = true;
        if (!press.active) start();
      }
      if (press.active && press.moved) {
        menu.querySelector('.aim')?.classList.remove('aim');
        pick(e)?.classList.add('aim');
      }
    },
    { signal }
  );
  document.addEventListener(
    'pointerup',
    (e) => {
      if (!press || press.id !== e.pointerId) return;
      const p = finish();
      if (!p?.active) return;
      suppress = true;
      if (!p.moved) return;
      const target = pick(e);
      if (target) target.click();
      else close();
    },
    { signal }
  );
  document.addEventListener('pointercancel', cancel, { signal });
  more.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  signal.addEventListener('abort', cancel);
  return { cancel, suppressClick: () => suppress };
}
