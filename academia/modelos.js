/* Origem: mapa 3D da academia. As partes que se movem (banco, braços, barra, plataforma) ficam em
   grupos com nome, criados por k.g(nome, eixo, fn): o mapa mostra tudo parado e o academia3d.js move.
   Modelos 3D dos aparelhos. Cada função monta um aparelho em metros, no centro da
   própria área, com +z = frente. Recebe um "kit" de formas simples. */
window.MODELOS = (() => {
  const T = THREE;
  const mat = (c, r = .6, m = .1) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const P = {
    preto: mat(0x474d53), estofo: mat(0x2b2f33, .75, 0), cinza: mat(0x9c9684, .5, .3), aco: mat(0xc9ced1, .3, .7),
    peso: mat(0x3a3d40), azul: mat(0x1d49b8, .45), verm: mat(0xe2452f, .45), verde: mat(0x12805f, .45), amar: mat(0xffc814, .5),
    laranja: mat(0xf47a16, .5), branco: mat(0xf1efe9, .7, 0), rosa: mat(0xe96a78, .6, 0), menta: mat(0x7fcbb0, .6, 0), tela: mat(0x11181c, .2, .3),
    vidro: new T.MeshStandardMaterial({ color: 0xa9d5de, transparent: true, opacity: .28, roughness: .1, side: T.DoubleSide, depthWrite: false })
  };
  const box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 20), up = new T.Vector3(0, 1, 0);
  // o x local cresce para a direita de quem olha o aparelho de costas; por isso o sinal trocado
  const pt = p => new T.Vector3(-p[0], p[1], p[2]);
  function kit(g) {
    const add = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const k = {
      // parte móvel: gira/desliza em torno do ponto "eixo"; dentro dela valem as mesmas coordenadas do aparelho
      g(nome, eixo, f) { const o = new T.Group(), i = new T.Group(); o.name = nome; o.position.copy(pt(eixo)); i.position.copy(o.position).negate(); o.userData.base = o.position.clone(); o.add(i); g.add(o); f(kit(i)); return o; },
      // caixa: tamanho, centro, rotação x
      b(w, h, d, x, y, z, m = P.preto, rx = 0, ry = 0, rz = 0) { const o = add(box, m); o.scale.set(w, h, d); o.position.set(-x, y, z); o.rotation.set(rx, -ry, -rz); return o; },
      // barra redonda entre dois pontos
      t(a, b, r = .02, m = P.preto) { const A = pt(a), B = pt(b), v = B.clone().sub(A), o = add(cyl, m); o.scale.set(r, v.length(), r); o.position.copy(A).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(up, v.normalize()); return o; },
      // viga quadrada entre dois pontos
      v(a, b, s = .07, m = P.preto) { const A = pt(a), B = pt(b), o = add(box, m), L = A.distanceTo(B); o.scale.set(s, s, L); o.position.copy(A).lerp(B, .5); o.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(B, A, Math.abs(B.x - A.x) + Math.abs(B.z - A.z) < .001 ? new T.Vector3(0, 0, 1) : up)); return o; },
      s(r, x, y, z, m, half) { const o = add(new T.SphereGeometry(r, 24, 14, 0, 6.3, 0, half ? 1.571 : 3.142), m); o.position.set(-x, y, z); return o; },
      // anilha com eixo em x
      p(r, x, y, z, m = P.azul, e = .035) { return k.t([x - e / 2, y, z], [x + e / 2, y, z], r, m); },
      halter(x, y, z, r = .055, m = P.preto, L = .26) { k.t([x, y, z - L / 2], [x, y, z + L / 2], .014, P.aco); k.t([x, y, z - L / 2], [x, y, z - L / 2 + .09], r, m); k.t([x, y, z + L / 2 - .09], [x, y, z + L / 2], r, m); },
      pilha(x, z, n = 14, w = .3) { for (let i = 0; i < n; i++) k.b(w, .042, .13, x, .16 + i * .05, z, P.peso); k.t([x - .09, .1, z], [x - .09, 1.7, z], .012, P.aco); k.t([x + .09, .1, z], [x + .09, 1.7, z], .012, P.aco); },
      torreK(x, z) { k.b(.34, 1.45, .74, x, .78, z); k.b(.36, 1.3, .6, x, .78, z, P.tela); k.b(.05, 1.0, .5, x, .75, z, P.estofo); for (const s of [-1, 1]) { k.b(.01, .95, .1, x + s * .186, .72, z + .05, P.aco); k.b(.012, .9, .05, x + s * .188, .72, z + .05, P.estofo); k.b(.012, .06, .16, x + s * .188, 1.36, z - .15, P.branco); } },
      torreC(x, z, h = 1.75) { for (const s of [-1, 1]) k.t([x + s * .24, 0, z], [x + s * .24, h - .2, z], .035, P.cinza); k.b(.5, .3, .08, x, h - .2, z, P.preto); k.t([x - .24, h - .2, z], [x, h, z], .035, P.cinza); k.t([x, h, z], [x + .24, h - .2, z], .035, P.cinza); k.pilha(x, z, 18); k.b(.56, .07, .12, x, .06, z, P.cinza); }
    };
    return k;
  }
  const M = {
    ombro(k) {
      const c = -.35; k.torreK(.78, 0); k.v([.7, .06, .1], [c, .06, .1]); k.v([c, .06, -.72], [c, .06, .7]);
      k.g('assento', [c, .5, .32], k => k.b(.4, .09, .4, c, .5, .32, P.estofo, -.1)); k.b(.32, .85, .09, c, .95, -.02, P.estofo, -.42); k.v([c, .06, .5], [c, .46, .38], .06, P.aco); k.t([c, .3, .43], [c + .16, .22, .45], .014);
      k.v([c, .06, -.7], [c, .82, -.7]); k.v([c, .5, -.7], [c, .75, -.12], .05);
      k.g('braco', [c, .8, -.7], k => { k.v([c, .8, -.7], [c, .95, -.42]); k.v([c - .4, .95, -.42], [c + .4, .95, -.42]); for (const s of [-1, 1]) { k.v([c + s * .4, .95, -.42], [c + s * .5, 1.12, -.1], .05); k.t([c + s * .34, 1.16, 0], [c + s * .58, 1.16, 0], .022, P.estofo); k.t([c + s * .5, 1.12, -.1], [c + s * .5, 1.16, .1], .02, P.estofo); } });
    },
    peck(k) {
      const c = .3; k.torreK(-.88, 0); k.v([-.8, .06, .1], [c, .06, .1]); k.v([c, .06, -.6], [c, .06, .6]); k.v([c, .06, -.1], [c, 1.95, -.2], .09); k.v([c, .06, -.55], [c, 1.95, -.3], .08);
      k.b(.62, .08, .4, c, 1.98, 0); k.b(.17, .55, .1, c, 1.02, -.04, P.estofo); k.v([c, .1, .25], [c, .4, .25], .06, P.aco); k.t([c, .32, .25], [c + .14, .26, .27], .014);
      k.g('assento', [c, .44, .24], k => k.b(.32, .07, .36, c, .44, .24, P.estofo));
      for (const s of [-1, 1]) k.g(s > 0 ? 'bracoD' : 'bracoE', [c + s * .22, 1.86, .12], k => {
        k.t([c + s * .22, 1.86, .12], [c + s * .22, 1.88, .12], .17, P.preto); k.t([c + s * .34, 1.74, .14], [c + s * .34, 1.84, .14], .018, P.azul); k.v([c + s * .22, 1.82, .12], [c + s * .7, 1.8, .2], .05); k.v([c + s * .7, 1.8, .2], [c + s * .82, 1.55, .22], .05); k.v([c + s * .82, 1.55, .22], [c + s * .8, 1.08, .217], .05);
        k.t([c + s * .7715, 1.09, .217], [c + s * .7715, .91, .217], .02, P.estofo); k.t([c + s * .8, 1.08, .217], [c + s * .7, 1.08, .217], .018, P.estofo); });
    },
    puxada(k) {
      k.b(.5, 1.55, .3, 0, .8, -.85); k.b(.08, 1.2, .02, 0, .8, -.69, P.tela); k.b(.12, .35, .02, -.17, 1.25, -.69, P.branco); k.b(.42, .1, .2, 0, 1.68, -.85);
      k.v([0, .06, -.9], [0, .06, .95], .08); k.v([0, .06, -.4], [0, 1.75, -.4], .09); k.v([0, 1.75, -.4], [0, 2.12, .1], .08); k.t([-.03, 2.2, .1], [.03, 2.2, .1], .08, P.preto);
      k.g('cabo', [0, 2.1, .12], k => k.t([0, 2.1, .12], [0, 1.88, .12], .012, P.aco));
      k.g('barra', [0, 1.86, .12], k => { k.t([-.4, 1.86, .12], [.4, 1.86, .12], .018); k.t([-.4, 1.86, .12], [-.62, 1.78, .12], .018); k.t([.4, 1.86, .12], [.62, 1.78, .12], .018); });
      k.t([-.03, .86, -.32], [.03, .86, -.32], .07, P.preto); k.g('puxador', [0, .86, -.16], k => { k.t([-.09, .86, -.16], [.09, .86, -.16], .016, P.aco); k.t([-.09, .86, -.16], [0, .86, -.22], .01, P.aco); k.t([.09, .86, -.16], [0, .86, -.22], .01, P.aco); });
      k.b(.34, .09, .62, 0, .5, .62, P.estofo); k.v([0, .06, .8], [0, .46, .8], .08); k.v([0, .06, .45], [0, .46, .45], .08); k.v([0, .62, -.4], [0, .62, .02], .07);
      for (const s of [-1, 1]) { k.t([s * .06, .64, .05], [s * .3, .64, .05], .085, P.estofo); k.t([0, .18, .1], [s * .25, .18, .1], .022, P.preto); } k.t([.012, .1, -.4], [.012, 1.75, -.5], .005, P.aco);
    },
    extensora(k) {
      const c = -.3; k.b(.4, 1.35, .3, .5, .72, -.3); k.b(.44, .2, .32, .5, 1.48, -.3); k.b(.12, 1, .02, .5, .72, -.14, P.laranja); k.b(.07, .95, .03, .5, .72, -.14, P.tela);
      k.v([c, .06, -.7], [c, .06, .5]); k.v([c, .06, 0], [.5, .06, 0]); k.b(.42, .1, .5, c, .5, .02, P.estofo, -.05); k.v([c, .06, .05], [c, .46, .05], .08);
      k.g('encosto', [c, .88, -.38], k => { k.b(.36, .55, .1, c, .88, -.38, P.estofo, -.25); k.v([c, .5, -.42], [c, .85, -.45], .06); }); k.v([c, .06, -.6], [c, .5, -.42], .06); k.t([c, .6, -.5], [c + .18, .6, -.5], .014, P.amar);
      k.t([.0, .62, .32], [.06, .62, .32], .15, P.preto); k.v([.03, .06, .1], [.03, .6, .3], .05); k.t([.06, .7, .3], [.1, .7, .3], .02, P.amar);
      k.g('perna', [.03, .62, .32], k => { k.v([.03, .62, .32], [.03, .293, .532], .05); k.t([c - .2, .293, .532], [.02, .293, .532], .075, P.estofo); k.t([.05, .34, .5], [.13, .38, .52], .018, P.amar); });
      k.g('trava', [c, .755, .24], k => k.t([c - .2, .755, .24], [0, .755, .24], .07, P.estofo));
    },
    legpress(k) {
      const c = -.2; k.torreC(.55, -.35, 1.95); k.v([c, .07, -.9], [c, .07, .85], .08, P.cinza); k.v([-.55, .05, -.75], [.5, .05, -.75], .08, P.cinza); k.v([-.65, .05, .8], [.4, .05, .8], .08, P.cinza);
      k.b(.46, .1, .45, c, .36, -.42, P.estofo, -.15); k.b(.46, .7, .1, c, .7, -.78, P.estofo, -.45); k.v([c, .07, -.5], [c, .32, -.45], .08, P.cinza); k.v([c, .07, -.85], [c, .6, -.86], .06, P.cinza);
      k.v([c, .05, .75], [c, 1.34, .5], .08, P.cinza); k.v([c - .38, 1.34, .48], [c + .38, 1.34, .48], .07, P.cinza);
      for (const s of [-1, 1]) { k.t([c + s * .34, 1.33, .47], [c + s * .34, .52, -.2], .018, P.aco); k.v([c + s * .34, .07, -.2], [c + s * .34, .54, -.2], .05, P.cinza); k.v([c, .07, -.2], [c + s * .34, .07, -.2], .05, P.cinza); k.t([c + s * .27, .32, -.4], [c + s * .27, .47, -.36], .016, P.preto); k.t([c, .72, .62], [c + s * .45, .72, .62], .02, P.aco); for (let i = 0; i < 3; i++) k.p(.19, c + s * (.2 + i * .05), .72, .62); k.p(.14, c + s * .25, .38, .69, s < 0 ? P.preto : P.azul); }
      k.g('plataforma', [c, .86, .04], k => { k.b(.62, .5, .05, c, .86, .04, P.preto, -.75); for (const s of [-1, 1]) k.b(.07, .16, .07, c + s * .34, .84, .06, P.cinza, .69); });
    },
    adutor(k) {
      k.torreC(0, -.72); k.v([0, .06, -.7], [0, .06, .85], .07, P.cinza); k.v([0, .06, .82], [0, .8, .72], .07, P.cinza); k.b(.38, .1, .42, 0, .5, .37, P.estofo); k.b(.38, .7, .09, 0, .9, .62, P.estofo, .25); k.v([0, .8, .72], [0, .95, .55], .06, P.cinza); k.t([0, .8, .8], [0, .86, .84], .03);
      k.t([0, .17, .1], [0, .2, .1], .22, P.cinza); k.t([0, .1, .1], [0, .45, .1], .04, P.cinza); k.v([0, .4, .1], [0, .4, .4], .06, P.cinza); k.t([0, .2, .16], [.13, .27, .2], .016);
      for (const s of [-1, 1]) k.g(s > 0 ? 'coxaD' : 'coxaE', [s * .096, .5, .42], k => { k.v([s * .05, .4, .35], [s * .15, .36, .02], .04, P.cinza); k.v([s * .15, .36, .02], [s * .16, .15, -.2], .035, P.cinza); k.t([s * .08, .15, -.2], [s * .26, .15, -.2], .02); k.g(s > 0 ? 'almofadaD' : 'almofadaE', [s * .06, .62, .04], k => { k.b(.08, .3, .2, s * .06, .64, .04, P.estofo); k.v([s * .06, .5, .04], [s * .1, .37, .08], .035, P.cinza); }); });
    },
    estacao(k) {
      for (const s of [-1, 1]) {
        k.v([s * .72, .06, -.75], [s * .72, .06, .75], .09, P.cinza); for (const z of [-.35, .3]) k.t([s * .72, .06, z], [s * .72, 2.2, z], .05, P.cinza); k.b(.05, .28, .65, s * .72, 2.05, -.02);
        const g = z => { for (let i = 0; i < 14; i++) k.b(.13, .042, .3, s * .72, .2 + i * .05, z, P.peso); }; g(-.02); k.t([s * .72, .2, -.1], [s * .72, 1.95, -.1], .012, P.aco); k.t([s * .72, .2, .06], [s * .72, 1.95, .06], .012, P.aco);
        k.b(.02, .6, .55, s * .8, .5, -.02); k.v([s * .72, .1, .68], [s * .72, 2.1, .6], .06); { const h = s < 0 ? .75 : 1.75; k.g(s > 0 ? 'poliaD' : 'poliaE', [s * .72, h, .7], k => { k.b(.09, .16, .1, s * .72, h, .66, P.peso); k.t([s * .75, h, .74], [s * .69, h, .74], .07, P.preto); k.t([s * .78, h + .04, .66], [s * .84, h + .04, .66], .014, P.aco); }); } k.v([s * .72, 2.12, -.4], [s * .72, 2.12, .65], .06, P.cinza);
        k.t([s * .72, .06, -.62], [s * .72, 2.15, -.62], .02, P.preto); k.b(.05, .3, .2, s * .72, 1.55, -.62, P.cinza); k.t([s * .72, 1.55, -.62], [s * .98, 1.55, -.62], .025, P.aco);
      }
      k.b(1.44, .1, .1, 0, 2.15, .3, P.cinza); k.b(1.44, .06, .06, 0, 2.15, -.6, P.cinza); k.t([-.72, 1.55, -.62], [.72, 1.55, -.62], .016, P.aco); k.t([-.3, 2.1, .45], [.3, 2.1, .45], .02, P.aco); for (const s of [-1, 1]) k.t([s * .3, 2.1, .45], [s * .42, 1.98, .6], .02); k.b(1.3, .03, .3, 0, .12, 0);
    },
    supino(k) {
      for (const s of [-1, 1]) { k.v([s * .55, .04, -.75], [s * .55, .04, -.2], .08); k.v([s * .55, .04, -.35], [s * .55, 1.2, -.4], .09); k.v([s * .55, 1.18, -.4], [s * .55, 1.02, -.68], .06); k.v([s * .55, 1.02, -.68], [s * .55, .04, -.75], .06); k.b(.06, .1, .12, s * .55, .95, -.3); k.p(.2, s * .72, .62, -.6); k.p(.2, s * .76, .62, -.6); }
      k.v([-.55, .2, -.55], [.55, .2, -.55], .07); k.g('barra', [0, .98, -.28], k => { k.t([-1, .98, -.28], [1, .98, -.28], .015, P.aco); for (const s of [-1, 1]) { k.p(.12, s * .8, .98, -.28, P.preto); k.p(.03, s * .84, .98, -.28, P.aco); } }); k.b(.3, .09, 1.2, 0, .47, .15, P.estofo); k.v([0, .02, .65], [0, .42, .6], .07); k.v([0, .38, .6], [0, .2, -.55], .06);
    },
    // conferido na foto: a pessoa senta de costas para a torre e apoia os braços na almofada, virada para a sala
    scott(k) {
      for (const s of [-1, 1]) k.v([s * .24, .04, -.65], [s * .24, 1.9, -.65], .07, P.cinza); k.b(.5, .24, .1, 0, 1.78, -.65); k.pilha(0, -.65, 12); for (const s of [-1, 1]) k.t([s * .3, 1.82, -.65], [s * .34, 1.82, -.65], .07, P.cinza);
      k.v([0, .08, -.6], [0, .08, .6], .07, P.cinza); k.v([-.25, .06, .6], [.25, .06, .6], .06, P.preto); k.v([0, .08, .14], [0, .84, .1], .07, P.cinza); k.b(.5, .4, .07, 0, .9, .01, P.estofo, -.75);
      k.v([0, .08, -.22], [0, .3, -.22], .06, P.aco); k.t([0, .26, -.22], [.14, .2, -.22], .014); k.g('assento', [0, .5, -.24], k => { k.b(.34, .07, .28, 0, .5, -.24, P.estofo); k.v([0, .3, -.22], [0, .48, -.22], .05, P.cinza); });
      k.g('alavanca', [0, .87, .1], k => { k.t([.29, .87, .1], [.33, .87, .1], .15, P.cinza); k.v([.31, .87, .1], [.31, .645, .345], .035, P.aco); k.t([-.24, .645, .345], [.31, .645, .345], .015, P.aco); for (const s of [-1, 1]) k.t([s * .12, .645, .345], [s * .23, .645, .345], .02, P.estofo); });
    },
    banco(k) { k.v([0, .06, -.6], [0, .4, .35], .06); k.v([0, .4, .35], [0, .05, .6], .06); k.v([-.25, .04, -.62], [.25, .04, -.62], .05); k.v([-.2, .04, .62], [.2, .04, .62], .05); k.b(.3, .08, .3, 0, .48, .38, P.estofo, -.12); k.b(.32, .8, .08, 0, .86, .06, P.estofo, -.28); k.v([0, .2, -.2], [0, .7, 0], .05, P.aco); },
    bancow(k) { k.b(.95, .08, .3, -.12, .45, .15, P.estofo); k.b(.3, .08, .3, .52, .46, .15, P.estofo); k.v([-.5, .04, .15], [.3, .4, .15], .06); k.v([.65, .04, .15], [.2, .4, .15], .06); for (const s of [-1, 1]) { k.v([s * .28, .03, -.35], [s * .28, .92, -.35], .05); k.v([s * .28, .04, -.5], [s * .28, .04, -.1], .05); k.t([s * .15, .93, -.35], [s * .6, .93, -.35], .013, P.aco); } k.v([-.28, .6, -.35], [.28, .6, -.35], .04); k.t([-.15, .93, -.35], [0, .96, -.35], .013, P.aco); k.t([0, .96, -.35], [.15, .93, -.35], .013, P.aco); },
    halteres(k) { for (const y of [.05, .33, .6]) k.b(1.9, .03, .42, 0, y, 0, P.branco); for (const x of [-.94, -.3, .3, .94]) k.b(.03, .58, .42, x, .32, 0, P.branco); for (let i = 0; i < 10; i++) { k.halter(-.82 + i * .18, .7, 0, .08, P.preto, .32); k.t([-.82 + i * .18, .7, .161], [-.82 + i * .18, .7, .164], .05, i % 3 ? P.aco : P.amar); } },
    torre(k) { k.b(.3, 1.3, .3, 0, .66, 0); k.t([0, 0, 0], [0, .05, 0], .26); for (let i = 0; i < 10; i++) for (const s of [-1, 1]) k.halter(s * .19, .14 + i * .125, 0, .055 - i * .002, P.peso, .34); },
    leves(k) { for (const s of [-1, 1]) { k.v([s * .28, .03, -.2], [s * .28, .03, .2], .04); k.v([s * .12, .03, 0], [s * .05, 1.32, 0], .03); } for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const y = .15 + i * .125, c = i < 2 || i == 9 ? P.azul : P.preto; k.t([s * .06, y, 0], [s * .24, y, 0], .012, P.aco); k.s(.05, s * .06, y, 0, c); k.s(.05, s * .24, y, 0, c); } },
    barras(k) { for (const z of [-.3, 0, .3]) k.v([-.4, .04, z], [.4, .04, z], .06, P.cinza); k.v([-.3, .04, -.3], [-.3, .04, .3], .05, P.cinza); [[-.3, -.3, 1.7], [-.05, -.3, 1.7], [.2, -.3, 1.5], [-.3, 0, 1.2], [-.05, 0, 1.6], [.2, 0, .7], [-.3, .3, .5], [-.05, .3, .6], [.2, .3, .5]].forEach(([x, z, h]) => { k.t([x, .02, z], [x, .3, z], .03, P.cinza); k.t([x, .1, z], [x, h, z], .013, P.aco); }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.v([.42, .2 + i * .22, .35], [.42 + s * (.22 - i * .05), .24 + i * .22, .35], .03); k.v([.42, .02, .35], [.42, .75, .35], .04); },
    cavalete(k) { for (const s of [-1, 1]) { k.v([s * .45, .04, -.28], [s * .45, .04, .28], .06, P.cinza); k.v([s * .45, .04, 0], [s * .45, 1.38, 0], .06, P.cinza); k.v([s * .45, 1.3, 0], [s * .45, 1.36, .1], .04); k.t([s * .45, .1, -.2], [s * .45, .35, -.1], .018, P.cinza); k.t([s * .45, .1, .2], [s * .45, .35, .1], .018, P.cinza); } },
    anilhas(k) { for (const s of [-1, 1]) k.v([-.3, .04, s * .25], [.3, .04, s * .25], .06, P.cinza); k.v([0, .04, -.25], [0, .04, .25], .06, P.cinza); k.v([0, .04, 0], [0, 1.15, 0], .08, P.cinza); k.t([0, 1.15, 0], [0, 1.35, 0], .022, P.aco); [[.32, .2, P.azul, 4], [.68, .16, P.preto, 5], [.98, .12, P.verm, 5]].forEach(([y, r, m, n]) => { k.t([-.36, y, 0], [.36, y, 0], .018, P.aco); for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.p(r, s * (.07 + i * .045), y, 0, m === P.verm && i == 1 ? P.verde : m); }); },
    elasticos(k) { k.b(1.2, .4, .03, 0, 1.45, -.03, mat(0x4c3d35)); [[-.5, .5, P.azul], [-.4, .9, mat(0x6b3fa0)], [-.27, .6, P.rosa], [.05, .9, P.verde], [.17, .95, P.laranja]].forEach(([x, l, m]) => k.b(.06, l, .02, x, 1.5 - l / 2, .02, m)); for (let i = 0; i < 4; i++) k.t([.28 + i * .09, 1.5, .02], [.28 + i * .09, 1.3 - i % 2 * .1, .06], .016); },
    bosu(k) { k.t([0, 0, 0], [0, .05, 0], .32); k.s(.3, 0, .05, 0, P.laranja, 1).scale.y = .8; },
    bike(k) { k.v([-.25, .04, .5], [.25, .04, .5], .06); k.v([-.25, .04, -.45], [.25, .04, -.45], .06); k.v([0, .06, .5], [0, .06, -.45], .05); k.v([0, .1, -.4], [0, .75, .3], .08); k.v([0, .5, .05], [0, .95, -.38], .06); k.p(.24, 0, .38, .3, P.aco, .04); k.b(.08, .2, .55, .06, .36, .05); k.g('selim', [0, .99, -.4], k => { k.b(.2, .06, .26, 0, .99, -.4, P.estofo); k.v([0, .7, -.3], [0, .98, -.4], .035, P.aco); }); k.t([0, .8, -.32], [.09, .8, -.32], .02, P.verm); k.v([0, .75, .3], [0, 1.08, .36], .05, P.aco); for (const s of [-1, 1]) { k.t([0, 1.08, .36], [s * .2, 1.1, .4], .018); k.t([s * .2, 1.1, .4], [s * .2, 1.2, .62], .018); } k.g('pedal', [0, .38, 0], k => { for (const s of [-1, 1]) k.v([s * .08, .38, 0], [s * .08, .38 + s * .17, 0], .03, P.aco); }); for (const s of [-1, 1]) k.g(s > 0 ? 'pedalD' : 'pedalE', [s * .15, .38 + s * .17, 0], k => k.b(.1, .03, .2, s * .15, .38 + s * .17, 0)); k.b(.03, .5, .02, .05, .45, -.02, P.amar, .8); },
    esteira(k) { k.b(.52, .05, 1.65, 0, .17, -.15, P.estofo); for (const s of [-1, 1]) { k.b(.12, .1, 1.7, s * .32, .17, -.15, P.preto); k.b(.02, .05, 1.6, s * .39, .14, -.15, P.amar); k.v([s * .36, .15, .55], [s * .33, 1.12, .8], .07); k.v([s * .33, 1.08, .75], [s * .33, 1.02, .28], .05); } k.b(.76, .2, .42, 0, .23, .75); k.b(.74, .24, .05, 0, 1.2, .8, P.preto, .5); k.b(.36, .15, .02, 0, 1.215, .77, P.tela, .5); },
    eliptico(k) { k.v([-.25, .05, -.85], [.25, .05, -.85], .07); for (const s of [-1, 1]) { k.v([s * .14, .07, -.85], [s * .14, .07, .3], .05, P.aco); k.v([s * .17, .12, -.7], [s * .17, .4, .4], .045); k.g(s > 0 ? 'pedalD' : 'pedalE', [s * .17, .3, -.2], k => k.b(.16, .05, .38, s * .17, .3, -.2)); k.g(s > 0 ? 'bracoD' : 'bracoE', [s * .2, .45, .45], k => { k.t([s * .2, .45, .45], [s * .26, 1.1, .4], .022); k.t([s * .26, 1.1, .4], [s * .26, 1.5, .2], .024, P.estofo); }); } k.p(.32, 0, .4, .55, P.peso, .2); k.v([0, .1, .8], [0, 1.25, .55], .09); k.b(.3, .22, .06, 0, 1.33, .52, P.tela, .4); k.v([-.25, .04, .85], [.25, .04, .85], .07); },
    espaldar(k) { for (const s of [-1, 1]) { k.v([s * .43, .02, -.12], [s * .43, 2.25, -.12], .06); k.v([s * .43, 2.25, -.25], [s * .43, 2.25, .3], .05); k.v([s * .43, 2.0, -.12], [s * .43, 2.25, .12], .04); } for (let i = 0; i < 9; i++) k.t([-.43, .3 + i * .21, -.12], [.43, .3 + i * .21, -.12], .018); k.v([-.43, 2.25, .3], [.43, 2.25, .3], .05); },
    trx(k) { M.espaldar(k); k.b(.04, .55, .02, .2, 1.95, .3, P.amar); k.b(.03, .7, .02, .14, 1.35, .3); k.b(.03, .7, .02, .26, 1.35, .3); k.b(.03, .35, .02, .14, .85, .3, P.amar); k.b(.03, .35, .02, .26, .85, .3, P.amar); for (const x of [.14, .26]) k.t([x - .05, .64, .3], [x + .05, .64, .3], .018); k.b(.7, .14, .45, -.9, .07, .3, P.estofo); },
    caixa(k) { k.b(.7, .5, .5, 0, .25, 0, P.branco); },
    kettle(k) { for (const y of [.03, .28, .52, .76]) k.b(1.4, .03, .38, 0, y, 0, P.branco); for (const x of [-.7, -.35, 0, .35, .7]) k.b(.03, .76, .38, x, .39, 0, P.branco); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) k.b(.24, .11, .24, -.52 + c * .35, .1 + r * .245, .02); [[.56, .13, P.rosa], [.18, .1, mat(0x5a2c50)]].forEach(([x, r, m]) => k.s(r, x, .77 + r, 0, m)); [[.36, P.azul], [.02, P.azul], [-.16, P.menta], [-.34, P.menta], [-.5, P.rosa], [-.62, P.rosa]].forEach(([x, m], i) => { const r = i > 3 ? .05 : .08; k.s(r, x, .77 + r, .03, m); k.t([x - r * .7, .77 + r * 1.7, .03], [x - r * .5, .77 + r * 2.6, .03], .012, m); k.t([x + r * .7, .77 + r * 1.7, .03], [x + r * .5, .77 + r * 2.6, .03], .012, m); k.t([x - r * .5, .77 + r * 2.6, .03], [x + r * .5, .77 + r * 2.6, .03], .012, m); }); },
    colchao(k) { for (let i = 0; i < 3; i++) k.b(1.5, .04, .65, i * .03, .025 + i * .045, 0, P.estofo); },
    trampolim(k) { const o = k.t([0, .47, -.02], [0, .5, .1], .33, P.estofo), g = new T.Mesh(new T.TorusGeometry(.45, .02, 8, 36), P.preto); g.position.set(0, .48, .04); g.rotation.x = -.24; o.parent.add(g); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; k.t([Math.cos(a) * .32, .48 + Math.sin(a) * .31, .04 - Math.sin(a) * .07], [Math.cos(a) * .45, .48 + Math.sin(a) * .44, .04 - Math.sin(a) * .1], .008, P.aco); } }
  };
  return { M, P, kit, mat };
})();
