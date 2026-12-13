import { mountHome } from '@home/wedge.js';
import { styles, mountControls, drawTurn } from './motion.js';

const page = document.querySelector('.personal-home');
const link = page.querySelector('#series a');
const board = link.closest('section');
board.classList.add('board');
const rows = [...board.querySelectorAll('li')];
const capture = (a) => ({
  title: a.textContent,
  label: a.getAttribute('aria-label'),
  href: a.getAttribute('href'),
});
const series = [
  capture(link),
  ...rows.map((row) => {
    const time = row.querySelector('time');
    return { ...capture(row.querySelector('a')), when: time.textContent, date: time.dateTime };
  }),
];
const digest = [
  { title: 'Digest', label: 'Digest (Chinese)', href: '/zh/periodics/' },
  ...__ISSUES__,
];
const anchors = [...board.querySelectorAll('a')];
const cells = [...board.querySelectorAll('a,time')];
const params = new URLSearchParams(location.search);
const timerOnly = params.get('mode') === 'clock';
const study = params.get('study') === '1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const settings = {
  style: styles.has(params.get('style')) ? params.get('style') : 'drum',
  slow: params.get('slow') === '1',
  reduced,
};
let current = series,
  layer,
  timer,
  lastTurn = -Infinity;
let visible = false,
  touched = false,
  hovering = false;

function span(cls, text = '') {
  const el = document.createElement('span');
  el.className = cls;
  el.textContent = text;
  return el;
}

const toggle = document.createElement('button');
toggle.className = 'turn-page';
toggle.type = 'button';
toggle.innerHTML =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.2V4c0-.85.65-1.4 1.5-1.4h8c.85 0 1.5.55 1.5 1.4v2.2M2 8h12M2.5 9.8V12c0 .85.65 1.4 1.5 1.4h8c.85 0 1.5-.55 1.5-1.4V9.8"/></svg>';
board.append(toggle);

function placeSwitch() {
  const a = link.getBoundingClientRect(),
    b = board.getBoundingClientRect();
  toggle.style.left = a.right - b.left + 'px';
  toggle.style.top = a.top - b.top + a.height / 2 - 16 + 'px';
  toggle.setAttribute('aria-label', current === series ? 'Show Digest' : 'Show Series');
}

function display(next) {
  current = next;
  next.forEach(({ title, label, href, when, date }, i) => {
    const a = anchors[i];
    a.href = href;
    a.setAttribute('aria-label', label);
    if (next === digest) a.hreflang = 'zh';
    else a.removeAttribute('hreflang');
    const content = document.createDocumentFragment();
    title.split(' ').forEach((word, j) => {
      const el = span('word');
      el.setAttribute('aria-hidden', 'true');
      for (const letter of word) el.append(span('letter', letter));
      if (j) content.append(' ');
      content.append(el);
    });
    a.replaceChildren(content);
    if (i) {
      const time = rows[i - 1].querySelector('time');
      time.textContent = when;
      time.dateTime = date;
    }
  });
  placeSwitch();
}

// Capture both typeset versions at their true letter positions. A proportional
// face stays proportional even while the leaves are moving. Wraps are real too.
function readInk() {
  const paper = board.getBoundingClientRect();
  const run = [];
  for (const [column, cell] of cells.entries()) {
    const box = cell.getBoundingClientRect(),
      css = getComputedStyle(cell);
    const head = cell === link,
      date = cell.tagName === 'TIME';
    const second = rows[1].contains(cell);
    const letters = cell.querySelectorAll('.letter');
    const range = document.createRange();
    const chars = date ? Array.from(cell.textContent) : Array.from(letters, (n) => n.textContent);
    chars.forEach((ch, i) => {
      if (ch === ' ') return;
      let r;
      if (date) {
        range.setStart(cell.firstChild, i);
        range.setEnd(cell.firstChild, i + 1);
        r = range.getBoundingClientRect();
      } else r = letters[i].getBoundingClientRect();
      run.push({
        ch,
        head,
        date,
        second,
        line: column + '/' + Math.round(r.top - box.top),
        offset: date ? r.right - box.right : r.left - box.left,
        x: r.left - paper.left,
        y: (date ? box.top : r.top) - paper.top,
        w: r.width,
        h: date ? box.height : r.height,
        font: css.fontFamily,
        size: css.fontSize,
        weight: css.fontWeight,
        space: css.letterSpacing,
        numeric: css.fontVariantNumeric,
        color: css.color,
      });
    });
  }
  return run;
}

