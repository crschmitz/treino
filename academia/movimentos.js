/* movimentos.js — como o boneco se mexe em cada aparelho real da academia.
 * Medidas em metros, nas coordenadas do aparelho (as mesmas de modelos.js): x = lado, y = altura, z = frente do aparelho.
 * O boneco tem a altura da pessoa (b.H). Cada pose diz onde ficam quadril, mãos e pés; cotovelos e joelhos são calculados
 * (cinemática inversa), então braços e pernas nunca esticam nem encolhem.
 *   q: quadril | a: inclinação do tronco (+ = para a frente) | f: para onde a pessoa olha (1 = +z, -1 = -z)
 *   m: mão e pe: tornozelo (o outro lado é espelhado); use mD/mE e peD/peE para lados diferentes
 *   c / j: para onde apontam cotovelo e joelho | ponta: direção da ponta do pé
 * u vai de 0 a 1 (esforço) e volta. mus: músculos acesos em laranja. */
window.MOVIMENTOS = (() => {
  'use strict';
  const { P } = window.MODELOS, { sin, cos, hypot, PI } = Math, R = PI / 180;
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const corpo = (H) => ({ H, T: .288 * H, sh: .115 * H, hp: .055 * H, U: .186 * H, F: .19 * H, C: .245 * H, S: .246 * H, pe: .042 * H, perna: .491 * H, braco: .376 * H, pernaPe: .53 * H });
  const ombro = (p, b, s = 1) => [p.q[0] + s * b.sh, p.q[1] + b.T * cos(p.a), p.q[2] + p.f * b.T * sin(p.a)];
  const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // maior u em que o membro ainda alcança (deixa sempre uma folga: não travar cotovelo/joelho)
  const ate = (fn, max) => { let u = 0; for (let i = 1; i <= 60; i++) { if (fn(i / 60) > max) break; u = i / 60; } return u; };
  // ponta do antebraço, com o cotovelo parado: g = graus a partir de "para baixo", subindo pela frente
  const arco = (c, L, g, f) => [c[0], c[1] - L * cos(g * R), c[2] + f * L * sin(g * R)];
  const desl = (g, x, y, z) => g && g.position.set(g.userData.base.x - x, g.userData.base.y + y, g.userData.base.z + z);
  const vai = (g, p) => g && g.position.set(-p[0], p[1], p[2]);
  const colchonete = (k) => k.b(.66, .04, 1.9, 0, .02, 0, P.estofo);

  const DE_PE = (b, z = 0, x = 0, f = 1) => ({ q: [x, b.pernaPe, z], a: 0, f, pe: [.09, b.pe, z], j: [0, 0, f] });
  const SENTADO = (b, y, z, f = 1) => ({ q: [0, y, z], a: 0, f, pe: [.13, b.pe, z + f * b.C * .98], j: [.1, 1, f * .4] });
  const DEITADO = (b, y, z) => ({ q: [0, y, z], a: -90 * R, f: 1 });
  // em pé com halteres, na frente da torre de halteres
  const HALTERES = { maq: 'halteres-torre', posMaq: [.75, 0, -.75], alvo: [0, .95, 0], r: 3.1, vista: '34' };
  const rosca = (eixo, uD, uE) => ({ ...HALTERES, mus: ['biceps', 'antebraco'], prop: { D: eixo, E: eixo }, dur: [1.2, 2],
    pose(u, b, c, t) { const p = DE_PE(b), o = ombro(p, b), e = [o[0] + .03, o[1] - b.U, o[2] + .02], g = (v) => 12 + 122 * v; return { ...p, mD: arco(e, b.F, g(uD(u, t)), 1), mE: arco([-e[0], e[1], e[2]], b.F, g(uE(u, t)), 1), c: [.1, -.3, -1] }; } });
  const alterna = (t, lado) => { const f = (t / 3.2) % 2, k = f - lado; return k >= 0 && k < 1 ? .5 - .5 * cos(2 * PI * k) : 0; };
  // peck deck: o pegador anda num círculo em volta do eixo de cima
  const PECK = { maq: 'peck-deck', alvo: [.3, 1.05, .15], r: 3.5 };
  const peckMao = (g) => [.22 + .56 * cos(g * R), 1, .12 + .56 * sin(g * R)];
  const peck = (f, g0, g1, mus, vista) => ({ ...PECK, mus, vista, cx: .3, dur: [1.3, 2.2],
    pose(u, b) { const p = { ...SENTADO(b, 1.07 - b.T, .15, f), a: 0 }, g = g0 + (g1 - g0) * u; return { ...p, pe: [.17, b.pe, .15 + f * b.C * (f > 0 ? 1 : .35)], j: [.4, .6, f], m: peckMao(g), c: [.8, -.25, f > 0 ? -.3 : .1], g }; },
    partes(g, p, b) { desl(g('assento'), 0, 1.07 - b.T - .095 - .475, 0); for (const s of [1, -1]) { const o = g(s > 0 ? 'bracoD' : 'bracoE'); if (o) o.rotation.y = s * (p.g - 10) * R; } } });
  const legPress = (alto, lado) => ({ maq: 'leg-press', alvo: [-.1, .72, -.1], r: 3.5, vista: 'lado', cx: -.2, dur: [1.4, 2.4], mus: alto ? ['gluteo', 'posterior', 'quadriceps'] : ['quadriceps', 'gluteo'],
    calc(b) { // curso da plataforma: do joelho a ~90° até quase esticar, sem travar
      const at = (s) => [0, .795 + alto * .73 + s * .773, -.03 - alto * .68 + s * .634], q = [0, .5, -.47], d = (s) => dist(at(s), q); let s0 = -.25, s1 = -.25; while (d(s0) < b.perna * .66) s0 += .005; while (d(s1) < b.perna * .95) s1 += .005; return { at, s0, s1 }; },
    pose(u, b, c) { const s = c.s0 + (c.s1 - c.s0) * u, k = c.at(s); return { q: [0, .5, -.47], a: -.47, f: 1, pe: [lado, k[1], k[2]], ponta: [.12, .73, -.68], j: [.3, 1, -.4], m: [.27, .44, -.37], c: [.6, -.4, -1], s }; },
    partes(g, p) { desl(g('plataforma'), 0, p.s * .773, p.s * .634); } });
  const adutor = (fora) => ({ maq: 'adutor-abdutor', alvo: [0, .7, .15], r: 3.2, vista: 'frente34', mus: fora ? ['gluteoLado'] : ['adutores'], dur: [1.3, 2.2],
    pose(u, b) { const g = fora ? 10 + 25 * u : 36 - 26 * u, q = [0, .64, .4], jo = [b.hp + b.C * sin(g * R), .6, .4 - b.C * cos(g * R)]; return { q, a: -.2, f: -1, pe: [jo[0] + .04, .25, jo[2] - .23], j: [sin(g * R), .6, -1], m: [.2, .58, .3], c: [.7, -.2, .8], g }; },
    partes(g, p) { for (const s of [1, -1]) { const L = s > 0 ? 'D' : 'E', o = g('coxa' + L), a = g('almofada' + L); if (o) o.rotation.y = s * (p.g - 10) * R; if (a) desl(a, fora ? s * .2 : -s * .02, 0, 0); } } });
  // cadeira extensora/flexora: a canela gira em volta do eixo da máquina, na altura do joelho
  const EXT = { maq: 'extensora-flexora', cx: -.3, alvo: [-.1, .7, .1], r: 3.2, vista: '34e', dur: [1.2, 2.4] };
  const perna = (mus, g0, g1, lado) => ({ ...EXT, mus,
    pose(u, b) { const g = g0 + (g1 - g0) * u, jo = [0, .62, .32], qz = .32 - b.C; return { q: [0, .64, qz], a: -.22, f: 1, pe: [b.hp + .02, jo[1] - b.S * cos(g * R), jo[2] + b.S * sin(g * R)], j: [0, 1, .6], m: [.24, .56, qz + .1], c: [.6, -.2, -1], g }; },
    partes(g, p, b) { const o = g('perna'); if (o) o.rotation.x = -(p.g + lado * 17.9 - 33) * R; desl(g('encosto'), 0, 0, .32 - b.C + .15); const t = g('trava'); if (t) t.visible = lado < 0; } });
  const passo = (b, t, vel, amp, sobe) => { const w = (k) => { const a = t * vel + k * PI; return [.08, b.pe + .2 + Math.max(0, -sin(a)) * sobe, cos(a) * amp]; }; return { D: w(0), E: w(1) }; };

  const M = {
    supino: { maq: 'supino', alvo: [0, .8, .1], r: 3.7, vista: '34', mus: ['peito', 'triceps', 'ombro'], dur: [1.2, 2.4],
      pose(u, b) { const oz = -.2, q = [0, .61, oz + b.T], cima = .61 + b.braco * .93, y = .61 + .16 + (cima - .77) * u, z = oz + .12 * (1 - u); return { ...DEITADO(b, .61, q[2]), pe: [.3, b.pe, q[2] + b.C * .95], j: [.2, 1, .2], m: [.19 * b.H + .02, y, z], c: [.8, -.8, .45], z }; },
      partes(g, p) { vai(g('barra'), [0, p.m[1], p.m[2]]); } },
    puxada: { maq: 'puxada-remada', alvo: [0, 1.15, .15], r: 4, vista: '34c', mus: ['costas', 'biceps'], dur: [1.4, 2.4],
      calc(b) { const o = [b.sh, .635 + b.T * .99, .5]; let y = 1.2; while (hypot(.42 - o[0], y - o[1], .26 - o[2]) < b.braco * .96) y += .005; return { y }; },
      pose(u, b, c) { const y0 = .635 + b.T - .06; return { ...SENTADO(b, .635, .5, -1), a: -.05 - .2 * u, pe: [.17, b.pe + .02, .5 - b.C + .08], j: [.1, 1, -1], m: [.42, c.y + (y0 - c.y) * u, .25 + .06 * u], c: [.5, -1, .25 + .3 * u] }; },
      partes(g, p) { vai(g('barra'), [0, p.m[1], p.m[2]]); }, cabos: (p) => [[[0, 2.1, .12], [0, p.m[1], p.m[2]]]] },
    remada: { maq: 'puxada-remada', alvo: [0, .95, .25], r: 3.9, vista: '34c', mus: ['costas', 'biceps'], dur: [1.3, 2.2],
      pose(u, b) { const q = [0, .635, .8], a = .16 - .2 * u, z1 = q[2] - .2, o = q[2] - b.T * sin(.16), z0 = o - b.braco * .9; return { q, a, f: -1, pe: [.19, .25, .17], ponta: [0, .85, -.5], j: [.2, 1, 0], m: [.08, .9 + .02 * u, z0 + (z1 - z0) * u], c: [.25, -1, .7] }; },
      partes(g, p) { vai(g('puxador'), [0, p.m[1], p.m[2]]); }, cabos: (p) => [[[0, .86, -.25], [0, p.m[1], p.m[2] - .06]]] },
    desenv: { maq: 'desenvolvimento', cx: -.35, alvo: [-.05, .95, 0], r: 3.4, vista: '34', mus: ['ombro', 'triceps'], dur: [1.3, 2.4],
      calc(b) { const y = 1.085 - b.T * .913, h = (g) => [.45, .8 + .787 * sin(g * R), -.7 + .787 * cos(g * R)], p = { q: [0, y, .28 - (y - .62) * .4], a: -.42, f: 1 }, o = ombro(p, b); return { p, h, g1: 27 + 45 * ate((u) => dist(h(27 + 45 * u), o), b.braco * .97) }; },
      pose(u, b, c) { const g = 27 + (c.g1 - 27) * u; return { ...c.p, pe: [.17, b.pe, c.p.q[2] + b.C * .97], j: [.1, 1, .4], m: c.h(g), c: [.55, -1, .1], g }; },
      partes(g, p) { desl(g('assento'), 0, p.q[1] - .095 - .545, 0); const o = g('braco'); if (o) o.rotation.x = -(p.g - 27) * R; } },
    voador: peck(1, 14, 104, ['peito', 'ombro'], 'frente34'),
    crucifixoInv: peck(-1, -80, 8, ['ombroTras', 'costasAlto'], 'tras34'),
    legA: legPress(0, .13), legB: legPress(.1, .2),
    extensora: perna(['quadriceps'], 2, 78, 1), flexora: perna(['posterior'], 76, -12, -1),
    abdutora: adutor(true), adutora: adutor(false),
    triceps: { maq: 'polia-dupla', alvo: [.6, 1.1, 1], r: 3.5, vista: 'tras34t', cx: .72, mus: ['triceps'], dur: [1.1, 2.2],
      pose(u, b) { const p = { ...DE_PE(b, 1.28, 0, -1), a: .08 }, o = ombro(p, b), e = [.17, o[1] - b.U * .99, o[2] - .02], h = arco(e, b.F, 98 - 86 * u, -1); return { ...p, m: [.06 + .08 * u, h[1], h[2]], c: [.15, -.3, 1] }; },
      partes(g) { desl(g('poliaD'), 0, .27, 0); }, cabos: (p) => { const n = [0, p.m[1] + .17, p.m[2] - .1]; return [[[0, 2, .78], n], [n, p.m, .012], [n, [-p.m[0], p.m[1], p.m[2]], .012]]; } },
    roscaScott: { maq: 'banco-scott', alvo: [0, .95, -.1], r: 3.4, vista: '34', mus: ['biceps', 'antebraco'], dur: [1.2, 2.6],
      pose(u, b) { const y = 1.1 - b.T * .985, oz = .1 - Math.sqrt(Math.max(.02, b.U * b.U - .054)), p = { q: [0, y, oz - b.T * .17], a: .17, f: 1 }, h = arco([.17, .87, .1], .333, 47 + 88 * u, 1); return { ...p, pe: [.2, b.pe, p.q[2] + b.C * .9], j: [.35, 1, .5], m: h, c: [0, -1, .9], g: 47 + 88 * u }; },
      partes(g, p) { desl(g('assento'), 0, p.q[1] - .095 - .535, -.02); const o = g('alavanca'); if (o) o.rotation.x = -(p.g - 47) * R; } },
    // peso livre
    rosca: rosca('x', (u) => u, (u) => u), roscaMartelo: rosca('z', (u) => u, (u) => u), roscaAlt: rosca('x', (u, t) => alterna(t, 0), (u, t) => alterna(t, 1)),
    elevLateral: { ...HALTERES, vista: 'frente34', mus: ['ombro'], prop: { D: 'z', E: 'z' }, dur: [1.2, 2.4],
      pose(u, b) { const p = DE_PE(b), o = ombro(p, b), g = (12 + 72 * u) * R, L = b.braco * .96; return { ...p, a: .06, m: [o[0] + L * sin(g), o[1] - L * cos(g), .1], c: [.2, .1, -1] }; } },
    afundo: { ...HALTERES, vista: 'lado', alvo: [0, .8, 0], mus: ['quadriceps', 'gluteo'], prop: { D: 'z', E: 'z' }, dur: [1.4, 2.2],
      pose(u, b) { const h = b.perna * (.62 + .27 * u) + b.pe, p = { q: [0, h, -.02], a: .06, f: 1 }, o = ombro(p, b); return { ...p, peD: [.1, b.pe, .36], peE: [-.1, b.pe + .06, -.46], pontaE: [0, -.55, .8], j: [0, 0, 1], m: [o[0] + .05, o[1] - b.braco * .97, o[2]], c: [0, 0, -1] }; } },
    stiff: { ...HALTERES, vista: 'lado', alvo: [0, .8, 0], mus: ['posterior', 'gluteo'], prop: { D: 'x', E: 'x' }, dur: [1.6, 2.4],
      pose(u, b) { const v = 1 - u, p = { q: [0, b.pernaPe - .05 * v - .01, -.2 * v], a: (4 + 62 * v) * R, f: 1 }, o = ombro(p, b); return { ...p, pe: [.1, b.pe, 0], j: [0, 0, 1], m: [.17, o[1] - b.braco * .96, o[2] - .1 * v + .06 * u], c: [.3, 0, -1] }; } },
    goblet: { maq: 'kettlebells', posMaq: [0, 0, -1], alvo: [0, .8, 0], r: 3.3, vista: '34', mus: ['quadriceps', 'gluteo'], prop: { U: 'y' }, dur: [1.4, 2.4],
      pose(u, b) { const v = 1 - u, p = { q: [0, b.pernaPe - .02 - (b.pernaPe - .5) * v * .92, -.24 * v], a: (3 + 27 * v) * R, f: 1 }, o = ombro(p, b); return { ...p, pe: [.19, b.pe, 0], ponta: [.35, 0, 1], j: [.4, 0, 1], m: [.055, o[1] - .16, o[2] + .24], c: [.35, -1, .1] }; } },
    tricepsFrances: { maq: 'banco-regulavel', alvo: [0, 1.05, .1], r: 3.3, vista: '34', mus: ['triceps'], prop: { U: 'y' }, dur: [1.2, 2.6],
      pose(u, b) { const p = { ...SENTADO(b, .615, .3), a: -.16 }, o = ombro(p, b), e = [.13, o[1] + b.U * .96, o[2] + .08], h = arco(e, b.F, 180 + (1 - u) * 105 + 6, 1); return { ...p, m: [.045, h[1], h[2]], c: [.35, 1, .5] }; } },
    crucifixo: { maq: 'banco-barra-w', giroMaq: 90, posMaq: [0, 0, 0], alvo: [0, .7, .1], r: 3.5, vista: '34', mus: ['peito'], prop: { D: 'z', E: 'z' }, dur: [1.4, 2.6],
      pose(u, b) { const q = [0, .575, .35], p = DEITADO(b, q[1], q[2]), o = [b.sh, q[1], q[2] - b.T], g = (6 + 76 * u) * R, L = b.braco * .93; return { ...p, pe: [.28, b.pe, q[2] + .4], j: [.2, 1, .3], m: [o[0] + L * cos(g), o[1] + .03 + L * sin(g), o[2] + .04], c: [.4, -1, .5] }; } },
    tricepsTesta: { maq: 'banco-barra-w', giroMaq: 90, alvo: [0, .75, .1], r: 3.5, vista: '34', mus: ['triceps'], prop: { W: 1 }, dur: [1.2, 2.6],
      pose(u, b) { const q = [0, .575, .35], p = DEITADO(b, q[1], q[2]), o = [b.sh, q[1], q[2] - b.T], e = [.17, o[1] + b.U * .97, o[2] - .04], g = 180 + (1 - u) * 96, h = arco(e, b.F, g, 1); return { ...p, pe: [.28, b.pe, q[2] + .4], j: [.2, 1, .3], m: [.13, h[1], h[2]], c: [.2, .5, 1] }; } },
    sentar: { maq: 'banco-regulavel', alvo: [0, .85, .3], r: 3.4, vista: 'lado', mus: ['quadriceps', 'gluteo'], dur: [1.6, 2.6],
      pose(u, b) { const pz = .36 + b.C * .92, p = { q: mix([0, .62, .36], [0, b.pernaPe - .01, pz], u), a: (6 + 34 * sin(PI * Math.pow(u, .7))) * R, f: 1 }, o = ombro(p, b); return { ...p, pe: [.13, b.pe, pz], j: [.15, .3, 1], m: [.1, o[1] - .12, o[2] + .5], c: [.3, -1, 0] }; } },
    panturrilha: { maq: 'espaldar-1', alvo: [0, .95, .2], r: 3.6, vista: '34c', mus: ['panturrilha'], dur: [1, 2], extra: (k) => k.b(.7, .14, .34, 0, .07, .34, P.estofo),
      pose(u, b) { const y = b.pe + .1 + .1 * u; return { q: [0, y + b.perna * .985, .32], a: .03, f: -1, pe: [.1, y, .28], ponta: [0, .28 - .95 * u, -1], j: [0, 0, -1], m: [.25, 1.35, -.1], c: [.4, -1, .3] }; } },
    // colchonete
    prancha: { maq: 'colchonetes', posMaq: [-1.35, 0, -.3], extra: colchonete, alvo: [0, .3, 0], r: 3, vista: 'lado', mus: ['abdomen'], dur: [1.6, 1.6],
      pose(u, b) { const y = .07 + b.U, a = 90 * R - .18; return { q: [0, y - b.T * .18 + .01 * u, 0], a, f: -1, pe: [.08, .15, b.perna * .98], ponta: [0, -1, -.35], j: [0, -1, 0], m: [.1, .08, -b.T - b.F * .95], c: [.15, -1, .25] }; } },
    pranchaLateral: { maq: 'colchonetes', posMaq: [-1.35, 0, -.3], extra: colchonete, alvo: [0, .4, 0], r: 3.1, vista: 'direita', mus: ['abdomen'], dur: [1.6, 1.6],
      pose(u, b) { const e = .2, up = [0, sin(e), -cos(e)], lado = [0, -cos(e), -sin(e)], fr = [1, 0, 0], sy = .06 + b.U + b.sh, q = [0, sy - b.T * sin(e) + .012 * u, 0], oz = -b.T * cos(e), z = Math.sqrt(Math.max(.1, (b.perna * .985) ** 2 - (q[1] - .1) ** 2));
        return { q, a: 0, f: 1, eixos: { up, lado, fr }, peD: [0, .09, z], peE: [0, .17, z], ponta: [1, 0, .15], j: [1, 0, 0], mD: [b.F, .08, oz - .02], cD: [-.6, -1, 0], mE: [.05, q[1] + .16, -.02], cE: [.2, 1, 0] }; } },
    abdominal: { maq: 'colchonetes', posMaq: [1.35, 0, -.3], extra: colchonete, alvo: [0, .3, 0], r: 2.9, vista: 'lado', mus: ['abdomen'], dur: [1.2, 2],
      pose(u, b) { const a = (-86 + 21 * u) * R, p = { q: [0, .13, 0], a, f: 1 }, o = ombro(p, b), L = .12 * b.H; return { ...p, cab: .25 * u, pe: [.13, .11, .42], j: [0, 1, 0], m: [.07, o[1] + L * cos(a) + .02, o[2] + L * sin(a)], c: [1, .25, 0] }; } },
    elevPernas: { maq: 'colchonetes', posMaq: [1.35, 0, -.3], extra: colchonete, alvo: [0, .4, .1], r: 3.1, vista: 'lado', mus: ['abdomen'], dur: [1.5, 2.6],
      pose(u, b) { const g = (10 + 70 * u) * R, L = b.perna * .97; return { ...DEITADO(b, .14, 0), pe: [.06, .14 + L * sin(g), L * cos(g)], ponta: [0, .8, .6], j: [0, 1, -.4], m: [.27, .07, .06], c: [.6, .2, 0] }; } },
    deadbug: { maq: 'colchonetes', posMaq: [1.35, 0, -.3], extra: colchonete, alvo: [0, .4, 0], r: 3.1, vista: '34', mus: ['abdomen'], livre: true,
      pose(u, b, c, t) { const d = alterna(t, 0), e = alterna(t, 1), oz = -b.T, br = (v) => { const g = (90 - 72 * v) * R; return [.14 + b.sh * .3, .17 + b.braco * .95 * sin(g), oz - b.braco * .95 * cos(g)]; }, pn = (v) => mix([.1, .16 + b.C, b.S * .98], [.1, .24, b.perna * .96], v), neg = (p) => [-p[0], p[1], p[2]];
        return { ...DEITADO(b, .14, 0), mD: br(d), mE: neg(br(e)), peD: pn(e), peE: neg(pn(d)), ponta: [0, .9, .3], j: [0, 1, -.3], c: [.4, 0, 1] }; } },
    bicicleta: { maq: 'colchonetes', posMaq: [1.35, 0, -.3], extra: colchonete, alvo: [0, .35, 0], r: 3, vista: '34', mus: ['abdomen'], livre: true,
      pose(u, b, c, t) { const w = .5 - .5 * cos(t * PI / 1.7), a = -60 * R, gi = (w - .5) * .7, up = [0, cos(a), sin(a)], lado = [cos(gi), -sin(a) * -sin(gi), cos(a) * sin(gi)], fr = [lado[1] * up[2] - lado[2] * up[1], lado[2] * up[0] - lado[0] * up[2], lado[0] * up[1] - lado[1] * up[0]].map((v) => -v);
        const q = [0, .14, 0], o = [0, q[1] + b.T * up[1], b.T * up[2]], L = .12 * b.H, n = [0, o[1] + L * up[1], o[2] + L * up[2]], pn = (v) => mix([.08, .33, .2], [.08, .27, b.perna * .95], v); const E = pn(1 - w); E[0] *= -1;
        return { q, a, f: 1, eixos: { up, lado, fr: fr[1] < 0 ? fr.map((v) => -v) : fr }, peD: pn(w), peE: E, ponta: [0, .5, .8], j: [0, 1, -.2], m: [.08, n[1], n[2]], c: [1, .4, .2] }; } },
    // aquecimento e cardio
    aqA: { maq: 'elasticos', posMaq: [0, 0, -.7], alvo: [0, 1, 0], r: 3, vista: 'frente34', mus: ['ombroTras'], dur: [1.1, 1.8],
      pose(u, b) { const p = DE_PE(b), o = ombro(p, b), e = [o[0] + .01, o[1] - b.U * .99, .02], g = (4 + 66 * u) * R; return { ...p, m: [e[0] + b.F * sin(g), e[1], e[2] + b.F * cos(g)], c: [.05, -.4, -1] }; }, cabos: (p) => [[p.m, [-p.m[0], p.m[1], p.m[2]], .012, 'laranja']] },
    aqB: { maq: 'colchonetes', posMaq: [0, 0, -1], alvo: [0, 1, 0], r: 3.6, vista: '34', mus: ['ombro'], livre: true,
      pose(u, b, c, t) { const p = DE_PE(b), o = ombro(p, b), g = t * 2, L = b.braco * .96, s = (k) => Math.max(0, sin(t * 2 + k * PI)), pe = (x, v) => [x, b.pe + .3 * v, .22 * v]; return { ...p, m: [o[0] + .07, o[1] - L * cos(g), L * sin(g)], peD: pe(.09, s(0)), peE: pe(-.09, s(1)), c: [.6, -.2, -.6] }; } },
    esteira: { maq: 'esteira-1', alvo: [0, .95, .05], r: 4, vista: '34c', mus: ['quadriceps', 'panturrilha'], livre: true,
      pose(u, b, c, t) { const s = passo(b, t, 4.6, .27, .09), sw = .16 * cos(t * 4.6), o = .2 + b.pernaPe + b.T - .02; s.E[0] *= -1; return { q: [0, .19 + b.pernaPe - .02 + .012 * cos(t * 9.2), -.12], a: .05, f: 1, peD: [s.D[0], s.D[1], s.D[2] - .12], peE: [s.E[0], s.E[1], s.E[2] - .12], j: [0, 0, 1], mD: [.22, o - .4, .06 - sw], mE: [-.22, o - .4, .06 + sw], c: [.3, -.5, -1] }; } },
    bike: { maq: 'bike', alvo: [0, .85, 0], r: 3.4, vista: 'lado', mus: ['quadriceps', 'gluteo'], livre: true,
      calc(b) { const L = b.perna * .955; return { y: .21 + b.pe + .03 + Math.sqrt(L * L - .36 * .36) }; },
      pose(u, b, c, t) { const g = t * 5, ped = (k) => [.15, .38 + .17 * cos(g + k * PI), .17 * sin(g + k * PI)], D = ped(0), E = ped(1), p = { q: [0, c.y, -.36], a: .72, f: 1 }; return { ...p, peD: [.13, D[1] + b.pe + .02, D[2] - .05], peE: [-.13, E[1] + b.pe + .02, E[2] - .05], j: [.05, .4, 1], m: [.2, 1.16, .42], c: [.4, -1, 0], g, D, E }; },
      partes(g, p) { desl(g('selim'), 0, p.q[1] - .095 - 1.02, 0); const o = g('pedal'); if (o) o.rotation.x = p.g; vai(g('pedalD'), p.D); vai(g('pedalE'), [-.15, p.E[1], p.E[2]]); } },
    eliptico: { maq: 'eliptico', alvo: [0, 1, 0], r: 3.9, vista: '34c', mus: ['quadriceps', 'gluteo'], livre: true,
      pose(u, b, c, t) { const g = t * 4, k = (n) => [.17, .33 + .08 * sin(g + n * PI), -.2 + .2 * cos(g + n * PI)], D = k(0), E = k(1), gir = .16 * cos(g), mao = (s) => { const r = hypot(.95, -.21), a0 = Math.atan2(-.21, .95) - s * gir; return [.26, .45 + r * cos(a0), .45 + r * sin(a0)]; }, mD = mao(1), mE = mao(-1); mE[0] *= -1; return { q: [0, .25 + b.pernaPe - .03, -.22], a: .08, f: 1, peD: [.14, D[1] + b.pe + .03, D[2] - .04], peE: [-.14, E[1] + b.pe + .03, E[2] - .04], j: [0, 0, 1], mD, mE, c: [.6, -1, -.3], D, E, gir }; },
      partes(g, p) { vai(g('pedalD'), p.D); vai(g('pedalE'), [-.17, p.E[1], p.E[2]]); const d = g('bracoD'), e = g('bracoE'); if (d) d.rotation.x = -p.gir; if (e) e.rotation.x = p.gir; } },
  };
  return { M, corpo, ombro, dist };
})();
