---
status: concluido
data: 2026-12-27
referencias:
  - docs/adr/0001-modularizacao-e-assets-reais.md
---

# Plano: Upgrade Completo de A Mata (Assets e Sistemas do Sempre Nove)

## 1. Objetivo e Nao-Escopo
- **Objetivo:** Evoluir *A Mata — 7 Itens Perdidos* para uma experiência de terror *found-footage* de alta imersão, preservando sua identidade (O Vulto, os 7 itens, lago com reflexo planar e feixes de luar) e incorporando áudio real 3D, texturas PBR reais, física de câmera com mola, stealth completo, inspeção dos 7 itens no `Tab`, novos marcos no mapa e fuga final até a Cabana Sul.
- **Nao-escopo:**
  - Não alterar ou apagar `a_mata_7_itens_perdidos.html` (mantido intacto como backup).
  - Não substituir O Vulto pelos modelos encapuzados do *Sempre Nove*.
  - Não adicionar bundler (`package.json`/Vite) nem backend; manter 100% estático com ES modules.
  - Não fazer `git commit`, `git push` ou deploy automaticamente sem confirmação explícita.
- **Decisoes fechadas:**
  1. Estrutura modular (`index.html`, `letra.css`, `js/`, `som/`, `a/`) mantendo backup do HTML original.
  2. Inimigo continua sendo **O Vulto**, agora com stealth completo (agachar, galhos estalando, moitas, olho de detecção, apagar lanterna).
  3. **7 itens** abrem inspeção/anotação ao coletar, ficam salvos na galeria (`Tab`) e, após o 7º item, disparam **fuga final** até a **Cabana Sul**.
  4. Cenário combina **lago com reflexo planar + god rays da lua** + **cabana de madeira + poste piscando + cerca do mapa + bonecos de graveto**.

## 2. Especificacao e Contratos (Lote 0)
- **Fluxo ponta a ponta:**
  1. Carregamento (`#t-abre`) carrega texturas PBR e áudios `.mp3` com barra de progresso → tela de capa (`#t-capa`) com câmera ambiente na mata.
  2. Ao clicar em **Entrar**, o jogador começa próximo ao **poste piscando** na trilha.
  3. Explora o mapa cercado (lago ao centro-norte, trilha com bonecos de graveto, Cabana Sul trancada até a fuga) coletando os **7 itens perdidos** (ao coletar, toca som, exibe tela de inspeção `#t-le` com anotação e registra na galeria `#t-pausa` acessível por `Tab`).
  4. **Stealth:** agachar (`C`/`Espaço`) reduz ruído e altura; andar em pé sobre galhos secos gera estalo audível que alerta O Vulto; moitas reduzem detecção no escuro; `#olho` indica nível de suspeita (0..1); apagar a lanterna (`F`) ajuda a despistar.
  5. **Fuga final:** ao coletar o 7º item, o objetivo muda para *"Corra para a Cabana Sul"*, o lampião da cabana acende, a lanterna oscila e O Vulto persegue agressivamente. Entrar na soleira da Cabana Sul dispara a cena de porta fechando e a tela de vitória (`#t-fim`).
- **Contratos compartilhados (`js/config.js`):**
  - `WORLD_LIMIT = 56`, `POND = { x: 0, z: -13, r: 8.4, waterY: -0.32 }`
  - `CABANA = { x: 0, z: 36, doorX: 0, doorZ: 33.2, safeR: 5.5 }`
  - `POSTE = { x: 2.8, z: 45 }`
  - `START = { x: 0, z: 47, ang: 0 }`
  - `ITEM_DEFS`: array de 7 objetos `{ id, name, color, shape, note, pos? }` (mantendo os 7 itens originais de *A Mata*).
  - Funções puras: `seedRand(s)`, `smoothstep(a,b,x)`, `clamp(v,a,b)`, `mix(a,b,t)`, `getHeight(x,z)`, `getNormal(x,z)`, `naCabana(x,z)`, `noLago(x,z,pad)`.
  - Registro de obstáculos estáticos: `OBSTACLES` (`{ x, z, r }[]`) + `addObstacle(x,z,r)` + `resolveCollision(pos, r)`.
