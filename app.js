/* app.js — Treino A/B: perfis, sessões, timer de descanso, Regra do 15, histórico e backup. */
'use strict';

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad2 = (n) => String(n).padStart(2, '0');
const dayStr = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => dayStr();
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); };
const fmtDay = (s) => { const d = parseDay(s); return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`; };
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const fmtDayW = (s) => `${WD[parseDay(s).getDay()]} ${fmtDay(s)}`;
const fmtNum = (n) => (n === '' || n == null || isNaN(n)) ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
const parseNum = (v) => { v = String(v ?? '').trim().replace(',', '.'); if (v === '') return ''; const n = Number(v); return isNaN(n) ? '' : n; };
const mmss = (s) => `${pad2(Math.floor(s / 60))}:${pad2(Math.floor(s % 60))}`;
const firstName = (n) => String(n || '').trim().split(/\s+/)[0];
const initials = (n) => String(n || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

/* ---------- catálogo de exercícios ---------- */
const CAT = {
  aqA: { name: 'Aquecimento: rotação externa + círculos', detail: 'Rotação externa de ombro com elástico ou cabo leve (cotovelos colados no corpo) + círculos com os braços. 2 séries leves, sem carga progressiva.', type: 'warmup', sets: 2 },
  supino: { name: 'Supino reto', detail: 'Com barra, no banco de supino', type: 'reps', sets: 3, min: 12, max: 15 },
  puxada: { name: 'Puxada frontal na polia', detail: 'Barra comprida, sentado de frente para a torre', type: 'reps', sets: 3, min: 12, max: 15 },
  legA: { name: 'Leg press — variação A', detail: 'Pés na posição padrão/confortável', type: 'reps', sets: 3, min: 12, max: 15 },
  extensora: { name: 'Cadeira extensora', detail: 'Aparelho combinado: braço para baixo', type: 'reps', sets: 3, min: 12, max: 15 },
  triceps: { name: 'Tríceps na polia', detail: 'Corda ou barra reta', type: 'reps', sets: 3, min: 12, max: 15 },
  prancha: { name: 'Prancha isométrica', detail: 'Colchonete ou banco', type: 'time', sets: 3, min: 30, max: 45 },
  aqB: { name: 'Aquecimento: mobilidade', detail: '5 min de mobilidade de ombros e quadril, sem carga progressiva.', type: 'warmup', sets: 1, minutes: 5 },
  voador: { name: 'Voador (Peck Deck)', detail: 'Costas na almofada, mãos nos pegadores', type: 'reps', sets: 3, min: 12, max: 15 },
  remada: { name: 'Remada sentada', detail: 'Mesmo aparelho da puxada, puxador do meio', type: 'reps', sets: 3, min: 12, max: 15 },
  desenv: { name: 'Desenvolvimento de ombros', detail: 'Na máquina, com o banco na altura certa', type: 'reps', sets: 3, min: 12, max: 15 },
  flexora: { name: 'Cadeira flexora', detail: 'Mesmo aparelho da extensora: braço para cima', type: 'reps', sets: 3, min: 12, max: 15 },
  legB: { name: 'Leg press — variação B', detail: 'Pés mais altos ou mais afastados', type: 'reps', sets: 3, min: 12, max: 15 },
  rosca: { name: 'Rosca direta', detail: 'Halteres ou polia', type: 'reps', sets: 3, min: 12, max: 15 },
  abdominal: { name: 'Abdominal supra', detail: 'Colchonete ou máquina (carga opcional)', type: 'reps', sets: 3, min: 15, max: 15 },
  sentar: { name: 'Sentar e levantar da cadeira', detail: 'Sem usar as mãos; carga opcional (halter no peito)', type: 'reps', sets: 3, min: 10, max: 15 },
  panturrilha: { name: 'Elevação de panturrilha', detail: 'Em pé, num degrau, apoiando as mãos', type: 'reps', sets: 3, min: 12, max: 15 },
  // variações das fases 2 e 3
  afundo: { name: 'Afundo com halteres', detail: 'Passada parada: faça as repetições de uma perna e troque', type: 'reps', sets: 3, min: 10, max: 12 },
  tricepsFrances: { name: 'Tríceps francês com halter', detail: 'Banco regulável, um halter com as duas mãos atrás da cabeça', type: 'reps', sets: 3, min: 10, max: 12 },
  pranchaLateral: { name: 'Prancha lateral', detail: 'Apoiado no antebraço; cada série = um lado de cada vez', type: 'time', sets: 3, min: 20, max: 30 },
  crucifixo: { name: 'Crucifixo com halteres', detail: 'Deitado no banco reto', type: 'reps', sets: 3, min: 10, max: 12 },
  stiff: { name: 'Stiff com halteres', detail: 'Quadril para trás, joelhos levemente dobrados', type: 'reps', sets: 3, min: 10, max: 12 },
  roscaMartelo: { name: 'Rosca martelo', detail: 'Halteres com as palmas viradas para dentro', type: 'reps', sets: 3, min: 10, max: 12 },
  elevPernas: { name: 'Elevação de pernas', detail: 'Deitado no colchonete (abdominal infra)', type: 'reps', sets: 3, min: 12, max: 15 },
  goblet: { name: 'Agachamento goblet', detail: 'Kettlebell ou halter seguro na frente do peito', type: 'reps', sets: 3, min: 10, max: 12 },
  tricepsTesta: { name: 'Tríceps testa', detail: 'Deitado no banco, barra W ou halteres', type: 'reps', sets: 3, min: 10, max: 12 },
  deadbug: { name: 'Dead bug (inseto morto)', detail: 'Deitado: estenda braço e perna opostos, alternando (conte cada lado)', type: 'reps', sets: 3, min: 10, max: 12 },
  roscaAlt: { name: 'Rosca alternada', detail: 'Halteres, um braço de cada vez (conte cada braço)', type: 'reps', sets: 3, min: 10, max: 12 },
  bicicleta: { name: 'Abdominal bicicleta', detail: 'Cotovelo em direção ao joelho oposto (conte cada lado)', type: 'reps', sets: 3, min: 16, max: 20 },
  // aparelhos da academia que entram conforme o objetivo (ou pelo editor do plano)
  roscaScott: { name: 'Rosca Scott na máquina', detail: 'Braços apoiados na almofada', type: 'reps', sets: 3, min: 12, max: 15 },
  elevLateral: { name: 'Elevação lateral', detail: 'Halteres leves, em pé', type: 'reps', sets: 3, min: 12, max: 15 },
  crucifixoInv: { name: 'Crucifixo inverso', detail: 'No peck deck, de frente para a almofada', type: 'reps', sets: 3, min: 12, max: 15 },
  abdutora: { name: 'Cadeira abdutora', detail: 'Abrir as pernas: almofadas por fora', type: 'reps', sets: 3, min: 12, max: 15 },
  adutora: { name: 'Cadeira adutora', detail: 'Fechar as pernas: almofadas por dentro', type: 'reps', sets: 3, min: 12, max: 15 },
  // cardio: usa o mesmo tipo do aquecimento (só marcar como feito, sem carga)
  esteira: { name: 'Caminhada na esteira', detail: 'Ritmo em que dá para conversar, mas não para cantar', type: 'warmup', sets: 1, minutes: 20 },
  bike: { name: 'Bicicleta', detail: 'Ritmo moderado e constante', type: 'warmup', sets: 1, minutes: 15 },
  eliptico: { name: 'Elíptico', detail: 'Ritmo moderado, sem impacto', type: 'warmup', sets: 1, minutes: 15 },
};
const CARDIO = ['esteira', 'bike', 'eliptico'];
const BASE_A = ['aqA', 'supino', 'puxada', 'legA', 'extensora', 'triceps', 'prancha'];
const BASE_B = ['aqB', 'voador', 'remada', 'desenv', 'flexora', 'legB', 'rosca', 'abdominal'];

/* músculos e dicas de execução (aparecem ao abrir a animação) */
const INFO = {
  aqA: ['Ombros (manguito rotador)', ['Segure um elástico com as duas mãos, palmas para cima, cotovelos colados ao corpo e dobrados a 90°.', 'Gire os antebraços para fora, abrindo o elástico, sem desgrudar os cotovelos. Volte devagar.', 'Sem elástico: use o cabo da polia na altura do cotovelo, um braço de cada vez. Depois, 10 círculos grandes com os braços.']],
  supino: ['Peito, ombros (frente) e tríceps', ['Pés firmes no chão e escápulas "encaixadas" no banco.', 'Desça até a linha do peito, cotovelos a uns 45° do corpo.', 'Empurre sem travar os cotovelos lá em cima.']],
  puxada: ['Costas (dorsais) e bíceps', ['Pegada um pouco mais aberta que os ombros.', 'Puxe a barra até a parte de cima do peito, com o peito aberto.', 'Volte controlando, sem balançar o tronco.']],
  legA: ['Coxas (quadríceps), glúteos e posteriores', ['Lombar e quadril sempre apoiados no banco.', 'Joelhos na direção dos pés; desça até uns 90°.', 'Não trave os joelhos no final da subida.']],
  extensora: ['Coxas (quadríceps)', ['Joelho alinhado com o eixo da máquina.', 'Estenda sem travar e segure 1 s em cima.', 'Desça devagar, sem deixar o peso bater.']],
  triceps: ['Tríceps', ['Cotovelos parados ao lado do corpo.', 'Estenda até o fim e, com a corda, abra as mãos embaixo.', 'Volte só até uns 90°.']],
  prancha: ['Abdômen e core', ['Cotovelos embaixo dos ombros.', 'Corpo reto da cabeça aos pés: não deixe o quadril cair nem subir.', 'Respire normalmente e contraia o abdômen.']],
  aqB: ['Ombros e quadril (mobilidade)', ['Círculos amplos com os braços, para a frente e para trás.', 'Eleve os joelhos alternando as pernas.', 'Ritmo leve, sem dor.']],
  voador: ['Peito', ['Costas apoiadas e cotovelos levemente dobrados.', 'Feche os braços à frente do peito, sem bater os pesos.', 'Volte devagar até sentir alongar, sem passar da linha dos ombros.']],
  remada: ['Costas e bíceps', ['Tronco ereto e peito aberto.', 'Puxe levando os cotovelos para trás, rente ao corpo.', 'Junte as escápulas no final e volte controlando.']],
  desenv: ['Ombros e tríceps', ['Costas apoiadas no banco.', 'Comece com as mãos na altura das orelhas.', 'Empurre para cima sem arquear a lombar.']],
  flexora: ['Parte de trás da coxa (posteriores)', ['Rolo logo acima do tornozelo, por trás.', 'Flexione puxando o calcanhar para baixo e para trás.', 'Volte devagar, sem deixar o peso bater.']],
  legB: ['Glúteos e parte de trás da coxa', ['Pés mais altos ou mais afastados na plataforma.', 'Mesmo cuidado: lombar sempre apoiada.', 'Empurre com os calcanhares.']],
  rosca: ['Bíceps', ['Cotovelos parados ao lado do corpo.', 'Suba sem balançar o tronco.', 'Desça até quase esticar os braços.']],
  abdominal: ['Abdômen', ['Lombar no chão e queixo afastado do peito.', 'Suba só até tirar as escápulas do chão.', 'Solte o ar ao subir.']],
  sentar: ['Pernas, glúteos e equilíbrio', ['Pés na largura do quadril.', 'Incline o tronco à frente e levante sem usar as mãos.', 'Sente devagar, controlando a descida.']],
  panturrilha: ['Panturrilhas', ['Apoie as mãos numa parede ou barra.', 'Suba na ponta dos pés e segure 1 s.', 'Desça o calcanhar abaixo da linha do degrau.']],
  afundo: ['Coxas (quadríceps) e glúteos', ['Passo largo: pé da frente inteiro no chão, o de trás na ponta.', 'Desça o joelho de trás em direção ao chão, tronco reto.', 'O joelho da frente não passa muito da ponta do pé.']],
  tricepsFrances: ['Tríceps', ['Sentado com as costas apoiadas, abdômen firme.', 'Cotovelos apontando para cima, perto da cabeça.', 'Desça o halter atrás da cabeça devagar e estenda sem travar.']],
  pranchaLateral: ['Abdômen (oblíquos) e core', ['Cotovelo embaixo do ombro, pés um sobre o outro.', 'Corpo reto: não deixe o quadril cair.', 'Se pesar, apoie o joelho de baixo no chão.']],
  crucifixo: ['Peito', ['Cotovelos levemente dobrados o tempo todo.', 'Abra os braços até a linha do peito, sem passar disso.', 'Feche como se abraçasse uma árvore.']],
  stiff: ['Parte de trás da coxa e glúteos', ['Joelhos levemente dobrados e coluna reta o tempo todo.', 'Leve o quadril para trás, halteres descendo rente às pernas.', 'Desça até sentir alongar atrás da coxa e volte apertando o glúteo.']],
  roscaMartelo: ['Bíceps e antebraço', ['Palmas viradas para dentro, como quem segura um martelo.', 'Cotovelos parados ao lado do corpo.', 'Suba e desça sem balançar o tronco.']],
  elevPernas: ['Abdômen (parte baixa)', ['Lombar colada no chão; mãos ao lado do corpo.', 'Suba as pernas juntas, quase retas.', 'Desça devagar sem encostar os pés no chão.']],
  goblet: ['Coxas, glúteos e core', ['Halter colado no peito, cotovelos para baixo.', 'Pés um pouco mais abertos que o quadril, pontas levemente para fora.', 'Desça como se fosse sentar, peito aberto e calcanhar no chão.']],
  tricepsTesta: ['Tríceps', ['Braços apontando para o teto, cotovelos parados.', 'Desça a barra em direção à testa, devagar.', 'Estenda sem abrir os cotovelos para os lados.']],
  deadbug: ['Abdômen e core', ['Braços para o teto, joelhos dobrados a 90° no ar.', 'Estenda o braço e a perna opostos sem tirar a lombar do chão.', 'Volte e troque de lado, devagar.']],
  roscaAlt: ['Bíceps', ['Um braço de cada vez, girando a palma para cima ao subir.', 'Cotovelo parado ao lado do corpo.', 'Desça devagar antes de subir o outro.']],
  bicicleta: ['Abdômen (oblíquos)', ['Mãos atrás da cabeça, sem puxar o pescoço.', 'Leve o cotovelo em direção ao joelho oposto, estendendo a outra perna.', 'Alterne com calma, sem pressa.']],
  roscaScott: ['Bíceps', ['Braços inteiros apoiados na almofada, ombros relaxados.', 'Suba sem tirar os cotovelos da almofada.', 'Desça bem devagar e pare um pouco antes de esticar tudo.']],
  elevLateral: ['Ombros (parte do lado)', ['Cotovelos levemente dobrados, tronco parado.', 'Suba os braços para os lados só até a altura dos ombros.', 'Carga leve: se precisar de embalo, diminua.']],
  crucifixoInv: ['Ombros (parte de trás) e parte alta das costas', ['Peito apoiado na almofada e pescoço relaxado.', 'Abra os braços para trás, quase retos, juntando as escápulas.', 'Volte devagar, sem deixar o peso bater.']],
  abdutora: ['Glúteos (parte do lado)', ['Costas apoiadas e quadril parado no banco.', 'Abra as pernas empurrando as almofadas com a lateral das coxas.', 'Segure 1 s e feche devagar.']],
  adutora: ['Parte interna das coxas', ['Costas apoiadas e quadril parado no banco.', 'Feche as pernas apertando as almofadas.', 'Abra devagar, só até onde for confortável.']],
  esteira: ['Coração e fôlego', ['Tronco ereto, olhar para a frente, sem se pendurar nas barras.', 'Passos confortáveis, apoiando primeiro o calcanhar.', 'Para ficar mais difícil, aumente a inclinação antes da velocidade.']],
  bike: ['Coração, coxas e glúteos', ['Joelho levemente dobrado quando o pedal está embaixo.', 'Ombros relaxados e mãos leves no guidão.', 'Mantenha um giro constante, com alguma resistência.']],
  eliptico: ['Coração, coxas e glúteos', ['Pés inteiros nos pedais e tronco reto.', 'Empurre e puxe as barras junto com as pernas.', 'Boa opção para dias em que o joelho pede menos impacto.']],
};

/* objetivo de cada perfil: acrescenta exercícios ao plano, sem tirar nenhum dos que a pessoa já faz */
const GOALS = {
  massa: { icon: '💪', name: 'Ganhar músculo e definir os braços', short: 'Músculo e definição',
    add: { A: [['roscaScott'], ['elevLateral'], ['bike', 10]], B: [['triceps'], ['bike', 10]] },
    why: 'Bíceps, tríceps e ombros passam a ser treinados nos dois treinos, com um cardio curto no fim.',
    tips: ['Definição vem de músculo + menos gordura: suba a carga aos poucos e cuide da alimentação.', 'Termine as séries com 1 a 3 repetições de reserva, sem perder a técnica.', 'Proteína em todas as refeições e boas noites de sono contam tanto quanto o treino.', 'Volte o peso devagar: a descida em 2 a 3 segundos também constrói músculo.'] },
  emagrecer: { icon: '⚖️', name: 'Diminuir o peso', short: 'Diminuir o peso',
    add: { A: [['esteira', 20]], B: [['eliptico', 15]] },
    why: 'A musculação continua igual, para preservar os músculos, e entra um cardio de baixo impacto no fim.',
    tips: ['O peso cai principalmente pela alimentação. O treino preserva os músculos e a saúde.', 'Some cerca de 150 minutos de atividade moderada por semana, chegando lá aos poucos. Caminhar fora da academia conta.', 'Pese-se 1 vez por semana, de manhã, e olhe a tendência do mês, não o dia.', 'Ritmo de emagrecimento saudável é lento: até uns 0,5 kg por semana já é ótimo.'] },
  saude: { icon: '🙂', name: 'Saúde e disposição', short: 'Saúde e disposição', add: { A: [], B: [] }, why: 'O plano atual já serve bem para isso.', tips: ['Constância vale mais que intensidade: 3 treinos por semana.', 'Nos dias sem treino, caminhe um pouco.'] },
};
const goalAdds = (p, g, W) => GOALS[g].add[W].filter(([id]) => !p.plan[W].some((pe) => pe.id === id));
function applyGoal(p, g) {
  p.goal = g;
  for (const W of ['A', 'B']) for (const [id, minutes] of goalAdds(p, g, W)) {
    const d = CAT[id], pe = { id, sets: d.sets, min: d.min, max: d.max }, arr = p.plan[W]; if (minutes) pe.minutes = minutes;
    // força entra antes do abdominal/prancha e do cardio; cardio fica por último
    const k = CARDIO.includes(id) ? -1 : arr.findIndex((x) => x.id === 'prancha' || CARDIO.includes(x.id) || CORE.includes(x.id));
    if (k < 0) arr.push(pe); else arr.splice(k, 0, pe);
  }
}

/* fases do programa: o 1º mês é a Adaptação; depois a faixa de repetições cai e a carga sobe */
const PHASES = [
  { n: 1, name: 'Adaptação', from: 1, to: 4, rest: '60–90 s', desc: 'Aprender os movimentos e achar as cargas: 3 × 12–15, terminando com 2–3 repetições de reserva.' },
  { n: 2, name: 'Construção', from: 5, to: 8, rest: '90 s', desc: 'Carga maior e faixa de 3 × 10–12. Os principais continuam; os acessórios mudam (afundo, tríceps francês, crucifixo, stiff, rosca martelo, prancha lateral, elevação de pernas).' },
  { n: 3, name: 'Força', from: 9, to: 12, rest: '90–120 s', desc: '4 × 8–10 nos principais (supino, puxada, leg press, remada, desenvolvimento) e 3 × 10–12 nos demais. Acessórios novos: agachamento goblet, tríceps testa, dead bug, rosca alternada e abdominal bicicleta.' },
];
// a cada fase, alguns acessórios do plano base são trocados (os principais ficam fixos para acompanhar a carga)
const VARY = {
  2: { extensora: 'afundo', triceps: 'tricepsFrances', prancha: 'pranchaLateral', voador: 'crucifixo', flexora: 'stiff', rosca: 'roscaMartelo', abdominal: 'elevPernas' },
  3: { extensora: 'goblet', triceps: 'tricepsTesta', prancha: 'deadbug', rosca: 'roscaAlt', abdominal: 'bicicleta' },
};
const CORE = ['abdominal', 'elevPernas', 'bicicleta', 'deadbug', 'sentar', 'panturrilha'];
const MAIN = ['supino', 'puxada', 'legA', 'legB', 'remada', 'desenv'];
const phaseOf = (week) => PHASES.find((f) => week >= f.from && week <= f.to) || PHASES[PHASES.length - 1];
function phaseEntry(p, pe0, phase, semVariar = false) {
  let id = pe0.id;
  if (!semVariar && p.vary !== false && VARY[phase.n] && VARY[phase.n][id]) id = VARY[phase.n][id];
  const def = exDef(id), swapped = id !== pe0.id;
  let r = swapped ? { sets: def.sets, min: def.min, max: def.max } : { sets: pe0.sets, min: pe0.min, max: pe0.max };
  if (p.auto !== false && phase.n > 1 && def.type !== 'warmup' && CAT[id]) {
    if (id === 'prancha') r = phase.n === 2 ? { sets: 3, min: 40, max: 60 } : { sets: 3, min: 45, max: 60 };
    else if (id === 'abdominal') r = { sets: 3, min: 15, max: 20 };
    else if (def.type === 'time' || CORE.includes(id)) { /* mantém a faixa própria do exercício */ }
    else if (phase.n === 3 && MAIN.includes(id) && p.age <= 65) r = { sets: 4, min: 8, max: 10 };
    else r = { sets: 3, min: 10, max: 12 };
  }
  return { id, ...r, minutes: pe0.minutes || def.minutes, swapped, from: pe0.id };
}
const weekOfDay = (p, day) => { const st = stats(p); return st.first ? Math.floor(daysBetween(st.first, day) / 7) + 1 : 1; };

const RIR_TXT = 'Termine a série sentindo que ainda faria mais 2 ou 3 repetições com boa técnica, sem dor articular.';

/* ---------- estado ---------- */
const KEY = 'treino.v1';
function emptyState() { return { v: 1, profiles: [], active: null, sessions: [], daily: {}, drafts: {}, photos: {}, custom: {} }; }
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(emptyState(), s); } catch (e) { /* ignora */ }
  return emptyState();
}
let S = load();
// cópia de segurança dos treinos (sem fotos) feita uma única vez, antes da versão com o mapa da academia mexer em qualquer coisa
try { if (S.profiles.length && !localStorage.getItem('treino.v1.copia')) localStorage.setItem('treino.v1.copia', JSON.stringify({ ...S, photos: {} })); } catch (e) { /* sem espaço: segue sem a cópia */ }
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 200); }
function saveNow() {
  clearTimeout(saveT);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Não consegui salvar (memória cheia?). Remova fotos ou faça backup.'); }
}
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

const UI = { tab: 'home', planTab: 'A', histEx: null, openSess: null, doneId: null };

function exDef(id) { return CAT[id] || S.custom[id] || { name: id, type: 'reps', sets: 3, min: 12, max: 15 }; }
const animKey = (id) => (CAT[id] ? id : 'gen');

function templateFor(age) {
  const A = BASE_A.slice(), B = BASE_B.slice();
  let rest = 75;
  if (age >= 50) rest = 90;
  if (age > 65) { A.splice(A.indexOf('triceps') + 1, 0, 'sentar'); B.splice(B.indexOf('rosca') + 1, 0, 'panturrilha'); }
  const mk = (ids) => ids.map((id) => ({ id, sets: CAT[id].sets, min: CAT[id].min, max: CAT[id].max }));
  return { plan: { A: mk(A), B: mk(B) }, rest };
}

function newProfile(d) {
  const t = templateFor(+d.age);
  const np = {
    id: uid(), name: String(d.name).trim(), age: +d.age, height: +d.height,
    weights: d.weight ? [{ date: d.weightDate || today(), kg: +d.weight }] : [],
    level: d.level || 'retorno', notes: d.notes || '', plan: t.plan, rest: d.rest || t.rest, step: 2.5, created: today(),
  };
  if (GOALS[d.goal]) applyGoal(np, d.goal);
  return np;
}

if (!S.profiles.length && Array.isArray(window.SEED_PROFILES)) {
  for (const sp of window.SEED_PROFILES) S.profiles.push(newProfile(sp));
  saveNow();
}

const prof = () => S.profiles.find((p) => p.id === S.active);
const curWeight = (p) => (p.weights.length ? p.weights[p.weights.length - 1].kg : null);
const imcOf = (p, kg = curWeight(p)) => (kg && p.height ? kg / Math.pow(p.height / 100, 2) : null);
const imcTxt = (v) => (v == null ? '' : v < 18.5 ? 'abaixo do peso' : v < 25 ? 'peso normal' : v < 30 ? 'sobrepeso' : 'obesidade');
const sessionsOf = (pid) => S.sessions.filter((s) => s.pid === pid).sort((a, b) => a.start - b.start);
const nextWorkout = (p) => { const ss = sessionsOf(p.id); return ss.length && ss[ss.length - 1].workout === 'A' ? 'B' : 'A'; };
const dailyOf = (pid, day = today()) => ((S.daily[pid] ||= {})[day] ||= {});

function lastItem(pid, exId) {
  const ss = sessionsOf(pid);
  for (let i = ss.length - 1; i >= 0; i--) { const it = ss[i].items.find((x) => x.id === exId); if (it) return { it, date: ss[i].date }; }
  return null;
}
function earnedUp(it) {
  if (!it || it.type === 'warmup' || !it.easy || !it.sets.length) return false;
  return it.sets.every((s) => s.done && s.reps !== '' && +s.reps >= +it.max);
}
function stats(p) {
  const ss = sessionsOf(p.id);
  if (!ss.length) return { day: 0, week: 1, count: 0, first: null };
  const day = daysBetween(ss[0].date, today()) + 1;
  return { day, week: Math.floor((day - 1) / 7) + 1, count: ss.length, first: ss[0].date };
}

/* ---------- áudio, vibração, tela ligada ---------- */
let actx = null;
function unlockAudio() {
  try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* sem áudio */ }
}
document.addEventListener('pointerdown', unlockAudio, { passive: true });
function beep(n = 3, freq = 880) {
  if (!actx) return;
  const t0 = actx.currentTime + 0.02;
  for (let i = 0; i < n; i++) {
    const o = actx.createOscillator(), g = actx.createGain(), t = t0 + i * 0.32;
    o.type = 'square'; o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.start(t); o.stop(t + 0.25);
  }
}
const buzz = (pat = [400, 150, 400, 150, 400]) => { try { navigator.vibrate && navigator.vibrate(pat); } catch (e) { /* */ } };

let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && !document.hidden) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { keepAwake(UI.tab === 'workout'); Timer.tick(); } });

/* ---------- timer de descanso ---------- */
const Timer = {
  end: 0, total: 0, iv: 0, label: 'Descanso', ended: false,
  start(sec, label = 'Descanso') {
    this.total = sec; this.end = Date.now() + sec * 1000; this.label = label; this.ended = false;
    const el = $('#timer'); el.classList.remove('hidden', 'end'); document.body.classList.add('timer-on'); $('.t-label', el).textContent = label;
    el.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', +b.dataset.t === sec));
    clearInterval(this.iv); this.iv = setInterval(() => this.tick(), 250); this.tick();
  },
  add(sec) { if (this.ended) { this.start(sec, this.label); return; } this.end += sec * 1000; this.total += sec; this.tick(); },
  tick() {
    if (!this.end) return;
    const left = Math.max(0, (this.end - Date.now()) / 1000), el = $('#timer');
    $('.t-time', el).textContent = mmss(Math.ceil(left));
    $('.t-bar i', el).style.width = (this.total ? (left / this.total) * 100 : 0) + '%';
    if (left <= 0 && !this.ended) {
      this.ended = true; el.classList.add('end'); $('.t-label', el).textContent = this.label === 'Descanso' ? 'Bora, próxima série!' : 'Tempo!';
      beep(3); buzz(); clearInterval(this.iv);
      this.iv = setTimeout(() => this.stop(), 6000);
    }
  },
  stop() { clearInterval(this.iv); clearTimeout(this.iv); this.end = 0; $('#timer').classList.add('hidden'); document.body.classList.remove('timer-on'); },
};
$('#timer').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('t-skip')) return Timer.stop();
  const t = b.dataset.t; if (!t) return;
  if (t === '+15') Timer.add(15);
  else { const p = prof(); if (p && p.rest !== +t) { p.rest = +t; save(); } Timer.start(+t, Timer.label); }
});

/* ---------- cronômetro da prancha ---------- */
const SW = {
  t0: 0, iv: 0, i: 0, s: 0, min: 30, max: 45, bMin: false, bMax: false,
  start(i, s) {
    const it = draft().items[i]; this.i = i; this.s = s; this.min = +it.min || 30; this.max = +it.max || 45; this.bMin = this.bMax = false;
    Timer.stop();
    const el = $('#sw'); el.classList.remove('hidden', 'end'); $('.sw-n', el).textContent = s + 1;
    $('.sw-target', el).textContent = `Meta: ${this.min} a ${this.max} s`;
    this.t0 = Date.now(); clearInterval(this.iv); this.iv = setInterval(() => this.tick(), 200); this.tick();
    keepAwake(true);
  },
  secs() { return Math.floor((Date.now() - this.t0) / 1000); },
  tick() {
    const s = this.secs(); $('.sw-time').textContent = s + ' s';
    if (s >= this.min && !this.bMin) { this.bMin = true; beep(1, 660); buzz([200]); }
    if (s >= this.max && !this.bMax) { this.bMax = true; beep(2, 990); buzz([300, 100, 300]); $('#sw').classList.add('end'); }
  },
  stop(saveIt) {
    clearInterval(this.iv); $('#sw').classList.add('hidden');
    if (!saveIt) return;
    const d = draft(); const set = d.items[this.i].sets[this.s];
    set.reps = this.secs(); set.done = true; save(); afterDone(this.i);
  },
};
$('.sw-stop').addEventListener('click', () => SW.stop(true));
$('.sw-cancel').addEventListener('click', () => SW.stop(false));

/* ---------- modal e toast ---------- */
function openModal(html, onOpen) {
  $('#modal .modal-body').innerHTML = html; $('#modal').classList.remove('hidden');
  mountAnims($('#modal')); if (onOpen) onOpen($('#modal .modal-body'));
}
function closeModal() {
  $('#modal').classList.add('hidden'); $('#modal .modal-body').innerHTML = '';
  if (UI.ajMudou) { UI.ajMudou = false; if (UI.tab === 'workout') { const y = window.scrollY; render(); window.scrollTo(0, y); } }
}
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 2600); }

// figuras pequenas: o mesmo boneco 3D da janela do exercício. A animação simples (anim.js) só aparece se o 3D falhar.
function mountAnims(root) {
  root.querySelectorAll('[data-anim]').forEach((el) => {
    const ex = el.dataset.ex;
    if (!ex || !CAT[ex] || !window.Academia3D) { window.Anim.mount(el, el.dataset.anim); return; }
    Academia3D.miniatura(el, ex, { altura: prof()?.height }).catch((e) => { console.warn(e); if (el.isConnected) window.Anim.mount(el, el.dataset.anim); });
  });
}
function visual(id, cls = 'thumb') {
  const ph = S.photos[id];
  return ph ? `<img src="${ph}" alt="">` : `<div data-anim="${animKey(id)}" data-ex="${esc(id)}" style="width:100%;height:100%"></div>`;
}

/* ---------- sessão em andamento ---------- */
const draft = () => { const p = prof(); return p ? S.drafts[p.id] : null; };

function buildDraft(p, w) {
  const phase = phaseOf(weekOfDay(p, today()));
  return {
    id: uid(), workout: w, start: Date.now(), phase: phase.n,
    items: p.plan[w].map((pe0, k) => ({ ...draftItem(p, phaseEntry(p, pe0, phase)), pj: k, from: pe0.id })),
  };
}
// um exercício do treino em andamento, já com a carga e as repetições da última vez
function draftItem(p, pe) {
      const def = exDef(pe.id), last = lastItem(p.id, pe.id);
      const n = pe.sets || def.sets || 3, sets = [];
      for (let i = 0; i < n; i++) {
        const ls = last ? (last.it.sets[i] || last.it.sets[last.it.sets.length - 1]) : null;
        sets.push(def.type === 'warmup' ? { done: false } : { load: ls ? ls.load ?? '' : '', reps: ls ? ls.reps ?? '' : '', done: false });
      }
      return {
        id: pe.id, name: def.name, detail: def.detail || '', type: def.type, min: pe.min ?? def.min, max: pe.max ?? def.max,
        minutes: pe.minutes, sets, easy: false,
        prev: last ? { date: last.date, sets: last.it.sets.map((s) => ({ load: s.load, reps: s.reps, done: s.done })), type: last.it.type } : null,
        up: earnedUp(last && last.it),
        newRange: !!(last && def.type !== 'warmup' && +last.it.max > +pe.max), swapped: pe.swapped,
      };
}

function startWorkout(w) {
  const p = prof(); S.drafts[p.id] = buildDraft(p, w); save(); go('workout'); window.scrollTo(0, 0);
}

function afterDone(i) {
  const d = draft(), it = d.items[i];
  const allDone = d.items.every((x) => x.sets.every((s) => s.done));
  if (it.type !== 'warmup' && !allDone) Timer.start(prof().rest || 75);
  render();
  if (it.sets.every((s) => s.done) && i + 1 < d.items.length) {
    setTimeout(() => { const nx = document.getElementById('ex-' + (i + 1)); if (nx) nx.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);
  }
  if (allDone) toast('Tudo marcado! Toque em "Concluir treino".');
}

function finishWorkout() {
  const p = prof(), d = draft(); if (!d) return;
  const done = d.items.reduce((n, it) => n + it.sets.filter((s) => s.done).length, 0);
  const total = d.items.reduce((n, it) => n + it.sets.length, 0);
  if (!done) { if (confirm('Nenhuma série marcada. Descartar este treino?')) { delete S.drafts[p.id]; save(); go('home'); } return; }
  if (done < total && !confirm(`Faltam ${total - done} séries sem marcar. Concluir assim mesmo?`)) return;
  const sess = {
    id: d.id, pid: p.id, workout: d.workout, date: dayStr(new Date(d.start)), start: d.start, end: Date.now(),
    items: d.items.map((it) => ({ id: it.id, name: it.name, type: it.type, min: it.min, max: it.max, easy: it.easy, sets: it.sets, ...(CARDIO.includes(it.id) ? { minutes: it.minutes } : {}) })),
  };
  S.sessions.push(sess); delete S.drafts[p.id]; saveNow(); Timer.stop();
  UI.doneId = sess.id; go('done'); window.scrollTo(0, 0);
}

/* ---------- navegação ---------- */
function go(tab) { UI.tab = tab; render(); }
$('#nav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  let t = b.dataset.tab; if (t === 'home' && draft()) t = 'workout';
  if (t === 'plan') UI.week = null;
  go(t); window.scrollTo(0, 0);
});

function render() {
  const v = $('#view'), p = prof();
  $('#nav').classList.toggle('hidden', !p); $('#hdr-who').classList.toggle('hidden', !p);
  if (!p) { $('#hdr-title').textContent = 'Treino A/B'; v.innerHTML = viewPick(); keepAwake(false); return; }
  $('#hdr-who').textContent = '👤 ' + firstName(p.name);
  if (UI.tab === 'workout' && !draft()) UI.tab = 'home';
  const titles = { gym: 'Academia', plan: 'Plano', home: 'Treino', workout: 'Treino ' + (draft()?.workout || ''), history: 'Histórico', profile: 'Perfil', done: 'Treino concluído' };
  $('#hdr-title').textContent = titles[UI.tab] || 'Treino';
  v.innerHTML = UI.tab === 'plan' ? viewPlan() : UI.tab === 'workout' ? viewWorkout() : UI.tab === 'history' ? viewHistory() : UI.tab === 'profile' ? viewProfile() : UI.tab === 'done' ? viewDone() : UI.tab === 'gym' ? viewGym() : viewHome();
  mountAnims(v); if (UI.tab === 'gym') mountGym();
  const navTab = UI.tab === 'workout' || UI.tab === 'done' ? 'home' : UI.tab;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === navTab));
  keepAwake(UI.tab === 'workout');
}

/* ---------- telas ---------- */
function viewPick() {
  return `<h1>Quem vai treinar?</h1>
  <div class="pick">${S.profiles.map((p) => `<button class="who" data-act="pick" data-id="${p.id}">
      <span class="avatar">${esc(initials(p.name))}</span>
      <span><b>${esc(p.name)}</b><span class="muted small">${p.age} anos${S.drafts[p.id] ? ' · treino em andamento' : ''}</span></span></button>`).join('')}
  </div>
  <button class="btn full" data-act="newProfile">+ Nova pessoa</button>
  <p class="muted small" style="margin-top:14px">Cada pessoa tem seu próprio treino, cargas e histórico. Os dados ficam só neste celular — use o backup no Perfil.</p>`;
}

function viewHome() {
  const p = prof(), d = draft(), next = d ? d.workout : nextWorkout(p), st = stats(p), dl = dailyOf(p.id);
  const ss = sessionsOf(p.id), last = ss[ss.length - 1];
  const names = p.plan[next].map((pe) => esc(exDef(pe.id).name)).map((n) => `<li>${n}</li>`).join('');
  const other = next === 'A' ? 'B' : 'A';
  const wk = st.count ? weekOfDay(p, today()) : 1, ph = phaseOf(wk);
  const dayTxt = (st.count ? `Semana ${wk} · ${st.count} treino${st.count > 1 ? 's' : ''}` : 'Primeiro treino: comece pelo A') + ` · Fase ${ph.n}: ${ph.name}`;
  const ups = p.plan[next].filter((pe) => { const l = lastItem(p.id, pe.id); return l && earnedUp(l.it); }).length;
  const seq = ss.slice(-9).map((s) => `<span class="tag ${s.workout}" title="${fmtDay(s.date)}">${s.workout}</span>`).join('');
  return `
  <div class="card">
    <div class="row between">
      <div><div class="muted small">${dayTxt}</div><h2>${d ? `Treino ${next} em andamento` : `Próximo: Treino ${next}`}</h2></div>
      <div class="wbadge ${next}">${next}</div>
    </div>
    <div class="progress" title="12 semanas"><i style="width:${Math.min(100, (st.day / 84) * 100)}%"></i></div>
    <ul class="exlist">${names}</ul>
    ${ups ? `<div class="up">⬆ ${ups} exercício${ups > 1 ? 's' : ''} com "Hora de aumentar a carga!"</div>` : ''}
    ${dl.tenis ? '<div class="warn">🎾 Hoje teve tênis: pegue mais leve nas pernas, ou deixe o treino para amanhã.</div>' : ''}
    <div style="display:grid;gap:8px;margin-top:12px">
      ${d ? `<button class="btn primary big" data-act="resume">Continuar treino ${next}</button>
             <button class="btn ghost sm" data-act="discard">Descartar treino em andamento</button>`
          : `<button class="btn primary big" data-act="start" data-w="${next}">Começar treino ${next}</button>
             <button class="btn ghost sm" data-act="start" data-w="${other}">Fazer o treino ${other} hoje</button>`}
      <button class="btn sm" data-act="tab" data-t="plan">👀 Ver os exercícios e as próximas semanas</button>
    </div>
  </div>

  ${goalCard(p)}
  <div class="card">
    <div class="row between"><h3>Hoje · ${fmtDayW(today())}</h3></div>
    <div class="checks">
      ${[['creatina', '💊', 'Creatina (5 g)'], ['agua', '💧', 'Hidratação ok'], ['tenis', '🎾', 'Dia de tênis']].map(([k, ic, t]) =>
        `<button class="chkbig ${dl[k] ? 'on' : ''}" data-act="daily" data-k="${k}"><span class="box">${dl[k] ? '✓' : ''}</span>${ic} ${t}</button>`).join('')}
    </div>
  </div>

  <div class="card">
    <h3>Sequência</h3>
    <p class="muted small">3 treinos por semana, alternando: Semana 1 A‑B‑A · Semana 2 B‑A‑B. O app sugere sempre o próximo.</p>
    ${seq ? `<div class="seq">${seq}</div>` : ''}
    ${last ? `<p class="small" style="margin-top:8px">Último: <span class="tag ${last.workout}">${last.workout}</span> em ${fmtDayW(last.date)} · ${Math.round((last.end - last.start) / 60000)} min</p>` : ''}
  </div>`;
}

function setRow(it, i, s, j) {
  const on = s.done ? 'on' : '';
  if (it.type === 'warmup') {
    const lbl = it.minutes ? `${it.minutes} min de ${CARDIO.includes(it.id) ? 'cardio' : 'mobilidade'}` : `Série ${j + 1} — leve`;
    return `<div class="set warm ${on}">
      ${it.minutes ? `<button class="btn" data-act="warmTimer" data-i="${i}">▶ ${lbl}</button>` : `<div class="warmlabel">${lbl}</div>`}
      <button class="chk ${on}" data-act="done" data-i="${i}" data-s="${j}" aria-label="Marcar série">✓</button></div>`;
  }
  if (it.type === 'time') {
    return `<div class="set time ${on}"><span class="sn">${j + 1}</span>
      <div class="stp"><button data-act="dec" data-f="reps" data-i="${i}" data-s="${j}">−</button>
        <input inputmode="numeric" data-f="reps" data-i="${i}" data-s="${j}" value="${fmtNum(s.reps)}" placeholder="${it.min}–${it.max}">
        <button data-act="inc" data-f="reps" data-i="${i}" data-s="${j}">+</button></div>
      <button class="play" data-act="sw" data-i="${i}" data-s="${j}" aria-label="Cronômetro">⏱</button>
      <button class="chk ${on}" data-act="done" data-i="${i}" data-s="${j}" aria-label="Marcar série">✓</button></div>`;
  }
  const ph = it.min === it.max ? `${it.max}` : `${it.min}–${it.max}`;
  return `<div class="set ${on}"><span class="sn">${j + 1}</span>
    <div class="stp"><button data-act="dec" data-f="load" data-i="${i}" data-s="${j}">−</button>
      <input inputmode="decimal" data-f="load" data-i="${i}" data-s="${j}" value="${fmtNum(s.load)}" placeholder="kg">
      <button data-act="inc" data-f="load" data-i="${i}" data-s="${j}">+</button></div>
    <div class="stp"><button data-act="dec" data-f="reps" data-i="${i}" data-s="${j}">−</button>
      <input inputmode="numeric" data-f="reps" data-i="${i}" data-s="${j}" value="${fmtNum(s.reps)}" placeholder="${ph}">
      <button data-act="inc" data-f="reps" data-i="${i}" data-s="${j}">+</button></div>
    <button class="chk ${on}" data-act="done" data-i="${i}" data-s="${j}" aria-label="Marcar série">✓</button></div>`;
}

function prevTxt(it) {
  if (!it.prev || it.type === 'warmup') return '';
  const loads = [...new Set(it.prev.sets.map((s) => s.load).filter((x) => x !== '' && x != null))];
  const reps = it.prev.sets.map((s) => (s.reps === '' || s.reps == null ? '–' : s.reps)).join(' · ');
  const unit = it.type === 'time' ? ' s' : ' reps';
  return `<div class="prev">Última vez (${fmtDay(it.prev.date)}): ${loads.length ? loads.map(fmtNum).join('/') + ' kg × ' : ''}${reps}${unit}</div>`;
}

function viewWorkout() {
  const d = draft(), p = prof();
  const total = d.items.reduce((n, it) => n + it.sets.length, 0), done = d.items.reduce((n, it) => n + it.sets.filter((s) => s.done).length, 0);
  const cards = d.items.map((it, i) => {
    const allDone = it.sets.every((s) => s.done);
    const tgt = it.type === 'warmup' ? (it.minutes ? `${it.minutes} min` : `${it.sets.length} séries leves`)
      : it.type === 'time' ? `${it.sets.length} × ${it.min}–${it.max} s` : `${it.sets.length} × ${it.min === it.max ? it.max : it.min + '–' + it.max}`;
    const upTxt = it.up ? (it.type === 'time'
      ? '<div class="up">⬆ Hora de aumentar o tempo!<small>Na última vez você fez todas as séries no máximo com folga. Tente +10 s ou uma variação mais difícil.</small></div>'
      : `<div class="up">⬆ Hora de aumentar a carga!<small>Na última vez: ${it.sets.length} × ${it.max} com folga. Suba um degrau (≈ +${fmtNum(p.step)} kg) e volte para ${it.min} reps.</small></div>`) : '';
    return `<section class="ex ${allDone ? 'done' : ''}" id="ex-${i}">
      <div class="ex-head">
        <button class="thumb" data-act="zoom" data-i="${i}" aria-label="Ver animação">${visual(it.id)}</button>
        <div class="ex-title"><h3>${i + 1}. ${esc(it.name)}</h3>${it.detail ? `<p class="muted small">${esc(it.detail)}</p>` : ''}<p class="target">${tgt}${allDone ? ' · ✓ feito' : ''}</p></div>
      </div>
      ${it.swapped && !it.prev ? '<div class="warn" style="color:#bae6fd;background:#0c2433;border-color:#155e75">Exercício novo nesta fase: toque na figura para ver como fazer. Comece leve para achar a carga.</div>' : ''}${upTxt}${it.newRange && !it.up ? `<div class="warn">Nova fase: agora a faixa é ${it.min}–${it.max}${it.type === 'time' ? ' s' : ''}. Aumente a carga para chegar no máximo a ${it.max} repetições com 2–3 de reserva.</div>` : ''}${prevTxt(it)}<div class="exbtns">${gymRow(it.id)}<button class="troca" data-act="swap" data-i="${i}" aria-label="Trocar este exercício">⇄ Trocar</button></div>
      <div class="sets">
        ${it.type === 'reps' ? '<div class="sets-h"><span>#</span><span>Carga (kg)</span><span>Repetições</span><span>✓</span></div>' : ''}
        ${it.type === 'time' ? '<div class="sets-h" style="grid-template-columns:22px 1fr 52px 52px"><span>#</span><span>Segundos</span><span>⏱</span><span>✓</span></div>' : ''}
        ${it.sets.map((s, j) => setRow(it, i, s, j)).join('')}
      </div>
      ${it.type !== 'warmup' ? `<label class="easy"><input type="checkbox" data-act="easy" data-i="${i}" ${it.easy ? 'checked' : ''}> Sobrou fôlego / boa técnica</label>` : ''}
    </section>`;
  }).join('');
  const ph = PHASES.find((f) => f.n === d.phase);
  return `<button class="btn sm" data-act="leave" style="margin-bottom:10px">← Sair (o treino fica salvo)</button>
    <div class="wk-head">
      <div><div class="muted small">${ph ? `Fase ${ph.n}: ${ph.name} · ` : ''}Início ${new Date(d.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · <span id="elapsed"></span></div>
      <b>${done} de ${total} séries</b></div>
      <div class="wbadge ${d.workout}" style="width:44px;height:44px;font-size:22px">${d.workout}</div>
    </div>
    <div class="progress" style="margin-top:0"><i style="width:${(done / total) * 100}%"></i></div>
    ${cards}
    <button class="btn ok big" data-act="finish">Concluir treino</button>
    <p class="muted small" style="text-align:center;margin:10px 0 20px">Descanso entre séries: ${p.rest || 75} s (muda no timer ou no Perfil)</p>`;
}
setInterval(() => { const el = $('#elapsed'), d = draft(); if (el && d) el.textContent = Math.floor((Date.now() - d.start) / 60000) + ' min'; }, 1000);

function viewPlan() {
  const p = prof(), st = stats(p), curW = st.first ? weekOfDay(p, today()) : 1;
  if (!UI.week) UI.week = Math.min(12, curW);
  const w = UI.week, ph = phaseOf(w);
  const start = st.first || today(), wStart = addDays(start, (w - 1) * 7), wEnd = addDays(wStart, 6);
  const pattern = w % 2 ? ['A', 'B', 'A'] : ['B', 'A', 'B'];
  const done = sessionsOf(p.id).filter((s) => s.date >= wStart && s.date <= wEnd);
  const chips = pattern.map((x, k) => {
    const s = done[k];
    return s ? `<div class="wkd ok"><span class="tag ${s.workout}">${s.workout}</span><small>✓ ${fmtDayW(s.date)}</small></div>`
      : `<div class="wkd"><span class="tag ${x}" style="opacity:.55">${x}</span><small>Treino ${k + 1}</small></div>`;
  }).join('');
  const bar = Array.from({ length: 12 }, (_, k) => k + 1).map((n) =>
    `<button class="wb f${phaseOf(n).n} ${n === w ? 'sel' : ''} ${n === curW && st.first ? 'cur' : ''}" data-act="weekGo" data-w="${n}" aria-label="Semana ${n}">${n}</button>`).join('');
  const list = (W) => p.plan[W].map((pe0) => {
    const v = phaseEntry(p, pe0, ph), def = exDef(v.id), base = phaseEntry(p, pe0, PHASES[0]);
    const changed = v.swapped || v.sets !== base.sets || v.min !== base.min || v.max !== base.max;
    const tgt = def.type === 'warmup' ? (v.minutes ? `${v.minutes} min` : `${v.sets} séries leves`)
      : `${v.sets} × ${v.min === v.max ? v.max : v.min + '–' + v.max}${def.type === 'time' ? ' s' : ''}`;
    return `<button class="plx" data-act="zoomEx" data-id="${v.id}"><span class="mini">${visual(v.id)}</span>
      <span class="grow"><b>${esc(def.name)}${v.swapped ? ' <span class="novo">novo</span>' : ''}</b><small>${v.swapped ? `no lugar de ${esc(exDef(v.from).name)}` : INFO[v.id] ? esc(INFO[v.id][0]) : esc(def.detail || '')}</small></span>
      <span class="tgt ${changed ? 'chg' : ''}">${tgt}</span></button>`;
  }).join('');
  const dates = st.first ? `${fmtDay(wStart)} a ${fmtDay(wEnd)}` : 'começa no seu 1º treino';
  return `
  <div class="card">
    <div class="row between">
      <button class="btn sm" data-act="week" data-d="-1" ${w <= 1 ? 'disabled' : ''} aria-label="Semana anterior">‹</button>
      <div style="text-align:center"><h2 style="margin:0">Semana ${w}</h2><div class="muted small">${dates}${w === curW && st.first ? ' · esta semana' : ''}</div></div>
      <button class="btn sm" data-act="week" data-d="1" ${w >= 12 ? 'disabled' : ''} aria-label="Próxima semana">›</button>
    </div>
    <div class="wbar">${bar}</div>
    <div class="legend"><span><i class="lg f1"></i>Adaptação</span><span><i class="lg f2"></i>Construção</span><span><i class="lg f3"></i>Força</span></div>
  </div>
  <div class="card">
    <h3>Fase ${ph.n}: ${ph.name} <span class="muted small">(semanas ${ph.from}–${ph.to})</span></h3>
    <p class="small">${ph.desc}</p><p class="muted small">Descanso sugerido: ${ph.rest}.${p.auto === false ? ' Progressão automática desligada no Perfil: o app usa o seu plano como está.' : ''}</p>
    <div class="wkds">${chips}</div>
    ${w === 12 ? '<div class="warn">Depois da semana 12: continue na fase Força aumentando a carga, ou recomece o ciclo com cargas maiores. Vale reavaliar com um educador físico.</div>' : ''}
  </div>
  ${['A', 'B'].map((W) => `<div class="card"><h3><span class="tag ${W}">${W}</span> Treino ${W}</h3><p class="muted small">Toque num exercício para ver a animação, os ângulos e as dicas.</p>${list(W)}</div>`).join('')}`;
}

function viewDone() {
  const s = S.sessions.find((x) => x.id === UI.doneId); if (!s) { UI.tab = 'home'; return viewHome(); }
  const sets = s.items.reduce((n, it) => n + it.sets.filter((x) => x.done).length, 0);
  const vol = s.items.reduce((n, it) => n + (it.type === 'reps' ? it.sets.reduce((m, x) => m + (x.done ? (+x.load || 0) * (+x.reps || 0) : 0), 0) : 0), 0);
  const ups = s.items.filter(earnedUp);
  return `<div class="card" style="text-align:center">
      <div class="wbadge ${s.workout}" style="margin:0 auto 10px">${s.workout}</div>
      <h1>Treino ${s.workout} concluído! 💪</h1>
      <div class="kv" style="grid-template-columns:repeat(3,1fr)">
        <div><b>${Math.round((s.end - s.start) / 60000)}</b><span>minutos</span></div>
        <div><b>${sets}</b><span>séries</span></div>
        <div><b>${fmtNum(Math.round(vol))}</b><span>kg × reps</span></div>
      </div>
    </div>
    ${ups.length ? `<div class="card"><h3>⬆ Na próxima sessão, aumente a carga:</h3>${ups.map((it) => `<p>• ${esc(it.name)}</p>`).join('')}</div>` : ''}
    <div class="card"><p>Próximo treino: <span class="tag ${s.workout === 'A' ? 'B' : 'A'}">${s.workout === 'A' ? 'B' : 'A'}</span>. Lembre da creatina e da água!</p></div>
    <button class="btn primary big" data-act="tab" data-t="home">Voltar ao início</button>`;
}

/* gráfico de linha simples em SVG */
function lineChart(pts, { unit = '', color = '#f59e0b', h = 170 } = {}) {
  if (!pts.length) return '<p class="muted small">Ainda sem dados.</p>';
  const W = 340, H = h, pl = 36, pr = 14, pt = 14, pb = 24;
  const ys = pts.map((p) => p.y); let mn = Math.min(...ys), mx = Math.max(...ys);
  if (mn === mx) { mn -= 1; mx += 1; } const pd = (mx - mn) * 0.15; mn -= pd; mx += pd;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const X = (t) => (t1 === t0 ? pl + (W - pl - pr) / 2 : pl + ((t - t0) / (t1 - t0)) * (W - pl - pr));
  const Y = (y) => pt + (1 - (y - mn) / (mx - mn)) * (H - pt - pb);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const lp = pts[pts.length - 1];
  const yl = (v) => `<text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#8b98a9">${fmtNum(Math.round(v * 10) / 10)}</text><line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#263243" stroke-dasharray="3 4"/>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">
    ${yl(mn + pd)}${yl(mx - pd)}
    <path d="${path}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p) => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="4" fill="${color}"/>`).join('')}
    <text x="${pl}" y="${H - 6}" font-size="11" fill="#8b98a9">${fmtDay(pts[0].d)}</text>
    ${pts.length > 1 ? `<text x="${W - pr}" y="${H - 6}" text-anchor="end" font-size="11" fill="#8b98a9">${fmtDay(lp.d)}</text>` : ''}
    <text x="${Math.min(X(lp.t), W - pr - 4)}" y="${Y(lp.y) - 9}" text-anchor="end" font-size="13" font-weight="700" fill="#e6edf6">${fmtNum(lp.y)}${unit}</text>
  </svg>`;
}

function viewHistory() {
  const p = prof(), ss = sessionsOf(p.id), st = stats(p);
  const start = st.first || today();
  const byDay = {}; for (const s of ss) byDay[s.date] = s.workout;
  const dd = S.daily[p.id] || {};
  let cal = '';
  for (let i = 0; i < 30; i++) {
    const day = addDays(start, i), w = byDay[day], dl = dd[day] || {};
    cal += `<div class="${w || ''} ${day === today() ? 'today' : ''}">${dl.tenis ? '<span class="ic">🎾</span>' : ''}${w ? `<b>${w}</b>` : ''}<span>${fmtDay(day)}</span>${dl.creatina ? '<span class="cr"></span>' : ''}</div>`;
  }
  // exercícios com dados
  const exs = []; const seen = new Set();
  for (const s of ss) for (const it of s.items) if (it.type !== 'warmup' && !seen.has(it.id)) { seen.add(it.id); exs.push({ id: it.id, name: it.name, type: it.type }); }
  if (!UI.histEx || !seen.has(UI.histEx)) UI.histEx = exs[0]?.id || null;
  const cur = exs.find((e) => e.id === UI.histEx);
  const pts = [];
  if (cur) for (const s of ss) { const it = s.items.find((x) => x.id === cur.id); if (!it) continue;
    const done = it.sets.filter((x) => x.done);
    const y = cur.type === 'time' ? Math.max(0, ...done.map((x) => +x.reps || 0)) : Math.max(0, ...done.map((x) => +x.load || 0));
    if (done.length) pts.push({ t: s.start, d: s.date, y }); }
  const wpts = p.weights.map((w) => ({ t: parseDay(w.date).getTime(), d: w.date, y: w.kg }));
  const list = ss.slice().reverse().map((s) => {
    const open = UI.openSess === s.id;
    const det = open ? `<div class="sess-d">${s.items.map((it) => {
      if (it.type === 'warmup') return `<div>${esc(it.name)}: ${it.sets.filter((x) => x.done).length}/${it.sets.length}</div>`;
      const r = it.sets.map((x) => (x.done ? (it.type === 'time' ? `${x.reps}s` : `${fmtNum(x.load) || '–'}×${x.reps || '–'}`) : '—')).join(' · ');
      return `<div>${esc(it.name)}: ${r}${it.easy ? ' 👍' : ''}${earnedUp(it) ? ' ⬆' : ''}</div>`;
    }).join('')}<button class="btn danger sm" style="margin-top:8px" data-act="delSess" data-id="${s.id}">Apagar este treino</button></div>` : '';
    return `<div class="sess"><button class="sess-h" data-act="openSess" data-id="${s.id}"><span class="tag ${s.workout}">${s.workout}</span>
      <span class="grow">${fmtDayW(s.date)} · ${Math.round((s.end - s.start) / 60000)} min</span><span class="muted">${open ? '▲' : '▼'}</span></button>${det}</div>`;
  }).join('');
  return `
  <div class="card"><h3>30 dias</h3>
    <div class="cal">${cal}</div>
    <div class="legend"><span><span class="tag A">A</span> / <span class="tag B">B</span> treino</span><span>🎾 tênis</span><span>🟢 creatina</span></div>
  </div>
  <div class="card"><h3>Evolução por exercício</h3>
    ${exs.length ? `<select data-act="histEx">${exs.map((e) => `<option value="${e.id}" ${e.id === UI.histEx ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
      <p class="muted small" style="margin:8px 0 4px">${cur && cur.type === 'time' ? 'Maior tempo (s) por sessão' : 'Maior carga (kg) por sessão'}</p>
      ${lineChart(pts, { unit: cur && cur.type === 'time' ? ' s' : ' kg' })}` : '<p class="muted small">Conclua um treino para ver o gráfico.</p>'}
  </div>
  <div class="card"><h3>Peso</h3>
    ${lineChart(wpts, { unit: ' kg', color: '#38bdf8' })}
    <p class="small muted">${curWeight(p) ? `Atual ${fmtNum(curWeight(p))} kg · IMC ${fmtNum(Math.round(imcOf(p) * 10) / 10)} (${imcTxt(imcOf(p))})` : ''}</p>
    <button class="btn sm" data-act="addWeight">+ Registrar peso</button>
  </div>
  <div class="card"><h3>Treinos concluídos (${ss.length})</h3>${list || '<p class="muted small">Nenhum ainda.</p>'}</div>`;
}

function viewProfile() {
  const p = prof(), im = imcOf(p), pt = UI.planTab;
  const opts = Object.entries(CAT).map(([id, d]) => `<option value="${id}">${esc(d.name)}</option>`).join('') +
    Object.entries(S.custom).map(([id, d]) => `<option value="${id}">${esc(d.name)} (personalizado)</option>`).join('');
  const rows = p.plan[pt].map((pe, j) => {
    const d = exDef(pe.id);
    const nums = d.type === 'warmup' && d.minutes ? `<input inputmode="numeric" data-pf="minutes" data-j="${j}" value="${pe.minutes || d.minutes}"> min`
      : d.type === 'warmup' ? `<input inputmode="numeric" data-pf="sets" data-j="${j}" value="${pe.sets}"> séries leves`
      : `<input inputmode="numeric" data-pf="sets" data-j="${j}" value="${pe.sets}"> × <input inputmode="numeric" data-pf="min" data-j="${j}" value="${pe.min}"> a <input inputmode="numeric" data-pf="max" data-j="${j}" value="${pe.max}">${d.type === 'time' ? ' s' : ''}`;
    return `<div class="pl"><b>${j + 1}. ${esc(d.name)}</b><button class="plt" data-act="swapPl" data-j="${j}" aria-label="Trocar por outro exercício">⇄ Trocar</button><div class="nums">${nums}</div>
      <div class="ord"><button data-act="mv" data-j="${j}" data-d="-1" aria-label="Subir">↑</button><button data-act="mv" data-j="${j}" data-d="1" aria-label="Descer">↓</button><button data-act="rm" data-j="${j}" aria-label="Remover">✕</button></div></div>`;
  }).join('');
  return `
  <div class="card">
    <div class="row"><span class="avatar">${esc(initials(p.name))}</span><div class="grow"><h2>${esc(p.name)}</h2><div class="muted small">${esc(p.level)}${p.notes ? ' · ' + esc(p.notes) : ''}</div></div></div>
    <div class="kv">
      <div><b>${p.age}</b><span>anos</span></div><div><b>${fmtNum(p.height / 100)}</b><span>m</span></div>
      <div><b>${fmtNum(curWeight(p)) || '–'}</b><span>kg</span></div><div><b>${im ? fmtNum(Math.round(im * 10) / 10) : '–'}</b><span>IMC</span></div>
    </div>
    ${im ? `<p class="muted small">IMC ${imcTxt(im)}. É só uma referência: não diferencia músculo de gordura.</p>` : ''}
    <div class="grid2" style="margin-top:8px"><button class="btn sm" data-act="addWeight">+ Registrar peso</button><button class="btn sm" data-act="editProfile">Editar dados</button></div>
  </div>

  <div class="card"><h3>Objetivo</h3>
    <p class="muted small">Acrescenta exercícios ao seu plano. Nada do que você já faz é apagado.</p>
    <div class="goals">${goalBtns(p)}</div>
  </div>

  <div class="card"><h3>Descanso padrão</h3>
    <div class="seg">${[60, 75, 90].map((t) => `<button class="${p.rest === t ? 'on' : ''}" data-act="rest" data-t="${t}">${t} s</button>`).join('')}</div>
    <h3 style="margin-top:12px">Progressão automática por fases</h3>
    <div class="seg">${[['1', 'Ligada'], ['0', 'Desligada']].map(([v, t]) => `<button class="${(p.auto !== false) === (v === '1') ? 'on' : ''}" data-act="autoPh" data-v="${v}">${t}</button>`).join('')}</div>
    <p class="muted small" style="margin-top:4px">Ligada: a partir da semana 5 o app muda séries e repetições sozinho (veja a aba Plano).</p>
    <h3 style="margin-top:12px">Variar exercícios a cada 4 semanas</h3>
    <div class="seg">${[['1', 'Ligado'], ['0', 'Desligado']].map(([v, t]) => `<button class="${(p.vary !== false) === (v === '1') ? 'on' : ''}" data-act="varyPh" data-v="${v}">${t}</button>`).join('')}</div>
    <p class="muted small" style="margin-top:4px">Os principais (supino, puxada, leg press, remada, desenvolvimento) ficam; os acessórios trocam nas fases 2 e 3.</p>
    <h3 style="margin-top:12px">Passo dos botões de carga</h3>
    <div class="seg">${[1, 2, 2.5, 5].map((t) => `<button class="${p.step === t ? 'on' : ''}" data-act="step" data-t="${t}">${fmtNum(t)} kg</button>`).join('')}</div>
  </div>

  <div class="card"><h3>Meu plano de treino</h3>
    <div class="seg" style="margin:8px 0">${['A', 'B'].map((w) => `<button class="${pt === w ? 'on' : ''}" data-act="planTab" data-w="${w}">Treino ${w}</button>`).join('')}</div>
    <div>${rows || '<p class="muted small">Sem exercícios.</p>'}</div>
    <div class="row" style="margin-top:10px"><select id="addEx">${opts}</select><button class="btn sm" data-act="addEx">Adicionar</button></div>
    <div class="grid2" style="margin-top:8px"><button class="btn sm" data-act="newCustom">+ Exercício novo</button><button class="btn sm" data-act="resetPlan">Plano pela idade</button></div>
    <p class="muted small" style="margin-top:8px">Este é o plano da fase 1 (semanas 1–4). Nas fases 2 e 3 alguns acessórios trocam sozinhos: veja na aba Plano. Mudanças valem a partir do próximo treino.</p>
  </div>

  <div class="card"><h3>Backup</h3>
    <p class="muted small">Os dados ficam só neste celular. Faça backup de vez em quando (e antes de trocar de celular).</p>
    <div class="grid2" style="margin-top:8px">
      <button class="btn sm" data-act="export" data-all="1">Exportar tudo</button>
      <button class="btn sm" data-act="export">Exportar só ${esc(firstName(p.name))}</button>
    </div>
    <button class="btn sm full" style="margin-top:8px" data-act="import">Importar backup (JSON)</button>
  </div>

  <div class="card">
    <button class="btn full" data-act="switch">Trocar de pessoa</button>
    <button class="btn danger full" style="margin-top:8px" data-act="delProfile">Excluir perfil de ${esc(firstName(p.name))}</button>
    <p class="muted small" style="margin-top:10px">Treino A/B · v11 · funciona sem internet</p>
  </div>`;
}

/* ---------- formulários (modais) ---------- */
function profileForm(p) {
  const v = p || { name: '', age: '', height: '', level: 'retorno', notes: '' };
  return `<h2>${p ? 'Editar dados' : 'Nova pessoa'}</h2>
  <form class="form" id="pform">
    <label>Nome<input name="name" required value="${esc(v.name)}" autocomplete="off"></label>
    <div class="grid3">
      <label>Idade<input name="age" inputmode="numeric" required value="${esc(v.age)}"></label>
      <label>Altura (cm)<input name="height" inputmode="numeric" required value="${esc(v.height)}"></label>
      ${p ? '' : '<label>Peso (kg)<input name="weight" inputmode="decimal" required></label>'}
    </div>
    <label>Nível<select name="level">${['iniciante', 'retorno', 'intermediário'].map((l) => `<option ${v.level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${p ? '' : `<label>Objetivo<select name="goal">${Object.entries(GOALS).map(([k, g]) => `<option value="${k}" ${k === 'saude' ? 'selected' : ''}>${g.name}</option>`).join('')}</select></label>`}
    <label>Observações (limitações, dores…)<input name="notes" value="${esc(v.notes)}"></label>
    ${p ? '' : '<p class="muted small">O app monta o treino A/B pela idade (descanso maior a partir de 50 anos; exercícios de equilíbrio acima de 65). Dá para editar depois no Perfil.</p>'}
    <button class="btn primary big" type="submit">${p ? 'Salvar' : 'Criar e começar'}</button>
  </form>`;
}

function submitProfile(form, p) {
  const f = Object.fromEntries(new FormData(form));
  const age = parseNum(f.age), height = parseNum(f.height), weight = parseNum(f.weight);
  if (!f.name.trim() || !age || !height || (!p && !weight)) { toast('Preencha nome, idade, altura e peso.'); return; }
  if (p) { Object.assign(p, { name: f.name.trim(), age, height, level: f.level, notes: f.notes }); }
  else { const np = newProfile({ ...f, age, height, weight }); S.profiles.push(np); S.active = np.id; UI.tab = 'home'; }
  save(); closeModal(); render();
}

function exportData(all) {
  const p = prof();
  let data;
  if (all) data = { ...S, drafts: {}, exported: new Date().toISOString() };
  else {
    const photos = {}; for (const pe of [...p.plan.A, ...p.plan.B]) if (S.photos[pe.id]) photos[pe.id] = S.photos[pe.id];
    data = { v: 1, profiles: [p], sessions: S.sessions.filter((s) => s.pid === p.id), daily: { [p.id]: S.daily[p.id] || {} }, photos, custom: S.custom, exported: new Date().toISOString() };
  }
  const name = `treino-backup-${all ? 'todos' : firstName(p.name).toLowerCase()}-${today()}.json`;
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: 'Backup do treino' }).catch(() => downloadBlob(blob, name));
  } else downloadBlob(blob, name);
}
function downloadBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Backup salvo em Downloads.');
}
function importData(text) {
  let d; try { d = JSON.parse(text); } catch (e) { toast('Arquivo inválido.'); return; }
  if (!d || d.v !== 1 || !Array.isArray(d.profiles)) { toast('Este arquivo não é um backup do Treino.'); return; }
  const ns = (d.sessions || []).filter((s) => !S.sessions.some((x) => x.id === s.id));
  if (!confirm(`Importar ${d.profiles.length} perfil(is) e ${ns.length} treino(s) novo(s)? Perfis iguais serão atualizados com os dados do backup.`)) return;
  for (const p of d.profiles) { const i = S.profiles.findIndex((x) => x.id === p.id); if (i >= 0) S.profiles[i] = p; else S.profiles.push(p); }
  S.sessions.push(...ns);
  for (const [pid, days] of Object.entries(d.daily || {})) S.daily[pid] = Object.assign(S.daily[pid] || {}, days);
  Object.assign(S.photos, d.photos || {}); Object.assign(S.custom, d.custom || {});
  if (!prof()) S.active = d.profiles[0].id;
  saveNow(); render(); toast('Backup importado.');
}

function compressImage(file, max = 640) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = rej; img.src = url;
  });
}
let photoFor = null;
$('#file-photo').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !photoFor) return;
  try { S.photos[photoFor] = await compressImage(f); saveNow(); closeModal(); render(); toast('Foto salva.'); } catch (err) { toast('Não consegui ler a foto.'); }
});
$('#file-import').addEventListener('change', (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const r = new FileReader(); r.onload = () => importData(r.result); r.readAsText(f);
});

/* ---------- academia: onde fica, como regular, máquina em 3D ---------- */
const guideOf = (id) => GUIA[id];
const ajKey = (id) => guideOf(id)?.aj || id;
const ajOf = (p, id) => (p.ajustes && p.ajustes[ajKey(id)]) || {};
const ajTxt = (p, id) => Object.entries(ajOf(p, id)).map(([k, v]) => `${k}: ${v}`).join(' · ');
function gymRow(id) {
  if (!guideOf(id)) return ''; const t = ajTxt(prof(), id);
  return `${t ? `<button class="aj" data-act="gymEx" data-id="${id}">⚙ ${esc(t)}</button>` : ''}<button class="como" data-act="gymEx" data-id="${id}">▶ Como fazer e onde fica</button>`;
}

/* janela do exercício: tudo numa tela só, sem rolar (o boneco encolhe ou cresce com a tela). O texto completo fica em "Mais". */
let zoomCtl = null, zoomMapa = null;
const VISTAS = [['34', '3/4'], ['lado', 'Lado'], ['frente', 'Frente'], ['tras', 'Trás'], ['cima', 'Cima']];
function zoomModal(id) {
  const def = exDef(id), g = guideOf(id), c = CURTO[id], info = INFO[id], p = prof(), aj = ajOf(p, id), fazer = c ? c.f : info ? info[1] : [];
  openModal(`<div class="tela"><div class="ztopo"><div><h2>${esc(def.name)}</h2><p>${info ? info[0] : esc(def.detail || '')}</p></div><button data-act="zMais" aria-expanded="false" aria-controls="zMais">Mais</button></div>
    <div class="zvis"><div class="zmaq"><div class="cheio" id="z3d"></div><p id="z3dMsg" class="sopro" role="status"></p>
        <div class="zctl"><button data-act="zView" data-n="0" aria-label="Girar a vista">↻ <span>Vista</span></button><button data-act="zSlow" aria-label="Câmera lenta">🐢</button><button data-act="zPause" aria-label="Pausar">⏸</button></div></div>
      ${g ? `<div class="zmapa"><div class="cheio" id="zMapa"></div><button data-act="zMapa" aria-label="Aumentar o mapa"><span>Ampliar</span></button></div>` : ''}</div>
    ${g ? `<p class="zonde">📍 ${PERTO[g.m]}</p>` : ''}
    ${c ? `<div class="zl"><h3>Regular</h3><ol class="passos">${c.r.map((t, i) => `<li class="${g.passos[i] && g.passos[i][1] ? 'pt' : ''}">${t}</li>`).join('')}</ol>${c.h && p.height ? `<p class="zdica">📏 ${c.h(+p.height)}</p>` : ''}</div>` : ''}
    ${fazer.length ? `<div class="zl"><h3>Fazer</h3><ul>${fazer.map((t) => `<li>${t}</li>`).join('')}</ul></div>` : ''}
    ${c ? `<p class="zcuid">⚠ ${c.c}</p>` : ''}
    ${g && g.campos.length ? `<div class="ajustes">${g.campos.map((k) => `<label><span>${k}</span><input data-aj="${k}" data-id="${id}" maxlength="24" autocomplete="off" value="${esc(aj[k] || '')}" placeholder="anotar"></label>`).join('')}</div>` : ''}</div>
    <div id="zMais" class="hidden">${zoomMais(id)}</div>`, () => zoomMonta(id));
}
function zoomMonta(id) {
  const g = guideOf(id), m = $('#modal'), box = $('#z3d', m), msg = $('#z3dMsg', m), mp = $('#zMapa', m);
  // abre direto no 3D; a animação simples só entra se o 3D falhar (ou para exercício sem aparelho da academia)
  const simples = () => { box.innerHTML = '<div class="cheio"></div>'; zoomCtl = window.Anim.mount(box.firstChild, animKey(id), { interactive: true }); };
  zoomCtl = zoomMapa = null; if (!g) { simples(); return; }
  const el = document.createElement('div'); el.className = 'cheio'; box.innerHTML = '<p class="espera">Abrindo…</p>';
  Academia3D.carrega().then(() => { if (!box.isConnected) return null; box.replaceChildren(el); return Academia3D.maquina(el, id, { altura: prof()?.height, passos: g.passos, aviso: (t) => { msg.textContent = t; } }); })
    .then((c) => { if (!c || !el.isConnected) return; zoomCtl = c; if ($('[data-act="zSlow"].on', m)) c.setSpeed(0.35); if ($('[data-act="zPause"].on', m)) c.toggle(); })
    .catch((e) => { console.warn(e); if (box.isConnected) simples(); })
    .then(() => (mp.isConnected ? Academia3D.mapa(mp, { itens: [g.m], sel: g.m, porta: true, mini: true }) : null))
    .then((c) => { if (!c || !mp.isConnected) return; zoomMapa = c; if (mp.closest('.zvis').classList.contains('grande')) c.solta(true); })
    .catch((e) => { console.warn(e); mp.parentNode.remove(); });
}
function zoomMais(id) {
  const info = INFO[id], g = guideOf(id), has = !!S.photos[id], h = prof()?.height;
  return `${g ? `<h3>${esc(MAQ[g.m].nome)}</h3><p>📍 ${MAQ[g.m].onde}</p><h3>Regular, em detalhes</h3><ol class="passos">${g.passos.map(([t, pt]) => `<li class="${pt ? 'pt' : ''}">${t}</li>`).join('')}</ol>${g.medida && h ? `<div class="dica">${g.medida(+h)}</div>` : ''}` : ''}
    ${info ? `<h3>Fazer, em detalhes</h3><ul class="cues">${info[1].map((c) => `<li>${c}</li>`).join('')}</ul>` : ''}
    ${g && g.cuidado ? `<div class="warn">⚠ ${g.cuidado}</div>` : ''}${g && g.confirmar ? `<p class="muted small" style="margin-top:8px">🔎 Confirme na academia: ${g.confirmar}</p>` : ''}
    <p class="muted small" style="margin-top:8px">Arraste o boneco para girar e use dois dedos para aproximar. Em laranja, os músculos que trabalham.</p>
    ${has ? `<h3>Sua foto</h3><div class="zoom"><img src="${S.photos[id]}" alt=""></div>` : ''}
    <div class="grid2" style="margin-top:10px"><button class="btn sm" data-act="photo" data-id="${id}">📷 ${has ? 'Trocar foto' : 'Pôr minha foto'}</button>
      ${has ? `<button class="btn sm danger" data-act="rmPhoto" data-id="${id}">Remover foto</button>` : `<button class="btn sm" data-act="rir">Guia de RIR</button>`}</div>`;
}

const APELIDO = { 'esteira-2': 'esteira-1', 'esteira-3': 'esteira-1', 'halteres-shelf': 'halteres-torre', 'halteres-leves': 'halteres-torre' };
let gymCtl = null;
function gymWorkout() { const d = draft(); return UI.gymW || (d ? d.workout : nextWorkout(prof())); }
function gymItems() {
  const p = prof(), d = draft(), w = gymWorkout(); if (d && d.workout === w) return d.items.map((it) => ({ id: it.id, done: it.sets.every((s) => s.done) }));
  const ph = phaseOf(weekOfDay(p, today())); return p.plan[w].map((pe) => ({ id: phaseEntry(p, pe, ph).id }));
}
/* aba Academia: mapa visto de cima e aparelho escolhido em 3D, lado a lado */
let gymMaq = null, gymSel = null;
function viewGym() {
  const w = gymWorkout(), its = gymItems();
  return `<div class="seg" style="margin-bottom:8px">${['A', 'B'].map((x) => `<button class="${w === x ? 'on' : ''}" data-act="gymW" data-w="${x}">Treino ${x}</button>`).join('')}</div>
  <div class="zvis gym" id="gymVis"><div class="zmapa"><div class="cheio" id="mapa3d"><p class="espera">Abrindo…</p></div><button class="amplia" data-act="gymAll">Ampliar</button></div>
    <div class="zmaq"><div class="cheio" id="maq3d"></div><div class="zctl"><button data-act="gymStep" data-v="-1" aria-label="Aparelho anterior do treino">‹</button><span id="gymPos"></span><button data-act="gymStep" data-v="1" aria-label="Próximo aparelho do treino">›</button></div></div></div>
  <div class="card" id="gymInfo"></div>
  <div class="card"><h3>Caminho do treino ${w}</h3><p class="muted small">Toque num aparelho, aqui ou no mapa, para ver em 3D.</p>
    ${its.map((it, k) => { const g = guideOf(it.id); return `<button class="plx" ${g ? `data-act="gymMaq" data-id="${g.m}" data-k="${k}"` : `data-act="gymEx" data-id="${it.id}"`}><span class="num ${it.done ? 'ok' : ''}">${it.done ? '✓' : k + 1}</span><span class="grow"><b>${esc(exDef(it.id).name)}</b><small>${g ? PERTO[g.m] : 'Sem lugar no mapa'}</small></span></button>`; }).join('')}</div>
  <div class="card"><h3>Todos os aparelhos</h3><div class="maqs">${Object.entries(MAQ).map(([id, m]) => `<button data-act="gymMaq" data-id="${id}">${m.nome}</button>`).join('')}</div>
    <p class="muted small" style="margin-top:8px">Mapa feito a partir de fotos: medidas e posições são aproximadas.</p></div>`;
}
function mountGym() {
  const el = $('#mapa3d'), em = $('#maq3d'), its = gymItems(), rota = its.map((it) => guideOf(it.id)?.m || null); gymCtl = gymMaq = null;
  let k = its.findIndex((it, i) => rota[i] && !it.done && exDef(it.id).type !== 'warmup'); if (k < 0) k = rota.findIndex(Boolean);
  gymMostra(k < 0 ? 'supino' : rota[k], k);
  Academia3D.aparelho(em, gymSel.id).then((c) => { if (!em.isConnected) return; gymMaq = c; c.mostra(gymSel.id); })
    .then(() => (el.isConnected ? Academia3D.mapa(el, { itens: rota, sel: gymSel.id, mini: true, aoTocar: (id) => gymMostra(id) }) : null))
    .then((c) => { if (c && el.isConnected) { gymCtl = c; c.marcar(gymSel.id); gymMostra(gymSel.id, gymSel.k); } })
    .catch((e) => { console.warn(e); const v = $('#gymVis'); if (v && el.isConnected) v.outerHTML = '<p class="espera">Este celular não conseguiu abrir o 3D. A lista abaixo funciona normalmente.</p>'; });
}
function gymMostra(id0, k) {
  const its = gymItems(), rota = its.map((it) => guideOf(it.id)?.m || null), id = APELIDO[id0] || id0, m = MAQ[id], e = gymCtl && gymCtl.info(id0);
  if (k == null) k = rota.indexOf(id); gymSel = { id: id0, k };
  if (gymMaq) gymMaq.mostra(id0); if (gymCtl) gymCtl.marcar(rota.includes(id) ? id : id0);
  const pos = $('#gymPos'); if (pos) pos.textContent = k >= 0 ? `${k + 1} de ${its.length}` : '';
  const hoje = its.map((it) => it.id), exs = Object.keys(GUIA).filter((x) => GUIA[x].m === id).sort((a, b) => (a === hoje[k] ? -2 : hoje.includes(a) ? -1 : 0) - (b === hoje[k] ? -2 : hoje.includes(b) ? -1 : 0));
  $('#gymInfo').innerHTML = m ? `<h3>${m.nome}</h3><p class="small">📍 ${m.onde}</p><div class="maqs ${exs.length < 2 ? 'um' : ''}" style="margin-top:8px">${exs.map((x) => `<button class="${hoje.includes(x) ? 'hoje' : ''}" data-act="gymEx" data-id="${x}">▶ ${esc(exDef(x).name)}</button>`).join('')}</div>`
    : e ? `<h3>${esc(e.nome)}</h3><p class="small">${esc(e.area)} · ${e.musculos.map(esc).join(', ')}</p><p class="small">Serve para: ${e.exercicios.map(esc).join(', ')}</p>` : '';
}

/* ---------- trocar um exercício por outro ---------- */
// exercícios que trabalham a mesma região: viram as sugestões de troca (um exercício pode estar em mais de um grupo)
const GRUPOS = [
  ['Aquecimento e cardio', ['aqA', 'aqB', 'esteira', 'bike', 'eliptico']],
  ['Peito', ['supino', 'voador', 'crucifixo']],
  ['Costas', ['puxada', 'remada', 'crucifixoInv']],
  ['Ombros', ['desenv', 'elevLateral', 'crucifixoInv']],
  ['Coxas (frente)', ['legA', 'legB', 'extensora', 'afundo', 'goblet', 'sentar']],
  ['Coxas (trás) e glúteos', ['flexora', 'stiff', 'legB', 'abdutora', 'adutora']],
  ['Tríceps', ['triceps', 'tricepsFrances', 'tricepsTesta']],
  ['Bíceps', ['rosca', 'roscaMartelo', 'roscaAlt', 'roscaScott']],
  ['Abdômen', ['prancha', 'pranchaLateral', 'deadbug', 'abdominal', 'elevPernas', 'bicicleta']],
  ['Panturrilha', ['panturrilha', 'sentar']],
];
const MINUTOS = [5, 10, 15, 20, 30, 40];
const temMinutos = (id) => exDef(id).type === 'warmup' && !!exDef(id).minutes;
function swapSugestoes(id, todos) {
  const usados = todos.filter((x) => !CARDIO.includes(x)); // cardio pode repetir (ex.: esteira no aquecimento e no fim do treino)
  const g = GRUPOS.filter(([, L]) => L.includes(id)), sug = [...new Set(g.flatMap(([, L]) => L))].filter((x) => x !== id && !usados.includes(x));
  const outros = [...Object.keys(CAT), ...Object.keys(S.custom)].filter((x) => x !== id && !sug.includes(x) && !usados.includes(x));
  return { titulo: g.map(([n]) => n).join(' · '), sug, outros };
}
// UI.sw = { src: 'draft' | 'plan', i (item do treino) ou j (linha do plano), w, sel, min }
function swapModal() {
  const sw = UI.sw, p = prof(), d = draft(), atual = sw.src === 'draft' ? d.items[sw.i] : p.plan[sw.w][sw.j];
  const lista = sw.src === 'draft' ? d.items.map((x) => x.id) : p.plan[sw.w].map((x) => x.id), nome = exDef(atual.id).name;
  if (sw.sel) {
    const def = exDef(sw.sel), mins = temMinutos(sw.sel), noPlano = sw.src === 'draft' && p.plan[d.workout].some((pe, k) => k === atual.pj || pe.id === atual.from || pe.id === atual.id);
    openModal(`<h2 style="padding-right:46px">⇄ ${esc(def.name)}</h2><p class="muted small">No lugar de: ${esc(nome)}</p>
      <div class="swsel"><span class="thumb">${visual(sw.sel)}</span><p class="small">${esc(def.detail || '')}</p></div>
      ${mins ? `<h3 style="margin-top:12px">Quanto tempo?</h3><div class="mins">${MINUTOS.map((m) => `<button class="chip ${sw.min === m ? 'on' : ''}" data-act="swMin" data-m="${m}">${m} min</button>`).join('')}</div>` : ''}
      ${sw.src === 'draft'
        ? `<button class="btn primary big" style="margin-top:14px" data-act="swGo" data-v="hoje">Trocar só neste treino</button>${noPlano ? `<button class="btn full" style="margin-top:8px" data-act="swGo" data-v="sempre">Trocar sempre (no meu plano)</button>` : ''}`
        : `<button class="btn primary big" style="margin-top:14px" data-act="swGo" data-v="sempre">Trocar no plano ${sw.w}</button>`}
      <button class="btn ghost full" style="margin-top:8px" data-act="swBack">← Escolher outro</button>
      ${sw.src === 'draft' && atual.sets.some((x) => x.done) ? '<p class="muted small" style="margin-top:8px">As séries já marcadas deste exercício serão descartadas.</p>' : ''}`);
    return;
  }
  const { titulo, sug, outros } = swapSugestoes(atual.id, lista);
  const ja = (x) => (lista.includes(x) ? ' · já está no treino' : '');
  const item = (x) => `<button class="plx" data-act="swPick" data-id="${esc(x)}"><span class="mini">${visual(x)}</span><span class="grow"><b>${esc(exDef(x).name)}</b><small>${esc((INFO[x] ? INFO[x][0] : exDef(x).detail || '') + ja(x))}</small></span><span class="muted">›</span></button>`;
  openModal(`<h2 style="padding-right:46px">Trocar: ${esc(nome)}</h2>
    ${sug.length ? `<h3 style="margin-top:10px">Sugestões${titulo ? ` <span class="muted small">(${esc(titulo)})</span>` : ''}</h3>${sug.map(item).join('')}` : '<p class="muted small">Sem sugestões para este exercício: escolha na lista abaixo.</p>'}
    <h3 style="margin-top:14px">Outros exercícios</h3>
    <div class="maqs">${outros.map((x) => `<button data-act="swPick" data-id="${esc(x)}">${esc(exDef(x).name)}</button>`).join('')}</div>
    <p class="muted small" style="margin-top:10px">Na dúvida, toque na figura de um exercício no treino para ver como se faz antes de trocar.</p>`);
}
function swapAplica(modo) {
  const sw = UI.sw, p = prof(), id = sw.sel, def = exDef(id), mins = temMinutos(id) ? sw.min || def.minutes : undefined;
  const base = { id, sets: def.sets || 3, min: def.min, max: def.max, ...(mins ? { minutes: mins } : {}) };
  let w = sw.w, j = sw.j;
  if (sw.src === 'draft') {
    const d = draft(), it = d.items[sw.i];
    const pe = phaseEntry(p, base, phaseOf(weekOfDay(p, today())), true);
    d.items[sw.i] = { ...draftItem(p, { ...pe, swapped: false, ...(mins ? { minutes: mins } : {}) }), pj: it.pj, from: it.from };
    w = d.workout; j = p.plan[w].findIndex((x, k) => k === it.pj && x.id === it.from); if (j < 0) j = p.plan[w].findIndex((x) => x.id === it.from || x.id === it.id);
  }
  if (modo === 'sempre' && j >= 0) { p.plan[w][j] = base; if (sw.src === 'draft') draft().items[sw.i].from = id; }
  save(); UI.sw = null; closeModal(); const y = window.scrollY; render(); window.scrollTo(0, y);
  toast(modo === 'sempre' ? `Trocado no plano ${w}: ${def.name}` : `Trocado neste treino: ${def.name}`);
}

/* ---------- objetivo ---------- */
const goalBtns = (p) => Object.entries(GOALS).map(([k, g]) => `<button class="chkbig ${p.goal === k ? 'on' : ''}" data-act="goal" data-v="${k}"><span class="box">${p.goal === k ? '✓' : ''}</span>${g.icon} ${g.name}</button>`).join('');
function weekCardio(p) {
  const from = addDays(today(), -6);
  return sessionsOf(p.id).filter((s) => s.date >= from).reduce((n, s) => n + s.items.reduce((m, it) => m + (CARDIO.includes(it.id) && it.sets.some((x) => x.done) ? +it.minutes || 0 : 0), 0), 0);
}
function goalCard(p) {
  const g = GOALS[p.goal];
  if (!g) return `<div class="card"><h3>Qual é o seu objetivo?</h3><p class="muted small">O app sugere ajustes no plano com os aparelhos da academia. Você vê tudo antes de aceitar, e seus treinos registrados não mudam.</p><div class="goals">${goalBtns(p)}</div></div>`;
  const w = p.weights, dif = w.length > 1 ? Math.round((w[w.length - 1].kg - w[0].kg) * 10) / 10 : null, c = weekCardio(p);
  return `<div class="card"><h3>${g.icon} ${g.short}</h3>${p.goal === 'emagrecer' ? `<div class="kv" style="grid-template-columns:1fr 1fr"><div><b>${dif == null ? '–' : (dif > 0 ? '+' : '') + fmtNum(dif) + ' kg'}</b><span>desde o 1º registro</span></div><div><b>${c} min</b><span>cardio nos últimos 7 dias</span></div></div>` : ''}
    <p class="small">${g.tips[Math.floor(parseDay(today()).getTime() / 86400000) % g.tips.length]}</p>${p.goal === 'emagrecer' ? '<button class="btn sm" style="margin-top:6px" data-act="addWeight">+ Registrar peso</button>' : ''}</div>`;
}
function goalModal(k) {
  const p = prof(), g = GOALS[k], adds = ['A', 'B'].map((W) => [W, goalAdds(p, k, W)]), n = adds.reduce((a, x) => a + x[1].length, 0);
  openModal(`<h2 style="padding-right:46px">${g.icon} ${g.name}</h2><p>${g.why}</p>
    ${n ? adds.filter((x) => x[1].length).map(([W, L]) => `<h3 style="margin-top:12px"><span class="tag ${W}">${W}</span> Entra no treino ${W}</h3>${L.map(([id, min]) => `<p>+ ${esc(CAT[id].name)} <span class="muted small">${min ? min + ' min' : `${CAT[id].sets} × ${CAT[id].min}–${CAT[id].max}`}</span></p>`).join('')}`).join('') : '<p class="muted">Seu plano já tem tudo o que este objetivo pede.</p>'}
    <p class="muted small" style="margin:12px 0">Seus treinos registrados, cargas e exercícios atuais continuam iguais. Dá para tirar qualquer item no Perfil. O treino em andamento não muda.</p>
    <ul class="cues">${g.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
    <button class="btn primary big" data-act="goalOk" data-v="${k}">${n ? 'Usar este plano' : 'Escolher este objetivo'}</button>${n ? `<button class="btn ghost full" style="margin-top:8px" data-act="goalOnly" data-v="${k}">Só marcar o objetivo, sem mudar o plano</button>` : ''}
    <p class="muted small" style="margin-top:10px">Este app não substitui um educador físico, médico ou nutricionista. Em caso de doença, dor ou remédio de uso contínuo, converse com o médico antes de aumentar o esforço.</p>`);
}

function rirModal() {
  openModal(`<h2>RIR — Repetições em Reserva</h2>
    <p style="font-size:18px;margin:12px 0"><b>${RIR_TXT}</b></p>
    <h3 style="margin-top:14px">Regra do 15</h3>
    <p>Fez as 3 séries com 15 repetições e ainda sobrou fôlego com boa técnica? Marque <b>"Sobrou fôlego / boa técnica"</b>. Na próxima sessão o app avisa: <b>Hora de aumentar a carga!</b> Aí você sobe um degrau e volta para 12 reps.</p>
    <h3 style="margin-top:14px">Descanso</h3>
    <p>60 a 90 s entre séries. O timer começa sozinho quando você marca a série com ✓.</p>`);
}

/* ---------- eventos ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
  const act = b.dataset.act, p = prof(), d = draft();
  const i = +b.dataset.i, j = +b.dataset.s;
  switch (act) {
    case 'pick': S.active = b.dataset.id; save(); UI.tab = S.drafts[S.active] ? 'workout' : 'home'; render(); window.scrollTo(0, 0); break;
    case 'switch': S.active = null; save(); closeModal(); Timer.stop(); render(); break;
    case 'newProfile': openModal(profileForm(null), (m) => $('#pform', m).addEventListener('submit', (ev) => { ev.preventDefault(); submitProfile(ev.target, null); })); break;
    case 'editProfile': openModal(profileForm(p), (m) => $('#pform', m).addEventListener('submit', (ev) => { ev.preventDefault(); submitProfile(ev.target, p); })); break;
    case 'rir': rirModal(); break;
    case 'closeModal': closeModal(); break;
    case 'tab': go(b.dataset.t); window.scrollTo(0, 0); break;
    case 'start':
      if (dailyOf(p.id).tenis && !confirm('Hoje teve tênis. Treinar mesmo assim? (Pegue leve nas pernas.)')) return;
      startWorkout(b.dataset.w); break;
    case 'resume': go('workout'); break;
    case 'discard': if (confirm('Descartar o treino em andamento? As séries marcadas serão perdidas.')) { delete S.drafts[p.id]; save(); Timer.stop(); render(); } break;
    case 'daily': { const dl = dailyOf(p.id); dl[b.dataset.k] = !dl[b.dataset.k]; save(); render(); break; }
    case 'inc': case 'dec': {
      const it = d.items[i], s = it.sets[j], f = b.dataset.f, sign = act === 'inc' ? 1 : -1;
      const stepv = f === 'load' ? (p.step || 2.5) : it.type === 'time' ? 5 : 1;
      let v = s[f];
      if (v === '' || v == null) v = f === 'load' ? (j > 0 && it.sets[j - 1].load !== '' ? +it.sets[j - 1].load : 0) : (+it.min || 0);
      else v = Math.max(0, Math.round((+v + sign * stepv) * 100) / 100);
      s[f] = v;
      // ao mudar a carga da 1ª série, propaga para as séries seguintes ainda não feitas e vazias/iguais
      if (f === 'load' && j === 0) it.sets.forEach((x, k) => { if (k > 0 && !x.done) x.load = v; });
      save(); render(); break;
    }
    case 'done': {
      const it = d.items[i], s = it.sets[j]; s.done = !s.done;
      if (s.done && it.type !== 'warmup' && (s.reps === '' || s.reps == null)) s.reps = +it.min;
      save();
      if (s.done) afterDone(i); else render();
      break;
    }
    case 'sw': SW.start(i, j); break;
    case 'warmTimer': Timer.start((d.items[i].minutes || 5) * 60, CARDIO.includes(d.items[i].id) ? 'Cardio' : 'Aquecimento'); break;
    case 'zoom': zoomModal(d.items[i].id); break;
    case 'zMais': { const m = $('#zMais'), on = m.classList.toggle('hidden'); b.setAttribute('aria-expanded', !on); b.textContent = on ? 'Mais' : 'Menos'; (on ? $('.tela') : m).scrollIntoView({ behavior: 'smooth' }); break; }
    case 'zMapa': { const on = b.closest('.zvis').classList.toggle('grande'); if (zoomMapa) requestAnimationFrame(() => zoomMapa.solta(on)); b.firstChild.textContent = on ? 'Voltar ao boneco' : 'Ampliar'; b.setAttribute('aria-label', on ? 'Voltar ao boneco' : 'Aumentar o mapa'); break; }
    case 'gymEx': zoomModal(b.dataset.id); break;
    case 'gymMaq': gymMostra(b.dataset.id, b.dataset.k == null ? null : +b.dataset.k); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'gymStep': { const r = gymItems().map((it) => guideOf(it.id)?.m), n = r.length; if (!r.some(Boolean)) break; let k = gymSel.k; do { k = (k + +b.dataset.v + n) % n; } while (!r[k]); gymMostra(r[k], k); break; }
    case 'gymW': UI.gymW = b.dataset.w; render(); break;
    case 'gymAll': { const on = $('#gymVis').classList.toggle('grande'); b.textContent = on ? 'Ver o aparelho' : 'Ampliar'; if (gymCtl) requestAnimationFrame(() => gymCtl.solta(on)); break; }
    case 'goal': goalModal(b.dataset.v); break;
    case 'goalOk': applyGoal(p, b.dataset.v); saveNow(); closeModal(); render(); toast('Plano atualizado. Vale a partir do próximo treino.'); break;
    case 'goalOnly': p.goal = b.dataset.v; saveNow(); closeModal(); render(); break;
    case 'zoomEx': zoomModal(b.dataset.id); break;
    case 'swap': UI.sw = { src: 'draft', i: +b.dataset.i }; swapModal(); break;
    case 'swapPl': UI.sw = { src: 'plan', w: UI.planTab, j: +b.dataset.j }; swapModal(); break;
    case 'swPick': UI.sw.sel = b.dataset.id; UI.sw.min = exDef(b.dataset.id).minutes; swapModal(); $('#modal .modal-body').scrollTop = 0; break;
    case 'swMin': UI.sw.min = +b.dataset.m; swapModal(); break;
    case 'swBack': UI.sw.sel = null; swapModal(); break;
    case 'swGo': swapAplica(b.dataset.v); break;
    case 'zView': { const n = (+b.dataset.n + 1) % VISTAS.length; b.dataset.n = n; b.lastChild.textContent = VISTAS[n][1]; zoomCtl && zoomCtl.setView(VISTAS[n][0]); break; }
    case 'zSlow': { const on = b.classList.toggle('on'); zoomCtl && zoomCtl.setSpeed(on ? 0.35 : 1); break; }
    case 'zPause': { const paused = zoomCtl && zoomCtl.toggle(); b.classList.toggle('on', !!paused); b.textContent = paused ? '▶' : '⏸'; b.setAttribute('aria-label', paused ? 'Continuar' : 'Pausar'); break; }
    case 'leave': Timer.stop(); go('home'); window.scrollTo(0, 0); toast('Treino salvo. Toque em "Continuar" quando quiser.'); break;
    case 'week': UI.week = Math.max(1, Math.min(12, (UI.week || 1) + +b.dataset.d)); render(); break;
    case 'weekGo': UI.week = +b.dataset.w; render(); break;
    case 'autoPh': p.auto = b.dataset.v === '1'; save(); render(); break;
    case 'varyPh': p.vary = b.dataset.v === '1'; save(); render(); break;
    case 'photo': photoFor = b.dataset.id; $('#file-photo').click(); break;
    case 'rmPhoto': delete S.photos[b.dataset.id]; save(); closeModal(); render(); break;
    case 'finish': finishWorkout(); break;
    case 'openSess': UI.openSess = UI.openSess === b.dataset.id ? null : b.dataset.id; render(); break;
    case 'delSess': if (confirm('Apagar este treino do histórico? Não dá para desfazer.')) { S.sessions = S.sessions.filter((s) => s.id !== b.dataset.id); save(); render(); } break;
    case 'addWeight': {
      const v = parseNum(prompt('Peso de hoje (kg):', fmtNum(curWeight(p)) || ''));
      if (v === '' || v <= 0) return;
      const t = today(), w = p.weights.find((x) => x.date === t);
      if (w) w.kg = v; else p.weights.push({ date: t, kg: v });
      save(); render(); toast(`Peso registrado: ${fmtNum(v)} kg`); break;
    }
    case 'rest': p.rest = +b.dataset.t; save(); render(); break;
    case 'step': p.step = +b.dataset.t; save(); render(); break;
    case 'planTab': UI.planTab = b.dataset.w; render(); break;
    case 'mv': { const arr = p.plan[UI.planTab], k = +b.dataset.j, n = k + +b.dataset.d; if (n < 0 || n >= arr.length) return; [arr[k], arr[n]] = [arr[n], arr[k]]; save(); render(); break; }
    case 'rm': { const arr = p.plan[UI.planTab], k = +b.dataset.j; if (confirm(`Remover "${exDef(arr[k].id).name}" do treino ${UI.planTab}?`)) { arr.splice(k, 1); save(); render(); } break; }
    case 'addEx': { const id = $('#addEx').value, dd = exDef(id); p.plan[UI.planTab].push({ id, sets: dd.sets || 3, min: dd.min, max: dd.max }); save(); render(); toast('Adicionado ao fim do treino ' + UI.planTab); break; }
    case 'newCustom': {
      const name = (prompt('Nome do exercício novo:') || '').trim(); if (!name) return;
      const isTime = confirm('É por tempo (como a prancha)? OK = tempo, Cancelar = repetições.');
      const id = 'c_' + uid();
      S.custom[id] = isTime ? { name, detail: '', type: 'time', sets: 3, min: 30, max: 45 } : { name, detail: '', type: 'reps', sets: 3, min: 12, max: 15 };
      p.plan[UI.planTab].push({ id, sets: 3, min: S.custom[id].min, max: S.custom[id].max }); save(); render(); break;
    }
    case 'resetPlan': if (confirm(`Trocar o plano A e B de ${firstName(p.name)} pelo sugerido para ${p.age} anos?`)) { const t = templateFor(p.age); p.plan = t.plan; if (GOALS[p.goal]) applyGoal(p, p.goal); save(); render(); } break;
    case 'export': exportData(!!b.dataset.all); break;
    case 'import': $('#file-import').click(); break;
    case 'delProfile':
      if (prompt(`Para excluir ${p.name} e todo o histórico, digite EXCLUIR`) === 'EXCLUIR') {
        S.sessions = S.sessions.filter((s) => s.pid !== p.id); delete S.daily[p.id]; delete S.drafts[p.id];
        S.profiles = S.profiles.filter((x) => x.id !== p.id); S.active = null; saveNow(); render();
      }
      break;
    default: break;
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.f) {
    const d = draft(); if (!d) return; const it = d.items[+t.dataset.i], s = it.sets[+t.dataset.s];
    s[t.dataset.f] = parseNum(t.value);
    if (t.dataset.f === 'load' && +t.dataset.s === 0) it.sets.forEach((x, k) => {
      if (k > 0 && !x.done) { x.load = s.load; const inp = document.querySelector(`input[data-f="load"][data-i="${t.dataset.i}"][data-s="${k}"]`); if (inp) inp.value = fmtNum(s.load); }
    });
    save();
  } else if (t.dataset.aj) {
    const p = prof(), k = ajKey(t.dataset.id), v = t.value.trim(), o = ((p.ajustes ||= {})[k] ||= {});
    if (v) o[t.dataset.aj] = v; else delete o[t.dataset.aj];
    if (!Object.keys(o).length) delete p.ajustes[k]; UI.ajMudou = true; save();
  } else if (t.dataset.pf) {
    const p = prof(), pe = p.plan[UI.planTab][+t.dataset.j], v = parseNum(t.value);
    if (v !== '' && v > 0) { pe[t.dataset.pf] = v; save(); }
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.act === 'easy') { const d = draft(); d.items[+t.dataset.i].easy = t.checked; save(); }
  else if (t.dataset.act === 'histEx') { UI.histEx = t.value; render(); }
});

/* ---------- início ---------- */
if (S.active && !prof()) S.active = null;
if (draft()) UI.tab = 'workout';
render();
// deixa o 3D pronto em segundo plano, para a janela do exercício abrir sem espera
setTimeout(() => window.Academia3D && Academia3D.carrega().catch(() => {}), 800);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  // quando chega uma versão nova do app, recarrega (fora do treino, para não atrapalhar)
  let hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadCtl) { hadCtl = true; return; }
    saveNow();
    if (UI.tab !== 'workout' && $('#modal').classList.contains('hidden')) location.reload();
    else toast('App atualizado: as novidades aparecem na próxima vez que abrir.');
  });
}
