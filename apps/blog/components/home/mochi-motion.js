import { clamp, onArc } from './geometry';
import { SIZE, U } from './mochi-art';

// Coordinates in this module are relative to the paper, including its scroll offset.
// The menu and the pointer supply viewport coordinates.
export function startMotion({
  page,
  header,
  cat,
  menu,
  profile,
  gesture,
  listen,
  signal,
  art,
  firstVisit,
  onPaw,
}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { ramp, smooth: ease, mix: lerp } = art;
  const arc = (t) => Math.sin(Math.PI * clamp(t, 0, 1)),
    len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const period = page.querySelector('.period');
  let epoch = 0,
    animId = 0,
    settleAnimation,
    wordTimer,
    currentWord,
    idleTimer;
  let spots = [],
    inks = [],
    lastTouch = 0,
    lastWord,
    lastLink,
    visits = 0,
    stride = 0;
  let approachEpoch;
  let here,
    model,
    openingBase,
    leaping = false,
    hunting = false,
    flight,
    anchor,
    mouse,
    lookX = 0,
    lookY = 0;
  let nextBlink = 0,
    pendingOpening = false;
  const random = (a, b) => a + (b - a) * Math.random();

  const syncPan = () => page.classList.toggle('no-pan', page.scrollHeight <= page.clientHeight + 1);
  const pos = (x, y, d) => ({ x, y, d, s: SIZE });
  const mixPoint = (a, b, t) => pos(lerp(a.x, b.x, t), lerp(a.y, b.y, t), b.d);
  const paperBox = (node) => {
    const { left, top, right, bottom, width, height } = node.getBoundingClientRect();
    return {
      left,
      right,
      top: top + page.scrollTop,
      bottom: bottom + page.scrollTop,
      width,
      height,
    };
  };
  function stopFrame() {
    ++epoch;
    clearTimeout(idleTimer);
    cancelAnimationFrame(animId);
    if (settleAnimation) settleAnimation(false);
    settleAnimation = null;
    return epoch;
  }
  function animate(token, action, ms, frame) {
    if (token !== epoch) return Promise.resolve(false);
    cat.dataset.action = action;
    return new Promise((done) => {
      settleAnimation = done;
      const start = performance.now();
      let painted = -100;
      const next = (now) => {
        if (token !== epoch) {
          done(false);
          return;
        }
        const t = clamp((now - start) / ms, 0, 1);
        if (now - painted >= (action === 'nap' ? 62 : 12) || t === 1) {
          frame(t, now);
          painted = now;
        }
        if (t === 1) {
          settleAnimation = null;
          done(true);
        } else animId = requestAnimationFrame(next);
      };
      animId = requestAnimationFrame(next);
    });
  }

  function relative(m, ref = (m.bx + m.hx) * 0.5) {
    for (const k of ['hx', 'bx', 'sx', 'nearX', 'farX', 'hoof1']) m[k] -= ref;
    return m;
  }
  const pose = (t) => relative(art.state(t));
  const stand = {
    ...pose(3.34),
    tilt: 3,
    hy: -148,
    top: -191,
    low: -40,
    yawn: 0.51,
    pout: 0,
    gx: 0.51,
    gy: 0.35,
  };
  const loaf = pose(art.duration);
  const sleep = pose(0);
  const low = { ...pose(5.72), hy: -87, round: 0.91, tilt: 4 };
  function blend(a, b, q) {
    const m = {};
    for (const k in b) {
      if (k === 'tail') m[k] = b[k].map((n, i) => lerp(a[k][i], n, q));
      else m[k] = lerp(a[k] ?? b[k], b[k], q);
    }
    return m;
  }
  function showDot(x, y, home = false, front = false) {
    period.classList.toggle('home', home);
    period.style.zIndex = front ? '1' : 'auto';
    period.style.transform =
      'translate3d(' + (x - 1.5) + 'px,' + (y - page.scrollTop - 1.5) + 'px,0)';
  }
  function parkDot() {
    flight = null;
    if (anchor) showDot(anchor.x, anchor.y, true);
  }
  // One paper-space trajectory, sampled on the cat's own animation clock.
  // The dot lands a little ahead of the paw, skips once and waits there.
  function toss(from, to, ms) {
    flight = { from, to, ms, returning: to === anchor, start: performance.now() };
  }
  function followDot(pt, m) {
    const { from, to, start, ms, returning } = flight;
    const t = clamp((performance.now() - start) / ms, 0, 1);
    const q = Math.min(t / 0.8, 1);
    const lift = Math.min(62, len(from, to) * 0.23, from.y - page.scrollTop - 4);
    const x = lerp(from.x, to.x, t + 0.13 * arc(t));
    const y = lerp(from.y, to.y, q * q) - lift * 4 * q * (1 - q) - 5 * arc((t - 0.8) / 0.2);
    if (t === 1 && returning) parkDot();
    else showDot(x, y, false, true);
    const dx = (x - pt.x) * pt.d - m.hx * U;
    const dy = y - pt.y - m.hy * U;
    const distance = Math.max(10, Math.hypot(dx, dy));
    const attention = ramp(t, 0, 0.26) * (returning ? 1 - ramp(t, 0.55, 1) : 1);
    return {
      ...m,
      gx: lerp(m.gx, dx / distance, attention),
      gy: lerp(m.gy, dy / distance, attention),
      tilt: m.tilt + (dy / distance) * 5 * attention,
    };
  }
  function alignDot() {
    const rect = paperBox(about);
    anchor = { x: rect.right + 1.65, y: rect.bottom - rect.height * 0.29 };
    if (!hunting && !flight) parkDot();
  }
  function moveLayer() {
    const y = here.y - page.scrollTop;
    cat.style.transform = 'translate3d(' + (here.x - 34) + 'px,' + (y - 46) + 'px,0)';
    const overlap = (l, r, h) =>
      inks.some((z) => z.right > l && z.left < r && z.bottom > here.y - h && z.top < here.y);
    cat.toggleAttribute('data-pass', overlap(here.x - 34, here.x + 34, 46));
    cat.toggleAttribute('data-space', here.x > 146 && !overlap(here.x - 145, here.x - 34, 38));
  }
  function draw(pt, m) {
    if (epoch === approachEpoch) {
      // Keep the plume curled below the line above. The tip trails the hips.
      const swing = Math.sin((pt.x - openingBase.x) / 21);
      const hook = [
        -60,
        -5,
        -132,
        -48,
        -126,
        -98,
        -120,
        -156,
        -60 + 12 * swing,
        -158,
        -47 + 20 * swing,
        -112,
      ];
      m = { ...m, hy: Math.max(-136, m.hy), tail: hook.map((v, i) => lerp(v, m.tail[i], m.loaf)) };
    }
    if (flight) m = followDot(pt, m);
    here = pt;
    model = m;
    moveLayer();
    art.paint(m, pt.d);
  }
  function resetLook() {
    if (flight) pauseHere();
    if (!hunting) parkDot();
    if (here) moveLayer();
  }
  function interrupt() {
    const token = stopFrame();
    hunting = leaping = false;
    parkDot();
    return token;
  }
  function stay() {
    interrupt();
    cat.dataset.action = 'watch';
    followMenu();
  }
  // Let Mochi follow the selection with the eyes and a small head tilt.
  // Interrupt only the gaze tween, never the flight or landing.
  function followMenu() {
    if (reduced.matches || document.hidden || menu.inert || leaping || !gesture.origin) return;
    const pt = gesture.centers[gesture.targetWedge] || gesture.origin;
    const settled = model.loaf > 0.5 || model.run < 0.1;
    const base = settled ? loaf : stand;
    const dx = (pt.x - here.x) * here.d - base.hx * U;
    const dy = pt.y + page.scrollTop - here.y - base.hy * U;
    const distance = Math.max(37, Math.hypot(dx, dy));
    const x = dx / distance,
      y = dy / distance;
    const looking = {
      ...base,
      gx: x * 1.14,
      gy: y * 0.89,
      yawn: (settled ? 0.05 : 0.3) + 0.32 * x,
      tilt: y * 7 + x * 3,
      hy: base.hy + y * 4,
    };
    shift(stopFrame(), 'watch', looking, 245);
  }
  async function shift(token, name, dest, ms) {
    const from = model;
    return animate(token, name, ms, (t) => draw(here, blend(from, dest, ease(t))));
  }
  function geometry() {
    syncPan();
    alignDot();
    openingBase = startPoint();
    inks = [
      ...page.querySelectorAll(
        'h1 span,header a,.profile .word,.profile .unit,.profile .detail,.profile .years',
      ),
    ]
      .filter((el) => !el.closest('[hidden]'))
      .map((el) => ({ el, ...paperBox(el) }));
    spots = [...profile.querySelectorAll('a')].flatMap((link) => {
      if (link.closest('[hidden]')) return [];
      const words = Array.from(link.querySelectorAll('.word'));
      return words.map((word) => ({ link, word, ...paperBox(word) }));
    });
  }
  function clearSpace(pt, lie = false, dir = pt.d) {
    const { x, y } = pt;
    const l = x - (dir > 0 ? 44 : 36) * SIZE,
      r = x + (dir > 0 ? 36 : 44) * SIZE;
    const h = (lie ? 45 : 54) * SIZE;
    return !inks.some(
      (z) => z.right > l && z.left < r && z.bottom - 2 > y - h && z.top + 2 < y + 1,
    );
  }
  function freeNear(pt, radius = 220, nap = true) {
    const low = page.scrollTop + 55,
      high = page.scrollTop + page.clientHeight - 6;
    const w = page.clientWidth;
    for (let r = 0; r <= radius; r += 8) {
      const angle = random(0, Math.PI * 2);
      for (let j = 0; j < (r ? 28 : 1); j++) {
        const a = angle + (j * Math.PI * 2) / 28;
        const x = clamp(pt.x + r * Math.sin(a), 51, w - 51);
        const y = clamp(pt.y + r * Math.cos(a), low, high);
        const b = pos(x, y, Math.abs(x - pt.x) > 24 ? Math.sign(x - pt.x) : pt.d);
        if (clearSpace(b, nap)) return b;
      }
    }
    return null;
  }
  // Lift a word only at the paw that just made contact. None of these
  // transforms change text layout, create a synthetic click or take focus.
  function ripple(el, dx = 0) {
    if (!el || reduced.matches) return;
    el.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + dx + 'px,-1.9px) rotate(-1.4deg)', offset: 0.34 },
        { transform: 'translateY(.48px)', offset: 0.74 },
        { transform: 'none' },
      ],
      { duration: 465, easing: 'ease-out' },
    );
  }
  function brush(pt, step) {
    const now = performance.now();
    if (step < 0.35 || now - lastTouch < 235) return;
    const px = pt.x + pt.d * 14 * SIZE,
      py = pt.y;
    const hit = inks.find(
      (b) => px >= b.left && px <= b.right && py >= b.top - 1 && py <= b.bottom - 1,
    );
    if (!hit || lastWord === hit.el) return;
    lastWord = hit.el;
    lastTouch = now;
    const chars = hit.el.querySelectorAll('.letter');
    if (chars.length) {
      const i = Math.round(((px - hit.left) / hit.width) * (chars.length - 1));
      ripple(chars[i], pt.d * 0.6);
      if (chars[i + pt.d]) ripple(chars[i + pt.d], pt.d * 0.3);
    } else ripple(hit.el, pt.d * 0.5);
  }
  function bat(link, word, index) {
    clearTimeout(wordTimer);
    currentWord?.classList.remove('batted');
    currentWord = link;
    link.style.setProperty(
      '--paw',
      ((word.left + word.width * 0.56 - paperBox(link).left) / link.offsetWidth) * 100 + '%',
    );
    link.classList.add('batted');
    const letters = word.el.querySelectorAll('.letter');
    letters.forEach((letter, i) => {
      const order = Math.abs(index - i),
        amplitude = -2.78 * Math.exp(-order / 5);
      letter.animate(
        [
          { transform: 'none' },
          { transform: 'translateY(' + amplitude + 'px) rotate(-2.8deg)', offset: 0.32 },
          { transform: 'translateY(.55px)', offset: 0.71 },
          { transform: 'none' },
        ],
        { duration: 412, delay: order * 23, easing: 'ease-in-out' },
      );
    });
    wordTimer = setTimeout(() => link.classList.remove('batted'), 1030);
  }
  const about = profile.querySelector('#about a');
  const article = profile.querySelector('[aria-labelledby=latest] li a');

  function chooseLink() {
    const from = here,
      w = page.clientWidth;
    const options = [];
    const intended = visits === 0 ? article : visits === 1 ? about : null;
    for (const word of spots) {
      if (word.top < page.scrollTop + 56 || word.bottom > page.scrollTop + page.clientHeight - 4)
        continue;
      const n = word.word.childElementCount,
        idx = Math.floor(n / 2);
      const tx = word.left + (word.width * (idx + 0.5)) / n;
      for (const d of [-1, 1]) {
        const pt = pos(tx - d * 26 * SIZE, word.top - 1.8, d);
        if (pt.x < 51 || pt.x > w - 51) continue;
        const dist = len(from, pt);
        const cost =
          (word.link === intended ? -1e4 : 0) +
          (word.link === lastLink ? 1e3 : 0) +
          (clearSpace(pt) ? 0 : clearSpace(pt, true) ? 36 : 150) +
          (d === Math.sign(pt.x - from.x) ? 0 : 23) +
          Math.abs(dist - 178) * 0.21 +
          random(0, 65);
        options.push({ pt, cost, index: idx, word: { ...word, el: word.word }, link: word.link });
      }
    }
    return options.sort((a, b) => a.cost - b.cost)[0];
  }
  function chooseBlank() {
    const candidates = [];
    const band = paperBox(profile);
    for (let i = 0; i < 25; i++) {
      const x = random(
        Math.max(46, band.left - 120),
        Math.min(page.clientWidth - 46, band.right + 120),
      );
      const y = page.scrollTop + random(55, page.clientHeight - 36);
      const q = freeNear(pos(x, y, x > here.x ? 1 : -1), 80, false);
      if (!q) continue;
      const distance = len(here, q);
      if (distance > 72) candidates.push({ q, score: Math.abs(distance - 215) + random(0, 118) });
    }
    return candidates.sort((a, b) => a.score - b.score)[0]?.q;
  }

  function startPoint() {
    const r = paperBox(header);
    return pos(r.right - 54, r.bottom - 1, -1);
  }
  async function hunt() {
    if (document.hidden) pendingOpening = true;
    if (reduced.matches || document.hidden || !menu.inert || gesture.press) return;
    pendingOpening = false;
    const token = interrupt();
    geometry();
    hunting = true;
    const last = about.querySelector('.word:last-child .letter:last-child');
    // Play the original wake, stalk and pounce even when Series is visible.
    // As she lifts her paw the same dot can escape down the page.
    const release = 8.87;
    let lifted = false;
    let caught;
    if (
      !(await animate(token, 'hunt', release * 820, (u) => {
        const base = openingBase;
        const t = u * release,
          m = art.state(t),
          ref = (m.bx + m.hx) * 0.5;
        const x = base.x + base.d * (ref - 306 - 44 * ramp(t, 6.22, 6.74)) * U;
        draw(pos(x, base.y, base.d), relative(m, ref));
        // The real About period leaves its baseline and drops onto the paper.
        if (t < 0.78) parkDot();
        else {
          const [dx, dy] = art.dot(t);
          const toPaper = ramp(t, 0.78, 1.68);
          const px = base.x + base.d * (dx - 306) * U;
          const py = base.y + dy * U;
          const h = Math.min(63, Math.abs(base.y - anchor.y) * 0.45 + 17);
          const lift = h * arc(toPaper);
          caught = { x: lerp(anchor.x, px, toPaper), y: lerp(anchor.y, py, toPaper) - lift };
          showDot(caught.x, caught.y, false, t > 8.25);
        }
        if (!lifted && t > 0.74) {
          ripple(last, 1);
          lifted = true;
        }
      }))
    )
      return;
    hunting = false;
    const firstWord = firstVisit?.querySelector('.word');
    if (
      firstWord &&
      !firstWord.closest('[hidden]') &&
      paperBox(firstWord).top > page.scrollTop + 54 &&
      paperBox(firstVisit.closest('section')).bottom <= page.scrollTop + page.clientHeight
    ) {
      return visitFirst(token, firstWord, caught);
    }
    // On short screens keep the chase in view, without scrolling the reader.
    toss(caught, anchor, 720);
    if (!(await shift(token, 'settle', loaf, 880))) return;
    ripple(last, -0.6);
    if (await watch(token, 2900, 'loaf')) explore();
  }
  function aim(m, pt, now, strength = 1) {
    const press = gesture.press;
    const focus = press || mouse;
    const a = focus ? focus.x - pt.x - m.hx * U * pt.d : 0,
      b = focus ? focus.y + page.scrollTop - pt.y - m.hy * U : 0;
    const r = Math.max(65, Math.hypot(a, b));
    const interest = press ? 1 : mouse ? 1 - ramp(now - mouse.time, 1600, 3300) : 0;
    lookX += 0.16 * (((interest * a) / r) * pt.d - lookX);
    lookY += 0.16 * ((interest * b) / r - lookY);
    m.gx = lerp(m.gx, lookX * 1.17, strength * Math.min(1, Math.hypot(lookX, lookY) * 2));
    m.gy += strength * 0.78 * lookY;
    m.tilt += strength * (lookY * 3.8 + lookX * 2.5);
    m.yawn += strength * 0.18 * lookX;
    return m;
  }
  function watch(token, ms, name = 'watch') {
    const sleeping = name === 'nap';
    const start = model;
    nextBlink = performance.now() + random(840, 2350);
    const tailTime = random(0.13, 0.61);
    return animate(token, name, ms, (q, now) => {
      const m = { ...start, tail: [...start.tail] },
        breath = Math.sin((q * ms) / 810);
      const flick = arc(((q - tailTime) * ms) / 510);
      m.top += 3.5 * breath;
      m.hy += breath * 1.6;
      m.er += 0.13 * flick;
      for (let i = 0; i < 6; i++) {
        const f = (i / 5) ** 2;
        m.tail[i * 2] += f * (breath * 8 + flick * 11);
        m.tail[i * 2 + 1] -= f * (breath * 3 + flick * 24);
      }
      if (now > nextBlink + 220) nextBlink = now + random(1900, 4200);
      const blink = arc((now - nextBlink) / 210) ** 2;
      const peek =
        sleeping &&
        mouse &&
        now - mouse.time < 940 &&
        Math.hypot(mouse.x - here.x, mouse.y + page.scrollTop - here.y) < 99;
      m.openL = start.openL * (1 - blink);
      m.openR = (peek ? 0.72 : start.openR) * (1 - blink);
      draw(here, aim(m, here, now, sleeping ? 0.4 : 1));
    });
  }
  // Turn through a front-facing, weight-bearing pose. Keep the spot over
  // the same eye as the shoulders and hindquarters change sides.
  async function turnToward(token, d, ms = 500, action = 'turn') {
    if (here.d === d) return true;
    const init = here;
    const middle = {
      ...stand,
      bx: 0,
      sx: 0,
      hx: 0,
      hy: -153,
      top: -166,
      tilt: 0,
      nearX: -34,
      farX: 34,
      hoof1: -25,
      yawn: 0,
      gx: 0,
      gy: 0.1,
      tail: [33, -36, 50, -78, 50, -125, 50, -188, 50, -225, 50, -224],
    };
    return animate(token, action, ms, (t) => {
      const flip = t >= 0.5;
      const m = blend(stand, middle, ease(1 - Math.abs(2 * t - 1)));
      m.hy += 6 * arc(t);
      m.tilt += 4 * Math.sin(2 * Math.PI * t);
      m.openL = m.openR = 1 - 0.92 * arc((t - 0.33) / 0.34);
      draw({ ...init, d: flip ? d : init.d }, m);
    });
  }
  function stepPose(pt, active, slope) {
    // Independently timed fore and hind swing, driven by ground distance.
    // On the support part of each cycle the foot moves back by the travel.
    const phase = stride / 24,
      stepUnits = (24 * SIZE) / U;
    function foot(offset) {
      const u = (phase + offset) % 1,
        swing = Math.max(0, (u - 0.58) / 0.42);
      const dx = (u < 0.58 ? 0.29 - u : (ease(swing) - 0.5) * 0.58) * stepUnits;
      return [dx, arc(swing)];
    }
    const [a, al] = foot(0),
      [b, bl] = foot(0.5),
      [c, cl] = foot(0.66),
      [d, dl] = foot(0.16);
    const bob = Math.sin(4 * Math.PI * phase + 0.83),
      sway = Math.sin(2 * Math.PI * phase);
    const m = {
      ...stand,
      hx: 87,
      hy: -132 + bob * 3.3,
      tilt: 4 + 7 * slope + 1.5 * sway,
      yawn: 0.77,
      bx: -77,
      top: -178 + bob * 4,
      low: -44,
      sy: -95 - bob * 4,
      sx: 16,
      nearX: 19 + a,
      nearY: -1 - al * 18,
      farX: 62 + b,
      farY: -4 - bl * 14,
      hoof1: -91 + c,
      hoof2: -cl * 16,
      backX: -49 + d,
      backY: -5 - dl * 14,
      tail: [
        -48,
        -32,
        -93,
        -83,
        -95,
        -147,
        -96,
        -194,
        -84 + 10 * sway,
        -210,
        -52 + 14 * sway,
        -192 + bob * 8,
      ],
    };
    const live = blend(stand, m, active);
    live.backX = lerp(stand.hoof1 + 35, m.backX, active);
    live.backY = lerp(-5, m.backY, active);
    draw(pt, aim(live, pt, performance.now(), 0.33));
    brush(pt, active);
  }
  // On a narrow sheet a steep line through several lines of type is not
  // a walking path. Rock back on the hocks and hop to the next ledge.
  async function hop(token, b, dir) {
    const a = here,
      distance = len(a, b),
      dy = b.y - a.y;
    const load = { ...pose(6.17), tilt: dy > 0 ? 6 : -9, gy: dy > 0 ? 0.9 : -0.6 };
    if (!(await shift(token, 'gather', load, 384))) return false;
    const height = Math.min(
      87,
      20 + distance * 0.23,
      Math.max(0, Math.min(a.y, b.y) - page.scrollTop - 48 + Math.abs(dy) * 0.22),
    );
    if (
      !(await animate(token, 'hop', clamp(280 + distance * 1.05, 346, 735), (q) => {
        const p = mixPoint(a, { ...b, d: dir }, q * 0.66 + ease(q) * 0.34);
        p.y = Math.max(page.scrollTop + 46, p.y - height * 4 * q * (1 - q));
        const m = pose(6.19 + q * 0.58);
        m.tilt += arc(q) * clamp(dy / 9, -21, 18);
        m.gy += arc(q) * Math.sign(dy) * 0.63;
        const bend = arc(q) * clamp((dy - 4 * height * (1 - 2 * q)) / 8, -19, 21);
        // Pitch the airborne torso. Both front pads and the tail base move
        // with their girdle while the head looks ahead to the landing.
        m.hy += bend;
        m.sy += bend;
        m.nearY += bend * 1.3;
        m.farY += bend * 1.3;
        m.top -= bend;
        m.hoof2 -= bend;
        draw(p, m);
      }))
    )
      return false;
    if (!(await animate(token, 'land', 238, (t) => draw(here, pose(6.77 + 0.35 * t)))))
      return false;
    return shift(token, 'rise', stand, 408);
  }
  // Evaluate alternate curves against the real, wrapped words before walking.
  // Parameterize the chosen curve by distance to keep all four legs in phase.
  async function travel(token, b, pace = 83) {
    const start = here;
    const dx = b.x - start.x,
      dy = b.y - start.y;
    const dist = len(start, b);
    if (dist < 4) return true;
    const dir = Math.abs(dx) > 14 ? Math.sign(dx) : start.d;
    if (!(await turnToward(token, dir))) return false;
    const a = here;
    const w = page.clientWidth;
    const low = Math.min(a.y, b.y, page.scrollTop + 55),
      high = Math.max(a.y, b.y, page.scrollTop + page.clientHeight - 4);
    const choices = dist < 80 ? [0] : [0, -26, 26, -55, 55, -94, 94, -158, 158, -225, 225];
    let best;
    for (const curve of choices) {
      const points = [{ ...a, at: 0 }];
      let length = 0,
        penalty = 0;
      for (let k = 1; k <= 36; k++) {
        const u = k / 36;
        const bow = 4 * u * (1 - u) * curve;
        const p = pos(
          clamp(lerp(a.x, b.x, u) - (dy / dist) * bow, 51, w - 51),
          clamp(lerp(a.y, b.y, u) + (dx / dist) * bow, low, high),
          dir,
        );
        length += len(points[k - 1], p);
        points.push({ ...p, at: length });
        if (!clearSpace(p)) penalty += clearSpace(p, true) ? 5 : 13;
      }
      const score = length + penalty + Math.abs(curve) * 0.21;
      if (!best || score < best.score) best = { points, length, score };
    }
    const { points, length } = best;
    const crossesType = points.slice(3, -3).filter((p) => !clearSpace(p, true)).length >= 7;
    if (dist > 71 && (Math.abs(dy) > Math.abs(dx) * 1.26 || crossesType)) return hop(token, b, dir);
    const old = stride;
    let seg = 1;
    return animate(token, 'walk', Math.max(410, (1000 * length) / (pace * SIZE)), (t) => {
      const travel = length * (t - (0.65 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI));
      while (seg < 36 && points[seg].at < travel) seg++;
      const part = points[seg],
        prev = points[seg - 1];
      const pt = mixPoint(
        prev,
        part,
        clamp((travel - prev.at) / Math.max(0.001, part.at - prev.at), 0, 1),
      );
      stride = old + travel / SIZE;
      const active = ease(clamp(Math.min(travel, length - travel) / (12 * SIZE), 0, 1));
      stepPose(pt, active, dy / dist);
    });
  }

  async function touchWord(token, target) {
    const { pt, word, link, index } = target;
    if (!(await turnToward(token, pt.d, 415))) return false;
    const nose = { ...low, hy: -99, tilt: 13, nearX: 32, farX: 84, gy: 1.12, gx: 0.55 };
    if (!(await shift(token, 'sniff', nose, 470))) return false;
    const direct = link === firstVisit || link.matches('.reading-drum h2 a');
    const taps = !direct && Math.random() > 0.54 ? 2 : 1;
    for (let i = 0; i < taps; i++) {
      let touched = false;
      if (
        !(await animate(token, 'paw', 650, (t) => {
          const r = arc(t) ** 1.5,
            m = { ...nose };
          m.nearX += r * 117;
          m.nearY += r * (direct ? 59 : 39) - arc(t * 2) * 47;
          m.hy += (direct ? -8 : 5) * r;
          m.tilt += 3 * r;
          m.top -= 9 * r;
          if (t > (direct ? 0.485 : 0.45) && !touched) {
            touched = true;
            if (flight && !flight.returning) toss(flight.to, anchor, 660);
            if (!onPaw?.(link)) bat(link, word, index);
          }
          draw(here, m);
        }))
      )
        return false;
    }
    return shift(token, 'rise', stand, 490);
  }
  function aboveLetter(word, index) {
    const letter = paperBox(word.children[index]);
    return { x: letter.left + letter.width / 2, y: letter.top + 1 };
  }
  async function visitFirst(token, anchorWord, caught) {
    const word = { ...paperBox(anchorWord), el: anchorWord };
    const index = Math.floor(anchorWord.childElementCount / 2);
    const mark = aboveLetter(anchorWord, index);
    const pt = pos(clamp(mark.x + 26 * SIZE, 51, page.clientWidth - 51), word.top - 1.8, -1);
    // Break a long descent at the white space just above Latest writing.
    // Both hops start at the previous landing, never at a new spawn point.
    const ledge = pos(
      lerp(here.x, pt.x, 0.52),
      paperBox(profile.querySelector('#latest')).top - 2,
      -1,
    );
    if (len(here, pt) > 280 && clearSpace(ledge, true)) {
      const stop = { x: ledge.x - 24, y: ledge.y - 1 };
      toss(caught, stop, 900);
      if (!(await shift(token, 'track', stand, 250))) return;
      if (!(await travel(token, ledge, 132))) return;
      caught = stop;
    }
    if (anchorWord.closest('[hidden]')) return pauseHere();
    approachEpoch = token;
    toss(caught, mark, 880);
    if (!(await shift(token, 'track', stand, 240))) return;
    if (!(await travel(token, pt, 132))) return;
    if (!(await touchWord(token, { pt, word, link: firstVisit, index }))) return;
    lastLink = firstVisit;
    if (!(await shift(token, 'settle', loaf, 760))) return;
    approachEpoch = undefined;
    if (await watch(token, 4600, 'loaf')) explore();
  }

  async function idle(token, nap = true) {
    if (token !== epoch || document.hidden || !menu.inert || reduced.matches) return;
    if (!clearSpace(here, nap)) {
      const settle = freeNear(here, 224, nap);
      if (settle && len(here, settle) > 5) {
        if (!(await shift(token, 'rise', stand, 270))) return;
        if (!(await travel(token, settle, 75))) return;
      }
    }
    const asleep = nap && Math.random() < 0.4;
    const dest = asleep
      ? { ...loaf, hy: -106, round: 0.94, openL: 0, openR: 0, er: 0.38, el: 0.29 }
      : nap
        ? loaf
        : stand;
    if (!(await shift(token, nap ? 'settle' : 'rise', dest, nap ? 770 : 330))) return;
    if (
      !(await watch(
        token,
        nap ? random(5800, 9800) : random(3300, 5650),
        asleep ? 'nap' : nap ? 'loaf' : 'watch',
      ))
    )
      return;
    if (token === epoch) explore();
  }
  async function explore() {
    if (reduced.matches || document.hidden) return;
    if (!menu.inert) return;

    if (gesture.press || cat.matches(':hover,:focus-visible')) {
      idleTimer = setTimeout(() => explore(), 1100);
      return;
    }
    geometry();
    const token = interrupt();
    const target = visits < 2 || Math.random() < 0.42 ? chooseLink() : null;
    // One last invitation from About, then leave her free to wander.
    if (visits === 0 && article && target?.link === article && anchor.y > page.scrollTop + 8) {
      toss(anchor, aboveLetter(target.word.el, target.index), 1050);
    }
    if (!(await shift(token, 'rise', stand, 640))) return;
    if (target) {
      ++visits;
      lastLink = target.link;
      if (!(await travel(token, target.pt, random(76, 94)))) return;
      if (!(await touchWord(token, target))) return;
      if (!(await watch(token, random(460, 960)))) return;
      if (visits > 1 && Math.random() < 0.35) {
        const next = chooseBlank();
        if (next && !(await travel(token, next, 80))) return;
      }
    } else {
      const next = chooseBlank();
      if (next && !(await travel(token, next, random(68, 89)))) return;
    }
    await idle(token, visits === 1 || Math.random() < 0.67);
  }
  async function readyPet() {
    const press = gesture.press;
    if (reduced.matches || document.hidden || !press) return;
    const token = interrupt();
    const d = press.x > here.x ? 1 : -1;
    if (here.d !== d && Math.abs(press.x - here.x) > 36) {
      if (!(await shift(token, 'ready', stand, 99))) return;
      if (!(await turnToward(token, d, 160, 'ready'))) return;
    }
    if (gesture.press !== press) return;
    const dest = {
      ...pose(6.19),
      gx: 0.75,
      gy: clamp((press.y + page.scrollTop - here.y) / 188, -1, 1),
    };
    await shift(token, 'ready', dest, 156);
  }

  function whereToLand(start) {
    const w = page.clientWidth,
      h = page.clientHeight;
    const spots = [];
    for (const bias of [0, 28, -28, 58, -58, 85, -85, 117, -117, 146, -146, 180]) {
      for (const r of [60, 83, 110, 139, 165]) {
        const off = onArc(gesture.origin.turn + 180 + bias, r);
        const x = gesture.origin.x + off.x,
          y = gesture.origin.y + off.y + 16;
        if (x < 51 || x > w - 51 || y < 54 || y > h - 7) continue;
        if (
          [...gesture.centers, gesture.origin].some(
            (c, i) =>
              Math.hypot(
                Math.max(0, Math.abs(c.x - x) - 40),
                Math.max(0, Math.abs(c.y - y + 20) - 20),
              ) < (i === 3 ? 16 : 33),
          )
        )
          continue;
        const pt = pos(x, y + page.scrollTop, x < gesture.origin.x ? 1 : -1);
        const same = Math.sign(pt.x - start.x) === pt.d;
        spots.push({
          pt,
          cost:
            r + 0.17 * Math.abs(Math.abs(bias) - 58) + (same ? 0 : 49) + (clearSpace(pt) ? 0 : 95),
        });
      }
    }
    return spots.sort((a, b) => a.cost - b.cost)[0]?.pt;
  }

  async function pounce() {
    if (document.hidden || reduced.matches || !gesture.origin) return;
    geometry();
    const token = interrupt(),
      end = whereToLand(here);
    if (!end) {
      stay();
      return;
    }
    leaping = true;
    const start = here,
      dist = len(start, end);
    const dir = dist < 30 ? start.d : end.x < start.x ? -1 : 1;
    if (here.d !== dir) {
      if (!(await shift(token, 'gather', stand, 78))) return;
      if (!(await turnToward(token, dir, 158))) return;
      if (!(await shift(token, 'gather', pose(6.19), 102))) return;
    }
    const dy = end.y - start.y;
    const rise = Math.min(
      98,
      dist * 0.18 + 6,
      Math.max(0, Math.min(start.y, end.y) - page.scrollTop - 48 + Math.abs(dy) * 0.28),
    );
    if (
      !(await animate(token, 'pounce', clamp(238 + dist * 0.47, 297, 695), (q) => {
        const at = lerp(q, ease(q), 0.48);
        const pt = mixPoint(start, { ...end, d: dir }, at);
        pt.y = Math.max(page.scrollTop + 48, pt.y - rise * arc(q));
        const m = pose(6.19 + 0.58 * q);
        m.tilt += arc(q) * clamp(dy / 11, -20, 21);
        draw(pt, m);
      }))
    )
      return;
    if (!(await animate(token, 'land', 307, (t) => draw(here, pose(6.77 + 0.41 * t))))) return;
    if (!(await shift(token, 'rise', stand, 295))) return;
    if (!(await turnToward(token, end.d, 350))) return;
    leaping = false;
    if (menu.inert) {
      idle(token, true);
      return;
    }
    cat.dataset.action = 'watch';
    followMenu();
  }
  function pauseHere() {
    const token = interrupt();
    if (reduced.matches || document.hidden) return;
    if (menu.inert) idle(token, true);
  }
  function handleLayout() {
    geometry();
    // While the opening plays, its origin follows the right end of the rule.
    // After that, preserve the cat's place unless a line of text moved there.
    if (!here || hunting) return;
    if (reduced.matches) {
      draw(openingBase, loaf);
      return;
    }
    const visible = pos(
      clamp(here.x, 52, page.clientWidth - 52),
      clamp(here.y, page.scrollTop + 53, page.scrollTop + page.clientHeight - 5),
      here.d,
    );
    interrupt();
    draw(freeNear(visible, 120, false) ?? visible, model);
    if (!document.hidden && menu.inert) pauseHere();
  }
  function updateCatMotion() {
    if (document.hidden || reduced.matches) {
      interrupt();
      cat.dataset.action = 'loaf';
      draw(reduced.matches ? openingBase : here, loaf);
      for (const anim of profile.getAnimations({ subtree: true }))
        if (anim.effect?.target?.matches('.letter,.unit,.years')) anim.cancel();
    } else if (pendingOpening && menu.inert) hunt();
    else if (!menu.inert) stay();
    else pauseHere();
  }
  const dims = new ResizeObserver(geometry);
  dims.observe(profile);
  dims.observe(page);
  document.fonts?.ready.then(() => {
    if (!signal.aborted) geometry();
  });
  listen(window, 'resize', handleLayout);
  listen(reduced, 'change', updateCatMotion);
  listen(document, 'visibilitychange', updateCatMotion);
  listen(window, 'pagehide', stopFrame);
  listen(window, 'pageshow', (e) => {
    if (e.persisted) handleLayout();
  });
  listen(
    page,
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || e.buttons || reduced.matches) return;
      mouse = { x: e.clientX, y: e.clientY, time: performance.now() };
    },
    { passive: true },
  );
  listen(page, 'pointerleave', () => {
    mouse = null;
  });
  geometry();
  draw(openingBase, reduced.matches ? loaf : sleep);
  if (reduced.matches) cat.dataset.action = 'loaf';
  else hunt();

  return {
    get position() {
      return here;
    },
    aimAtWedge() {
      if (!menu.inert && !leaping && cat.dataset.action === 'watch') followMenu();
    },
    readyPet,
    pounce,
    stay,
    resetLook,
    resume() {
      if (!leaping) pauseHere();
    },
    dispose() {
      stopFrame();
      dims.disconnect();
      clearTimeout(wordTimer);
      currentWord?.classList.remove('batted');
      for (const anim of profile.getAnimations({ subtree: true })) anim.cancel();
    },
  };
}