- **Contratos de módulos:**
  - `js/som.js`: `export class Som` (`carrega()`, `liga()`, `toca(nome, opts)`, `laco(nome, vol, pos)`, `passo(tipo, vol)`, `foto()`, `ouvido(cam, dir)`).
  - `js/ambiente.js`: `export class Ambiente` (`liga()`, `quebra(vol)`, `anda(dt, eu, perigo)`).
  - `js/mundo.js`: `export async function buildMundo(scene, renderer)` → `{ moitas, estalos, update(dt, nowSec, camera, renderer, scene) }`.
  - `js/marcos.js`: `export async function buildMarcos(scene)` → `{ cabana, porta, lamp, poste, bonecos, update(dt, nowSec, fuga) }`.
  - `js/vulto.js`: `export function createVulto(scene)` → `{ mesh, state, viu, dist, reset(), setFuga(on), update(dt, nowSec, jogador, cb) }` onde `cb = { onSuspect(), onSpotted(), onLost(), onCatch() }`.
  - `js/itens.js`: `export function createItens(scene)` → `{ list, reset(), update(dt, nowSec), getNear(x,z,maxDist), collect(item) }`.
- **Casos de borda:**
  - Bloqueio de Pointer Lock ou tela touch: fallback automático para controles touch (`#dedos` + drag esquerda/direita).
  - Falha parcial de áudio (autoplay bloqueado): `som.liga()` só é chamado dentro do clique de **Entrar**.
  - Performance em GPUs fracas: resolução dinâmica ajusta pixelRatio/altura automaticamente e pausa o reflexo planar quando o jogador estiver longe do lago (`dist > 34`).
- **Criterios de aceite:**
  - Zero erros de sintaxe (`node --check js/*.js`) e zero 404 ao carregar `index.html` via HTTP.
  - Todos os 7 itens coletáveis, inspecionáveis e visíveis na galeria (`Tab`).
  - Stealth funcional (agachar, galhos estalando, moitas, `#olho`, lanterna).
  - Fuga final acende a Cabana Sul e permite vencer ao entrar na soleira.

## 3. Fronteiras de Arquivos (1 Escritor por Arquivo)
| Frente / Lote | Pode editar | Fronteira (nao tocar) |
|---|---|---|
| L0 — Base e Contratos | `index.html`, `letra.css`, `js/config.js`, `som/*`, `a/*` | `a_mata_7_itens_perdidos.html` |
| L1 — Áudio e Ambiente | `js/som.js`, `js/ambiente.js` | `index.html`, `js/config.js`, `js/mundo.js`, `js/marcos.js`, `js/vulto.js`, `js/itens.js`, `js/jogo.js` |
| L2 — Mundo e Marcos | `js/mundo.js`, `js/marcos.js` | `index.html`, `js/config.js`, `js/som.js`, `js/ambiente.js`, `js/vulto.js`, `js/itens.js`, `js/jogo.js` |
| L3 — Vulto e Itens | `js/vulto.js`, `js/itens.js` | `index.html`, `js/config.js`, `js/som.js`, `js/ambiente.js`, `js/mundo.js`, `js/marcos.js`, `js/jogo.js` |
| L4 — Loop e Integração | `js/jogo.js` | `a_mata_7_itens_perdidos.html`, `som/*`, `a/*` |
| L5 — Validação e Docs | `docs/plans/upgrade-a-mata.md` | arquivos de código (salvo correção direcionada) |

## 4. Lotes Auto-Verificaveis

### L0 — Base, Assets e Contratos
- **Depende de:** nenhum
- **Leia apenas:** `docs/plans/upgrade-a-mata.md` (`## 2`), `/home/neylon/src/lab/Always Nine Neylon Fork/index.html`
- **Edite apenas:** `index.html`, `letra.css`, `js/config.js`, `som/`, `a/`
- **Entrega:** Assets `.mp3`, `.webp` e `letra.css` copiados do *Sempre Nove*; `js/config.js` com constantes, `ITEM_DEFS`, terreno e colisões; `index.html` modular com importmap Three.js `0.182.0` e telas/HUD minimalistas.
- **Validacao:** `node --check js/config.js && test -f som/lista.json && test -f letra.css && test -f a/tex/folhas.json && test -f a/casa/weathered_brown_planks_cor.webp && test -f a_mata_7_itens_perdidos.html`

### L1 — Áudio Real 3D e Paisagem Sonora (paralelo com L2 e L3)
- **Depende de:** L0
- **Leia apenas:** `docs/plans/upgrade-a-mata.md` (`## 2`), `js/config.js`, `/home/neylon/src/lab/Always Nine Neylon Fork/js/som.js`, `/home/neylon/src/lab/Always Nine Neylon Fork/js/ambiente.js`
- **Edite apenas:** `js/som.js`, `js/ambiente.js`
- **Entrega:** Motor de áudio espacial usando `som/*.mp3` + paisagem sonora noturna adaptada às coordenadas de `js/config.js`.
- **Validacao:** `node --check js/som.js && node --check js/ambiente.js`

