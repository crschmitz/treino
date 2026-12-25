# Instruções para agentes de IA

Este arquivo é para quem for alterar o código com uma IA (Claude Code, Codex, Cursor, Copilot etc.). Leia o [README.md](README.md) antes: ele descreve a arquitetura, o modelo de dados e o motor de animação.

## O que é o projeto

PWA de acompanhamento de treino de musculação, usada no celular (Android, Chrome) dentro da academia, **com uma mão só, entre uma série e outra**. Os usuários não são técnicos. Publicada em GitHub Pages a partir da raiz da branch `main`.

## Regras do projeto

1. **Sem build e sem dependências.** HTML, CSS e JavaScript puros, servidos como arquivos estáticos. Não adicione npm, bundler, framework, TypeScript nem CDN externo. A única exceção é `academia/three.min.js`, local e carregado só ao abrir o 3D: não o inclua no `index.html`. O app precisa funcionar offline e abrir instantaneamente.
2. **Idioma.** Toda a interface, os comentários e as mensagens de commit em **português do Brasil**, com acentuação correta. Identificadores de código podem ficar em inglês ou português, como já estão.
3. **Celular primeiro.** Projete para tela de 360–400 px de largura. Alvos de toque com no mínimo 44 px de altura (os botões principais têm 48–58 px). Tema escuro e alto contraste. Nada que dependa de *hover*.
4. **Dados do usuário são sagrados.** Nunca apague nem reescreva dados existentes sem confirmação. Ao mudar o formato de `S`, aumente `S.v` e escreva a migração em `load()`: hoje, um `v` diferente faz o app começar vazio, ou seja, **perda total de dados**. Mantenha o backup JSON compatível.
5. **Privacidade.** O repositório é público. Nunca versione `seed.js` nem coloque nome, idade, peso ou qualquer dado real de pessoas em arquivos versionados, textos de exemplo ou commits. As fotos originais da academia (`/fotos/`) também não são versionadas. Os dados ficam só no `localStorage` do aparelho: não envie nada para servidor nem para serviço externo.
6. **Atualização dos celulares.** Toda mudança publicada **precisa** aumentar `VERSION` em `sw.js` (por exemplo, `treino-v4` → `treino-v5`). Se você criar um arquivo novo que o app carrega, inclua-o também na lista `FILES` de `sw.js`, senão ele não funciona offline.
7. **Segurança.** Todo texto vindo do usuário (nomes, observações, exercícios personalizados) passa por `esc()` antes de ir para o HTML.
8. **Saúde.** O conteúdo de treino (exercícios, dicas, fases) deve ser conservador e seguro para iniciantes e para pessoas de 50 a 65 anos. Não dê orientação médica. Mantenha o aviso de que o app não substitui um profissional.

## Convenções de código

- **Telas:** funções `viewXxx()` que devolvem strings de HTML, chamadas por `render()`. Não crie componentes nem estado paralelo: o estado persistente fica em `S` e o estado de navegação em `UI`.
- **Eventos:** use `data-act="nome"` no elemento e trate o caso no `switch` do listener global de `click`, no fim de `app.js`. Não adicione `onclick` inline nem listeners por elemento dentro das telas.
- **Campos de texto:** atualize `S` no evento `input` **sem** chamar `render()`, para não perder o foco. Redesenhar só em ações de botão.
- **Salvar:** depois de mudar `S`, chame `save()` (com *debounce*), ou `saveNow()` antes de algo que pode fechar a página.
- **Exercícios:** a mesma chave (`id`) liga `CAT` (dados), `INFO` (músculos e dicas) e `anim.js` (animação). Ao criar um exercício, preencha os três. Se ele usa um aparelho da academia, preencha também `GUIA` e `CURTO` (`guia.js`; a janela do exercício precisa caber em 360 × 640 sem rolar) e `MOVIMENTOS` (`academia/movimentos.js`).
- **Estilo:** 2 espaços, aspas simples, `const`/`let`, *arrow functions*, template strings. Siga o formato dos arquivos existentes, inclusive as linhas longas nas telas.
- **CSS:** use as variáveis de `:root` (`--bg`, `--card`, `--acc` etc.). Classes curtas e descritivas, sem frameworks.

## Como verificar uma mudança

Não há testes automatizados. Antes de entregar:

1. `for f in *.js academia/modelos.js academia/movimentos.js; do node --check $f; done` (sintaxe).
2. Sirva a pasta: `python3 -m http.server 8765 --bind 127.0.0.1` e abra http://localhost:8765 com o navegador em modo celular (375 × 812).
3. **Cuidado com o cache:** o service worker pode servir a versão antiga. Em DevTools › Application, marque "Update on reload" ou desregistre o service worker e limpe o Cache Storage. Outra opção é servir numa porta nova.
4. Percorra o fluxo afetado de verdade: escolher perfil → começar treino → mudar carga e repetições → marcar ✓ (timer aparece) → sair e continuar → concluir → ver no histórico. Para mudanças nas fases, veja as semanas 1, 5 e 9 na aba Plano.
5. Para animações, confira nas vistas lado, 3/4 e frente (veja o trecho de console no README) e procure membros que esticam ou encolhem, objetos atravessando o corpo e peças fora do quadro.
6. Console sem erros.
7. Não deixe dados de teste salvos: se criou treinos falsos, apague-os ou limpe o `localStorage` de `localhost`.

Para gerar dados de teste rapidamente, use o console: `startWorkout('A')`, `buildDraft(prof(), 'B')`, `finishWorkout()` e `go('plan')` são globais. Para simular semanas futuras, crie uma sessão antiga em `S.sessions` (a semana atual é contada a partir do primeiro treino).

## Ideias de melhoria (em aberto)

- Sincronização opcional entre aparelhos, sem servidor próprio (por exemplo, exportar e importar por QR code ou arquivo).
- Lembrete de treino ou de creatina (Notifications API, com permissão do usuário).
- Opção de foco em glúteos e pernas (elevação pélvica, cadeira abdutora, glúteo na polia), ligada por perfil.
- Item "Whey" no checklist diário.
- Aliviar o treino de pernas em dia de tênis (menos séries de leg press, extensora e flexora).
- Animações dos aquecimentos com mais etapas (círculos de braço no aquecimento A).
- Migração de dados (`S.v`) e testes automatizados leves (por exemplo, para `phaseEntry` e `earnedUp`).

## Publicar

Somente quando o dono do projeto pedir:

```bash
# aumente VERSION em sw.js antes
git add -A
git commit -m "Descrição em português do que mudou"
git push
```

O GitHub Pages publica em 1 ou 2 minutos em https://crschmitz.github.io/treino/.
