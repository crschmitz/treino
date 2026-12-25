# Treino A/B

App web instalável (PWA) para acompanhar treino de musculação no celular: cargas, séries, repetições, timer de descanso, progressão automática de carga ("Regra do 15") e um plano de 12 semanas em três fases. Funciona sem internet. Os dados ficam só no aparelho.

**Usar agora:** https://crschmitz.github.io/treino/ (no Android, abra no Chrome e toque em ⋮ › **Instalar app**).

Feito em HTML, CSS e JavaScript puros: sem framework, sem build e sem servidor próprio. A única biblioteca é o three.js (em `academia/three.min.js`, servido junto com o app), carregado só quando alguém abre o mapa ou uma máquina em 3D.

---

## Sumário

- [Funcionalidades](#funcionalidades)
- [O programa de treino](#o-programa-de-treino)
- [Rodar localmente](#rodar-localmente)
- [Publicar](#publicar)
- [Estrutura dos arquivos](#estrutura-dos-arquivos)
- [Arquitetura](#arquitetura)
- [Modelo de dados](#modelo-de-dados)
- [Animações 3D](#animações-3d)
- [Academia em 3D](#academia-em-3d)
- [Como fazer mudanças comuns](#como-fazer-mudanças-comuns)
- [Limitações conhecidas](#limitações-conhecidas)
- [Melhorar com uma IA](#melhorar-com-uma-ia)

---

## Funcionalidades

**Perfis**
- Várias pessoas no mesmo aparelho: na abertura escolhe-se quem vai treinar, ou cadastra-se uma nova (nome, idade, altura, peso, nível, observações).
- Cada perfil tem plano, cargas, histórico, checklist e gráficos próprios.
- O plano inicial é sugerido pela idade: descanso maior a partir de 50 anos; acima de 65, entram exercícios de equilíbrio (sentar e levantar, panturrilha).

**Treino**
- Treinos A e B alternados, 3 vezes por semana (semana 1: A‑B‑A; semana 2: B‑A‑B). O app sugere sempre o próximo.
- Para cada série: carga (kg) e repetições, com botões grandes de − e + (ou segundos, na prancha), e ✓ para marcar como feita.
- Carga e repetições vêm preenchidas com os valores da última vez em que o exercício foi feito. A carga da 1ª série é copiada para as seguintes.
- Ao marcar ✓, começa um timer de descanso (60, 75 ou 90 s, mais +15 s), com apito e vibração no fim.
- A prancha tem cronômetro próprio, que apita ao atingir o mínimo e o máximo da meta.
- O treino em andamento fica salvo: dá para sair, navegar pelo app e continuar depois.
- **Trocar** um exercício por outro (botão ⇄ no card do treino ou no editor do plano): sugere exercícios da mesma região (`GRUPOS` em `app.js`), com a figura 3D. No treino, a troca vale só para aquele dia ou para sempre (no plano). O aquecimento pode virar cardio com tempo escolhido (esteira, bicicleta ou elíptico, de 5 a 40 min).
- A tela fica acesa durante o treino (Wake Lock API).

**Regra do 15 (progressão de carga)**
Se a pessoa fizer todas as séries no topo da faixa (por exemplo, 3 × 15) e marcar **"Sobrou fôlego / boa técnica"**, a próxima sessão daquele exercício mostra **"Hora de aumentar a carga!"**. O botão **RIR ?** explica o método de repetições em reserva.

**Plano de 12 semanas** (aba Plano)
- Navegação por semana (1 a 12), com a fase, a sequência A/B e séries × repetições de cada exercício.
- As séries e repetições mudam sozinhas a cada fase, e alguns acessórios são trocados por variações (detalhes abaixo). As duas coisas podem ser desligadas no Perfil.

**Animações**
- Cada exercício tem uma animação 3D vetorial: boneco e aparelho. Ao tocar nela, dá para ver de lado, 3/4, frente, trás ou cima, girar arrastando com o dedo, usar câmera lenta ou pausar.
- Junto vêm os músculos trabalhados e três dicas de execução.
- Opcional: uma foto do aparelho real, tirada com a câmera e guardada no aparelho.

**Academia em 3D**
- Aba **Academia**: mapa visto de cima, com o caminho numerado do treino do dia, ao lado do aparelho escolhido em 3D. Tocar no mapa ou na lista troca o aparelho.
- Em cada exercício, uma tela só, sem rolar: boneco na máquina real (com a altura da pessoa e os músculos em laranja), mapa com o caminho desde a porta, como regular (números apontando para a peça), como fazer, cuidado e "Meu ajuste". O botão **Mais** abre o texto completo.
- **Meu ajuste**: a pessoa anota, por exemplo, o número do banco, e ele aparece em todo treino.

**Objetivo**
- Cada perfil pode escolher um objetivo (ganhar músculo, diminuir o peso, saúde). O app mostra o que entraria no plano e só acrescenta exercícios: nunca remove os atuais nem mexe no histórico.

**Dia a dia e histórico**
- Checklist diário: creatina, hidratação e dia de tênis. O dia de tênis gera um aviso para pegar leve nas pernas.
- Calendário de 30 dias, gráfico da maior carga por exercício, gráfico de peso com IMC e lista de treinos com detalhes.

**Dados**
- Tudo é salvo automaticamente em `localStorage`.
- Backup em JSON: exportar tudo ou só um perfil (no Android, pelo menu de compartilhar) e importar, mesclando com o que já existe.

---

## O programa de treino

| Fase | Semanas | Séries × repetições | Descanso |
|---|---|---|---|
| 1. Adaptação | 1–4 | 3 × 12–15 em tudo | 60–90 s |
| 2. Construção | 5–8 | 3 × 10–12; prancha 40–60 s; abdominal 15–20 | 90 s |
| 3. Força | 9–12 | 4 × 8–10 nos principais, 3 × 10–12 nos demais | 90–120 s |

Os exercícios **principais ficam fixos** nas 12 semanas, para acompanhar a evolução da carga: supino, puxada, leg press, remada e desenvolvimento. Os acessórios trocam a cada fase:

| Plano base (fase 1) | Fase 2 | Fase 3 |
|---|---|---|
| Cadeira extensora | Afundo com halteres | Agachamento goblet |
| Tríceps na polia | Tríceps francês | Tríceps testa |
| Prancha | Prancha lateral | Dead bug |
| Voador | Crucifixo com halteres | Voador |
| Cadeira flexora | Stiff com halteres | Cadeira flexora |
| Rosca direta | Rosca martelo | Rosca alternada |
| Abdominal supra | Elevação de pernas | Abdominal bicicleta |

**Treino A (base):** aquecimento (rotação externa com elástico + círculos), supino reto, puxada frontal, leg press (pés na posição padrão), cadeira extensora, tríceps na polia, prancha.
**Treino B (base):** aquecimento (mobilidade de ombros e quadril, 5 min), voador, remada sentada, desenvolvimento de ombros, cadeira flexora, leg press (pés mais altos ou afastados), rosca direta, abdominal supra.

> O app não substitui a orientação de um educador físico ou médico.

---

## Rodar localmente

Não há build. Basta servir a pasta por HTTP (o service worker não funciona via `file://`):

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Abra http://localhost:8765. Para simular o celular, use o modo de dispositivo do DevTools (por exemplo, 375 × 812).

**Testar num celular da mesma rede Wi‑Fi:** troque `127.0.0.1` por `0.0.0.0` e abra `http://<IP-do-computador>:8765` no celular. O app funciona, mas sem HTTPS o Android não instala nem usa o modo offline.

**Perfis de exemplo (opcional):** se existir um `seed.js` na pasta, os perfis dele são criados na primeira abertura. O arquivo está no `.gitignore` para não publicar dados pessoais. Formato:

```js
window.SEED_PROFILES = [
  { name: 'Fulano de Tal', age: 40, height: 175, weight: 80, weightDate: '2026-01-10', rest: 75 },
];
```

**Cache durante o desenvolvimento:** o service worker serve os arquivos do cache. Depois de editar, recarregue duas vezes, ou use DevTools › Application › Service Workers › "Update on reload" (ou "Unregister").

---

## Publicar

O app está no GitHub Pages, servido da raiz da branch `main`:

```bash
git add -A
git commit -m "descrição da mudança"
git push
```

Em 1 ou 2 minutos a versão nova está em https://crschmitz.github.io/treino/.

**Importante:** a cada publicação, aumente `VERSION` em `sw.js` (por exemplo, `treino-v4` → `treino-v5`). Sem isso, os celulares continuam usando a versão guardada. Com a versão nova, o app baixa tudo de novo na próxima abertura com internet e recarrega sozinho. Se a pessoa estiver no meio de um treino, a atualização fica para a próxima abertura.

Funciona em qualquer hospedagem estática com HTTPS (Netlify, Cloudflare Pages etc.). O arquivo `.nojekyll` evita que o GitHub Pages processe a pasta.

---

## Estrutura dos arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | Esqueleto: cabeçalho, `<main id="view">`, barra de abas, painéis do timer e do cronômetro, modal, toast e inputs de arquivo escondidos. Carrega `seed.js` (opcional), `anim.js` e `app.js`. |
| `app.js` | Toda a lógica e as telas: catálogo de exercícios, fases, estado e persistência, timer, montagem das telas, eventos, backup. |
| `anim.js` | Motor de animação 3D (câmera, primitivas, poses, render em SVG) e a definição de cada exercício. Expõe `window.Anim`. |
| `guia.js` | Onde fica cada aparelho (`MAQ`) e como regular para cada exercício (`GUIA`). `PERTO` e `CURTO` são as versões curtas, que cabem numa tela. |
| `academia3d.js` | Mapa 3D e boneco na máquina real (WebGL). Expõe `window.Academia3D`. As figuras pequenas das listas (`miniatura`) usam um único renderizador WebGL para todas e guardam cada cena montada; a animação simples de `anim.js` só aparece se o 3D falhar. |
| `academia/` | Dados do mapa: `academia.json` (salas e posições), `modelos.js` (aparelhos), `movimentos.js` (poses por exercício) e `three.min.js`. |
| `app.css` | Tema escuro, layout mobile-first e componentes. |
| `sw.js` | Service worker: cache para uso offline e atualização. |
| `manifest.webmanifest` | Nome, cores e ícones para instalar como app. |
| `icons/` | Ícones (SVG, PNG 192/512 e versão *maskable*). |
| `seed.js` | Perfis iniciais. Não versionado (veja `.gitignore`). |

---

## Arquitetura

**Sem framework.** Cada tela é uma função `viewXxx()` que devolve uma string de HTML. `render()` escolhe a tela por `UI.tab`, troca o `innerHTML` de `#view` e monta as animações (`[data-anim]`).

**Telas (`UI.tab`):**

| Aba | Função | Conteúdo |
|---|---|---|
| — | `viewPick()` | Escolha de perfil (quando `S.active` é nulo) |
| `home` | `viewHome()` | Próximo treino, checklist diário, sequência A/B |
| `workout` | `viewWorkout()` | Treino em andamento (cards de exercício e séries) |
| `done` | `viewDone()` | Resumo do treino concluído |
| `plan` | `viewPlan()` | Semanas 1–12, fases, exercícios de cada fase |
| `gym` | `viewGym()` | Mapa 3D, caminho do treino e aparelhos |
| `history` | `viewHistory()` | Calendário, gráficos, lista de treinos |
| `profile` | `viewProfile()` | Dados da pessoa, opções, editor do plano, backup |

**Eventos:** delegação global. Um único listener de `click` em `document` trata todo elemento com `data-act="..."` num `switch`. Parâmetros vão em `data-i` (índice do exercício), `data-s` (índice da série), `data-id`, `data-w` etc. Campos de texto usam `input`/`change` com `data-f` (série) ou `data-pf` (editor do plano). Digitar num campo **não** redesenha a tela, para não perder o foco. Botões redesenham.

**Fluxo de um treino**
1. `startWorkout(w)` chama `buildDraft(perfil, 'A'|'B')`, que:
   - descobre a semana atual (`weekOfDay`) e a fase (`phaseOf`);
   - aplica a fase a cada item do plano (`phaseEntry`: troca do acessório, séries e faixa de repetições);
   - preenche cargas e repetições com a última vez que o exercício foi feito (`lastItem`);
   - calcula `up` (Regra do 15, por `earnedUp`), `newRange` (a faixa caiu) e `swapped` (exercício novo na fase).
2. O rascunho fica em `S.drafts[perfilId]` e é salvo a cada mudança.
3. ✓ numa série chama `afterDone()`: inicia o `Timer` e rola até o próximo exercício quando o atual termina.
4. `finishWorkout()` move o rascunho para `S.sessions` e mostra o resumo.

**Persistência:** `save()` grava com *debounce* de 200 ms. `saveNow()` grava na hora (chamado em `pagehide` e quando a aba fica oculta). Chave: `localStorage['treino.v1']`.

**Timer:** guarda o instante de término (`Timer.end`), não um contador. Por isso continua certo se a tela apagar e voltar. Apito por Web Audio (o contexto é liberado no primeiro toque) e vibração por `navigator.vibrate`.

**Offline:** `sw.js` faz *stale‑while‑revalidate*: responde do cache e atualiza a cópia em segundo plano. Na instalação, baixa tudo com `cache: 'reload'` para não pegar arquivos velhos do cache HTTP. Quando uma versão nova assume (`controllerchange`), o app recarrega se não estiver no meio de um treino.

---

## Modelo de dados

Tudo fica num objeto `S` serializado em `localStorage['treino.v1']`:

```js
S = {
  v: 1,                       // versão do formato
  active: 'id-do-perfil' | null,
  profiles: [{
    id, name, age, height,    // altura em cm
    weights: [{ date: 'AAAA-MM-DD', kg }],
    level, notes,
    plan: { A: [PlanEntry], B: [PlanEntry] },   // plano BASE (fase 1)
    rest: 60 | 75 | 90,       // descanso padrão (s)
    step: 1 | 2 | 2.5 | 5,    // passo dos botões de carga (kg)
    auto: true | false,       // progressão de séries/reps por fase (ausente = true)
    vary: true | false,       // troca de acessórios por fase (ausente = true)
    goal: 'massa' | 'emagrecer' | 'saude',   // objetivo (opcional)
    ajustes: { [exerciseId]: { [campo]: 'texto' } },   // "Meu ajuste" (opcional)
    created,
  }],
  sessions: [{                // treinos concluídos
    id, pid, workout: 'A'|'B', date: 'AAAA-MM-DD', start, end,   // start/end em ms
    items: [Item],
  }],
  drafts: { [pid]: { id, workout, start, phase, items: [Item] } },   // treino em andamento
  daily:  { [pid]: { 'AAAA-MM-DD': { creatina, agua, tenis } } },
  photos: { [exerciseId]: 'data:image/jpeg;base64,...' },            // compartilhadas entre perfis
  custom: { [exerciseId]: { name, detail, type, sets, min, max } },  // exercícios criados pelo usuário
}

PlanEntry = { id, sets, min, max, minutes? }   // minutes: só no cardio
Item = {
  id, name, type: 'reps'|'time'|'warmup', min, max, easy,   // easy = "Sobrou fôlego / boa técnica"
  sets: [{ load, reps, done }],   // reps guarda segundos quando type = 'time'; '' = vazio
  // só no rascunho: detail, minutes, prev, up, newRange, swapped
}
```

Antes da primeira abertura com o mapa da academia, o app guarda uma cópia dos dados (sem fotos) em `localStorage['treino.v1.copia']`. Ela é feita uma única vez e não é usada pelo app: serve para recuperação manual.

O backup exportado é esse mesmo objeto (sem `drafts`). A importação mescla: perfis com o mesmo `id` são substituídos e treinos com `id` novo são acrescentados.

Para mudar o formato, aumente `v` e escreva a migração em `load()`. Hoje `load()` descarta o que não for `v === 1`.

---

## Animações 3D

`anim.js` desenha cada exercício como SVG a cerca de 30 quadros por segundo, só quando o elemento está visível na tela (`IntersectionObserver`).

**Coordenadas:** `x` = para a frente da pessoa, `y` = altura (cresce para baixo, como no SVG; chão em `y = 140`), `z` = lado. A área útil vai de mais ou menos 0 a 200 em `x` e de 0 a 140 em `y`.

**Corpo:** articulações `head`, `sh` (ombro), `el` (cotovelo), `ha` (mão), `hip`, `kn` (joelho), `ft` (pé). As articulações em par viram lado direito (`+z`) e esquerdo (`−z`) automaticamente, com a largura padrão em `ZW`. Um ponto pode ser `[x, y]`, que usa o `z` padrão, ou `[x, y, z]`. Para mexer só um lado, use `knR`, `haL` etc. A ponta do pé é calculada pela direção da canela, ou fixada com `toe: [dx, dy]`.

**Definição de um exercício** (em `const A = { ... }`):

```js
rosca: {
  base: { ...STAND, el: [100, 72, 15] },     // pose base (STAND e SEAT são prontas)
  k: [{ ha: [102, 94, 15] }, { ha: [117, 58, 15] }],   // keyframes: só o que muda
  dur: 1.2,        // segundos por transição (padrão 1.2)
  hold: 0.3,       // fração parada em cada keyframe (padrão 0.3)
  eq: (p) => [...],  // aparelho (desenhado com o corpo, ordenado por profundidade)
  fg: (p) => [...],  // objetos na mão (halteres, barra)
  view: '34',        // vista inicial: lado | 34 | frente | tras | cima | frente34
},
```

Os keyframes rodam em ciclo: A → B → A. Para ida e volta com pausas, repita keyframes; o aquecimento A usa um arco de 8 keyframes. Em `eq` e `fg`, `p` traz as articulações interpoladas, inclusive `haR`, `haL`, `ftR` etc.

**Primitivas:** `seg(a, b, cor, largura)`, `dot(a, raio, cor)`, `box(x0, y0, z0, x1, y1, z1, cor)`, `slab(a, b, meiaLarguraZ, espessura, cor)` (placa inclinada), `quad(...)`, `disc(centro, raio, eixo, cor)` e os atalhos `dumbbell(p, eixo)`, `chair(encosto)`, `roller(p, frente)` e `legPress(pésAltos)`. Cores em `COL`.

**API pública:** `Anim.mount(elemento, chave, { view, interactive })` devolve `{ setView(nome), setSpeed(n), toggle() }`. Com `interactive: true`, dá para girar arrastando. `Anim.keys` lista os exercícios e `Anim.views` lista as vistas.

**Para conferir as animações:** no console do navegador, com o app aberto:

```js
const v = document.getElementById('view');
v.innerHTML = Anim.keys.map(k => `<p>${k}</p><div class="zoom" data-k="${k}"></div>`).join('');
v.querySelectorAll('[data-k]').forEach(el => Anim.mount(el, el.dataset.k, { view: '34' }));
```

---

## Academia em 3D

**Coordenadas:** metros, com `x` = lado, `y` = altura e `z` = frente do aparelho. São as mesmas em `modelos.js`, `movimentos.js` e nos pontos de `guia.js`.

- **Partes móveis:** em `modelos.js`, `k.g('nome', eixo, fn)` cria uma peça que gira ou desliza (banco, braço, barra, plataforma). O mapa mostra tudo parado.
- **Movimento:** em `movimentos.js`, cada exercício diz onde ficam quadril, mãos e pés (`pose`) e como as peças acompanham (`partes`). Cotovelos e joelhos são calculados, então os membros não esticam. `calc` ajusta banco e amplitude à altura da pessoa.
- **Sem WebGL ou enquanto carrega:** aparece a animação simples do `anim.js`.
- **Posições:** vieram de fotos e são aproximadas. Para corrigir, edite `x`, `z` e `rot` em `academia.json`.
- **A conferir na academia:** leg press (visto só em parte nas fotos). Os itens com `confirmar` em `guia.js` aparecem para o usuário.

As fotos originais ficam em `/fotos/`, fora do Git: são pesadas e podem mostrar pessoas. O app não usa nenhuma delas.

---

## Como fazer mudanças comuns

**Adicionar um exercício**
1. Em `app.js`, inclua no `CAT` (nome, detalhe, `type`, `sets`, `min`, `max`) e no `INFO` (músculos e três dicas).
2. Em `anim.js`, crie a animação com a **mesma chave**. Sem animação, aparece um halter genérico.
3. Se usar um aparelho da academia, inclua a mesma chave em `GUIA` e `CURTO` (`guia.js`) e em `academia/movimentos.js`.
4. Para ele entrar num plano: acrescente em `BASE_A`/`BASE_B` (plano sugerido a perfis novos) ou em `VARY` (troca numa fase). Perfis existentes podem adicioná-lo pelo editor do plano, no Perfil.

**Mudar as fases ou as trocas**
- Faixas e duração das fases: `PHASES`, e as regras de séries e repetições em `phaseEntry()`.
- Trocas de acessórios: `VARY[2]` e `VARY[3]` (de → para). `MAIN` define quem ganha 4 × 8–10 na fase 3. `CORE` lista os exercícios que mantêm a faixa própria.

**Adicionar um item ao checklist diário**
Em `viewHome()`, acrescente um par `['chave', 'emoji', 'Texto']` na lista do checklist. Para aparecer no calendário, ajuste `viewHistory()`.

**Adicionar uma tela**
Crie `viewNova()`, inclua no encadeamento de `render()` e em `titles`, e acrescente um botão `data-tab` em `#nav` no `index.html`, ou navegue com `data-act="tab" data-t="nova"`.

---

## Limitações conhecidas

- **Sem sincronização:** os dados de cada pessoa ficam no próprio celular. Para trocar de aparelho, use o backup.
- **Tela bloqueada:** com a tela bloqueada, o Android pode atrasar ou segurar o apito do timer. O app tenta manter a tela acesa durante o treino.
- **Fotos:** ficam no `localStorage` (cerca de 30–60 KB cada, depois de comprimidas). Muitas fotos podem esgotar o espaço, que é de uns 5 MB.
- **Fases:** o programa de 12 semanas é uma progressão genérica, sem avaliação individual.
- **Sem testes automatizados:** a verificação é manual, no navegador em tamanho de celular.
- **Formato dos dados:** `load()` ainda não migra versões (`v`). Para mudar o formato, escreva a migração antes.

---

## Melhorar com uma IA

Veja [AGENTS.md](AGENTS.md): regras do projeto, convenções e checklist de verificação para agentes (Claude Code, Codex, Cursor etc.). Comece passando à IA o link do repositório e o pedido, por exemplo:

> Clone https://github.com/crschmitz/treino, leia o README.md e o AGENTS.md e adicione [a melhoria]. Teste no navegador em tamanho de celular antes de me mostrar.