function finish(active = layer) {
  if (!active || layer !== active) return;
  active.remove();
  board.classList.remove('busy');
  layer = null;
}
function schedule(after = 15500) {
  clearTimeout(timer);
  if (!visible || document.hidden || reduced.matches || (study && lastTurn >= 0)) return;
  timer = setTimeout(() => turn('clock'), after);
}

function turn(cause) {
  const manual = cause === 'manual';
  const elapsed = performance.now() - lastTurn;
  if (layer && manual && study) finish();
  if (layer || (study && !manual && lastTurn >= 0)) return;
  if (!manual && elapsed < 4000) {
    if (cause === 'clock') schedule();
    return;
  }
  const selection = getSelection();
  if (
    !manual &&
    (!visible ||
      document.hidden ||
      reduced.matches ||
      hovering ||
      touched ||
      board.matches(':focus-within') ||
      page.matches('.holding,.navigating') ||
      (!selection?.isCollapsed && selection?.containsNode(board, true)))
  ) {
    schedule(3200);
    return;
  }
  const next = current === series ? digest : series;
  const animate = !reduced.matches && typeof Element.prototype.getAnimations === 'function';
  const from = animate ? readInk() : null;
  display(next);
  lastTurn = performance.now();
  board.dataset.trigger = cause;
  if (animate) {
    const active = (layer = span('leaves'));
    active.setAttribute('aria-hidden', 'true');
    drawTurn(active, from, readInk(), settings.style);
    board.append(active);
    board.classList.add('busy');
    const animations = active.getAnimations({ subtree: true });
    if (settings.slow) for (const animation of animations) animation.playbackRate = 0.5;
    Promise.allSettled(animations.map((anim) => anim.finished)).then(() => finish(active));
  }
  schedule();
}

const observer = new IntersectionObserver(
  (entries) => {
    visible = entries.at(-1).intersectionRatio >= 0.94;
    schedule(current === series && lastTurn < 0 ? (timerOnly ? 4350 : 6800) : 15500);
  },
  { threshold: [0, 0.94, 1] },
);
observer.observe(board);
board.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'mouse') hovering = true;
});
board.addEventListener('pointerleave', () => {
  hovering = false;
});
board.addEventListener('pointerdown', () => {
  touched = true;
});
for (const type of ['pointerup', 'pointercancel', 'blur'])
  window.addEventListener(type, () => {
    touched = false;
  });
toggle.addEventListener('pointerdown', (e) => e.stopPropagation());
toggle.addEventListener('click', () => turn('manual'));
if (study) {
  toggle.hidden = true;
  mountControls(
    board,
    params,
    settings,
    () => turn('manual'),
    () => {
      if (!layer) return turn('manual');
      for (const animation of layer.getAnimations({ subtree: true }))
        animation.updatePlaybackRate(settings.slow ? 0.5 : 1);
    },
  );
}
window.addEventListener('resize', () => {
  finish();
  placeSwitch();
});
window.addEventListener('pagehide', () => {
  clearTimeout(timer);
  finish();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) schedule();
});
document.addEventListener('visibilitychange', () => {
  finish();
  schedule(lastTurn < 0 ? 6800 : 15500);
});
reduced.addEventListener('change', () => {
  finish();
  schedule();
});
placeSwitch();
mountHome(page, {
  firstVisit: timerOnly ? null : link,
  onPaw(target) {
    if (timerOnly || target !== link) return false;
    turn('paw');
    return true;
  },
});
