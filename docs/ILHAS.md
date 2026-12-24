# A tua ilha e a ilha comum

Pedido de 24 de dezembro: cada pessoa tem a sua ilha, há uma ilha comum com as coisas de todos, e na ilha de cada um tudo é construído por quem joga, à escala 1:1. Enquanto a Ksks não aprovar, nada disto vai para o link nem para a Partilha.

## As duas ilhas

| | Tua | Comum |
| --- | --- | --- |
| O que tem | Relva, praia, árvores na borda e um cais. O resto põe-no quem joga | Vizinhos, lojas, café, cinema, pista, farol, gruta, moinho |
| Bichos | Os teus | Os selvagens, à espera de confiança |
| Horta | Quadrados postos onde se quiser | Não há |
| Como se vai | De barco, entre os dois cais | |

As duas estão na mesma cena, longe uma da outra (`world.islands`). Uma visita mostra a ilha "tua" de quem recebe. Quem pode estar na ilha comum está por decidir.

## Regras

- **1:1.** O interior é o que se vê de fora. Não há salas à parte. Vale também para as casas da ilha comum.
- **Sem frestas.** Chão, paredes, cantos, telhado, chaminé, portas e janelas encostam por dentro e por fora.
- **Tudo é posto por quem joga.** No início há terreno vazio, uma caixa com um gatinho e umas peças simples.
- **A estrutura é livre.** Chão, paredes, telhado, vedações e canteiros não gastam materiais, para se experimentar sem medo. O que custa são os móveis.

## Construção (`src/build/`)

Uma grelha de 1 m. Cada quadrado tem chão, telhado, canteiro ou caminho; cada aresta tem uma parede, porta, janela, arco, muro ou vedação, com uma cor de cada lado. O telhado calcula a forma sozinho, a partir dos quadrados que cobre. A lareira ocupa um quadrado e a chaminé sai pelo telhado por cima dela.

Quando se entra, o telhado some e as paredes do lado da câmara baixam.

## Melhorar as coisas

A casa não tem níveis. O que melhora são os objetos, e cada um é outro objeto: maior, mais bonito e que faz mais. O seguinte desbloqueia-se a usar o que se tem. Os números vivem só em `src/items/ladders.js`.

| Objeto | Básico | Depois | O melhor |
| --- | --- | --- | --- |
| Fogão | Fogareiro de campismo | Fogão com forno: 6 receitas, 4 diferentes | Fogão grande com chaminé: 15 receitas, 8 diferentes |
| Frigorífico | Geleira | Frigorífico redondinho: 8 alimentos guardados, 4 diferentes | Frigorífico de duas portas: 20 alimentos guardados, 7 diferentes |
| Micro-ondas | Micro-ondas de botão | Micro-ondas com relógio: 4 pratos aquecidos, 3 diferentes | Coluna de micro-ondas e grelha: 10 pratos aquecidos, 6 diferentes |
| Lava-loiça | Banca com alguidar | Lava-loiça: 6 peças lavadas, 3 diferentes | Bancada com duas cubas: 15 peças lavadas, 5 diferentes |
| Banho | Selha de madeira | Banheira de pés: 4 banhos, 2 diferentes | Banheira redonda com espuma: 10 banhos, 4 diferentes |
| Cama | Colchão no chão | Cama de madeira: 3 soninhos, 2 diferentes | Cama de dossel: 8 soninhos, 4 diferentes |
| Sofá | Pufe | Sofá: 4 descansos, 2 diferentes | Sofá de canto: 10 descansos, 4 diferentes |
| Televisão | Televisãozinha portátil | Televisão antiga: 4 programas vistos, 3 diferentes | Televisão com móvel e colunas: 10 programas vistos, 5 diferentes |
| Mesa | Caixote de fruta | Mesa redonda: 4 refeições, 3 diferentes | Mesa de jantar: 12 refeições, 6 diferentes |

Para pôr o objeto novo gastam-se moedas.

## História

A caixa e o gatinho estão na ilha de quem joga. Constrói-se um abrigo, e depois o barco leva à ilha comum, onde a história continua como em `ENREDO.md`. "A cadeira à porta" e "A segunda chávena" acontecem em casa: a marca no chão passa a estar ao pé da caixa.

## Quem já joga

Não se perde nada: moedas, mochila, bichos, cartas, história, roupa e fotografias ficam. A casa antiga e a horta desaparecem; o que estava posto volta ao inventário, e os canteiros voltam como peças.
