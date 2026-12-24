# Contrato entre os módulos

Unidades em metros, `y` para cima. Cada pasta tem um dono e só fala com as outras pelo objeto `game`.

| Pasta | O que faz |
| --- | --- |
| `src/core/` | arranque, ciclo, câmara, entrada, relógio, gravação, eventos |
| `src/player/`, `src/people/` | personagem do jogador e vizinhos |
| `src/ui/`, `src/quests/`, `src/items/`, `src/audio/` | interface, missões, mochila, som |
| `src/world/` | terreno, céu, luz, água, casas, vegetação, sítios |
| `src/animals/` | corpo, vida, necessidades e amizade dos bichos |

## `game`

- `scene`, `renderer`, `camera`, `quality` (`'alta'` ou `'baixa'`)
- `clock.hour` (0 a 24), `clock.day` (inteiro)
- `player.position` (Vector3), `player.speed`
- `bag.count(kind)`, `bag.add(kind, n)`, `bag.take(kind, n)` (devolve `false` se não houver que chegue)
- `decor.list`: o que o jogador construiu, `[{ item: { type, x, z, yaw }, r }]`, com `type` `caminha`, `arranhador`, `casota`, `banco`, `lanterna`, `vaso` ou `novelao` (já conta em `world.resolve`)
- `events.on(nome, fn)`, `events.emit(nome, dados)`
- `save`: JSON simples. Cada módulo guarda na sua chave (`save.animals`, `save.quests`...).

## `createWorld(game)` em `src/world/index.js`

- `group`, `spawn {x, z, yaw}`, `waterLevel`
- `heightAt(x, z)`, `isWater(x, z)`, `resolve(pos, raio)` (empurra `pos` para fora dos obstáculos)
- `setWarmth(0..1)`: novelo desfeito e cores deslavadas em 0, tudo com cor em 1
- `setTrail({x, z}, {x, z})`: erva rasteira entre os dois pontos; `setTrail()` desliga
- `colliders`: `[{ x, z, r, y, h }]` dos edifícios altos, para a câmara
- `weather`: `{ rain, snow, rainbow }`, cada um de 0 a 1
- `season`: `{ id, name, day, summer, autumn, winter }`; quatro dias de jogo cada, a começar na primavera. `?estacao=inverno` mostra logo uma
- `places`: `{ id, name, x, z, r, yaw? }` por id. Ids usados: `casa`, `caixa`, `taca`, `cama`, `lago`, `bosque`, `praia`, `praca`, `horta`, `cais`, `banca`, `vizinho1`, `vizinho2`, `vizinho3`
- `places.cinema.seats`: `[{ x, z, yaw, y }]`, com `y` a altura do assento acima do chão; `cinema.playing` diz se o filme está a passar (só de noite)
- `places.fogueira.seats`: igual, à volta do lume. `src/core/spots.js` trata da fogueira e do café e emite `fogueira` (`{ id, friends }`) e `batido` (`{ id, friends }`)
- `places.termas.seats` e `places.baloico.seats`: igual; `swing.rotation.x` é o ângulo do baloiço. O `spots.js` emite `termas`, `baloico` (`{ friends }`) e `barco` (`{ kind, n }`), uma vez por dia cada
- `stones.list` e `stones.light(species, now)`; `pumpkin.grow(0..4, now)`; `weather.stars` (0 a 1) em noite de chuva de estrelas. O `spots.js` emite `pedra` (`{ species, n }`), `abobora` (`{ stage }`) e `estrelas` (`{ friends }`)
- `rainbow.end` (`{ x, z, here, taken }`), `rainbow.land(day, hue, taken)` e `rainbow.paint(n, now)`: a ponta do arco-íris e as bandeirinhas da praça. O `spots.js` emite `arcoiris` (`{ n }`)
- `village.lots` (`{ species, door, yaw, level }`) e `village.raise(species, level, now)`: a aldeia dos bichos. O `src/core/village.js` guarda os níveis em `save.spots.homes` (1 casa, 2 canteiro com 45 de amizade, 3 grinalda com 85) e emite `casinha` (`{ species, level }`) quando uma nasce ou melhora, e `visitou:casinha` (`{ species }`) uma vez por dia em cada porta. `spots.homeOf(animal)` e `spots.bedOf(animal)` dizem aos bichos onde vivem e dormem quando não andam contigo. Numa visita veem-se as casas da outra pessoa (`island.homes`)
- `dancefloor.tileAt(pos)`, `center(i)` e `flash(i)`: a pista de dança. O `src/core/dance.js` emite `pista:nota` (`{ tile, step }`) por cada mosaico que acende e `danca` (`{ rounds, friends }`) uma vez por dia
- `balloon.position`, `balloon.park(x, z)` e `balloon.home`: o balão. O `src/core/flight.js` leva-o a voar e emite `balao` (`{ friends }`) uma vez por dia. Com `spots.flying`, os bichos e o evento `lugar` ficam parados
- `festivals`: `eggs` na primavera, `castle` no verão, `leaves` no outono e `igloo` no inverno. O `spots.js` emite `ovo` (`{ n }`), `obra` (`{ id, stage }`) e `folhas` (`{ friends }`)
- `src/core/photos.js` trata das fotografias e emite `foto` (`{ id, friends }`). As imagens ficam em `localStorage`, à parte da gravação
- `roses.bushes` (`[{ species, x, y, z, stage }]`) e `roses.grow(species, 0..5, now)`; `lanterns.launch(pos)`, `lanterns.flying` e `lanterns.setCount(n)`. O `spots.js` emite `roseira` (`{ species, stage }`), `lanterna` (`{ n, friends }`) e `constelacao` (`{ id }`)
- Sala `loja` (`places.loja`): sítios `espelho`, `varao` e `giradiscos`
- Sala `cafe` (`places.cafe`): sítios `balcao` e `caixamusica`; `places.fogueira.seats` tem os troncos à volta do lume
- Sala `gruta` (`places.gruta`, porta ao lado da cascata): sítios `desejo` (o lago) e `cristais`
- `surfaceAt(x, z)`: nível da água nesse ponto (a lagoa e o rio estão 1 m acima do mar)
- `rooms[id]`: as casas da ilha comum, cada uma no próprio sítio e à escala real. Tem `owner` e `spots` (`{ x, z, yaw }`, onde se está para usar cada coisa), `doorway` (a soleira), `outside` (diante da porta) e `toWorld(x, z)`, com a porta a +z. Entra-se a andar; `roomAt(x, z)` diz em qual se está, ou `null`, e ao entrar sai o evento `casa:entrou`
- `cutaway`: a casa que se está a ver aberta por cima, ou `null`. Os exteriores estão em `shells.js`, as salas em `interiors.js` e o sítio de cada uma em `sites.js`
- `setRoomReady('toco', true)`: arranja a casa abandonada
- `secrets`: `[{ id, x, y, z, found }]`, novelinhos dourados escondidos; `findSecret(id)` marca-o como encontrado
- `habitats`: `[{ species, x, z, r }]`
- `pickups`: `[{ id, kind, x, y, z, ready }]`, com `kind` `baga`, `madeira`, `flor`, `concha` ou `cogumelo`; `take(id)` esconde e faz renascer
- `update(dt, { hour, playerPos })`

