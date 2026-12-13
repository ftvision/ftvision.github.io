// Both lists are real, server-rendered links. Rotate the typeset letters in
// place so line breaks, hit targets and the cat stay on the same paper.
export function mountReadingDrum(page, listen, signal) {
  const drum = page.querySelector('.reading-drum');
  if (!drum || typeof IntersectionObserver === 'undefined') return;

  const [series, digest] = drum.querySelectorAll('section');
  const toggle = drum.querySelector('button');
  const showDigest = toggle.getAttribute('aria-label');
  const showSeries = toggle.dataset.showSeries;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = series;
  let visible = false;
  let timer;
  let lastTurn = -Infinity;
  const rotation = 15500;

  function positionToggle() {
    const box = drum.getBoundingClientRect();
    const label = active.querySelector('h2 a').getBoundingClientRect();
    toggle.style.left = label.right - box.left + 'px';
    toggle.style.top = label.top + label.height / 2 - box.top + 'px';
  }

  // Measure after wrapping. Each line starts together at its own left edge.
  function roll() {
    const delays = [];
    for (const face of [series, digest]) {
      for (const [row, link] of face.querySelectorAll('a').entries()) {
        const left = link.getBoundingClientRect().left;
        for (const letter of link.querySelectorAll('.letter')) {
          const x = letter.getBoundingClientRect().left - left;
          delays.push([letter, row * 112 + x * 0.52]);
        }
        const date = link.nextElementSibling;
        if (date) delays.push([date, row * 112 + 136]);
      }
    }
    for (const [el, delay] of delays) el.style.setProperty('--roll-delay', delay + 'ms');
    drum.classList.add('rolling');
    const turns = drum
      .getAnimations({ subtree: true })
      .filter((a) => a.animationName?.startsWith('home-roll-'));
    Promise.allSettled(turns.map((a) => a.finished)).then(() => drum.classList.remove('rolling'));
  }

  function schedule(ms = rotation) {
    clearTimeout(timer);
    if (visible && !document.hidden && !reduced.matches) timer = setTimeout(() => turn(false), ms);
  }

  function turn(manual) {
    if (drum.classList.contains('rolling')) return;
    if (!manual) {
      if (!visible || document.hidden || reduced.matches) return;
      if (performance.now() - lastTurn < 4000) return;
      const selection = window.getSelection();
      if (
        drum.matches(':focus-within, :active') ||
        (matchMedia('(hover: hover)').matches && drum.matches(':hover')) ||
        page.matches('.holding,.navigating') ||
        (!selection?.isCollapsed && selection?.containsNode(drum, true))
      ) {
        schedule(3200);
        return;
      }
    }

    lastTurn = performance.now();
    // Keep the retiring face out of keyboard navigation while its ink is visible.
    active.inert = true;
    active.hidden = true;
    active = active === series ? digest : series;
    active.hidden = false;
    active.inert = false;
    toggle.setAttribute('aria-label', active === series ? showDigest : showSeries);
    positionToggle();
    if (!reduced.matches && drum.getAnimations) roll();
    schedule();
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.94;
      // Give the opening chase the first turn. The normal interval doubles
      // as a fallback when a reader interrupts Mochi or scrolls past her.
      schedule();
    },
    { threshold: [0, 0.94, 1] },
  );
  observer.observe(drum);
  toggle.hidden = false;
  positionToggle();
  listen(toggle, 'pointerdown', (e) => e.stopPropagation());
  listen(toggle, 'click', () => turn(true));
  listen(window, 'resize', positionToggle);
  listen(window, 'pagehide', () => clearTimeout(timer));
  listen(window, 'pageshow', (e) => {
    if (e.persisted) schedule();
  });
  listen(document, 'visibilitychange', () => schedule());
  listen(reduced, 'change', () => schedule());
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timer);
      observer.disconnect();
      drum.classList.remove('rolling');
      toggle.hidden = true;
      series.hidden = false;
      series.inert = false;
      digest.inert = false;
      digest.hidden = true;
      toggle.setAttribute('aria-label', showDigest);
    },
    { once: true },
  );

  const firstVisit = series.querySelector('h2 a');
  return {
    firstVisit,
    onPaw(link) {
      if (!link.matches('.reading-drum h2 a')) return false;
      if (active.contains(link)) turn(false);
      return true;
    },
  };
}
