// All poses share a ground plane. Only the canvas pixel density varies.
export const SIZE = 0.92;
export const U = SIZE / 6;

export function createMochi(ctx, icon) {
  const canvas = ctx.canvas;
  const px = window.devicePixelRatio >= 1.75 ? 3 : 1.5;
  canvas.width = 168 * px;
  canvas.height = 100 * px;
  let coat = 1;
  // Original contour animation. The ground is y=0. All poses share the same camera.
  // The jaw stays independent of the rib cage, even in the deepest crouch.
  const ink = '#362321',
    chocolate = '#5c3c32',
    cream = '#fffaf3',
    warm = '#f9efe5',
    butter = '#ecb476',
    biscuit = '#f2c38a',
    apricot = '#ffbeab',
    black = '#282024',
    sky = '#4580ad';
  const PI = Math.PI,
    rad = PI / 180;
  const sat = (x) => Math.min(1, Math.max(0, x)),
    smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x)),
    mix = (a, b, x) => a + (b - a) * x;

  function ramp(t, a, b) {
    return smooth((t - a) / (b - a));
  }
  function pulse(t, a, b, c) {
    return ramp(t, a, b) * (1 - ramp(t, b, c));
  }
  // Nonuniform Hermite with bounded velocity at extrema. A hold either side of
  // a contact sets its tangent to zero so planted toes and the nose don't slip.
  function spline(keys, t) {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1][0] < t) i++;
    const a = keys[i],
      b = keys[i + 1],
      prev = keys[i - 1] || a,
      next = keys[i + 2] || b;
    const dt = b[0] - a[0],
      q = sat((t - a[0]) / dt);
    function tangent(x, y, z, n) {
      const l = y[n] - x[n],
        r = z[n] - y[n];
      if (l * r <= 0) return 0;
      const v = l / (y[0] - x[0]),
        w = r / (z[0] - y[0]);
      return (2 * v * w) / (v + w);
    }
    return a.slice(1).map((v, j) => {
      const k = j + 1;
      return (
        mix(v, b[k], smooth(q)) +
        dt * q * (1 - q) * ((1 - q) * tangent(prev, a, b, k) - q * tangent(a, b, next, k))
      );
    });
  }
  let c,
    stroke = 1;
  function path(s, color = cream, w = 3.35, edge = ink) {
    const p = typeof s === 'string' ? new Path2D(s) : s;
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    if (w) {
      c.strokeStyle = edge;
      c.lineWidth = w * stroke;
      c.stroke(p);
    }
    return p;
  }
  function line(s, w = 3.35, color = ink) {
    return path(s, null, w, color);
  }
  function mark(s, color = ink) {
    return path(s, color, 0);
  }
  function oval(x, y, a, b, fill = cream, w = 0, turn = 0, edge = ink) {
    const p = new Path2D();
    p.ellipse(x, y, Math.max(0.01, a), Math.max(0.01, b), turn, 0, 2 * PI);
    return path(p, fill, w, edge);
  }
  function move(x, y, r = 0, sx = 1, sy = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(r * rad);
    c.scale(sx, sy);
  }
  function finish() {
    c.restore();
  }
  function eye(x, y, side, m) {
    const { yawn, gx, gy, pupil, scowl, openL, openR } = m;
    const opening = side < 0 ? openL : openR;
    const width = 33.7 * (1 - side * yawn * 0.22);
    move(x, y, side * 12.8, width / 34, 1);
    if (opening < 0.07) {
      const eyelid =
        side < 0 ? 'M-41 -11Q-1 18 40 -4Q5 26 -41 -11' : 'M-33 -5Q9 13 34 -13Q16 20 -33 -5';
      mark(eyelid);
      finish();
      return;
    }
    // The eye is clipped by the actual lid, so the pupil can glance under it.
    const lid = -37 + 38 * (1 - opening),
      low = 37 * opening;
    const slope = -side * 33 * scowl * Math.min(1, opening * 1.25);

    const p = new Path2D();
    p.moveTo(-33, 0);
    p.bezierCurveTo(-33, lid * 1.31 - slope, 31, lid * 1.34 + slope, 33, 0);
    p.bezierCurveTo(36, low * 1.34, -33, low * 1.36, -33, 0);
    p.closePath();
    c.save();
    c.clip(p);
    path(p, '#fffdfa', 0);
    const cx = (side < 0 ? 6 : -6) + gx * (14.4 - 2 * side),
      cy = 1 + gy * 14;
    const pr = 21.9 * pupil;
    oval(cx, cy, pr, pr * 1.15, sky);
    oval(cx + 0.8 * gx, cy - 4.7, pr * 0.985, pr * 1.01, black);
    oval(cx + pr * 0.52, cy - pr * 0.62, 3.15, 3.55, '#fffefd');
    c.restore();
    line(p, 2.85);

    finish();
  }
  function ear(side, q) {
    // The inner hinge rolls outward before the tip folds.
    const innerX = side < 0 ? -24 : 25,
      outerX = side < 0 ? -91 : 83;
    const x = side * mix(67, 136, q),
      y = mix(-145, 14, q);
    const ax = outerX + side * (16 - q * 5),
      ay = -78 + q * 48;
    const earShape = new Path2D();
    earShape.moveTo(innerX, -58);
    earShape.bezierCurveTo(innerX + side * 5, -83 + q * 18, x - side * 9, y - 5, x, y + 4);
    earShape.bezierCurveTo(
      x + side * (12 + q * 2),
      y + 13 - q * 4,
      ax + side * 5,
      ay + q * 62,
      outerX,
      -20 + q * 54,
    );
    earShape.lineTo(innerX, -58);
    earShape.closePath();
    path(earShape, side === coat ? biscuit : cream, 3.35);
    c.save();
    c.clip(earShape);
    const edge = new Path2D();
    edge.moveTo(x, y + 4);
    edge.quadraticCurveTo(
      x + side * (8 - q * 36),
      y + 23 - q * 24,
      side * (55 + q * 24),
      -46 + q * 72,
    );
    edge.lineTo(side * 154, 55);
    edge.lineTo(side * 150, -163);
    edge.closePath();
    mark(edge, apricot);
    line(edge, 1.7);
    c.restore();
  }
  function face(m) {
    const { hx, hy, tilt, round, yawn, el, er, gy } = m;
    move(hx, hy, tilt, 1 + 0.23 * (1 - round), round);
    const outline =
      'M-107 10 C-90 -41 -42 -74 4 -74 C53 -74 94 -44 109 6 C127 69 64 74 10 74 C-47 74 -127 72 -107 10Z';
    ear(1, er);
    ear(-1, el);
    const p = mark(outline, cream);
    c.save();
    c.clip(p);
    move(18 * yawn, 0, (-4 + 4 * yawn) * coat, coat, 1);
    mark('M-19 -95 C-18 -69 9 -42 39 -29 Q61 -16 82 -19 C99 -22 108 -6 130 -4 L100 -84Z', biscuit);
    mark('M34 -62 Q50 -62 68 -34 Q44 -47 34 -62 M24 -53 Q40 -53 59 -30 Q33 -43 24 -53', ink);
    finish();
    c.restore();
    const border = new Path2D(outline);
    c.save();
    c.beginPath();
    c.rect(-160, -39, 73, 59);
    c.rect(86, -47, 59, 63);
    c.rect(-63, -90, 131, 37);
    c.clip();
    line(border, 3.3);
    c.restore();
    // Follow the same contour as the face fill so the cheek stays unbroken.
    const jaw = new Path2D();
    jaw.moveTo(-107, 10);
    jaw.quadraticCurveTo(-104, -2, -97, -13);
    jaw.moveTo(97, -19);
    jaw.quadraticCurveTo(105, -7, 109, 6);
    jaw.bezierCurveTo(127, 69, 64, 74, 10, 74);
    jaw.bezierCurveTo(-47, 74, -127, 72, -107, 10);
    path(jaw, cream, 3.3);
    const base = yawn * 49,
      offset = 37.3 - yawn * 3;
    eye(base - offset, 6, -1, m);
    eye(base + offset, 6.8, 1, m);
    move(base + 4 * yawn, 36 - 2 * yawn);
    mark('M-8 0 Q-7 -5 0 -5.3 Q8 -5.3 8.5 -1.2 Q7 3 0 4.8 Q-7 3.6 -8 0', '#ef8d78');
    line('M0 5 L-1 15.4', 2.35);
    if (m.pout > 0.1) {
      oval(0, 18.3, 3.5 * m.pout, 4.5 * m.pout, ink);
    }
    finish();
    // Paired whiskers fan with the angle of the head.
    for (const s of [-1, 1]) {
      const x = (s < 0 ? -68 : 71) + yawn * 36;
      move(x, 26 + gy * 2, 6 * gy, s * (1 - s * 0.17 * yawn), 1);
      mark('M0 0 Q28 -18 66 -7 Q33 -14 0 0 M4 11Q41 4 64 29Q39 8 4 11');
      finish();
    }
    finish();
  }
  function plume(cx, cy, q, loaf = 0) {
    // A cubic centre line with a variable width brush. Rings are measured down
    // the length of the brush; their spacing is independent of the tail's bend.
    const pts = [[cx, cy]];
    for (let i = 0; i < 12; i += 2) pts.push([cx + q[i], cy + q[i + 1]]);
    const ring = [0, 0.17, 0.28, 0.42, 0.55, 0.67, 0.79, 1];
    const dark = chocolate,
      light = '#f7c997';
    const samples = [];
    for (let j = 0; j < 2; j++) {
      const [a, b, d, e] = pts.slice(j * 3, j * 3 + 4);
      for (let i = +(j > 0); i <= 50; i++) {
        const t = i / 50,
          s = 1 - t;
        const point = [0, 1].map(
          (k) => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * d[k] + t ** 3 * e[k],
        );
        const prev = samples[samples.length - 1];
        point.push(prev ? prev[2] + Math.hypot(point[0] - prev[0], point[1] - prev[1]) : 0);
        samples.push(point);
      }
    }
    const total = samples[100][2];
    const section = (k, outline) => {
      const [x, y, d] = samples[k],
        u = d / total;
      const a = samples[Math.max(k - 1, 0)],
        b = samples[Math.min(k + 1, 100)];
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const w = 20 + 13 * smooth(u) + 3 * Math.sin(PI * u) + outline;
      return {
        x,
        y,
        u,
        angle,
        w,
        l: [x - w * Math.sin(angle), y + w * Math.cos(angle)],
        r: [x + w * Math.sin(angle), y - w * Math.cos(angle)],
      };
    };
    // Overlap successive disks at the turns. The two outline passes keep even
    // the tight hook rounded instead of letting the interior of a bend fold.
    for (const outline of [3.15 * stroke, 0]) {
      c.fillStyle = outline ? ink : dark;
      const brush = new Path2D();
      for (let i = 0; i <= 100; i++) {
        const { x, y, w } = section(i, outline);
        brush.moveTo(x + w, y);
        brush.arc(x, y, w, 0, 2 * PI);
      }
      c.fill(brush);
      if (outline) continue;
      c.save();
      c.clip(brush);
      const curl = loaf * ramp(q[5], -54, -20) * ramp(q[11], -66, -14);
      if (curl < 1)
        for (const index of [1, 3, 5]) {
          const i = samples.findIndex((p) => p[2] / total >= ring[index]);
          const j = samples.findIndex((p) => p[2] / total >= ring[index + 1]);
          const band = new Path2D();
          const start = section(i, 1),
            end = section(j, 1);
          band.moveTo(...start.l);
          for (let k = i + 1; k <= j; k++) band.lineTo(...section(k, 1).l);
          band.quadraticCurveTo(
            end.x - 13 * Math.cos(end.angle),
            end.y - 13 * Math.sin(end.angle),
            ...end.r,
          );
          for (let k = j - 1; k >= i; k--) band.lineTo(...section(k, 1).r);
          band.quadraticCurveTo(
            start.x - 13 * Math.cos(start.angle),
            start.y - 13 * Math.sin(start.angle),
            ...start.l,
          );
          mark(band, light);
        }
      if (curl > 0) {
        // In the tight coil the inside of each stripe turns through itself.
        // Join the two halves into a single ribbon clipped to the silhouette.
        move(cx + q[4], cy + q[5]);
        c.globalAlpha *= curl;
        c.fillStyle = dark;
        c.fillRect(-100, -160, 340, 320);
        const flick = (q[10] - 8) * 0.52;
        mark('M-38 -72 C33 -43 30 7 -15 68 L-57 55 C-13 6 -8 -33 -67 -47Z', light);
        const arc = new Path2D();
        arc.moveTo(19, -84);
        arc.bezierCurveTo(71, -30, 10 + flick, 3, 46 + flick, 90);
        arc.lineTo(81 + flick, 90);
        arc.bezierCurveTo(42 + flick, 3, 102, -30, 54, -84);
        arc.closePath();
        mark(arc, light);
        finish();
      }
      c.restore();
      if (curl < 1) {
        const endpt = section(100, 0);
        oval(endpt.x, endpt.y, endpt.w + 0.14, endpt.w + 0.14, dark);
      }
    }
  }
  function paw(x, y, s = 1, tone = cream) {
    move(x, y, 0, s, s);
    path('M-28 -4 C-24 -24 9 -31 24 -12 Q35 -1 18 0 C5 2 -31 2 -28 -4Z', tone, 3.1);
    mark('M17 .5 Q19 -3 13 -12 Q22 -8 20 0 M6 1Q10 -3 6 -9 Q14 -4 10 1');
    finish();
  }
  function arm(x, y, X, Y, tone) {
    // A continuous outline around elbow, wrist and planted pad.
    const p = new Path2D();
    p.moveTo(x - 33, y);
    p.bezierCurveTo(x - 40, Y - 34, X - 32, Y - 36, X - 23, Y - 6);
    p.quadraticCurveTo(X - 20, Y + 3, X + 10, Y);
    p.bezierCurveTo(X + 38, Y + 1, X + 25, Y - 19, X + 9, Y - 20);
    p.quadraticCurveTo(x + 21, Y - 52, x + 26, y - 9);
    path(p, tone, 3.15);
    move(X, Y);
    mark('M16 .5 Q19 -5 13 -11 Q22 -7 19 0 M9 1Q12 -3 7 -10 Q15 -5 12 1');
    finish();
  }
  // Each planted foot rolls onto its wrist. Keep the contact patch on the
  // ground while the elbow opens out and the paw curls toward the midline.
  function tuckArm(m, near) {
    const { hx, sx, sy, loaf } = m;
    const q = near ? ramp(loaf, 0.08, 1) : ramp(loaf, 0, 0.86);
    const x = sx + (near ? -6 : 19) - hx,
      y = sy + (near ? 6 : 0);
    const X = (near ? m.nearX : m.farX) - hx,
      Y = near ? m.nearY : m.farY;
    const start = [
      x - 33,
      y,
      x - 40,
      Y - 34,
      X - 32,
      Y - 36,
      X - 23,
      Y - 6,
      X - 20,
      Y + 3,
      X + 10,
      Y,
      X + 38,
      Y + 1,
      X + 25,
      Y - 19,
      X + 9,
      Y - 20,
      x + 21,
      Y - 52,
      x + 26,
      y - 9,
    ];
    const end = near
      ? [
          -86, -94, -97, -54, -91, -15, -67, -6, -52, 0, -25, -1, 6, -1, -9, -32, -34, -28, -46,
          -59, -43, -80,
        ]
      : [
          29, -80, 34, -52, 35, -40, 22, -30, -18, -29, 13, -5, 47, -4, 68, -8, 73, -36, 78, -57,
          74, -90,
        ];
    const pts = start.map((a, i) => mix(a, end[i], q));
    move(hx, 0);
    const p = new Path2D();
    p.moveTo(...pts.slice(0, 2));
    p.bezierCurveTo(...pts.slice(2, 8));
    if (near) p.quadraticCurveTo(...pts.slice(8, 12));
    else
      p.bezierCurveTo(
        mix(X - 21, end[8], q),
        mix(Y, end[9], q),
        mix(X - 10, -21, q),
        mix(Y + 2, -5, q),
        ...pts.slice(10, 12),
      );
    p.bezierCurveTo(...pts.slice(12, 18));
    p.quadraticCurveTo(...pts.slice(18, 22));
    path(p, near ? cream : warm, 3.15);
    if (near) {
      move(mix(X, -37, q), mix(Y, -1, q));
      mark('M16 .5 Q19 -5 13 -11 Q22 -7 19 0 M9 1Q12 -3 7 -10 Q15 -5 12 1');
      finish();
      move(pts[16], pts[17]);
      c.globalAlpha *= q;
      mark('M1 -1Q-8 -2 -14 7Q-6 2 1 2');
      finish();
    } else {
      move(mix(X, -7, q), mix(Y, -5, q));
      mark('M16 .5 Q19 -5 13 -11 Q22 -7 19 0 M9 1Q12 -3 7 -10 Q15 -5 12 1');
      finish();
      move(pts[6], pts[7]);
      c.globalAlpha *= q;
      mark('M-1 -1Q11 -3 16 6Q10 1 -1 2');
      finish();
    }
    finish();
  }
  function cat(m) {
    const {
      hx,
      hy,
      bx,
      top,
      low,
      sx,
      sy,
      width,
      nearX,
      nearY,
      farX,
      farY,
      run,
      hide,
      tail,
      hoof1,
      hoof2,
      ang,
      loaf,
      air,
    } = m;
    const rump = bx - width * 0.95;
    const length = sx - bx;
    const tall = low - top,
      mid = top + tall * 0.54;
    const tailX = bx - width * 0.64,
      tailY = top + tall * 0.58;
    plume(tailX, tailY, tail, loaf);
    const extended = smooth(air * 1.32);
    const x = hoof1,
      y = hoof2,
      A = extended * ramp(bx - hoof1, 52, 102);
    const u = 1 - hide;
    if (run > 0.14 || loaf > 0) {
      // Rear foot on the far side seen just behind the belly.
      const fx = m.backX ?? x + mix(35, 12, A),
        fy = m.backY ?? y + mix(-5, -30, A) - 20 * loaf;
      const p = new Path2D();
      p.moveTo(bx - 22, mid);
      p.lineTo(bx + 29, mid);
      p.quadraticCurveTo(bx + 30 - 120 * A, fy - 26, fx + 10, fy - 21 + 20 * A);
      p.bezierCurveTo(
        fx + 30 - 31 * A,
        fy - 16 + 20 * A,
        fx + 33 - 64 * A,
        fy - 2 + 10 * A,
        fx + 16 - 50 * A,
        fy - 1 - 7 * A,
      );
      p.quadraticCurveTo(fx - 27 - 10 * A, fy + 6 - A * 27, fx - 24 + 20 * A, fy - 17 - 13 * A);
      p.quadraticCurveTo(fx - 18 + 22 * A, fy - 39, bx - 22, mid);
      path(p, warm, 2.9);
    }
    if (loaf > 0) tuckArm(m, false);
    else if (u > 0.1 && (sy < farY - 17 || farX > hx + 52)) {
      if (farY < -18 || air > 0.28) {
        const k = farY;
        const p = new Path2D();
        p.moveTo(sx + 15, sy - 30);
        p.lineTo(farX - 7, k - 34);
        p.bezierCurveTo(farX + 31, k - 36, farX + 33, k, farX + 11, k);
        p.lineTo(sx + 4, k - 5);
        path(p, warm, 3.2);
      } else arm(sx + 19, sy, farX, farY, warm);
    }
    const back = new Path2D();
    back.moveTo(rump, mid);
    back.bezierCurveTo(rump + 0.15 * width, top + tall * 0.15, bx - width * 0.49, top, bx + 4, top);
    back.bezierCurveTo(bx + length * 0.56 + 14, top, sx + 9, sy - 65, sx + 39, sy - 47);
    // Keep the breast tuft in the actual silhouette. It opens from one
    // point as the shoulders drop, then comes to rest between the wrists.
    const tuck = ramp(loaf, 0.2, 1);
    const tx = mix(sx + 20, hx - 5, tuck),
      ty = mix(low - 2, -26, tuck);
    back.bezierCurveTo(
      sx + 82 + 25 * tuck,
      sy - 30,
      mix(sx + 84, hx + 21, tuck),
      mix(low - 3, -47, tuck),
      tx,
      ty,
    );
    if (tuck > 0) {
      back.lineTo(tx + tuck, ty - 7 * tuck);
      back.quadraticCurveTo(tx - 7 * tuck, ty + 1 * tuck, tx - 21 * tuck, ty + 8 * tuck);
    }
    back.bezierCurveTo(sx - 22, low + 3, bx + 47, low - 8 * run, bx + 0.45 * width, low);
    back.bezierCurveTo(
      bx - 44 + run * 25,
      low + 5,
      rump - 11 + run * 38 + 16 * loaf,
      low - 6,
      rump,
      mid,
    );
    const shape = path(back, cream, 3.4);
    c.save();
    c.clip(shape);
    oval(bx + 6, top + 19, 31, 14.8, butter, 0, -0.34 + loaf * -0.55);
    c.restore();
    if (run > 0.15 || loaf > 0) {
      const leg = new Path2D();
      const exitX = mix(x - 22, x - 24, A) + 13 * loaf,
        exitY = y - 18 + 14 * loaf;
      leg.moveTo(rump, mid);
      leg.bezierCurveTo(
        rump - 5 - 14 * A,
        mid + 27,
        mix(x - 26, x + 25, A) - 14 * loaf,
        y - 51 + 20 * A + 39 * loaf,
        exitX,
        exitY,
      );
      leg.bezierCurveTo(
        x - 29 - A * 9 + 28 * loaf,
        y + 5 - 5 * A - 7 * loaf,
        x + 1,
        y + 3 - 4 * loaf,
        x + 18,
        y - 1,
      );
      leg.bezierCurveTo(
        x + 33 + 14 * A,
        y - 2,
        x + 19 + 39 * A + 8 * loaf,
        y - 19 + 11 * loaf,
        x + 6 + 62 * A + 22 * loaf,
        y - 20 - A * 6,
      );
      leg.bezierCurveTo(
        x + 4 + 86 * A + 27 * loaf,
        y - 35,
        bx + 12 - 18 * loaf,
        low + 8 - 68 * loaf,
        bx + 1 - 46 * loaf,
        mid + 9 + 2 * loaf,
      );
      path(leg, cream, 3.22);
      // Keep the hock and hip a single outer contour.
      const fix = new Path2D();
      fix.moveTo(rump + 2, mid);
      fix.lineTo(bx + 1, mid + 7 - 16 * loaf);
      fix.lineTo(bx - 14, mid - 16);
      fix.lineTo(rump + 5, mid - 11);
      mark(fix, cream);
      move(x - 4 * A, y - 1.6 * A, 0, 1 - 2 * A, 1);
      c.globalAlpha *= 1 - loaf;
      mark('M17 0 Q20 -4 14 -11 Q23 -6 20 -1 M9 1 Q12 -3 7 -8 Q16 -4 12 0');
      finish();
    }
    const hold = (ang > 9 || air > 0.22) && nearY < -8;
    const seated = run < 0.17 || (Math.abs(m.tilt) < 8 && hy > -82);
    if (loaf > 0) tuckArm(m, true);
    else if (u > 0.1 && !hold && !seated) arm(sx - 6, sy + 6, nearX, nearY, cream);
    face(m);
    if (u > 0.1 && !loaf) {
      if (seated) paw(farX, farY, 0.98, cream);
      if (hold) {
        const h = nearY - 17 + air * 10;
        const root = sx - 8;
        const l = nearX - root;
        const p = new Path2D();
        const start = Math.min(h - 12, sy + 20);
        p.moveTo(root - 39, start);
        p.bezierCurveTo(root - 44, h + 28, nearX - l * 0.4, h + 5, nearX - 18, h + 14);
        p.bezierCurveTo(nearX + 17, h + 26, nearX + 46, h - 1, nearX + 8, h - 21);
        p.quadraticCurveTo(nearX - 13, h - 36, root - 2, Math.min(h - 23, start - 8));
        if (air > 0.35) p.lineTo(root - 26, start - 5);
        path(p, cream, 3.2);
        line(
          'M' +
            (nearX + 8) +
            ' ' +
            (h + 14) +
            ' q7 -1 5 -13 M' +
            (nearX - 2) +
            ' ' +
            (h + 16) +
            ' q6 -1 5 -9',
          1.7,
        );
      } else if (seated) paw(nearX, nearY, 1.04, cream);
    }
  }

  const duration = 11.4;
  const poses = [
    // t    head x,y, tilt,h    hip, top, hem, chest x,y, width     lifted paw x,y, twist / support paw x,y    back foot x,y  legs flight tuck
    [0, 377, -67, -1, 0.92, 235, -148, -5, 310, -64, 83, 330, -1, 0, 448, -1, 211, 0, 0, 0, 0],
    [1.64, 377, -67, -1, 0.92, 235, -148, -5, 310, -64, 83, 330, -1, 0, 448, -1, 211, 0, 0, 0, 0],
    [2.23, 377, -69, -1, 0.94, 235, -148, -5, 310, -64, 83, 330, -1, 0, 448, -1, 211, 0, 0, 0, 0],
    [2.48, 377, -69, -1, 0.94, 235, -148, -5, 310, -64, 83, 330, -1, 0, 448, -1, 211, 0, 0, 0, 0],
    [2.58, 371, -58, -3, 0.79, 235, -134, -5, 310, -61, 83, 330, -1, 0, 448, -1, 211, 0, 0, 0, 0],
    [
      2.85, 386, -186, 23, 1.04, 253, -213, -36, 318, -111, 78, 330, -1, 0, 400, -2, 235, 0, 1, 0,
      0,
    ],
    [3.03, 394, -159, 29, 1, 253, -191, -29, 317, -106, 78, 330, -1, 0, 400, -1, 235, 0, 1, 0, 0],
    [3.34, 391, -167, 21, 1, 253, -193, -32, 317, -108, 78, 330, -1, 0, 400, -1, 235, 0, 1, 0, 0],
    [3.72, 401, -157, 24, 1, 253, -193, -32, 323, -104, 78, 330, -1, 0, 400, -1, 235, 0, 1, 0, 0],
    [
      4.12, 438, -114, 9, 0.99, 275, -181, -33, 352, -83, 79, 374, -38, 30, 400, -1, 235, 0, 1, 0,
      0,
    ],
    [
      4.46, 463, -102, 4, 0.99, 293, -181, -34, 378, -76, 80, 400, -26, 28, 400, -1, 267, -24, 1, 0,
      0,
    ],
    [4.74, 467, -104, 3, 1, 304, -178, -32, 385, -79, 80, 405, -31, 31, 400, -1, 280, 0, 1, 0, 0],
    [5.02, 459, -89, 1, 0.97, 307, -183, -35, 388, -77, 80, 406, -1, 0, 535, -1, 280, 0, 1, 0, 0],
    [5.44, 481, -68, -2, 0.92, 341, -204, -34, 417, -66, 85, 421, -1, 0, 550, -1, 295, 0, 1, 0, 0],
    [5.71, 474, -76, 1, 0.98, 331, -191, -40, 417, -68, 85, 421, -1, 0, 550, -1, 295, 0, 1, 0, 0],
    [5.96, 478, -68, 0, 0.92, 343, -205, -37, 417, -64, 85, 421, -1, 0, 550, -1, 295, 0, 1, 0, 0],
    [6.19, 457, -63, -4, 0.84, 327, -186, -30, 398, -61, 86, 421, -1, 0, 550, -1, 295, 0, 1, 0, 0],
    [
      6.32, 526, -122, -5, 0.96, 357, -171, -42, 445, -93, 89, 534, -51, 25, 582, -68, 294, 0, 1,
      0.33, 0,
    ],
    [
      6.52, 676, -174, 0, 0.94, 492, -199, -94, 589, -141, 92, 766, -107, 21, 802, -94, 339, -76, 1,
      1, 0,
    ],
    [
      6.68, 769, -123, 13, 0.92, 607, -210, -70, 688, -114, 85, 765, -31, 12, 835, -34, 503, -62, 1,
      0.67, 0,
    ],
    [
      6.77, 794, -55, 0, 0.74, 650, -194, -38, 722, -68, 84, 765, -1, 0, 827, -1, 580, -29, 1, 0.31,
      0,
    ],
    [6.87, 790, -46, -2, 0.63, 671, -232, -32, 724, -53, 86, 765, -1, 0, 827, -1, 625, 0, 1, 0, 0],
    [7.07, 788, -63, 2, 0.84, 674, -202, -29, 724, -68, 85, 765, -1, 0, 827, -1, 625, 0, 1, 0, 0],
    [7.28, 789, -54, 0, 0.75, 674, -201, -26, 724, -63, 85, 765, -1, 0, 827, -1, 625, 0, 1, 0, 0],
    [7.92, 789, -57, 0, 0.77, 674, -198, -26, 724, -63, 85, 765, -1, 0, 827, -1, 625, 0, 1, 0, 0],
    [8.19, 791, -81, 9, 0.92, 671, -189, -34, 722, -76, 85, 763, -1, 0, 827, -1, 625, 0, 1, 0, 0],
    [8.65, 807, -129, 31, 1, 664, -206, -46, 714, -113, 84, 742, -49, 41, 836, -1, 625, 0, 1, 0, 0],
    [8.95, 808, -135, 33, 1, 664, -206, -46, 714, -114, 84, 744, -55, 42, 836, -1, 625, 0, 1, 0, 0],
    [
      9.16, 795, -163, 9, 1.05, 661, -197, -37, 714, -98, 83, 748, -46, 40, 827, -1, 625, 0, 1, 0,
      0,
    ],
    [9.4, 766, -173, -6, 1.02, 660, -186, -22, 718, -94, 87, 741, -1, 0, 827, -1, 625, 0, 1, 0, 0],
    [9.53, 759, -160, -8, 1, 660, -186, -22, 718, -94, 87, 741, -1, 0, 827, -1, 625, 0, 1, 0, 0],
    [9.73, 755, -102, 1, 0.87, 655, -138, -2, 706, -58, 84, 719, -1, 0, 798, -4, 625, 0, 0, 0, 1],
    [9.94, 754, -127, 0, 1.03, 655, -152, -2, 706, -68, 84, 719, -1, 0, 798, -4, 625, 0, 0, 0, 1],
    [10.15, 754, -120, 0, 1, 655, -147, -2, 706, -67, 84, 719, -1, 0, 798, -4, 625, 0, 0, 0, 1],
    [11.4, 754, -120, 0, 1, 655, -147, -2, 706, -67, 84, 719, -1, 0, 798, -4, 625, 0, 0, 0, 1],
  ];
  const tails = {
    rest: [-43, 3, -68, -9, -86, -4, -104, 0, -111, 9, -117, 24],
    tip: [-51, 3, -104, -17, -108, -58, -112, -99, -92, -114, -62, -112],
    high: [-97, -58, -111, -175, -16, -214, 36, -235, 98, -220, 99, -178],
    stalk: [-64, 34, -106, 12, -138, -30, -161, -59, -173, -61, -181, -45],
    spring: [-25, -71, 116, -86, 82, -152, 62, -191, -4, -179, -24, -149],
    flying: [-65, -17, -116, -51, -174, -37, -211, -29, -226, -4, -240, 1],
    catch: [28, -88, 14, -170, -65, -162, -125, -157, -142, -112, -150, -67],
    look: [-81, -41, -88, -124, -28, -161, 7, -183, 62, -181, 74, -155],
    between: [-32, -62, -48, -145, -91, -174, -138, -211, -164, -209, -191, -154],
    sway: [-65, -20, -119, -102, -110, -174, -103, -213, -75, -237, -51, -248],
    fold: [-49, -1, -133, -22, -163, -57, -198, -98, -180, -136, -171, -156],
    flat: [-41, -36, -107, -44, -107, -7, -107, 28, -55, 28, 8, 27],
  };
  const tailScore = [
    [0, 'rest'],
    [1.52, 'rest'],
    [2.34, 'tip'],
    [2.63, 'tip'],
    [3.06, 'high'],
    [3.77, 'high'],
    [4.47, 'stalk'],
    [4.85, 'stalk'],
    [5.5, 'spring'],
    [6.21, 'spring'],
    [6.5, 'flying'],
    [6.65, 'flying'],
    [7.08, 'catch'],
    [7.89, 'catch'],
    [8.27, 'between'],
    [8.8, 'look'],
    [9.53, 'look'],
    [9.79, 'sway'],
    [9.98, 'fold'],
    [10.31, 'flat'],
    [duration, 'flat'],
  ].map(([t, name]) => [t, ...tails[name]]);
  // yaw, two ear folds, upper lids, focus, pupil size, brow tension
  const acting = [
    [0, 0.56, 0.93, 0.85, 0, 0, 0.4, 0.45, 0.8, 0],
    [1.12, 0.56, 0.93, 0.85, 0, 0, 0.4, 0.45, 0.8, 0],
    [1.32, 0.56, 0.93, 0.05, 0, 0, 0.4, 0.45, 0.8, 0],
    [1.54, 0.56, 0.93, 0.12, 0, 0, 0.4, 0.45, 0.8, 0],
    [1.74, 0.56, 0.93, 0.12, 0, 1, 1, 0.18, 0.86, 0],
    [2.24, 0.56, 0.93, 0.12, 0, 0.91, 0.86, 0.36, 0.89, 0],
    [2.5, 0.56, 0.93, 0.12, 0.21, 1, 0.82, 0.3, 1, 0],
    [2.6, 0.56, 0.78, 0.12, 0, 0, 0.62, 0.4, 1, 0],
    [2.81, 0.51, 0.15, 0.05, 1, 1, 0.53, 0.88, 1.1, 0],
    [3.19, 0.5, 0.08, 0.06, 1, 1, 0.35, 0.9, 1, 0],
    [3.75, 0.52, 0.08, 0.13, 1, 1, 0.79, 0.86, 1, 0],
    [4.1, 0.75, 0.19, 0.23, 0.81, 0.77, 0.95, 0.43, 0.99, 0.73],
    [4.88, 0.75, 0.19, 0.23, 0.81, 0.77, 0.85, 0.64, 1.04, 0.76],
    [5.24, 0.62, 0.13, 0.12, 1, 1, 0.74, 0.37, 1.24, 0],
    [6, 0.62, 0.1, 0.16, 1, 1, 0.74, 0.37, 1.28, 0],
    [6.24, 0.79, 0.41, 0.32, 0.91, 0.9, 0.86, 0.18, 1.18, 0.31],
    [6.54, 0.83, 0.46, 0.24, 1, 1, 0.88, 0.32, 0.96, 0],
    [6.74, 0.21, 0.78, 0.69, 0.59, 0.58, 0, 0.87, 0.91, 0.8],
    [6.86, 0.13, 0.92, 0.93, 0, 0, 0, 0.94, 1, 0.72],
    [7.08, 0.12, 0.88, 0.79, 0.81, 0.87, 0, 1.26, 0.9, 0.82],
    [7.85, 0.12, 0.88, 0.79, 0.81, 0.87, 0, 1.26, 0.9, 0.82],
    [8.38, 0.17, 0.22, 0.61, 1, 1, -0.18, 1.13, 0.89, 0.04],
    [8.92, 0.15, 0.24, 0.66, 1, 1, 0.04, 1.27, 0.84, 0.01],
    [9.14, 0.35, 0.08, 0.32, 1, 1, 0.92, -0.46, 0.89, 0],
    [9.39, 0.32, 0.08, 0.08, 1, 1, 0.91, -0.08, 0.87, 0],
    [9.47, 0, 0.08, 0.08, 1, 1, 0, 0.12, 1.05, 0],
    [9.78, 0, 0.06, 0.09, 1, 1, 0, 0.17, 1.07, 0],
    [11.4, 0, 0.06, 0.09, 1, 1, 0, 0.17, 1.07, 0],
  ];
  function state(t) {
    const [
      hx,
      hy,
      tilt,
      round,
      bx,
      top,
      low,
      sx,
      sy,
      width,
      nearX,
      nearY,
      ang,
      farX,
      farY,
      hoof1,
      hoof2,
      run,
      air,
      hide,
    ] = spline(poses, t);
    const [yawn, el, er, openL, openR, gx, gy, pupil, scowl] = spline(acting, t);
    const breath = Math.sin(t * 4.3) * 2.5;
    const tail = spline(tailScore, t),
      wave = Math.sin(t * 6);
    const twitch = pulse(t, 10.37, 10.56, 10.92) + 0.42 * pulse(t, 10.93, 11.04, 11.32);
    const life =
      pulse(t, 0.95, 1.42, 1.52) + pulse(t, 2.98, 3.12, 3.85) + pulse(t, 7.08, 7.81, 7.95);
    const wag = 10 * Math.sin(t * 23) * ramp(t, 5.2, 5.41) * (1 - ramp(t, 5.97, 6.2));
    for (let j = 0; j < 6; j++) {
      const f = (j / 5) ** 2;
      tail[2 * j] += f * (12 * life * wave + wag * 0.79 + twitch * 17);
      tail[2 * j + 1] += f * (11 * life * wave - 30 * twitch);
    }
    const blink = 1 - pulse(t, 10.66, 10.75, 10.9);
    return {
      hx,
      hy,
      tilt,
      round,
      bx: bx + wag * 0.68,
      top: top + breath,
      low,
      sx,
      sy,
      width,
      nearX,
      nearY,
      ang,
      farX,
      farY,
      hoof1,
      hoof2,
      run,
      air,
      hide,
      loaf: hide,
      yawn,
      el: el - 0.24 * pulse(t, 0.83, 0.93, 1.08),
      er,
      openL: openL * blink,
      openR: openR * blink,
      gx: gx + 0.73 * pulse(t, 10, 10.12, 10.51),
      gy,
      pupil,
      scowl,
      tail,
      pout: pulse(t, 2.68, 2.87, 3.67),
    };
  }

  function dot(t) {
    const keys = [
      [0, 1128, -9],
      [0.64, 1128, -9],
      [0.83, 1136, -9],
      [1.22, 994, -131],
      [1.65, 882, -9],
      [1.81, 840, -35],
      [1.97, 794, -9],
      [2.12, 763, -17],
      [2.25, 722, -9],
      [2.71, 618, -9],
      [3.27, 534, -9],
      [3.61, 534, -9],
      [3.89, 590, -45],
      [4.14, 623, -9],
      [4.62, 633, -9],
      [4.88, 716, -38],
      [5.13, 765, -9],
      [5.64, 783, -9],
      [6.21, 797, -9],
      [6.77, 797, -9],
      [8.53, 797, -9],
      [8.87, 818, -9],
      [9.06, 878, -18],
      [9.31, 1012, -152],
      [9.61, 1128, -9],
      [9.72, 1128, -28],
      [9.85, 1128, -9],
      [duration, 1128, -9],
    ];
    let [x, y] = spline(keys, t);
    const bounces = [
      [0.83, 1.65, 122],
      [1.65, 1.97, 26],
      [1.97, 2.25, 8],
      [3.61, 4.14, 36],
      [4.62, 5.13, 29],
      [9.03, 9.61, 143],
      [9.61, 9.85, 19],
    ];
    for (const [a, b, h] of bounces) {
      if (t < a || t > b) continue;
      const u = (t - a) / (b - a);
      y = -9 - h * 4 * u * (1 - u);
    }
    x -= 44 * ramp(t, 3.78, 5.32) * (1 - ramp(t, 8.85, 9.52));
    x += 18 * (1 - ramp(t, 0.83, 1.64) + ramp(t, 9.08, 9.61));
    return [x, y];
  }
  // Render the menu portrait from the same face, ears, and markings.
  function portrait(target) {
    const prev = c,
      prevCoat = coat,
      prevStroke = stroke;
    c = target;
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    coat = 1;
    stroke = 3.44;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.translate(68, 69);
    c.scale(0.465, 0.465);
    face({ ...state(duration), hx: 0, hy: 0, tilt: -5, gx: -0.18, gy: 0.1, er: 0.065, el: 0.04 });
    c.restore();
    c = prev;
    stroke = prevStroke;
    coat = prevCoat;
  }
  portrait(icon);

  function paint(m, dir) {
    c = ctx;
    coat = dir;
    stroke = 1.78 / Math.sqrt(SIZE);
    c.resetTransform();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.lineCap = c.lineJoin = 'round';
    c.translate(84 * px, 90 * px);
    c.scale(px * dir * U, px * U);
    cat(m);
  }
  return { state, dot, paint, ramp, duration, smooth, mix };
}