## `createAnimals(game)` em `src/animals/index.js`

- `group`, `list` (`{ id, species, name, adopted, position }`), `nearest(pos, raio)`
- `actions(animal)` devolve `[{ id, label, icon }]`; `act(animal, idDaAcao)`
- `view(animal)` devolve `{ name, speciesName, stage, needs: [{ id, label, icon, value }], bond, trust, nature, friend, parents }`; `friend` é o nome do melhor amigo, ou `null`; `nature` é `{ id, name, icon }`, ou `null` enquanto não se conhece o feitio
- `rename(animal, nome)`, `update(dt)`
- `news()` devolve `[{ animal, icon, text, gift: { kind, n } | null }]` com o que se passou enquanto a pessoa esteve fora. Lê-se uma só vez; as prendas já estão na mochila. O momento certo é o evento `animais:regresso`: se ninguém as ler aí, contam-se em avisos.
- `memories(animal)` devolve `[{ id, day, icon, text }]`
- `view(animal).request` é `{ id, icon, text, place, done }` ou `null` (um pedido por dia, de um só bicho); `view(animal).level` é `{ index, name }`
- `tricks(animal)` devolve `[{ id, name, icon, bond, progress, known, ready, talent }]`; `trick(animal, id)` ensina ou pede esse truque. Os botões `truques`, `truque:<id>`, `mais` e `voltar` já fazem isto sem ecrã próprio.

## Cinema em casa (`src/core/homeCinema.js`)

- O móvel `cinemaCasa` mostra a Partilha, o site onde o jogo está alojado (em `/ilha/`). Só funciona no mesmo endereço: o jogo pergunta a `/api/config` e, sem resposta, avisa.
- `homeCinema.open`: o site está por cima do jogo (jogo em pausa e sem desenhar). `homeCinema.live`: há vídeo a passar no ecrã 3D, e a música da ilha cala-se.
- O vídeo é o elemento `#video` da página da Partilha.

## Eventos

`animal:adotado`, `animal:festas`, `animal:comeu`, `animal:brincou`, `animal:confianca`, `animal:cresceu` (com `{ animal }`), `animal:truque` (`{ animal, trick, learned }`), `animal:prenda` (`{ animal, kind }`), `animal:feitio` (`{ animal, nature }`), `animal:amigos` (`{ animal, other }`), `animal:pedido` (`{ animal, id }`), `animal:nivel` (`{ animal, level, name }`), `animal:memoria` (`{ animal, kind }`), `animal:nasceu` (`{ animal, parents }`), `animal:jogo` (`{ animal, game: 'escondidas', seconds }`, ao encontrar o bicho escondido), `animais:regresso`, `item:apanhado` (`{ kind, n }`), `item:vendido`, `lugar` (`{ id }`), `conversa` (`{ id }`), `horta:colheu`, `peixe:apanhado`, `decor:pos` (`{ type }`), `dormiu`, `pedido` (`{ id }`), `aviso` (`{ text }`).

## Regras do jogo

- Os bichos são o centro. O gatinho é o primeiro; os outros ganham-se com confiança.
- Ninguém morre, e estar fora do jogo nunca é castigo.
- Uma só moeda, ganha a jogar.
