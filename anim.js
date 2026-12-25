/* anim.js — animações 3D (vetoriais) dos exercícios, com troca de ângulo.
 * Cada exercício tem uma pose base e keyframes. Os pontos são [x, y] ou [x, y, z]:
 *   x = para a frente da pessoa, y = altura (para baixo, como no SVG), z = lado.
 * Articulações em par (ombro, cotovelo, mão, quadril, joelho, pé) viram lado direito (+z) e esquerdo (−z).
 * Para um lado só, use a chave com R/L (ex.: knR: [x, y, z]).
 * O aparelho é feito de primitivas 3D (caixas, placas, barras, discos) desenhadas por ordem de profundidade. */
(function () {
  'use strict';
  const COL = {
    near: '#eef3f9', far: '#8d9bb0', torso: '#d4dde8', skin: '#eef3f9',
    eq: '#5a6b82', eqD: '#3d4a5c', eqL: '#7a8aa0', acc: '#f59e0b', accD: '#c27b06', floor: '#111821', grid: '#1b2430',
    cable: '#a3b1c4', mat: '#2c3a4d', pad: '#46566c',
  };
  const ZW = { sh: 15, el: 17, ha: 15, hip: 9, kn: 10, ft: 10 };
  const PAIRED = ['sh', 'el', 'ha', 'hip', 'kn', 'ft'];
  const VIEWS = {
    lado: { yaw: 0, pitch: 6 }, '34': { yaw: 38, pitch: 16 }, frente34: { yaw: 62, pitch: 24 }, frente: { yaw: 90, pitch: 8 },
    tras: { yaw: -90, pitch: 10 }, cima: { yaw: 25, pitch: 62 },
  };
  const CX = 100, CY = 92;
  const r1 = (n) => Math.round(n * 10) / 10;

  /* ---------- câmera ---------- */
  function camera(yawDeg, pitchDeg) {
    const a = (yawDeg * Math.PI) / 180, b = (pitchDeg * Math.PI) / 180;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return (p) => {
      const x = p[0] - CX, y = p[1] - CY, z = p[2] || 0;
      const X = x * ca - z * sa, D = x * sa + z * ca;
      return { x: CX + X, y: CY + y * cb + D * sb, d: D * cb - y * sb };
    };
  }

  /* ---------- primitivas ---------- */
  const seg = (a, b, c, w, cap = 'round') => ({ k: 'seg', pts: [a, b], c, w, cap });
  const dot = (a, r, c) => ({ k: 'dot', pts: [a], r, c });
  const poly = (pts, c, stroke) => ({ k: 'poly', pts, c, stroke });
  function box(x0, y0, z0, x1, y1, z1, c) {
    const P = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) P.push([x, y, z]);
    return { k: 'hull', pts: P, c };
  }
  const quad = (a, b, zw, c) => ({ k: 'hull', pts: [[a[0], a[1], -zw], [a[0], a[1], zw], [b[0], b[1], -zw], [b[0], b[1], zw]], c, stroke: true });
  function slab(a, b, zw, th, c) { // placa inclinada com espessura
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = (-dy / n) * th, ny = (dx / n) * th;
    const P = [];
    for (const p of [a, b]) for (const s of [0, 1]) for (const z of [-zw, zw]) P.push([p[0] + nx * s, p[1] + ny * s, z]);
    return { k: 'hull', pts: P, c };
  }
  function disc(c0, r, axis, c, fill = true) {
    const P = [];
    for (let i = 0; i < 14; i++) {
      const t = (i / 14) * Math.PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r;
      P.push(axis === 'z' ? [c0[0] + u, c0[1] + v, c0[2]] : axis === 'x' ? [c0[0], c0[1] + v, c0[2] + u] : [c0[0] + u, c0[1], c0[2] + v]);
    }
    return { k: 'poly', pts: P, c, stroke: !fill, w: 3 };
  }
  const floorPrims = () => {
    const P = [[4, 140, -52], [196, 140, -52], [196, 140, 52], [4, 140, 52]];
    const pr = [{ k: 'poly', pts: P, c: COL.floor, d: -1e9 }];
    for (let x = 20; x <= 180; x += 40) pr.push({ ...seg([x, 140, -52], [x, 140, 52], COL.grid, 1), d: -1e9 + 1 });
    for (let z = -40; z <= 40; z += 40) pr.push({ ...seg([4, 140, z], [196, 140, z], COL.grid, 1), d: -1e9 + 1 });
    return pr;
  };
  // halter: cabo ao longo de um eixo e anilhas nas pontas
  function dumbbell(p, axis = 'z', len = 8) {
    const o = (s) => (axis === 'z' ? [p[0], p[1], p[2] + s] : axis === 'y' ? [p[0], p[1] + s, p[2]] : [p[0] + s, p[1], p[2]]);
    return [seg(o(-len), o(len), COL.acc, 3), disc(o(-len), 5, axis, COL.accD), disc(o(len), 5, axis, COL.accD)];
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ((a[2] || 0) + (b[2] || 0)) / 2];

  /* ---------- convex hull (para caixas) ---------- */
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    up.pop(); lo.pop(); return lo.concat(up);
  }

  /* ---------- poses ---------- */
  const STAND = { head: [100, 32], sh: [100, 50], el: [100, 72], ha: [100, 94], hip: [100, 92], kn: [102, 115], ft: [100, 138] };
  const SEAT = { head: [86, 40], sh: [86, 58], el: [90, 80], ha: [100, 96], hip: [88, 102], kn: [116, 102], ft: [116, 134] };
  const shift = (o, dy) => { const r = {}; for (const k in o) r[k] = [o[k][0], o[k][1] + dy, ...(o[k].length > 2 ? [o[k][2]] : [])]; return r; };

  function chair(back = true) {
    const pr = [box(66, 104, -16, 118, 110, 16, COL.eq),
      seg([70, 110, -13], [70, 140, -13], COL.eqD, 3), seg([70, 110, 13], [70, 140, 13], COL.eqD, 3),
      seg([114, 110, -13], [114, 140, -13], COL.eqD, 3), seg([114, 110, 13], [114, 140, 13], COL.eqD, 3)];
    if (back) pr.push(slab([70, 104], [67, 50], 15, -5, COL.pad));
    return pr;
  }
  const roller = (p, front, zw = 13) => { // rolo da canela (frente ou trás do tornozelo)
    const vx = p.ftR[0] - p.knR[0], vy = p.ftR[1] - p.knR[1], n = Math.hypot(vx, vy) || 1;
    const ux = vx / n, uy = vy / n, nx = uy * front, ny = -ux * front;
    const cx = p.ftR[0] - ux * 5 + nx * 8, cy = p.ftR[1] - uy * 5 + ny * 8;
    return [seg([cx, cy, -zw], [cx, cy, zw], COL.acc, 10), seg([p.knR[0] + 2, p.knR[1] - 2, 19], [cx, cy, 19], COL.eq, 4)];
  };
  function legPress(high) {
    const o = high ? [-4, -8] : [0, 0], f = (x, y) => [x + o[0], y + o[1]];
    return {
      base: { head: [38, 72], sh: [48, 88], hip: [72, 112], el: [58, 106, 20], ha: [72, 116, 20], kn: [...f(84, 78), high ? 16 : 12], ft: [...f(116, 68), high ? 16 : 12] },
      k: [{}, { kn: [...f(66, 79), high ? 18 : 13], ft: [...f(100, 84), high ? 16 : 12] }],
      eq: (p) => {
        const cx = p.ftR[0] - o[0] + (high ? 2 : 0), cy = p.ftR[1] - o[1] + (high ? -2 : 0);
        return [slab([28, 62], [62, 118], 16, -6, COL.pad), box(60, 118, -16, 92, 124, 16, COL.eq),
          seg([78, 132, -20], [178, 32, -20], COL.eqD, 4), seg([78, 132, 20], [178, 32, 20], COL.eqD, 4),
          box(60, 124, -10, 92, 140, 10, COL.eqD),
          slab([cx - 14, cy - 14], [cx + 14, cy + 14], 26, 4, COL.acc)];
      },
      view: '34',
    };
  }

  const A = {
    aqA: (() => { // rotação externa de ombro com elástico: cotovelos colados, antebraços giram para fora em arco
      const arc = (deg) => { const r = (deg * Math.PI) / 180; return { ha: [100 + 21 * Math.cos(r), 73, 13 + 21 * Math.sin(r)] }; };
      return {
        base: { ...STAND, el: [100, 72, 13], ...arc(0) },
        k: [arc(0), arc(0), arc(30), arc(60), arc(85), arc(85), arc(60), arc(30)], dur: 0.32, hold: 0.05,
        fg: (p) => [seg(p.haR, p.haL, COL.acc, 3), seg([p.haR[0], p.haR[1] - 4, p.haR[2]], [p.haR[0], p.haR[1] + 4, p.haR[2]], COL.eqL, 4),
          seg([p.haL[0], p.haL[1] - 4, p.haL[2]], [p.haL[0], p.haL[1] + 4, p.haL[2]], COL.eqL, 4)],
        view: 'frente34',
      };
    })(),
    supino: {
      base: { head: [40, 86], sh: [56, 90], hip: [110, 90], kn: [136, 84, 14], ft: [144, 138, 18], el: [70, 104, 30], ha: [60, 80, 26] },
      k: [{}, { el: [58, 64, 27], ha: [58, 40, 26] }], toe: [9, 0], view: '34',
      eq: (p) => {
        const h = p.haR;
        return [box(30, 96, -13, 130, 103, 13, COL.pad), box(40, 103, -9, 46, 140, 9, COL.eqD), box(116, 103, -9, 122, 140, 9, COL.eqD),
          seg([46, 96, -32], [46, 30, -32], COL.eq, 3), seg([46, 96, 32], [46, 30, 32], COL.eq, 3),
          seg([h[0], h[1], -52], [h[0], h[1], 52], COL.eqL, 3), disc([h[0], h[1], -44], 11, 'z', COL.accD), disc([h[0], h[1], 44], 11, 'z', COL.accD),
          disc([h[0], h[1], -48], 11, 'z', COL.acc), disc([h[0], h[1], 48], 11, 'z', COL.acc)];
      },
    },
    puxada: {
      base: { head: [90, 40], sh: [90, 58], hip: [90, 102], kn: [118, 102], ft: [118, 134], el: [97, 36, 31], ha: [103, 14, 30] },
      k: [{}, { el: [82, 80, 29], ha: [100, 62, 28] }], view: '34',
      eq: (p) => {
        const s = Math.max(0, p.haR[1] - 14) * 0.5, h = p.haR;
        return [box(74, 104, -14, 110, 110, 14, COL.pad), box(89, 110, -4, 95, 140, 4, COL.eqD), box(106, 86, -16, 128, 93, 16, COL.pad),
          box(148, 2, -5, 156, 140, 5, COL.eq), seg([104, 5, 0], [152, 5, 0], COL.eq, 5), dot([104, 7, 0], 4, COL.eqL),
          box(158, 128, -9, 182, 140, 9, COL.eqD), box(158, 120 - s, -9, 182, 127 - s, 9, COL.acc),
          seg([170, 5, 0], [170, 120 - s, 0], COL.cable, 1.2), seg([104, 7, 0], [h[0], h[1], 0], COL.cable, 1.2),
          seg([h[0], h[1], -36], [h[0], h[1], 36], COL.acc, 4)];
      },
    },
    legA: legPress(false),
    legB: legPress(true),
    extensora: {
      base: { ...SEAT, kn: [116, 102, 9], ft: [116, 134, 7] }, k: [{}, { ft: [147, 96, 7] }],
      eq: (p) => [...chair(true), ...roller(p, 1)], view: '34',
    },
    flexora: {
      base: { ...SEAT, kn: [116, 102, 9], ft: [148, 102, 7] }, k: [{}, { ft: [110, 133, 7] }],
      eq: (p) => [...chair(true), box(98, 86, -16, 124, 93, 16, COL.pad), ...roller(p, -1)], view: '34',
    },
    triceps: {
      base: { ...STAND, sh: [98, 50], el: [101, 72, 13], ha: [119, 60, 6] }, k: [{}, { ha: [104, 95, 7] }],
      eq: (p) => {
        const m = mid(p.haR, p.haL);
        return [box(148, 2, -5, 156, 140, 5, COL.eq), seg([128, 6, 0], [152, 6, 0], COL.eq, 5), dot([128, 8, 0], 4, COL.eqL),
          seg([128, 8, 0], [m[0], m[1] - 3, 0], COL.cable, 1.2),
          seg([m[0], m[1] - 3, 0], [p.haR[0], p.haR[1], p.haR[2]], COL.acc, 3), seg([m[0], m[1] - 3, 0], [p.haL[0], p.haL[1], p.haL[2]], COL.acc, 3),
          seg(p.haR, [p.haR[0] + 1, p.haR[1] + 7, p.haR[2]], COL.acc, 4), seg(p.haL, [p.haL[0] + 1, p.haL[1] + 7, p.haL[2]], COL.acc, 4)];
      },
      view: '34',
    },
    prancha: {
      base: { head: [36, 108], sh: [52, 116], el: [54, 136, 13], ha: [76, 136, 7], hip: [105, 122], kn: [132, 128, 9], ft: [160, 135, 8] },
      k: [{}, { hip: [105, 118] }], dur: 1.6, toe: [3, 4],
      eq: () => [box(24, 137, -22, 178, 139.6, 22, COL.mat)], view: '34',
    },
    aqB: { // círculos de braço + elevação de joelho alternada
      base: STAND, dur: 0.9, hold: 0.1,
      k: [{}, { el: [122, 52], ha: [144, 52], knR: [124, 94, 10], ftR: [122, 118, 10] },
        { el: [100, 28], ha: [100, 6] }, { el: [80, 62], ha: [70, 82], knL: [124, 94, -10], ftL: [122, 118, -10] }],
      view: '34',
    },
    voador: {
      base: { head: [86, 38], sh: [86, 56], hip: [88, 102], kn: [116, 102], ft: [116, 134], el: [86, 58, 44], ha: [86, 32, 43] },
      k: [{}, { el: [106, 60, 10], ha: [107, 34, 8] }],
      eq: (p) => [box(66, 104, -16, 110, 110, 16, COL.eq), box(85, 110, -4, 91, 140, 4, COL.eqD), slab([79, 102], [76, 32], 13, -6, COL.pad),
        box(70, 4, -48, 78, 10, 48, COL.eq), box(70, 10, -6, 78, 140, 6, COL.eqD),
        seg([78, 8, 14], [p.haR[0], p.haR[1] - 8, p.haR[2]], COL.eq, 3), seg([78, 8, -14], [p.haL[0], p.haL[1] - 8, p.haL[2]], COL.eq, 3)],
      fg: (p) => [seg(p.elR, p.haR, COL.acc, 9), seg(p.elL, p.haL, COL.acc, 9)],
      view: 'frente',
    },
    remada: {
      base: { head: [74, 46], sh: [74, 64], hip: [70, 106], kn: [100, 86, 12], ft: [128, 108, 12], el: [56, 80, 18], ha: [80, 86, 6] },
      k: [{ sh: [80, 64], head: [84, 47], el: [98, 70, 14], ha: [120, 76, 6] }, {}], toe: [3, -8], view: '34',
      eq: (p) => {
        const m = mid(p.haR, p.haL);
        return [box(40, 108, -12, 98, 114, 12, COL.pad), box(48, 114, -4, 54, 140, 4, COL.eqD), box(86, 114, -4, 92, 140, 4, COL.eqD),
          box(132, 90, -20, 137, 126, 20, COL.eq), box(170, 60, -5, 177, 140, 5, COL.eq), dot([169, 90, 0], 4, COL.eqL),
          seg([169, 90, 0], m, COL.cable, 1.2), seg(p.haR, p.haL, COL.acc, 5)];
      },
    },
    desenv: {
      base: { ...SEAT, el: [92, 74, 27], ha: [91, 50, 25] }, k: [{}, { el: [89, 34, 21], ha: [88, 10, 17] }],
      eq: () => chair(true), fg: (p) => [...dumbbell(p.haR, 'x'), ...dumbbell(p.haL, 'x')], view: '34',
    },
    rosca: {
      base: { ...STAND, el: [100, 72, 15] }, k: [{ ha: [102, 94, 15] }, { ha: [117, 58, 15] }],
      fg: (p) => [...dumbbell(p.haR, 'z', 7), ...dumbbell(p.haL, 'z', 7)], view: '34',
    },
    abdominal: {
      base: { hip: [100, 133], kn: [122, 110, 10], ft: [146, 136, 9], sh: [62, 133], head: [46, 131], el: [72, 124, 15], ha: [84, 126, -4] },
      k: [{}, { sh: [70, 117], head: [58, 107], el: [82, 110, 15], ha: [92, 116, -4] }], toe: [9, 0],
      eq: () => [box(24, 137, -22, 178, 139.6, 22, COL.mat)], view: '34',
    },
    sentar: {
      base: { hip: [88, 100], kn: [114, 102], ft: [114, 136], sh: [98, 62], head: [104, 46], el: [114, 68, 14], ha: [134, 68, 12] },
      k: [{}, { hip: [106, 82], kn: [112, 110], sh: [104, 40], head: [104, 22], el: [124, 42, 14], ha: [146, 42, 12] }], dur: 1.4,
      eq: () => [box(60, 104, -16, 104, 110, 16, COL.eq), box(62, 110, -14, 66, 140, -10, COL.eqD), box(62, 110, 10, 66, 140, 14, COL.eqD),
        box(98, 110, -14, 102, 140, -10, COL.eqD), box(98, 110, 10, 102, 140, 14, COL.eqD), slab([64, 104], [62, 56], 15, -5, COL.pad)],
      view: '34',
    },
    panturrilha: (() => {
      const base = { ...shift(STAND, -8), ft: [98, 130] };
      return { base, k: [{}, { ...shift(base, -9), ft: [100, 121] }], dur: 0.9, toe: [12, 2],
        eq: () => [box(80, 133, -24, 132, 140, 24, COL.eq)], view: '34' };
    })(),
    /* ---- variações das fases 2 e 3 ---- */
    afundo: { // passada parada com halteres
      base: { head: [100, 24], sh: [100, 42], hip: [100, 84], el: [100, 64, 17], ha: [100, 86, 17],
        knR: [114, 111, 9], ftR: [126, 138, 9], knL: [87, 112, -9], ftL: [74, 136, -9] },
      k: [{}, { head: [100, 40], sh: [100, 58], hip: [100, 100], el: [100, 80, 17], ha: [100, 102, 17], knR: [123, 104, 9], knL: [90, 130, -9] }],
      toe: [10, 1], dur: 1.3, fg: (p) => [...dumbbell(p.haR, 'z', 6), ...dumbbell(p.haL, 'z', 6)], view: '34',
    },
    tricepsFrances: { // sentado, um halter atrás da cabeça
      base: { ...SEAT, el: [92, 24, 9], ha: [76, 42, 4] }, k: [{}, { ha: [91, 2, 4] }],
      eq: () => chair(true), fg: (p) => dumbbell(mid(p.haR, p.haL), 'y', 7), view: '34',
    },
    pranchaLateral: { // apoiado no antebraço direito, ombros "empilhados"
      base: { head: [36, 104, 0], shR: [52, 118, 0], shL: [52, 100, 0], elR: [54, 137, 4], haR: [74, 137, 8], elL: [74, 104, -2], haL: [98, 110, -2],
        hipR: [105, 124, 0], hipL: [105, 114, 0], knR: [132, 131, 0], knL: [132, 124, 0], ftR: [160, 137, 0], ftL: [160, 130, 0] },
      k: [{}, { hipR: [105, 128, 0], hipL: [105, 118, 0] }], dur: 1.6, toe: [2, 0],
      eq: () => [box(24, 137, -22, 178, 139.6, 22, COL.mat)], view: 'lado',
    },
    crucifixo: { // deitado no banco, braços abrindo para os lados
      base: { head: [40, 86], sh: [56, 90], hip: [110, 90], kn: [136, 84, 14], ft: [144, 138, 18], el: [60, 96, 36], ha: [60, 90, 50] },
      k: [{}, { el: [58, 64, 20], ha: [58, 44, 9] }], toe: [9, 0],
      eq: () => [box(30, 96, -13, 130, 103, 13, COL.pad), box(40, 103, -9, 46, 140, 9, COL.eqD), box(116, 103, -9, 122, 140, 9, COL.eqD)],
      fg: (p) => [...dumbbell(p.haR, 'x', 6), ...dumbbell(p.haL, 'x', 6)], view: '34',
    },
    stiff: { // quadril para trás, tronco à frente, halteres descendo rente às pernas
      base: { head: [100, 30], sh: [100, 48], hip: [100, 90], el: [102, 70, 16], ha: [103, 92, 13], kn: [101, 114], ft: [100, 138] },
      k: [{}, { head: [132, 62], sh: [118, 70], hip: [86, 88], el: [118, 92, 15], ha: [118, 114, 12], kn: [100, 114] }], dur: 1.4,
      fg: (p) => [...dumbbell(p.haR, 'z', 6), ...dumbbell(p.haL, 'z', 6)], view: '34',
    },
    roscaMartelo: {
      base: { ...STAND, el: [100, 72, 15] }, k: [{ ha: [102, 94, 15] }, { ha: [117, 58, 15] }],
      fg: (p) => [...dumbbell(p.haR, 'y', 6), ...dumbbell(p.haL, 'y', 6)], view: '34',
    },
    elevPernas: { // deitado, pernas sobem quase na vertical
      base: { head: [40, 131], sh: [56, 133], hip: [100, 133], el: [76, 136, 15], ha: [96, 136, 14], kn: [126, 134, 6], ft: [152, 135, 6] },
      k: [{}, { kn: [108, 105, 6], ft: [114, 78, 6] }], dur: 1.4,
      eq: () => [box(24, 137, -22, 178, 139.6, 22, COL.mat)], view: '34',
    },
    goblet: { // agachamento com um halter no peito
      base: { head: [100, 28], sh: [100, 46], hip: [100, 88], el: [106, 68, 12], ha: [114, 58, 4], kn: [102, 113, 14], ft: [100, 138, 14] },
      k: [{}, { head: [108, 48], sh: [104, 66], hip: [86, 108], el: [110, 90, 12], ha: [118, 80, 4], kn: [112, 110, 15] }], dur: 1.4,
      fg: (p) => dumbbell(mid(p.haR, p.haL), 'y', 8), view: '34',
    },
    tricepsTesta: { // deitado, barra desce em direção à testa
      base: { head: [40, 86], sh: [56, 90], hip: [110, 90], kn: [136, 84, 14], ft: [144, 138, 18], el: [54, 62, 12], ha: [40, 74, 10] },
      k: [{}, { ha: [56, 40, 10] }], toe: [9, 0],
      eq: () => [box(30, 96, -13, 130, 103, 13, COL.pad), box(40, 103, -9, 46, 140, 9, COL.eqD), box(116, 103, -9, 122, 140, 9, COL.eqD)],
      fg: (p) => [seg([p.haR[0], p.haR[1], -24], [p.haR[0], p.haR[1], 24], COL.eqL, 3), disc([p.haR[0], p.haR[1], -22], 7, 'z', COL.acc), disc([p.haR[0], p.haR[1], 22], 7, 'z', COL.acc)],
      view: '34',
    },
    deadbug: { // braço e perna opostos se estendem, alternando
      base: { head: [40, 131], sh: [56, 133], hip: [100, 133], el: [58, 112, 15], ha: [60, 92, 15], kn: [102, 108, 9], ft: [124, 108, 9] },
      k: [{}, { elR: [44, 120, 15], haR: [32, 127, 15], knL: [124, 128, -9], ftL: [150, 131, -9] }, {},
        { elL: [44, 120, -15], haL: [32, 127, -15], knR: [124, 128, 9], ftR: [150, 131, 9] }],
      dur: 1.0, hold: 0.2, eq: () => [box(24, 137, -22, 178, 139.6, 22, COL.mat)], view: '34',
    },
    roscaAlt: { // um braço de cada vez
      base: { ...STAND, el: [100, 72, 15], ha: [102, 94, 15] },
      k: [{}, { haR: [117, 58, 15] }, {}, { haL: [117, 58, -15] }], dur: 0.9, hold: 0.15,
      fg: (p) => [...dumbbell(p.haR, 'z', 6), ...dumbbell(p.haL, 'z', 6)], view: '34',
    },
    bicicleta: { // cotovelo em direção ao joelho oposto
      base: { head: [56, 114], sh: [68, 122], hip: [100, 133], el: [62, 108, 22], ha: [50, 116, 6], kn: [118, 116, 8], ft: [140, 122, 8] },
      k: [{ knR: [104, 104, 8], ftR: [124, 108, 8], knL: [128, 126, -8], ftL: [154, 128, -8], elL: [80, 108, -6] },
        { knL: [104, 104, -8], ftL: [124, 108, -8], knR: [128, 126, 8], ftR: [154, 128, 8], elR: [80, 108, 6] }],
      dur: 0.8, hold: 0.15, eq: () => [box(24, 137, -22, 178, 139.6, 22, COL.mat)], view: '34',
    },
    /* ---- aparelhos incluídos com o mapa da academia ---- */
    crucifixoInv: { // peck deck ao contrário: peito na almofada, braços abrem para trás
      base: { head: [90, 38], sh: [90, 56], hip: [86, 102], kn: [112, 104, 18], ft: [100, 134, 18], el: [112, 58, 14], ha: [134, 58, 12] },
      k: [{}, { el: [92, 58, 39], ha: [88, 58, 61] }],
      eq: (p) => [box(68, 104, -14, 104, 110, 14, COL.eq), slab([106, 92], [106, 44], 9, 6, COL.pad), box(116, 4, -5, 122, 140, 5, COL.eqD), box(86, 4, -22, 122, 10, 22, COL.eq),
        seg([92, 10, 16], [p.haR[0], p.haR[1] - 6, p.haR[2]], COL.eq, 3), seg([92, 10, -16], [p.haL[0], p.haL[1] - 6, p.haL[2]], COL.eq, 3)],
      fg: (p) => [seg([p.haR[0], p.haR[1] - 6, p.haR[2]], [p.haR[0], p.haR[1] + 6, p.haR[2]], COL.acc, 4), seg([p.haL[0], p.haL[1] - 6, p.haL[2]], [p.haL[0], p.haL[1] + 6, p.haL[2]], COL.acc, 4)], view: 'tras',
    },
    roscaScott: { // sentado, braços apoiados na almofada inclinada
      base: { ...SEAT, sh: [90, 58], head: [93, 39], el: [105, 74, 12], ha: [120, 90, 12], kn: [116, 102, 16], ft: [114, 134, 16] },
      k: [{}, { ha: [112, 53, 12] }],
      eq: () => [box(72, 106, -13, 104, 112, 13, COL.eq), box(86, 112, -4, 92, 140, 4, COL.eqD), slab([92, 66], [118, 94], 18, 5, COL.pad), box(110, 92, -4, 116, 140, 4, COL.eqD)],
      fg: (p) => [seg([p.haR[0], p.haR[1], -20], [p.haR[0], p.haR[1], 20], COL.acc, 4)], view: '34',
    },
    abdutora: { base: { ...SEAT, kn: [116, 102, 8], ft: [116, 134, 8] }, k: [{}, { kn: [108, 102, 26], ft: [108, 134, 26] }],
      eq: (p) => [...chair(true), box(p.knR[0] - 12, 92, p.knR[2] + 6, p.knR[0] + 2, 110, p.knR[2] + 11, COL.acc), box(p.knL[0] - 12, 92, p.knL[2] - 11, p.knL[0] + 2, 110, p.knL[2] - 6, COL.acc)], view: 'frente34' },
    adutora: { base: { ...SEAT, kn: [108, 102, 26], ft: [108, 134, 26] }, k: [{}, { kn: [116, 102, 11], ft: [116, 134, 11] }],
      eq: (p) => [...chair(true), box(p.knR[0] - 12, 92, p.knR[2] - 10, p.knR[0] + 2, 110, p.knR[2] - 5, COL.acc), box(p.knL[0] - 12, 92, p.knL[2] + 5, p.knL[0] + 2, 110, p.knL[2] + 10, COL.acc)], view: 'frente34' },
    elevLateral: { base: { ...STAND, el: [100, 71, 19], ha: [102, 92, 22] }, k: [{}, { el: [101, 54, 37], ha: [104, 53, 59] }],
      fg: (p) => [...dumbbell(p.haR, 'x', 6), ...dumbbell(p.haL, 'x', 6)], view: 'frente34' },
    esteira: { base: { ...shift(STAND, -8), el: [94, 62, 17] }, dur: 0.55, hold: 0,
      k: [{ knR: [112, 106, 8], ftR: [116, 129, 8], knL: [97, 107, -8], ftL: [82, 124, -8], haR: [92, 78, 14], haL: [114, 70, -14] }, { knL: [112, 106, -8], ftL: [116, 129, -8], knR: [97, 107, 8], ftR: [82, 124, 8], haL: [92, 78, -14], haR: [114, 70, 14] }],
      eq: () => [box(48, 132, -20, 148, 140, 20, COL.eqD), seg([142, 132, -18], [146, 62, -18], COL.eq, 4), seg([142, 132, 18], [146, 62, 18], COL.eq, 4), box(142, 54, -20, 150, 64, 20, COL.acc)], view: '34' },
    bike: { base: { head: [108, 30], sh: [100, 46], hip: [80, 84], el: [112, 64, 15], ha: [128, 66, 12] }, dur: 0.35, hold: 0,
      k: [[0, -11], [11, 0], [0, 11], [-11, 0]].map(([x, y]) => ({ knR: [104 + x * .5, 92 + y * .7, 8], ftR: [100 + x, 114 + y, 8], knL: [104 - x * .5, 92 - y * .7, -8], ftL: [100 - x, 114 - y, -8] })), toe: [9, 1],
      eq: () => [seg([80, 92, 0], [96, 128, 0], COL.eq, 5), seg([92, 122, 0], [126, 74, 0], COL.eq, 5), box(70, 88, -7, 92, 92, 7, COL.pad), disc([128, 116, 0], 18, 'z', COL.eqL, false), seg([126, 74, 0], [128, 66, 0], COL.eq, 4), seg([128, 66, -14], [128, 66, 14], COL.acc, 4), seg([70, 139, 0], [144, 139, 0], COL.eqD, 5)], view: 'lado' },
    eliptico: { base: { ...shift(STAND, -10) }, dur: 0.6, hold: 0, toe: [9, 1],
      k: [{ knR: [113, 103, 8], ftR: [116, 124, 8], knL: [104, 106, -8], ftL: [86, 124, -8], elR: [96, 62, 17], haR: [116, 58, 14], elL: [108, 60, -17], haL: [128, 56, -14] }, { knL: [113, 103, -8], ftL: [116, 124, -8], knR: [104, 106, 8], ftR: [86, 124, 8], elL: [96, 62, -17], haL: [116, 58, -14], elR: [108, 60, 17], haR: [128, 56, 14] }],
      eq: (p) => [seg([p.ftR[0] - 10, 129, 8], [140, 126, 8], COL.eq, 5), seg([p.ftL[0] - 10, 129, -8], [140, 126, -8], COL.eq, 5), disc([146, 120, 0], 16, 'z', COL.eqD), seg([140, 130, 14], p.haR, COL.acc, 3), seg([140, 130, -14], p.haL, COL.acc, 3), seg([60, 139, 0], [160, 139, 0], COL.eqD, 5)], view: '34' },
    gen: {
      base: { d: [100, 74] }, k: [{}, { d: [100, 64] }], noBody: true,
      fg: (p) => { const c = [p.d[0], p.d[1], 0]; return [seg([c[0], c[1], -24], [c[0], c[1], 24], COL.acc, 8), disc([c[0], c[1], -26], 16, 'z', COL.accD), disc([c[0], c[1], 26], 16, 'z', COL.accD)]; },
      view: '34',
    },
  };

  /* ---------- interpolação ---------- */
  const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
  function norm(key, v) { // completa o z padrão
    if (v.length > 2) return v;
    const base = key.replace(/[RL]$/, '');
    return [v[0], v[1], ZW[base] || 0];
  }
  function frames(a) {
    if (a._f) return a._f;
    a._f = a.k.map((o) => { const r = {}; const all = Object.assign({}, a.base, o); for (const k in all) r[k] = norm(k, all[k]); return r; });
    // chaves de um lado só presentes em algum keyframe precisam existir em todos
    const sideKeys = new Set(); a._f.forEach((f) => Object.keys(f).forEach((k) => { if (/[RL]$/.test(k) && PAIRED.includes(k.slice(0, -1))) sideKeys.add(k); }));
    for (const f of a._f) for (const k of sideKeys) if (!f[k]) { const b = f[k.slice(0, -1)]; f[k] = [b[0], b[1], k.endsWith('L') ? -b[2] : b[2]]; }
    return a._f;
  }
  function poseAt(a, t) {
    const ps = frames(a), n = ps.length, dur = a.dur || 1.2, hold = a.hold ?? 0.3;
    const tt = t / dur, i = Math.floor(tt) % n, j = (i + 1) % n, frac = tt - Math.floor(tt);
    const f = frac < hold ? 0 : ease((frac - hold) / (1 - hold));
    const p = {};
    for (const key in ps[i]) { const A0 = ps[i][key], B0 = ps[j][key] || A0; p[key] = [0, 1, 2].map((m) => A0[m] + (B0[m] - A0[m]) * f); }
    // lados direito/esquerdo
    for (const k of PAIRED) {
      if (!p[k]) continue;
      if (!p[k + 'R']) p[k + 'R'] = p[k].slice();
      if (!p[k + 'L']) p[k + 'L'] = [p[k][0], p[k][1], -p[k][2]];
    }
    // pontas dos pés
    for (const s of ['R', 'L']) {
      const ft = p['ft' + s], kn = p['kn' + s]; if (!ft || !kn) continue;
      let v = a.toe;
      if (!v) { const dx = ft[0] - kn[0], dy = ft[1] - kn[1], n = Math.hypot(dx, dy) || 1; v = [(dy / n) * 9, (-dx / n) * 9]; }
      p['toe' + s] = [ft[0] + v[0], ft[1] + v[1], ft[2]];
    }
    return p;
  }

  /* ---------- corpo ---------- */
  function bodyPrims(p, cam) {
    if (!p.shR) return [];
    const pr = [];
    const dR = cam(p.shR).d + cam(p.hipR).d, dL = cam(p.shL).d + cam(p.hipL).d;
    const cR = dR >= dL - 0.01 ? COL.near : COL.far, cL = dR >= dL - 0.01 ? COL.far : COL.near;
    for (const [s, c] of [['R', cR], ['L', cL]]) {
      pr.push(seg(p['sh' + s], p['el' + s], c, 7), seg(p['el' + s], p['ha' + s], c, 6), dot(p['ha' + s], 3.6, c));
      pr.push(seg(p['hip' + s], p['kn' + s], c, 9.5), seg(p['kn' + s], p['ft' + s], c, 7.5), seg(p['ft' + s], p['toe' + s], c, 5));
    }
    const ms = mid(p.shR, p.shL), mh = mid(p.hipR, p.hipL);
    pr.push(seg(ms, mh, COL.torso, 15), seg(p.shR, p.shL, COL.torso, 9), seg(p.hipR, p.hipL, COL.torso, 11));
    if (p.head) {
      const hd = [p.head[0], p.head[1], p.head[2] || 0];
      pr.push({ ...seg(ms, hd, COL.torso, 6), bias: 0.2 }, { ...dot(hd, 9.5, COL.skin), bias: 0.4 });
    }
    return pr;
  }

  /* ---------- render ---------- */
  function renderSvg(a, t, yaw, pitch) {
    const cam = camera(yaw, pitch), p = poseAt(a, t);
    let prims = [];
    for (const f of floorPrims()) prims.push(f);
    if (a.eq) prims = prims.concat(a.eq(p));
    if (!a.noBody) prims = prims.concat(bodyPrims(p, cam).map((x) => ({ ...x, body: true })));
    if (a.fg) prims = prims.concat(a.fg(p).map((x) => ({ ...x, bias: 0.3 })));
    const items = prims.map((pr) => {
      const q = pr.pts.map(cam);
      const d = pr.d != null ? pr.d : q.reduce((s, v) => s + v.d, 0) / q.length + (pr.bias || 0) + (pr.body ? 0.05 : 0);
      return { pr, q, d };
    });
    items.sort((x, y) => x.d - y.d);
    let s = '';
    for (const { pr, q } of items) {
      if (pr.k === 'seg') s += `<line x1="${r1(q[0].x)}" y1="${r1(q[0].y)}" x2="${r1(q[1].x)}" y2="${r1(q[1].y)}" stroke="${pr.c}" stroke-width="${pr.w}" stroke-linecap="${pr.cap}"/>`;
      else if (pr.k === 'dot') s += `<circle cx="${r1(q[0].x)}" cy="${r1(q[0].y)}" r="${pr.r}" fill="${pr.c}"/>`;
      else {
        const pts = (pr.k === 'hull' ? hull(q) : q).map((v) => `${r1(v.x)},${r1(v.y)}`).join(' ');
        s += pr.stroke && pr.k === 'poly' ? `<polygon points="${pts}" fill="none" stroke="${pr.c}" stroke-width="${pr.w || 2}"/>`
          : `<polygon points="${pts}" fill="${pr.c}" stroke="${pr.stroke ? '#0b0f14' : pr.c}" stroke-width="${pr.stroke ? 0.8 : 0.6}" stroke-linejoin="round"/>`;
      }
    }
    return s;
  }

  /* ---------- montagem e laço de animação ---------- */
  const live = new Set();
  let running = false, last = 0;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function loop(now) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    if (now - last >= 33) {
      last = now;
      for (const o of live) {
        if (!o.el.isConnected) { live.delete(o); continue; }
        if (o.el.offsetParent === null || o.vis === false) continue;
        o.yaw += (o.tYaw - o.yaw) * 0.18; o.pitch += (o.tPitch - o.pitch) * 0.18;
        if (!o.paused) o.t += dt * o.speed * 1.0 || 0.033 * o.speed;
        o.g.innerHTML = renderSvg(o.a, o.t, o.yaw, o.pitch);
      }
    }
    if (live.size) requestAnimationFrame(loop); else running = false;
  }

  function mount(el, key, opts = {}) {
    const a = A[key] || A.gen;
    const v = VIEWS[opts.view || a.view || 'lado'] || VIEWS.lado;
    el.innerHTML = '<svg viewBox="-5 -2 210 150" class="anim-svg" aria-hidden="true"><g></g></svg>';
    const o = { el, a, g: el.querySelector('g'), t: Math.random() * 0.5, speed: 1, yaw: v.yaw, pitch: v.pitch, tYaw: v.yaw, tPitch: v.pitch, paused: false };
    o.g.innerHTML = renderSvg(a, o.t, o.yaw, o.pitch);
    if (opts.interactive) {
      let sx = 0, sy = 0, y0 = 0, p0 = 0, drag = false;
      el.style.touchAction = 'none';
      el.addEventListener('pointerdown', (e) => { drag = true; sx = e.clientX; sy = e.clientY; y0 = o.tYaw; p0 = o.tPitch; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', (e) => {
        if (!drag) return;
        o.tYaw = y0 + (e.clientX - sx) * 0.6; o.tPitch = Math.max(-5, Math.min(75, p0 + (e.clientY - sy) * 0.4));
        o.yaw = o.tYaw; o.pitch = o.tPitch;
        if (reduce || !running) o.g.innerHTML = renderSvg(a, o.t, o.yaw, o.pitch);
      });
      const end = () => { drag = false; };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    }
    if ('IntersectionObserver' in window && !opts.interactive) {
      const io = new IntersectionObserver((es) => { for (const e of es) o.vis = e.isIntersecting; });
      io.observe(el);
    }
    if (!reduce || opts.interactive) {
      live.add(o);
      if (!running) { running = true; last = 0; requestAnimationFrame(loop); }
    }
    return {
      setView(name) { const w = VIEWS[name]; if (w) { o.tYaw = w.yaw; o.tPitch = w.pitch; } },
      setSpeed(s) { o.speed = s; },
      toggle() { o.paused = !o.paused; return o.paused; },
    };
  }

  window.Anim = { mount, keys: Object.keys(A), views: Object.keys(VIEWS) };
})();
