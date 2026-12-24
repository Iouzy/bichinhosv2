# Enredo (contém a história toda)

Quem quiser descobrir a história a jogar não deve ler este ficheiro.

## A ideia
A Aurora tricotou a ilha e segurava-a com um fio só. Já com as mãos cansadas, cortou o fio de propósito, deu um pedaço a cada bicho e deixou a caixa com o gatinho à porta de quem havia de chegar. Partiu para levar lã a ilhas mais frias. Quem joga julga que conserta um novelo e está, afinal, a atar uma família. No fim a Aurora volta de visita e fica no toco.

## O ritmo
| Arco | O que abre | Onde está |
| --- | --- | --- |
| 1. O fio partido, 8 capítulos | jogar | `src/quests/story.js` |
| 2. Cinco cores novas, 6 capítulos | acabar o arco 1 | `src/quests/story.js` |
| 3. Quem é A.?, 8 capítulos | cartas 2, 5, 9, 12, 14, 16, 18 e 20 | `src/quests/story.js` |
| Cartas, 20 | três nós num dia, no máximo uma por dia real | `src/quests/letters.js` |
| Dois fios, 8 capítulos a dois | visitas, um por dia real | `src/net/duo.js` |
| Histórias dos vizinhos, 15 | amizade 2, 5 e 9 com cada um | `src/people/tales.js` |

O arco 3 leva, no mínimo, 20 dias reais. Faltar um dia não perde nada.

## Pistas, pela ordem em que aparecem
1. Duas chávenas na mesa (carta 5) e a marca da cadeira na entrada da casa.
2. O desejo repetido no lago e as três piscadelas para a janela da casa (cartas 9 e 10).
3. A bobina que faltava mostra umas mãos a pousar a caixa (cartas 12 e 13).
4. As pontas do fio eram direitas: foi uma tesoura (cartas 14 a 17).
5. As luzes no mar e o nome na última carta (cartas 18 a 20).

## Regras
- Nenhum vizinho diz o nome da Aurora antes da carta 20.
- Ninguém morre e ninguém castiga quem falta.
- Tudo o que é escrito ou mostrado sobre o jogo evita contar os arcos 2 e 3.
- Os capítulos novos usam `letters` para esperar e acontecimentos que já existem no jogo.
