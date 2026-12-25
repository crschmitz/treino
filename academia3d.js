/* academia3d.js — mapa 3D da academia e boneco usando a máquina real (WebGL, com three.js local).
 * O three.js é pesado: só é carregado quando alguém abre o mapa ou uma máquina. Tudo funciona offline (veja sw.js).
 *   Academia3D.maquina(el, exercicio, { altura, passos }) → { setView, setSpeed, toggle, marcas }
 *   Academia3D.aparelho(el, id) → { mostra(id) } (só o aparelho, girando)
 *   Academia3D.mapa(el, { itens, sel, aoTocar, porta, mini }) → { focar, tudo } (mini: visto de cima, só o caminho até sel)
 *   Academia3D.miniatura(el, exercicio, { altura }) → boneco pequeno na máquina real, sem toque (as listas de exercícios)
 * Os dois devolvem uma Promise, que falha se o aparelho não tiver WebGL (o app mostra a animação simples). */
window.Academia3D = (() => {
  'use strict';
  const BASE = 'academia/';
  let carregando = null, T, D;
  const script = (src) => new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); erro(new Error('Não carregou: ' + src)); }; document.head.append(s); });
  const tenta = (src) => script(src).catch(() => new Promise((r) => setTimeout(r, 400)).then(() => script(src))); // uma segunda chance se a rede falhar
  function carrega() {
    carregando ||= (async () => {
      if (!window.THREE) await tenta(BASE + 'three.min.js');
      if (!window.MODELOS) await tenta(BASE + 'modelos.js');
      if (!window.MOVIMENTOS) await tenta(BASE + 'movimentos.js');
      const r = await fetch(BASE + 'academia.json'); if (!r.ok) throw new Error('Mapa não encontrado');
      D = await r.json(); T = window.THREE;
    })().catch((e) => { carregando = null; throw e; });
    return carregando;
  }
  const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- palco: tela, câmera, toque e laço (comum aos dois) ---------- */
  const renderizador = (cv) => {
    const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    return r;
  };
  // mini: palco sem tela própria, desenhado pelo renderizador único das miniaturas (veja miniatura)
  function palco(el, { sombra = 1024, mini = false } = {}) {
    let cv = null, pinos = null;
    if (!mini) { el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="pinos"></div>'; el.classList.add('palco3d'); cv = el.firstChild; pinos = el.lastChild; }
    const r = mini ? rMini() : renderizador(cv);
    const cena = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .05, 150);
    cena.add(new T.HemisphereLight(0xffffff, 0x8fa0ad, 2));
    const sol = new T.DirectionalLight(0xfff1d8, 2.4); sol.castShadow = true; sol.shadow.mapSize.set(sombra, sombra); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; cena.add(sol, sol.target);
    const p = { el, cv, r, cena, cam, sol, V: { x: 0, y: 1, z: 0, th: 0, ph: 1.2, r: 4 }, G: {}, sujo: true, rotulos: [], antes: null, vivo: true };
    p.irJa = () => { Object.assign(p.V, p.G); p.sujo = true; };
    p.poeRotulos = (L) => { if (mini) return; pinos.innerHTML = L.map((q) => `<div class="${q.cls}"></div>`).join(''); p.rotulos = L.map((q, i) => { const e = pinos.children[i]; e.textContent = q.txt; return { ...q, el: e }; }); p.sujo = true; };
    if (mini) {
      p.quadro = (dt) => { const { V, G } = p; for (const k in G) V[k] = G[k]; if (p.antes) p.antes(dt); const s = Math.sin(V.ph); p.cam.position.set(V.x + V.r * s * Math.sin(V.th), V.y + V.r * Math.cos(V.ph), V.z + V.r * s * Math.cos(V.th)); p.cam.lookAt(V.x, V.y, V.z); r.render(cena, cam); };
      p.inicia = p.irJa; p.fim = () => {}; return p;
    }
    const mede = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); p.sujo = true; if (p.aoMedir) p.aoMedir(); };
    const ro = new ResizeObserver(mede); ro.observe(el);
    const v3 = new T.Vector3(); let ant = 0;
    p.fim = () => { p.vivo = false; ro.disconnect(); cena.traverse((o) => { if (o.isMesh && o.userData.meu) o.geometry.dispose(); }); r.dispose(); r.forceContextLoss(); };
    cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
    cv.addEventListener('webglcontextrestored', () => { p.sujo = true; });
    p.quadro = (dt) => {
      const { V, G } = p; let mv = false;
      for (const k in G) { const d = G[k] - V[k]; if (Math.abs(d) > .0008) { V[k] += calmo ? d : d * Math.min(1, dt * 9); mv = true; } else V[k] = G[k]; }
      const anda = p.antes ? p.antes(dt) : false; if (!mv && !anda && !p.sujo) return; p.sujo = false;
      const s = Math.sin(V.ph); cam.position.set(V.x + V.r * s * Math.sin(V.th), V.y + V.r * Math.cos(V.ph), V.z + V.r * s * Math.cos(V.th));
      if (V.ph < .05) cam.up.set(-Math.sin(V.th), 0, -Math.cos(V.th)); else cam.up.set(0, 1, 0);
      cam.lookAt(V.x, V.y, V.z); cam.updateMatrixWorld(); if (p.aoCamera) p.aoCamera();
      r.render(cena, cam); const W = el.clientWidth, H = el.clientHeight;
      for (const q of p.rotulos) { v3.set(...q.p).project(cam); const on = v3.z < 1 && (!q.se || q.se()); q.el.style.display = on ? '' : 'none'; if (!on) continue; const hw = q.el.offsetWidth / 2, x = lim((v3.x + 1) / 2 * W, hw + 4, W - hw - 4); q.el.style.transform = `translate(${x - hw}px,${(1 - v3.y) / 2 * H - q.el.offsetHeight / 2}px)`; }
    };
    const laco = (now) => {
      if (!p.vivo) return; if (!el.isConnected) { p.fim(); return; }
      requestAnimationFrame(laco); const dt = ant ? Math.min(.1, (now - ant) / 1000) : .016; ant = now;
      if (el.offsetParent !== null && !document.hidden) p.quadro(dt);
    };
    p.inicia = () => { mede(); p.irJa(); requestAnimationFrame(laco); };
    // toque: um dedo gira, dois dedos aproximam e arrastam
    p.gestos = ({ rMin, rMax, phMax = 1.5, pan = false, toque }) => {
      const ps = new Map(); let mov = 0, dist = 0; cv.style.touchAction = p.fixo ? 'pan-y' : 'none'; p.fixa = (on) => { p.fixo = on; cv.style.touchAction = on ? 'pan-y' : 'none'; };
      const arrasta = (dx, dy) => { if (!pan) return; const k = p.V.r / el.clientHeight * .8, c = Math.cos(p.V.th), s = Math.sin(p.V.th); p.G.x = lim(p.G.x - (dx * c + dy * s) * k, -1, 10); p.G.z = lim(p.G.z + (dx * s - dy * c) * k, -1, 27); };
      cv.addEventListener('wheel', (e) => { if (p.fixo) return; e.preventDefault(); p.G.r = lim(p.G.r * Math.exp(e.deltaY * .0012), rMin, rMax); }, { passive: false });
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ps.set(e.pointerId, [e.clientX, e.clientY]); mov = ps.size > 1 ? 99 : 0; dist = 0; });
      cv.addEventListener('pointermove', (e) => {
        const q = ps.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; mov += Math.abs(dx) + Math.abs(dy); ps.set(e.pointerId, [e.clientX, e.clientY]); if (p.fixo) return;
        if (ps.size === 2) { const [a, b] = [...ps.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) p.G.r = lim(p.G.r * dist / n, rMin, rMax); dist = n; arrasta(dx / 2, dy / 2); }
        else if (pan && p.G.ph < .05) arrasta(dx, dy); else { p.G.th -= dx * .008; p.G.ph = lim(p.G.ph - dy * .006, .15, phMax); }
      });
      const fim = (e) => { if (!ps.delete(e.pointerId)) return; dist = 0; if (e.type === 'pointerup' && mov < 8 && toque) { const b = cv.getBoundingClientRect(); toque((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); } };
      cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    };
    return p;
  }

  /* ---------- boneco ---------- */
  const COR = { pele: 0xe8edf3, camisa: 0xb4c1d1, calca: 0x3f5068, tenis: 0x20262e, luz: 0xf5930b };
  function boneco(b, mus) {
    const g = new T.Group(), m = {}; for (const k in COR) m[k] = new T.MeshStandardMaterial({ color: COR[k], roughness: .65 });
    m.luz.emissive.set(0xb45309); m.luz.emissiveIntensity = .45;
    const H = b.H, X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), mt = new T.Matrix4();
    const malha = (geo, mat) => { const o = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; o.userData.meu = true; g.add(o); return o; };
    const v = (p) => new T.Vector3(-p[0], p[1], p[2]);
    const bola = (r, mat) => malha(new T.SphereGeometry(r * H, 20, 14), mat);
    const osso = (r1, r2, L, mat) => malha(new T.CylinderGeometry(r2 * H, r1 * H, L, 18), mat); // r1 = começo do membro
    // posiciona: y ao longo de "eixo", z o mais perto possível de "frente"
    const poe = (o, c, eixo, frente) => { Y.copy(eixo).normalize(); X.crossVectors(Y, frente); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); mt.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(mt); o.position.copy(c); };
    const perfil = [[.03, -.05], [.088, -.03], [.098, .06], [.088, .24], [.084, .36], [.094, .55], [.108, .74], [.112, .86], [.098, .95], [.06, 1.01], [.02, 1.03]].map(([r, y]) => new T.Vector2(r * H, y * b.T));
    const tronco = malha(new T.LatheGeometry(perfil, 28), m.camisa); tronco.scale.z = .64;
    const quadril = bola(.088, m.calca); quadril.scale.set(1.08, .75, .8);
    const pescoco = osso(.032, .03, .09 * H, m.pele), cabeca = bola(.062, m.pele); cabeca.scale.set(.88, 1.18, 1); const nariz = bola(.012, m.pele);
    const L = {};
    for (const s of ['D', 'E']) L[s] = { ombro: bola(.043, m.camisa), braco: osso(.036, .027, b.U, m.pele), cot: bola(.0275, m.pele), ante: osso(.027, .02, b.F, m.pele), mao: bola(.03, m.pele),
      coxa: osso(.056, .037, b.C, m.calca), jo: bola(.0385, m.calca), can: osso(.035, .023, b.S, m.pele), tor: bola(.026, m.pele), pe: malha(new T.CapsuleGeometry(.027 * H, .092 * H, 4, 12), m.tenis) };
    // músculos: elipsoides sobre o membro ou o tronco
    const M = []; const musculo = (onde, s, pos, esc) => { const o = bola(1, m.luz); o.scale.set(...esc); M.push({ o, onde, s, pos }); };
    const TR = { peito: [[.048, .76, .05], [.05, .038, .03]], costas: [[.062, .62, -.044], [.036, .078, .026]], costasAlto: [[.045, .84, -.045], [.045, .04, .026]], abdomen: [[.022, .36, .042], [.024, .075, .016]], gluteo: [[.045, -.06, -.05], [.045, .045, .035]], gluteoLado: [[.082, .02, -.012], [.026, .05, .04]] };
    const ME = { biceps: ['braco', .5, -1, [.026, .058, .022], .015], triceps: ['braco', .48, 1, [.027, .062, .022], .016], antebraco: ['ante', .3, 1, [.024, .05, .018], .008], quadriceps: ['coxa', .52, 1, [.043, .085, .03], .022], posterior: ['coxa', .55, -1, [.04, .085, .028], .024], panturrilha: ['can', .28, -1, [.03, .058, .024], .017], adutores: ['coxa', .4, 0, [.026, .085, .036], .028] };
    for (const k of mus || []) for (const s of ['D', 'E']) { if (TR[k]) musculo('tronco', s, TR[k][0], TR[k][1]); else if (ME[k]) musculo(k, s, null, ME[k][3]); else if (k === 'ombro' || k === 'ombroTras') musculo(k, s, null, [.043, .05, .043]); }
    const un = (a) => a.clone().normalize();
    function ik(a, alvo, l1, l2, polo) { // devolve a articulação do meio e a ponta (limitada ao alcance)
      const d = alvo.clone().sub(a), n = lim(d.length(), Math.abs(l1 - l2) + .01, (l1 + l2) * .9985); d.normalize();
      const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = polo.clone().addScaledVector(d, -polo.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 1, 0).addScaledVector(d, -d.y); p.normalize();
      return { meio: a.clone().addScaledVector(d, x).addScaledVector(p, h), fim: a.clone().addScaledVector(d, n), fora: p };
    }
    function pose(p) {
      const f = p.f, up = p.eixos ? un(v(p.eixos.up)) : new T.Vector3(0, Math.cos(p.a), f * Math.sin(p.a)), fr = p.eixos ? un(v(p.eixos.fr)) : new T.Vector3(0, -Math.sin(p.a), f * Math.cos(p.a)), la = p.eixos ? un(v(p.eixos.lado)) : new T.Vector3(-1, 0, 0);
      const cx = p.cx || 0, q = v([p.q[0] + cx, p.q[1], p.q[2]]), onde = (l, y, z) => q.clone().addScaledVector(la, l).addScaledVector(up, y).addScaledVector(fr, z);
      poe(tronco, q, up, fr); poe(quadril, onde(0, .005, 0), up, fr);
      const cu = un(up.clone().addScaledVector(fr, p.cab || 0)), pc = onde(0, b.T * 1.03, .004 * H); poe(pescoco, pc.clone().addScaledVector(cu, .02 * H), cu, fr);
      const cb = pc.clone().addScaledVector(cu, .105 * H).addScaledVector(fr, .012 * H); poe(cabeca, cb, cu, fr); nariz.position.copy(cb).addScaledVector(un(fr.clone().addScaledVector(cu, -(p.cab || 0))), .064 * H);
      const J = {};
      for (const [s, k] of [['D', 1], ['E', -1]]) {
        const o = L[s], esp = (a) => v([k * a[0] + cx, a[1], a[2]]), dir = (a) => v([k * a[0], a[1], a[2]]), abs = (a) => v([a[0] + cx, a[1], a[2]]);
        const om = onde(k * b.sh, b.T, 0), al = p['m' + s] ? abs(p['m' + s]) : esp(p.m), br = ik(om, al, b.U, b.F, p['c' + s] ? v(p['c' + s]) : dir(p.c));
        const jq = onde(k * b.hp, 0, 0), pa = p['pe' + s] ? abs(p['pe' + s]) : esp(p.pe), pn = ik(jq, pa, b.C, b.S, dir(p.j));
        const meio = (a, c, t = .5) => a.clone().lerp(c, t), eixo = (a, c) => c.clone().sub(a);
        o.ombro.position.copy(om); poe(o.braco, meio(om, br.meio), eixo(om, br.meio), br.fora); o.cot.position.copy(br.meio); poe(o.ante, meio(br.meio, br.fim, .46), eixo(br.meio, br.fim), br.fora); o.mao.position.copy(br.fim);
        poe(o.coxa, meio(jq, pn.meio), eixo(jq, pn.meio), pn.fora); o.jo.position.copy(pn.meio); poe(o.can, meio(pn.meio, pn.fim), eixo(pn.meio, pn.fim), pn.fora); o.tor.position.copy(pn.fim);
        const canela = un(eixo(pn.fim, pn.meio)), pt = p['ponta' + s] ? dir(p['ponta' + s]) : p.ponta ? (p.eixos ? v(p.ponta) : dir(p.ponta)) : p.solto ? pn.fora.clone() : new T.Vector3(-k * .12, 0, f); if (p.g != null && !p.ponta && /^(perna)$/.test(p.tipo || '')) pt.copy(canela).cross(new T.Vector3(1, 0, 0)).multiplyScalar(-1);
        pt.normalize(); const sola = canela.clone().addScaledVector(pt, -canela.dot(pt)); if (sola.lengthSq() < .001) sola.copy(fr); sola.normalize();
        poe(o.pe, pn.fim.clone().addScaledVector(pt, .042 * H).addScaledVector(sola, -.014 * H), pt, sola);
        J[s] = { om, br, jq, pn };
      }
      for (const { o, onde: w, s, pos } of M) {
        const k = s === 'D' ? 1 : -1, j = J[s];
        if (w === 'tronco') poe(o, onde(k * pos[0] * H, pos[1] * b.T, pos[2] * H), up, fr);
        else if (w === 'ombro' || w === 'ombroTras') poe(o, j.om.clone().addScaledVector(la, k * .006 * H).addScaledVector(fr, (w === 'ombro' ? .006 : -.014) * H), un(j.br.meio.clone().sub(j.om)), fr);
        else { const c = ME[w], [a, z, fora] = c[0] === 'braco' ? [j.om, j.br.meio, j.br.fora] : c[0] === 'ante' ? [j.br.meio, j.br.fim, j.br.fora] : c[0] === 'coxa' ? [j.jq, j.pn.meio, j.pn.fora] : [j.pn.meio, j.pn.fim, j.pn.fora]; poe(o, a.clone().lerp(z, c[1]).addScaledVector(c[2] ? fora : la, (c[2] || -k) * c[4] * H), z.clone().sub(a), fora); }
      }
      return J;
    }
    return { g, pose };
  }

  /* ---------- máquina com o boneco ---------- */
  const ANG = { frente: 0, frente34: .7, '34': .95, lado: 1.5, direita: -1.5, tras: Math.PI, tras34: 2.45, tras34t: 1.95, '34c': -.95, '34e': -.8 };
  async function maquina(el, ex, opts = {}) {
    await carrega();
    const { M, corpo } = window.MOVIMENTOS, d = M[ex]; if (!d) throw new Error('Sem movimento para ' + ex);
    const b = corpo(lim((+opts.altura || 172) / 100, 1.4, 2.05)), calc = d.calc ? d.calc(b) : null, p = palco(el, opts.mini ? { mini: true, sombra: 512 } : {});
    const { kit, P, mat } = window.MODELOS, info = D.equipamentos.find((e) => e.id === d.maq);
    const chao = new T.Mesh(new T.CircleGeometry(2.6, 48), mat(0x3f6a83, .9, 0)); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; p.cena.add(chao);
    const mq = new T.Group(); window.MODELOS.M[info.tipo](kit(mq)); if (d.posMaq) mq.position.set(-d.posMaq[0], d.posMaq[1], d.posMaq[2]); if (d.giroMaq) mq.rotation.y = d.giroMaq * Math.PI / 180; p.cena.add(mq);
    if (d.extra) { const g = new T.Group(); d.extra(kit(g)); p.cena.add(g); }
    const pv = (a) => new T.Vector3(-a[0], a[1], a[2]);
    const partes = (n) => mq.getObjectByName(n) || null; if (d.cabos && partes('cabo')) partes('cabo').visible = false; if (ex === 'remada' && partes('cabo')) partes('cabo').visible = true;
    const bon = boneco(b, d.mus); p.cena.add(bon.g);
    // objetos na mão: x, y, z = direção do cabo do halter; U = um só com as duas mãos; W = barra W
    const obj = {}; for (const k of ['D', 'E', 'U', 'W']) if (d.prop && d.prop[k]) { const g = new T.Group(), kk = kit(g); if (k === 'W') { kk.t([-.45, 0, 0], [.45, 0, 0], .013, P.aco); for (const s of [-1, 1]) for (const n of [0, 1]) kk.p(.09, s * (.36 + n * .04), 0, 0, P.preto); } else { kk.halter(0, 0, 0, .06, P.preto, .28); if (d.prop[k] === 'x') g.rotation.y = Math.PI / 2; if (d.prop[k] === 'y') g.rotation.x = Math.PI / 2; } p.cena.add(g); obj[k] = g; }
    const fios = [], cabo = (i, [a, z, r = .008, cor]) => { const o = fios[i] ||= (() => { const n = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8), cor ? P[cor] : P.preto); n.userData.meu = true; p.cena.add(n); return n; })(), A = pv(a), Z = pv(z), v = Z.clone().sub(A); o.scale.set(r, v.length(), r); o.position.copy(A).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); };
    let t = 0, vel = 1, pausa = false; const [sobe, desce] = d.dur || [1.5, 1.5], S1 = .5, S2 = .35, ciclo = sobe + S1 + desce + S2, suave = (x) => .5 - .5 * Math.cos(Math.PI * x);
    const fase = (tt) => { const k = tt % ciclo; return k < sobe ? [suave(k / sobe), 1] : k < sobe + S1 ? [1, 2] : k < sobe + S1 + desce ? [1 - suave((k - sobe - S1) / desce), 3] : [0, 0]; };
    let ultima = null; const sopro = opts.aviso;
    function poe() {
      const [u, n] = fase(t), q = d.pose(u, b, calc, t); q.cx = d.cx || 0; if (ex === 'extensora' || ex === 'flexora') q.tipo = 'perna';
      const J = bon.pose(q); if (d.partes) d.partes(partes, q, b); p.pose = { q, J, u };
      if (d.cabos) d.cabos(q).forEach((c, i) => cabo(i, [[c[0][0] + q.cx, c[0][1], c[0][2]], [c[1][0] + q.cx, c[1][1], c[1][2]], c[2], c[3]]));
      const mD = J.D.br.fim, mE = J.E.br.fim; if (obj.D) obj.D.position.copy(mD); if (obj.E) obj.E.position.copy(mE); for (const k of ['U', 'W']) if (obj[k]) obj[k].position.copy(mD).lerp(mE, .5);
      if (sopro && !d.livre && n !== ultima) { ultima = n; sopro(ex === 'prancha' || ex === 'pranchaLateral' ? 'Respire normalmente' : n === 1 ? 'Força: solte o ar' : n === 2 ? 'Segure um instante' : n === 3 ? 'Volte devagar: puxe o ar' : 'Prepare'); }
    }
    p.antes = (dt) => { if (pausa) return false; t += dt * vel; poe(); return true; };
    poe(); const f0 = p.pose.q.f, al = d.alvo, vista = (n) => (f0 < 0 ? Math.PI : 0) + (ANG[n] ?? ANG['34']);
    // na vista de frente/lado a câmera fica na altura do peito; em cima, quase no teto
    const PH = { frente: 1.35, lado: 1.4, direita: 1.4, tras: 1.3, cima: .45 }; Object.assign(p.G, { x: -al[0], y: al[1], z: al[2], th: vista(d.vista), ph: PH[d.vista] || 1.22, r: d.r });
    const r0 = () => d.r * (opts.mini ? .8 : 1) * (p.cam.aspect < 1.3 ? Math.max(1.12, 1.25 / p.cam.aspect) : 1); p.aoMedir = () => { if (!p.medido) { p.medido = 1; p.G.r = r0(); p.irJa(); } };
    p.sol.position.set(2.5, 5, 3.5); p.sol.target.position.set(0, .5, 0); Object.assign(p.sol.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 12 });
    // números amarelos: onde mexer em cada passo da regulagem
    mq.updateMatrixWorld(true); const marcas = (on) => p.poeRotulos(on ? (opts.passos || []).map((s, i) => ({ s, i })).filter((x) => x.s[1]).map(({ s, i }) => ({ cls: 'pm', txt: i + 1, p: pv(s[1]).applyMatrix4(mq.matrixWorld).toArray() })) : []);
    if (opts.mini) { p.inicia(); return { p }; }
    p.gestos({ rMin: 1.5, rMax: 7 }); p.inicia(); marcas(true);
    return { setView(n) { const a = n === '34' ? d.vista.includes('34') ? d.vista : '34' : n === 'cima' ? '34' : n === 'lado' && d.vista[2] ? 'direita' : n; let th = vista(a); while (th - p.V.th > Math.PI) th -= 2 * Math.PI; while (th - p.V.th < -Math.PI) th += 2 * Math.PI; Object.assign(p.G, { th, ph: PH[n] || 1.22, r: r0() }); }, setSpeed(s) { vel = s; }, toggle() { pausa = !pausa; return pausa; }, marcas, fase(u) { pausa = true; t = u * sobe; poe(); p.sujo = true; }, tempo(x) { pausa = true; t = x; poe(); p.sujo = true; }, p };
  }

  /* ---------- aparelho sozinho, girando devagar até alguém tocar ---------- */
  async function aparelho(el, id) {
    await carrega();
    const p = palco(el), { kit, mat } = window.MODELOS; let mq = null, gira = !calmo, raio = 4;
    const chao = new T.Mesh(new T.CircleGeometry(1, 48), mat(0x3f6a83, .9, 0)); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; p.cena.add(chao);
    p.sol.position.set(2.5, 5, 3.5); Object.assign(p.sol.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 12 });
    const cx = new T.Box3(), tam = new T.Vector3(), c = new T.Vector3();
    function enquadra() { const d = Math.hypot(tam.x, tam.z), k = 2 * Math.tan(19 * Math.PI / 180); raio = Math.max(tam.y * 1.3 / k, d * 1.05 / (k * p.cam.aspect)) + d * .3; Object.assign(p.G, { x: c.x, y: c.y, z: c.z, r: raio }); }
    function mostra(n) {
      const e = D.equipamentos.find((q) => q.id === n); if (!e) return;
      if (mq) { p.cena.remove(mq); mq.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
      mq = new T.Group(); (window.MODELOS.M[e.tipo] || window.MODELOS.M.caixa)(kit(mq)); p.cena.add(mq); mq.updateMatrixWorld(true);
      cx.setFromObject(mq); cx.getSize(tam); cx.getCenter(c); const r = Math.hypot(tam.x, tam.z) * .62 + .15; chao.scale.set(r, r, 1); chao.position.set(c.x, 0, c.z);
      gira = !calmo; Object.assign(p.G, { th: .7, ph: 1.2 }); enquadra(); p.irJa();
    }
    p.antes = (dt) => { if (!gira) return false; p.G.th += dt * .35; p.V.th = p.G.th; return true; };
    p.cv.addEventListener('pointerdown', () => { gira = false; }); p.aoMedir = () => { if (mq) { enquadra(); p.irJa(); } };
    p.gestos({ rMin: .8, rMax: 9 }); mostra(id); p.inicia();
    return { mostra, p };
  }

  /* ---------- mapa ---------- */
  // junta as malhas do mesmo material numa só: de milhares de desenhos por quadro para algumas dezenas (celular agradece)
  function funde(g) {
    g.updateMatrixWorld(true); const por = new Map(), inv = g.matrixWorld.clone().invert(), x = new T.Matrix4(), out = new T.Group();
    g.traverse((o) => { if (!o.isMesh || !o.material.visible) return; const k = o.material.uuid + o.castShadow; if (!por.has(k)) por.set(k, { m: o.material, s: o.castShadow, L: [] }); por.get(k).L.push(o); });
    for (const { m, s, L } of por.values()) {
      const gs = L.map((o) => { const c = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return c.applyMatrix4(x.multiplyMatrices(inv, o.matrixWorld)); }), n = gs.reduce((a, c) => a + c.attributes.position.count, 0), geo = new T.BufferGeometry();
      for (const [a, t] of [['position', 3], ['normal', 3]]) { const buf = new Float32Array(n * t); let i = 0; for (const c of gs) { buf.set(c.attributes[a].array, i); i += c.attributes[a].array.length; } geo.setAttribute(a, new T.BufferAttribute(buf, t)); }
      gs.forEach((c) => c.dispose()); const o = new T.Mesh(geo, m); o.castShadow = s; o.receiveShadow = true; o.userData.meu = true; out.add(o);
    }
    out.position.copy(g.position); out.quaternion.copy(g.quaternion); return out;
  }
  async function mapa(el, { itens = [], sel = null, aoTocar, porta = false, mini = false } = {}) {
    await carrega();
    const p = palco(el, { sombra: 2048 }), { cena } = p, { kit, P, mat } = window.MODELOS, H = D.altura, eq = {}, paredes = [], alvos = [];
    const chao = mat(0x4c7a94, .8, 0), pm = mat(0xc9c3ba, .9, 0), rod = mat(0xf7f5f0, .8, 0);
    for (const [a, z0, c, z1] of D.piso) { const f = new T.Mesh(new T.PlaneGeometry(c - a, z1 - z0), chao); f.userData.meu = true; f.rotation.x = -Math.PI / 2; f.position.set((a + c) / 2, 0, (z0 + z1) / 2); f.receiveShadow = true; cena.add(f); }
    const dentro = (x, z) => D.piso.some((q) => x > q[0] && x < q[2] && z > q[1] && z < q[3]) && !(x < 1.4 && z > 15 && z < 17.6);
    for (const [a, z0, c, z1, tipo] of D.paredes) {
      const L = Math.hypot(c - a, z1 - z0), g = new T.Group(), k = kit(g), mx = (a + c) / 2, mz = (z0 + z1) / 2; g.position.set(mx, 0, mz); g.rotation.y = -Math.atan2(z1 - z0, c - a);
      const baixo = new T.Group(); baixo.position.copy(g.position); baixo.rotation.copy(g.rotation); kit(baixo).b(L, .12, .12, 0, .06, 0, rod); cena.add(baixo);
      if (tipo === 'parede') k.b(L, H, .1, 0, H / 2, 0, pm);
      else { const s = tipo === 'janela' ? .5 : .02, h = 2.3; if (s > .1) k.b(L, s, .1, 0, s / 2, 0, pm); k.b(L, H - h, .1, 0, (H + h) / 2, 0, pm); k.b(L, h - s, .02, 0, (h + s) / 2, 0, P.vidro); const n = Math.max(2, Math.round(L / 1.1)); for (let i = 0; i <= n; i++) k.b(.03, h - s, .04, -L / 2 + i * L / n, (h + s) / 2, 0, P.aco); }
      g.traverse((o) => { o.castShadow = false; }); const w = funde(g); cena.add(w);
      let nx = -(z1 - z0) / L, nz = (c - a) / L; if (!dentro(mx + nx * .3, mz + nz * .3)) { nx = -nx; nz = -nz; } paredes.push({ g: w, mx, mz, nx, nz });
    }
    const todos = new T.Group();
    for (const d of D.equipamentos) {
      const g = new T.Group(); (window.MODELOS.M[d.tipo] || window.MODELOS.M.caixa)(kit(g)); g.position.set(d.x, 0, d.z); g.rotation.y = d.rot * Math.PI / 180; todos.add(g); eq[d.id] = { d, rot: g.rotation.y };
      const hit = new T.Mesh(new T.BoxGeometry(Math.max(.6, d.largura), Math.max(.6, d.altura), Math.max(.6, d.profundidade)), new T.MeshBasicMaterial({ visible: false })); hit.userData = { id: d.id, meu: true }; hit.position.set(d.x, d.altura / 2, d.z); hit.rotation.y = g.rotation.y; cena.add(hit); alvos.push(hit);
    }
    cena.add(funde(todos));
    p.sol.position.set(16, 17, 5); p.sol.target.position.set(4, 0, 13); Object.assign(p.sol.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 45 }); p.r.shadowMap.autoUpdate = false; p.r.shadowMap.needsUpdate = true;
    p.aoCamera = () => { const c = p.cam.position; for (const w of paredes) w.g.visible = p.V.ph > .05 && (c.x - w.mx) * w.nx + (c.z - w.mz) * w.nz > 0; };
    const larg = mini ? .4 : .13; let rota = null, anel = null; const amarelo = new T.MeshBasicMaterial({ color: 0xffd21f, side: T.DoubleSide });
    const frente = (d) => { const a = d.rot * Math.PI / 180, l = d.profundidade / 2 + .15; return [d.x + Math.sin(a) * l, d.z + Math.cos(a) * l]; }, eixo = (z) => (z < 15 ? 2.95 : 1.95);
    function caminho() {
      if (rota) { cena.remove(rota); rota.children.forEach((o) => o.geometry.dispose()); } rota = new T.Group(); const pts = porta ? [[2.95, .15]] : []; let ant;
      for (const id of itens) {
        const e = eq[id]; if (!e || id === ant) continue; let [x, z] = frente(e.d); if (z > 15 && x > 3.5) x = 2.45;
        if (pts.length) { const pz = pts[pts.length - 1][1]; pts.push([eixo(pz), pz]); if ((pz < 15) !== (z < 15)) { const q = [[2.95, 14.4], [1.95, 17.9]]; if (pz > z) q.reverse(); pts.push(...q); } pts.push([eixo(z), z]); }
        pts.push([x, z]); ant = id;
      }
      for (let i = 1; i < pts.length; i++) { const [a, z0] = pts[i - 1], [c, z1] = pts[i], L = Math.hypot(c - a, z1 - z0); if (L < .02) continue; const o = new T.Mesh(new T.BoxGeometry(larg, .012, L + larg), amarelo); o.position.set((a + c) / 2, .015, (z0 + z1) / 2); o.rotation.y = Math.atan2(c - a, z1 - z0); rota.add(o); } cena.add(rota);
    }
    function marca() {
      if (anel) { cena.remove(anel); anel.geometry.dispose(); anel = null; } const e = eq[sel];
      if (e) { const w = e.d.largura / 2 + .12, l = e.d.profundidade / 2 + .12, q = (a, c) => [[-a, -c], [a, -c], [a, c], [-a, c]].map((v) => new T.Vector2(...v)), s = new T.Shape(q(w, l)); s.holes.push(new T.Path(q(w - .09, l - .09))); anel = new T.Mesh(new T.ShapeGeometry(s), amarelo); anel.rotation.order = 'YXZ'; anel.rotation.set(-Math.PI / 2, e.rot, 0); anel.position.set(e.d.x, .022, e.d.z); cena.add(anel); }
      const L = D.areas.map((a) => ({ cls: 'pa', txt: a.nome, p: [a.x, .05, a.z], se: () => p.V.r > 16 && (!mini || p.V.ph > .05) })), por = new Map(), naRota = itens.length > 1 && itens.includes(sel); itens.forEach((id, i) => { if (eq[id]) por.set(id, [...(por.get(id) || []), i + 1]); });
      if (itens.length > 1) for (const [id, n] of por) L.push({ cls: mini && id === sel ? 'pn on' : 'pn', txt: n.join(', '), p: [eq[id].d.x, eq[id].d.altura + .3, eq[id].d.z] });
      if (porta) L.push({ cls: 'pa', txt: 'Porta', p: [2.95, .3, 0] }); if (e && !(mini && naRota)) L.push({ cls: mini ? 'pino' : 'ps', txt: mini ? '📍' : e.d.nome, p: [e.d.x, e.d.altura + (itens.length > 1 ? .85 : .35), e.d.z] }); p.poeRotulos(L);
    }
    function tudo(cima) { const a = p.cam.aspect; Object.assign(p.G, cima && mini ? { x: 4.5, y: 0, z: 13, th: 0, ph: .001, r: Math.max(42, 13 / a) } : cima ? { x: 4.5, y: 0, z: 13, th: a > 1 ? -Math.PI / 2 : 0, ph: .001, r: a > 1 ? Math.max(26, 45 / a) : Math.max(42, 13 / a) } : a < 1.1 ? { x: 3.9, y: .7, z: 13.4, th: .5, ph: .62, r: 40 } : { x: 4.4, y: .7, z: 13, th: 1.1, ph: .78, r: Math.max(27, 42 / Math.min(a, 1.4)) }); }
    function focar(id, perto = 1) { const e = eq[id]; if (!e) return; sel = id; marca(); let th = e.rot + (e.d.x > 4.3 ? .35 : -.55); while (th - p.V.th > Math.PI) th -= 2 * Math.PI; while (th - p.V.th < -Math.PI) th += 2 * Math.PI; Object.assign(p.G, { x: e.d.x, y: .7, z: e.d.z, th, ph: .95, r: Math.max(6.5, 3.2 * Math.max(e.d.largura, e.d.altura)) * perto }); }
    p.gestos({ rMin: 2.5, rMax: 60, phMax: 1.42, pan: true, toque: (x, y) => { const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(x, y), p.cam); if (!aoTocar) return; const h = ray.intersectObjects(alvos)[0]; if (h) { aoTocar(h.object.userData.id); return; }
      // dedo grosso, mapa pequeno: vale o aparelho mais perto do toque
      const q = new T.Vector3(); if (!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), q)) return; let m = null, dm = 1.8; for (const o of alvos) { const d = Math.hypot(o.position.x - q.x, o.position.z - q.z); if (d < dm) { dm = d; m = o; } } if (m) aoTocar(m.userData.id); } });
    if (mini) p.fixa(true); caminho(); marca(); p.aoMedir = () => { if (mini) { tudo(p.fixo); p.irJa(); return; } if (!p.medido) { p.medido = 1; if (sel) focar(sel, 1.6); else tudo(); p.irJa(); } }; tudo(); p.inicia();
    return { focar, tudo, marcar(id) { sel = id; marca(); }, solta(on) { p.fixa(!on); tudo(!on); }, info: (id) => (eq[id] ? eq[id].d : null), p };
  }

  /* ---------- miniaturas: um renderizador só para todas (o celular aguenta poucas telas WebGL) ----------
   * Cada exercício monta a cena uma vez e fica guardado: quando a tela é redesenhada (a cada ✓, por exemplo),
   * a mesma tela 2D volta para o lugar, sem montar nada de novo. Só desenha o que está visível, a uns 20 quadros/s. */
  let RM = null; const MINIS = new Map(), vis = new WeakMap(); let io = null, rodando = false, ult = 0;
  function rMini() { return RM ||= renderizador(document.createElement('canvas')); }
  // com uma janela aberta, só desenha as figuras que estão dentro dela (as de baixo ficam cobertas)
  const janela = () => { const m = document.getElementById('modal'); return m && !m.classList.contains('hidden') ? m : null; };
  function lacoMini(now) {
    requestAnimationFrame(lacoMini);
    if (document.hidden || now - ult < 48) return; const jan = janela(); const dt = ult ? Math.min(.1, (now - ult) / 1000) : .05; ult = now;
    const pr = RM.getPixelRatio(), tam = new T.Vector2();
    for (const m of MINIS.values()) {
      if (!m.p) continue; const telas = [...m.telas].filter((c) => c.isConnected && (!jan || jan.contains(c)) && vis.get(c) !== false && c.clientWidth); if (!telas.length || (calmo && telas.every((c) => c.ok))) continue;
      const w = telas[0].clientWidth, h = telas[0].clientHeight; RM.getSize(tam); if (tam.x !== w || tam.y !== h) RM.setSize(w, h, false);
      if (m.w !== w || m.h !== h) { m.w = w; m.h = h; m.p.cam.aspect = w / h; m.p.cam.updateProjectionMatrix(); m.p.medido = 0; if (m.p.aoMedir) m.p.aoMedir(); }
      m.p.quadro(dt);
      for (const c of telas) { const W = Math.round(c.clientWidth * pr), H = Math.round(c.clientHeight * pr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.clearRect(0, 0, W, H); x.drawImage(RM.domElement, 0, 0, W, H); c.ok = true; }
    }
  }
  async function miniatura(el, ex, { altura } = {}) {
    await carrega(); if (!window.MOVIMENTOS.M[ex]) throw new Error('Sem movimento para ' + ex);
    const k = ex + '|' + Math.round(+altura || 172);
    if (!MINIS.has(k)) { const m = { p: null, telas: new Set() }; MINIS.set(k, m); m.pronto = maquina(null, ex, { altura, mini: true }).then((c) => { m.p = c.p; }, (e) => { MINIS.delete(k); throw e; }); }
    const m = MINIS.get(k); await m.pronto; if (!el.isConnected) return;
    let cv = [...m.telas].find((c) => !c.isConnected);
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'mini3d'; cv.setAttribute('aria-hidden', 'true'); m.telas.add(cv); (io ||= new IntersectionObserver((es) => es.forEach((e) => vis.set(e.target, e.isIntersecting)), { rootMargin: '80px' })).observe(cv); }
    el.replaceChildren(cv);
    if (!rodando) { rodando = true; requestAnimationFrame(lacoMini); }
  }

  return { carrega, maquina, aparelho, mapa, miniatura };
})();
