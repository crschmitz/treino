/* anim.js — animações SVG dos exercícios.
 * Cada animação tem uma pose base (pontos do bonequinho), keyframes que mudam alguns pontos,
 * e funções que desenham o aparelho atrás (eq) e na frente (fg) do corpo. */
(function () {
  'use strict';
  const COL = { body: '#e6edf6', eq: '#55657c', acc: '#f59e0b', floor: '#2b3646', cable: '#94a3b8', mat: '#334155' };

  const SIDE = [['sh', 'head'], ['sh', 'el'], ['el', 'ha'], ['sh', 'hip'], ['hip', 'kn'], ['kn', 'ft'], ['ft', 'toe']];
  const FRONT = [['nk', 'head'], ['shL', 'shR'], ['shL', 'elL'], ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'],
    ['nk', 'pv'], ['hipL', 'hipR'], ['hipL', 'knL'], ['knL', 'ftL'], ['hipR', 'knR'], ['knR', 'ftR']];

  const r1 = (n) => Math.round(n * 10) / 10;
  const L = (x1, y1, x2, y2, c = COL.eq, w = 4, extra = '') =>
    `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
  const R = (x, y, w, h, c = COL.eq, rx = 2) => `<rect x="${r1(x)}" y="${r1(y)}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
  const Ci = (x, y, r, c = COL.acc) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${c}"/>`;
  const floor = (y = 139) => L(4, y, 196, y, COL.floor, 3);
  const mat = () => R(26, 137, 150, 3, COL.mat, 1);
  const dumbbell = ([x, y]) => R(x - 9, y - 2, 18, 4, COL.acc, 1) + R(x - 12, y - 6, 5, 12, COL.acc, 1) + R(x + 7, y - 6, 5, 12, COL.acc, 1);
  const handle = ([x, y], vertical) => vertical ? L(x, y - 7, x, y + 7, COL.acc, 5) : L(x - 10, y, x + 10, y, COL.acc, 5);
  const shiftAll = (o, dy, except = []) => {
    const r = {};
    for (const k in o) r[k] = except.includes(k) ? o[k] : [o[k][0], o[k][1] + dy];
    return r;
  };
  // almofada da canela: lado da frente (front=1) ou de trás (front=-1) do tornozelo
  const shinPad = (p, front) => {
    const vx = p.ft[0] - p.kn[0], vy = p.ft[1] - p.kn[1], n = Math.hypot(vx, vy) || 1;
    const ux = vx / n, uy = vy / n, nx = uy * front, ny = -ux * front;
    const cx = p.ft[0] - ux * 5 + nx * 8, cy = p.ft[1] - uy * 5 + ny * 8;
    return L(p.kn[0], p.kn[1], cx, cy, COL.eq, 3) + Ci(cx, cy, 6, COL.acc);
  };

  const STAND = { head: [100, 32], sh: [100, 50], el: [100, 72], ha: [100, 94], hip: [100, 92], kn: [102, 115], ft: [100, 138] };
  const SEAT = { head: [86, 40], sh: [86, 58], el: [92, 80], ha: [102, 96], hip: [88, 102], kn: [116, 102], ft: [116, 134] };
  const chair = (back = true) => R(66, 104, 52, 6) + L(72, 110, 72, 139) + L(110, 110, 110, 139) + (back ? L(72, 104, 70, 50, COL.eq, 6) : '');

  function legPress(high) {
    const d = high ? [-4, -8] : [0, 0];
    const f = (pt) => [pt[0] + d[0], pt[1] + d[1]];
    return {
      base: { head: [38, 72], sh: [48, 88], hip: [72, 112], el: [58, 106], ha: [72, 116], kn: f([84, 78]), ft: f([116, 68]) },
      k: [{}, { kn: f([66, 79]), ft: f([100, 84]) }],
      eq: () => floor() + L(26, 60, 62, 118, COL.eq, 7) + L(62, 120, 90, 120, COL.eq, 6) + L(78, 130, 178, 30, COL.eq, 4) + L(84, 124, 84, 139, COL.eq, 4),
      fg: (p) => {
        const cx = p.ft[0] - d[0] + (high ? 2 : 0), cy = p.ft[1] - d[1] + (high ? -2 : 0);
        return L(cx - 13, cy - 13, cx + 13, cy + 13, COL.acc, 7) + L(cx + 2, cy - 2, cx + 14, cy - 14, COL.acc, 10);
      },
    };
  }

  const A = {
    aqA: { // rotação externa de ombro com halter leve
      base: STAND, k: [{ ha: [122, 70] }, { ha: [106, 58] }], dur: 1.0,
      eq: () => floor(), fg: (p) => dumbbell(p.ha),
    },
    supino: {
      base: { head: [40, 86], sh: [56, 90], hip: [110, 90], kn: [136, 84], ft: [144, 138], el: [70, 104], ha: [60, 80] },
      k: [{}, { el: [58, 64], ha: [58, 40] }],
      eq: () => floor() + R(30, 96, 100, 7) + L(45, 103, 45, 139) + L(118, 103, 118, 139) + L(46, 96, 46, 30, COL.eq, 3) + L(40, 38, 52, 38, COL.eq, 3),
      fg: (p) => `<circle cx="${r1(p.ha[0])}" cy="${r1(p.ha[1])}" r="11" fill="none" stroke="${COL.acc}" stroke-width="4"/>` + Ci(p.ha[0], p.ha[1], 3),
    },
    puxada: {
      base: { head: [90, 40], sh: [90, 58], hip: [90, 102], kn: [118, 102], ft: [118, 134], el: [98, 36], ha: [104, 14] },
      k: [{}, { el: [82, 80], ha: [100, 62] }],
      eq: (p) => {
        const s = Math.max(0, p.ha[1] - 14) * 0.5;
        return floor() + L(152, 4, 152, 139, COL.eq, 5) + L(104, 5, 152, 5, COL.eq, 5) + Ci(104, 7, 4, COL.eq) +
          R(74, 104, 36, 6) + L(92, 110, 92, 139) + R(106, 86, 24, 7) +
          R(160, 124 - s, 22, 8, COL.acc) + R(160, 128, 22, 11) + L(171, 5, 171, 124 - s, COL.cable, 1.5) +
          L(104, 7, p.ha[0], p.ha[1], COL.cable, 1.5);
      },
      fg: (p) => handle(p.ha),
    },
    legA: legPress(false),
    legB: legPress(true),
    extensora: {
      base: SEAT, k: [{}, { ft: [147, 96] }],
      eq: () => floor() + chair(true), fg: (p) => shinPad(p, 1),
    },
    flexora: {
      base: { ...SEAT, ft: [148, 102] }, k: [{}, { ft: [110, 133] }],
      eq: () => floor() + chair(true) + R(98, 86, 26, 7), fg: (p) => shinPad(p, -1),
    },
    triceps: {
      base: { ...STAND, sh: [98, 50], el: [101, 72], ha: [119, 60] }, k: [{}, { ha: [104, 94] }],
      eq: (p) => floor() + L(152, 4, 152, 139, COL.eq, 5) + L(128, 6, 152, 6, COL.eq, 5) + Ci(128, 8, 4, COL.eq) + L(128, 8, p.ha[0], p.ha[1], COL.cable, 1.5),
      fg: (p) => L(p.ha[0], p.ha[1], p.ha[0] + 1, p.ha[1] + 9, COL.acc, 5),
    },
    prancha: {
      base: { head: [36, 108], sh: [52, 116], el: [54, 136], ha: [76, 136], hip: [105, 122], kn: [132, 128], ft: [160, 135] },
      k: [{}, { hip: [105, 118] }], dur: 1.6,
      eq: () => floor() + mat(),
    },
    aqB: { // círculos de braço + elevação de joelho
      base: STAND, mode: 'cycle', dur: 0.9, hold: 0.1,
      k: [{}, { el: [122, 52], ha: [144, 52] }, { el: [100, 28], ha: [100, 6], kn: [124, 94], ft: [122, 118] }, { el: [80, 62], ha: [70, 82] }],
      eq: () => floor(),
    },
    voador: {
      bones: FRONT,
      base: { head: [100, 26], nk: [100, 40], shL: [84, 44], shR: [116, 44], pv: [100, 90], hipL: [92, 92], hipR: [108, 92],
        knL: [86, 114], knR: [114, 114], ftL: [84, 138], ftR: [116, 138], elL: [54, 50], haL: [54, 22], elR: [146, 50], haR: [146, 22] },
      k: [{}, { elL: [90, 54], haL: [93, 26], elR: [110, 54], haR: [107, 26] }],
      eq: (p) => floor() + R(84, 34, 32, 60, COL.mat, 4) + R(74, 92, 52, 8) + L(100, 100, 100, 139) + L(30, 6, 170, 6, COL.eq, 4) +
        L(88, 6, p.haL[0], p.haL[1] - 6, COL.eq, 3) + L(112, 6, p.haR[0], p.haR[1] - 6, COL.eq, 3),
      fg: (p) => L(p.elL[0], p.elL[1], p.haL[0], p.haL[1], COL.acc, 9, ' opacity=".85"') + L(p.elR[0], p.elR[1], p.haR[0], p.haR[1], COL.acc, 9, ' opacity=".85"'),
    },
    remada: {
      base: { head: [74, 46], sh: [74, 64], hip: [70, 106], kn: [100, 86], ft: [128, 108], el: [56, 80], ha: [80, 86] },
      k: [{ sh: [80, 64], head: [84, 47], el: [98, 70], ha: [120, 76] }, {}],
      eq: (p) => floor() + R(40, 108, 58, 6) + L(50, 114, 50, 139) + L(90, 114, 90, 139) + L(134, 92, 134, 124, COL.eq, 5) +
        L(172, 60, 172, 139, COL.eq, 5) + Ci(170, 90, 4, COL.eq) + L(170, 90, p.ha[0], p.ha[1], COL.cable, 1.5),
      fg: (p) => handle(p.ha, true),
    },
    desenv: {
      base: { ...SEAT, el: [92, 74], ha: [91, 50] }, k: [{}, { el: [89, 34], ha: [88, 10] }],
      eq: () => floor() + chair(true), fg: (p) => dumbbell(p.ha),
    },
    rosca: {
      base: STAND, k: [{ ha: [102, 94] }, { ha: [117, 58] }],
      eq: () => floor(), fg: (p) => dumbbell(p.ha),
    },
    abdominal: {
      base: { hip: [100, 133], kn: [122, 110], ft: [146, 136], sh: [62, 133], head: [46, 131], el: [72, 124], ha: [84, 126] },
      k: [{}, { sh: [70, 117], head: [58, 107], el: [82, 110], ha: [92, 116] }],
      eq: () => floor() + mat(),
    },
    sentar: { // sentar e levantar da cadeira
      base: { hip: [88, 100], kn: [114, 102], ft: [114, 136], sh: [98, 62], head: [104, 46], el: [114, 68], ha: [134, 68] },
      k: [{}, { hip: [106, 82], kn: [112, 110], sh: [104, 40], head: [104, 22], el: [124, 42], ha: [146, 42] }], dur: 1.4,
      eq: () => floor() + R(62, 104, 44, 6) + L(68, 110, 68, 139) + L(100, 110, 100, 139) + L(66, 104, 64, 56, COL.eq, 5),
    },
    panturrilha: (() => {
      const base = { ...shiftAll(STAND, -8), ft: [98, 130], toe: [112, 132] };
      return {
        base, k: [{}, shiftAll(base, -9, ['toe'])], dur: 0.9,
        eq: () => floor() + R(80, 133, 52, 6),
      };
    })(),
    gen: { // genérico: halter pulsando
      base: { d: [100, 72] }, k: [{}, { d: [100, 62] }], bones: [], noHead: true,
      fg: (p) => `<g transform="translate(${r1(p.d[0])} ${r1(p.d[1])}) scale(3.2)">${dumbbell([0, 0])}</g>` + floor(),
    },
  };

  const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

  function poseAt(a, t) {
    const ps = a._p || (a._p = a.k.map((o) => Object.assign({}, a.base, o)));
    const n = ps.length, dur = a.dur || 1.2, hold = a.hold ?? 0.3;
    const tt = t / dur, i = Math.floor(tt) % n, j = (i + 1) % n, frac = tt % 1;
    const f = frac < hold ? 0 : ease((frac - hold) / (1 - hold));
    const p = {};
    for (const key in ps[i]) {
      const A0 = ps[i][key], B0 = ps[j][key] || A0;
      p[key] = [A0[0] + (B0[0] - A0[0]) * f, A0[1] + (B0[1] - A0[1]) * f];
    }
    return p;
  }

  function drawFig(p, bones, noHead) {
    let s = '';
    for (const [a, b] of bones) if (p[a] && p[b]) s += L(p[a][0], p[a][1], p[b][0], p[b][1], COL.body, 7);
    if (p.head && !noHead) s += Ci(p.head[0], p.head[1], 9, COL.body);
    return s;
  }

  function frameSvg(a, t) {
    const p = poseAt(a, t);
    return (a.eq ? a.eq(p) : '') + drawFig(p, a.bones || SIDE, a.noHead) + (a.fg ? a.fg(p) : '');
  }

  const live = new Set();
  let running = false, last = 0;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function loop(now) {
    if (now - last >= 33) {
      last = now;
      for (const o of live) {
        if (!o.el.isConnected) { live.delete(o); continue; }
        if (o.el.offsetParent === null) continue;
        o.g.innerHTML = frameSvg(o.a, now / 1000 + o.off);
      }
    }
    if (live.size) requestAnimationFrame(loop); else running = false;
  }

  function mount(el, key) {
    const a = A[key] || A.gen;
    el.innerHTML = '<svg viewBox="0 0 200 145" class="anim-svg" aria-hidden="true"><g></g></svg>';
    const o = { el, a, g: el.querySelector('g'), off: Math.random() * 0.4 };
    o.g.innerHTML = frameSvg(a, 0.0001);
    if (reduce) return;
    live.add(o);
    if (!running) { running = true; requestAnimationFrame(loop); }
  }

  window.Anim = { mount, keys: Object.keys(A) };
})();