### L2 — Mundo PBR, Lago Planar, Luar e Marcos (paralelo com L1 e L3)
- **Depende de:** L0
- **Leia apenas:** `docs/plans/upgrade-a-mata.md` (`## 2`), `js/config.js`, `/home/neylon/src/lab/A Mata/a_mata_7_itens_perdidos.html` (seções lago/HDRI/god rays/árvores), `/home/neylon/src/lab/Always Nine Neylon Fork/js/pistas.js`
- **Edite apenas:** `js/mundo.js`, `js/marcos.js`
- **Entrega:** Floresta com texturas PBR reais, lago com reflexo planar otimizado, céu HDRI + god rays da lua, moitas, galhos estaláveis, Cabana Sul com porta/lampião, poste piscando, cerca do mapa e bonecos de graveto.
- **Validacao:** `node --check js/mundo.js && node --check js/marcos.js`

### L3 — O Vulto (Stealth) e os 7 Itens Perdidos (paralelo com L1 e L2)
- **Depende de:** L0
- **Leia apenas:** `docs/plans/upgrade-a-mata.md` (`## 2`), `js/config.js`, `/home/neylon/src/lab/A Mata/a_mata_7_itens_perdidos.html` (seções Stalker e Collectible Items), `/home/neylon/src/lab/Always Nine Neylon Fork/js/gente.js` (percepção)
- **Edite apenas:** `js/vulto.js`, `js/itens.js`
- **Entrega:** O Vulto com percepção stealth completa e modo fuga; os 7 itens perdidos com malhas distintas, posicionamento seguro fora do lago/cabana e lógica de coleta.
- **Validacao:** `node --check js/vulto.js && node --check js/itens.js`

### L4 — Loop Principal, Câmera Física, HUD e Integração
- **Depende de:** L1, L2, L3
- **Leia apenas:** `docs/plans/upgrade-a-mata.md` (`## 2`), `index.html`, `js/config.js`, assinaturas exportadas de `js/som.js`, `js/ambiente.js`, `js/mundo.js`, `js/marcos.js`, `js/vulto.js`, `js/itens.js`, `/home/neylon/src/lab/Always Nine Neylon Fork/js/jogo.js` (câmera de mola e resolução dinâmica)
- **Edite apenas:** `js/jogo.js`
- **Entrega:** Jogo integrado ponta a ponta: carregamento, capa, câmera física com mola/zoom/lanterna atrasada, stealth + galhos + moitas + olho, inspeção/galeria dos 7 itens, fuga final até a Cabana Sul, vitória/morte e suporte touch.
- **Validacao:** `node --check js/jogo.js`

### L5 — Verificação Ponta a Ponta e Fechamento
- **Depende de:** L4
- **Leia apenas:** `docs/plans/upgrade-a-mata.md`
- **Edite apenas:** `docs/plans/upgrade-a-mata.md` (seção `## 6. Fechamento`)
- **Entrega:** Validação de todos os módulos JS, verificação HTTP de todos os assets referenciados (zero 404), checagem de imports e arquivamento do plano concluído.
- **Validacao:** `for f in js/*.js; do node --check "$f" || exit 1; done` + script de checagem de assets/imports + teste HTTP local.

## 5. Criterio de Pronto e Atualizacao de Docs
- **Fluxo ponta a ponta:** Subir `python3 -m http.server`, abrir `index.html` sem erros de console/404, entrar na mata, testar lanterna/agachar/zoom/Tab, coletar itens com tela de inspeção e validar estado de fuga/vitória na Cabana Sul.
- **Docs a atualizar no fechamento:** Preencher `## 6. Fechamento` em `docs/plans/upgrade-a-mata.md` e mover para `docs/plans/archive/2026-12-27-upgrade-a-mata.md`.

## 6. Fechamento
- **Base Git:** repositório local em `/home/neylon/src/lab/A Mata` (sem remote obrigatório neste lote).
- **Validacoes executadas:** `for f in js/*.js; do node --check "$f"; done` (8/8 OK); checagem estática Node de imports/exports locais, assets referenciados (`index.html`, `js/*.js`, texturas PBR de `mundo.js`/`marcos.js`) e 29 entradas de `som/lista.json` (OK); smoke HTTP `python3 -m http.server 8765` + `curl -sfI` em 12 URLs (HTTP 200, servidor encerrado).
- **Docs atualizados:** plano preenchido e arquivado em `docs/plans/archive/2026-12-27-upgrade-a-mata.md`; relatório `.herdr/reports/L5.md`.
- **Pendencias / limitacoes:** teste manual no browser (pointer lock, stealth ponta a ponta, vitória na Cabana Sul) permanece recomendado; não houve commit/push neste lote.
