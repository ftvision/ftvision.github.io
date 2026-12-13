// Only the comparison view gets a control strip. Its URL can also be opened
// without study=1 to try the same choreography in the untouched home layout.
export const styles = new Map([
  ['split', '逐字'],
  ['cascade', '连翻'],
  ['drum', '滚筒'],
  ['fold', '整行'],
  ['ripple', '波纹'],
]);

export function mountControls(board, params, settings, play, changeRate) {
  const controls = document.createElement('div');
  controls.lang = 'zh-Hans';
  controls.className = 'flap-tools';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', '试播翻牌动作');
  controls.innerHTML = `
    <div class="flap-choices"></div>
    <button class="flap-replay" type="button" title="再翻一次" aria-label="再翻一次">
      <svg aria-hidden="true" viewBox="0 0 18 18"><path d="M3 7a6.2 6.2 0 1 1 .45 5M3 2.9V7h4.1"/></svg>
    </button>
    <button class="flap-slow" type="button" title="半速播放" aria-label="半速播放">½×</button>`;
  const choices = controls.querySelector('.flap-choices');
  const slow = controls.querySelector('.flap-slow');

  function update() {
    for (const btn of choices.children)
      btn.setAttribute('aria-pressed', btn.dataset.style === settings.style);
    slow.setAttribute('aria-pressed', settings.slow);
    slow.disabled = settings.reduced.matches;
  }
  function select(style) {
    settings.style = style;
    params.set('style', style);
    params.delete('slow');
    if (settings.slow) params.set('slow', '1');
    history.replaceState(null, '', '?' + params + location.hash);
    update();
  }

  for (const [style, name] of styles) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.style = style;
    btn.textContent = name;
    btn.addEventListener('click', () => {
      select(style);
      play();
    });
    choices.append(btn);
  }
  controls.querySelector('.flap-replay').addEventListener('click', play);
  slow.addEventListener('click', () => {
    settings.slow = !settings.slow;
    select(settings.style);
    changeRate();
  });
  settings.reduced.addEventListener('change', update);
  controls.addEventListener('pointerdown', (e) => e.stopPropagation());
  update();
  board.append(controls);
}

// Widths and positions come from the real composed text on each side of
// the turn. Use distance rather than character count to keep the two faces
// in step even when a wide letter changes into two narrow ones.
function timing(item, style) {
  const { head, date, second, offset, w } = item;
  const row = head ? 0 : second ? 2 : 1;
  switch (style) {
    case 'fold':
      return [row * 184, 556];
    case 'drum':
      return [row * 112 + (date ? 136 : 0) + offset * 0.52, 530];
    case 'ripple':
      // Let the wave cross the ink at the same speed on narrow screens.
      // Skip most of the empty gutter between a title and its right-aligned date.
      return [(head ? 0 : date ? 650 : 142) + (second ? 88 : 0) + offset * 2.05, 390];
    case 'cascade': {
      const bank = Math.floor(offset / 24);
      return [row * 116 + (date ? 223 : 0) + bank * 28, 196];
    }
    default:
      return [
        (head ? 0 : date ? 472 : 168) +
          (second ? 136 : 0) +
          (date ? (offset - w) * 1.38 : offset * (head ? 4.1 : 1.38)),
        head ? 468 : 392,
      ];
  }
}

function piece(item, cls, delay, duration, text = item.ch) {
  const el = document.createElement('span');
  el.className = 'piece ' + cls;
  el.textContent = text;
  Object.assign(el.style, {
    left: item.x + 'px',
    top: item.y + 'px',
    width: item.w + 'px',
    height: item.h + 'px',
    fontFamily: item.font,
    fontWeight: item.weight,
    fontSize: item.size,
    lineHeight: item.h + 'px',
    color: item.color,
    letterSpacing: item.space,
    fontVariantNumeric: item.numeric,
  });
  el.style.setProperty('--delay', delay + 'ms');
  el.style.setProperty('--speed', duration + 'ms');
  return el;
}

// Each side of a rigid flap needs the same rectangular paper, including the
// blank space left by a shorter title. Respect wrapped lines independently.
function panels(from, to) {
  const boxes = new Map();
  for (const item of [...from, ...to]) {
    const { x, w, line } = item;
    const rect = boxes.get(line) || { left: x, right: x + w };
    rect.left = Math.min(rect.left, x);
    rect.right = Math.max(rect.right, x + w);
    boxes.set(line, rect);
  }
  const group = (run) => {
    const fields = new Map();
    for (const item of run) {
      const { left, right } = boxes.get(item.line);
      if (!fields.has(item.line))
        fields.set(item.line, { ...item, ch: '', x: left, w: right - left, letters: [] });
      fields.get(item.line).letters.push(item);
    }
    return fields.values();
  };
  return [group(from), group(to)];
}

// Short intermediate leaves suggest the rotary alphabet behind a station
// board. Keep punctuation quiet and choose alternates that fit each slot.
function intermediate({ ch, w, size, x }) {
  if (/\d/.test(ch)) return (Number(ch) + 9) % 10;
  if (!/[a-z]/i.test(ch)) return ch;
  const ratio = w / parseFloat(size);
  const strip = ratio < 0.35 ? 'il' : ratio < 0.52 ? 'rts' : ratio < 0.65 ? 'encoa' : 'HNRU';
  return strip[Math.floor(x) % strip.length];
}

function paint(fragment, run, side, style) {
  for (const item of run) {
    let [delay, duration] = timing(item, style);
    if (style === 'cascade' && side === 'after') {
      const dwell = 158 + (Math.floor(Math.abs(item.offset) / 17) % 3) * 41;
      fragment.append(piece(item, 'passing', delay + duration * 0.38, dwell, intermediate(item)));
      delay += dwell;
      duration += 46;
    }
    const face = piece(item, side, delay, duration);
    if (style === 'drum' || style === 'ripple') {
      fragment.append(face);
      continue;
    }
    if (item.letters) {
      for (const { ch, x } of item.letters) {
        const letter = document.createElement('span');
        letter.textContent = ch;
        letter.style.left = x - item.x + 'px';
        face.append(letter);
      }
    }
    const back = face.cloneNode(true);
    face.classList.add('top');
    back.classList.add('bottom');
    fragment.append(face, back);
  }
}

export function drawTurn(layer, from, to, style) {
  layer.classList.add(style);
  if (style === 'fold') [from, to] = panels(from, to);
  paint(layer, from, 'before', style);
  paint(layer, to, 'after', style);
}
