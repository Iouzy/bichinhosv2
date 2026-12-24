const adopted = (game, species) => game.animals.list.some((a) => a.adopted && (!species || a.species === species));
const friend = (species) => ({ species, done: (g) => adopted(g, species) });

/** Os cinco pedaços do fio, pela ordem da história, com a cor de cada um. */
export const WOOL = { gatinho: '#f2545b', coelho: '#ffc53d', pato: '#3f8fd6', ourico: '#f08a3c', cachorro: '#46a758' };

/** Os cinco fios novos, que só aparecem depois de o novelo estar inteiro. */
export const NEW_WOOL = { ovelha: '#a259d9', lontra: '#25b8b0', coruja: '#f06aa8', raposa: '#fff1d6', tartaruga: '#9a5b32' };

/**
 * A história. `pages` conta-se ao abrir o capítulo. Cada passo espera por um
 * evento (`event`, com `match` ou `species` opcionais) `n` vezes; `done(game)`
 * salta-o se já estiver feito. `letters` é o número de cartas que abre o capítulo. `says` é o que o vizinho diz nesse passo.
 */
export const CHAPTERS = [
  {
    title: 'Miau?',
    reward: 10,
    pages: [
      'Era uma vez uma ilha com um novelo do tamanho de uma casa.',
      'Era ele que aquecia a ilha toda. Dava calor ao pão, cor às flores e sono aos bichos.',
      'Mas numa noite de tempestade o fio partiu-se. O vento levou os animais, cada um agarrado ao seu pedacinho de lã.',
      'De manhã chegaste tu. E à tua porta, dentro de uma caixa, alguma coisa fez «miau».',
    ],
    steps: [
      { text: 'Há um barulhinho perto de casa. Vai ver a caixa', event: 'lugar', match: { id: 'caixa' }, place: 'caixa', done: (g) => adopted(g, 'gatinho') },
      { text: 'Leva o gatinho contigo', event: 'animal:adotado', ...friend('gatinho') },
      { text: 'Dá um nome ao gatinho', event: 'animal:nome', done: (g) => !!g.save.seen.nome },
      { text: 'Deve ter fome. Dá-lhe de comer', event: 'animal:comeu' },
      { text: 'Faz-lhe festas, para ele saber que está em casa', event: 'animal:festas' },
    ],
  },
  {
    title: 'O que o vento levou',
    reward: 15,
    pages: ['{gatinho} trazia uma ponta de lã vermelha enrolada na pata.', 'Não era lã qualquer. Estava quentinha, como se alguém a tivesse acabado de largar.', 'Talvez os vizinhos saibam de onde veio.'],
    steps: [
      { text: 'Mostra a lã à Benedita, a padeira', event: 'conversa', match: { id: 'benedita' }, place: 'vizinho1', says: 'Lã quentinha! Isso é do nosso novelo. Na noite da tempestade o vento uivou tanto que nem o pão cresceu, e de manhã os bichos já cá não estavam.' },
      { text: 'Pergunta ao Xavier, o inventor', event: 'conversa', match: { id: 'xavier' }, place: 'vizinho2', says: 'Medi o fio três vezes. Faltam-lhe cinco pedaços, e tu já encontraste um! Os outros quatro andam por aí, agarrados a alguém.' },
      { text: 'Sobe ao farol e fala com o Tomé', event: 'conversa', match: { id: 'tome' }, place: 'vizinho3', says: 'Cá de cima vi luzinhas a fugir na tempestade. Uma amarela para o prado, uma azul para a lagoa, uma laranja para as folhas secas e uma verde para a praia.' },
    ],
  },
  {
    title: 'Mãos na terra',
    reward: 15,
    pages: ['A luzinha amarela foi para o prado. E no prado, toda a gente sabe, só vive quem gosta de cenouras.', 'Não se chega a casa de ninguém de mãos a abanar. Está na hora de mexer na terra.'],
    steps: [
      { text: 'Compra sementes na banca da praça', event: 'item:comprado', match: { kind: 'semente' }, place: 'banca', done: (g) => g.bag.count('semente') > 0 || g.bag.count('cenoura') > 0 },
      { text: 'Faz uma horta na tua ilha: carrega em 🏗️ e escolhe Horta', event: 'obra', match: { tool: 'horta' }, place: 'horta', done: (g) => Object.keys(g.build?.plan.plots ?? {}).length > 0 || g.bag.count('cenoura') > 0 },
      { text: 'Semeia cenouras na horta', event: 'horta:semeou', match: { kind: 'cenoura' }, place: 'horta', done: (g) => g.bag.count('cenoura') > 0 },
      { text: 'Rega o canteiro', event: 'horta:regou', place: 'horta', done: (g) => g.bag.count('cenoura') > 0 },
      { text: 'Espera que cresçam e colhe as cenouras', event: 'horta:colheu', match: { kind: 'cenoura' }, place: 'horta', done: (g) => g.bag.count('cenoura') > 0 },
    ],
  },
  {
    title: 'Quem tem medo do vento',
    reward: 25,
    pages: ['No prado vive um coelho que se assusta com tudo o que corre. É que o vento, naquela noite, também vinha a correr.', 'Vai devagarinho. Quem tem medo não precisa de pressa, precisa de tempo.'],
    steps: [
      { text: 'Encontra o coelho no prado e ganha a confiança dele. Não corras!', event: 'animal:confianca', ...friend('coelho') },
      { text: 'Volta ao coelho até ele querer vir contigo', event: 'animal:adotado', ...friend('coelho') },
    ],
  },
  {
    title: 'A lagoa das saudades',
    reward: 30,
    pages: ['Depois do amarelo, o azul. Na lagoa há um pato que nada às voltas, às voltas, à procura de quem nadava ao lado dele.', 'Às vezes, para fazer companhia, basta sentarmo-nos ao pé de alguém e ficar.'],
    steps: [
      { text: 'Pesca um peixe na lagoa ou no cais. Puxa quando a boia afundar', event: 'peixe:apanhado', place: 'lago' },
      { text: 'Faz companhia ao pato e ganha a confiança dele', event: 'animal:confianca', ...friend('pato') },
      { text: 'Volta ao pato até ele querer vir contigo', event: 'animal:adotado', ...friend('pato') },
    ],
  },
  {
    title: 'Uma bolinha com vergonha',
    reward: 35,
    pages: ['Entre as folhas secas há uma folha que respira. Afinal é um ouriço, e tem tanta vergonha dos seus picos que se enrola quando alguém o vê.', 'Antes de o convidares, prepara-lhe um cantinho. Toda a gente fica menos envergonhada quando tem um lugar seu.'],
    steps: [
      { text: 'Constrói qualquer coisa na oficina 🔨 para receber os amigos', event: 'decor:pos', done: (g) => g.save.decor?.length > 0 },
      { text: 'Encontra o ouriço no Bosque do Outono e ganha a confiança dele', event: 'animal:confianca', ...friend('ourico') },
      { text: 'Volta ao ouriço até ele querer vir contigo', event: 'animal:adotado', ...friend('ourico') },
    ],
  },
  {
    title: 'Quem atira o novelo?',
    reward: 40,
    pages: ['Falta o verde. Na praia, um cachorrinho espera todos os dias que o mar lhe devolva a brincadeira.', 'O mar nunca aprendeu a atirar coisas. Mas tu sabes.'],
    steps: [
      { text: 'Encontra o cachorro na praia e ganha a confiança dele', event: 'animal:confianca', ...friend('cachorro') },
      { text: 'Volta ao cachorro até ele querer vir contigo', event: 'animal:adotado', ...friend('cachorro') },
    ],
  },
  {
    title: 'O fio inteiro',
    reward: 60,
    pages: ['Vermelho, amarelo, azul, laranja e verde. Cinco pedaços, cinco amigos.', 'O novelo está à espera na praça. E, desta vez, vão todos juntos.'],
    steps: [{ text: 'Leva os teus amigos ao Novelo Gigante, na praça', event: 'lugar', match: { id: 'praca' }, place: 'praca' }],
    end: [
      'Um a um, os bichos pousaram a sua lã. O fio deu um nó, depois outro, e o novelo ficou inteiro.',
      'A ilha aqueceu devagarinho, como uma cama onde alguém já dormiu.',
      '{gatinho} cheirou o fio, seguiu-o com o nariz pela praça, pelo caminho, pela porta… e foi dar a ti.',
      'Afinal o fio nunca se tinha partido. Só andava à procura de casa.',
    ],
  },
  {
    title: 'Um fio que ninguém conhecia',
    reward: 45,
    pages: ['Na manhã seguinte, o novelo tinha crescido um bocadinho. E cheirava a flores.', 'O calor chegou tão longe que mais alguém o sentiu. Anda por aí uma ovelhinha a oferecer a sua lã a quem lhe oferecer uma flor.'],
    steps: [
      { text: 'Conta a novidade ao Xavier', event: 'conversa', match: { id: 'xavier' }, place: 'vizinho2', says: 'O novelo cresceu? Impossível! Medi-o ontem... Espera. Se a ilha está quente, vem aí mais gente. Vou precisar de uma fita métrica maior.' },
      { text: 'Encontra a ovelhinha e ganha a confiança dela', event: 'animal:confianca', ...friend('ovelha') },
      { text: 'Volta à ovelhinha até ela querer vir contigo', event: 'animal:adotado', ...friend('ovelha') },
    ],
  },
  {
    title: 'Quem ri debaixo de água',
    reward: 50,
    pages: ['Há bolhinhas na água, e as bolhinhas riem-se.', 'É uma lontra. Guarda a sua pedra preferida debaixo do braço e ainda não encontrou a quem a mostrar.'],
    steps: [
      { text: 'Encontra a lontra e ganha a confiança dela', event: 'animal:confianca', ...friend('lontra') },
      { text: 'Volta à lontra até ela querer vir contigo', event: 'animal:adotado', ...friend('lontra') },
    ],
  },
  {
    title: 'A guardiã da noite',
    reward: 55,
    pages: ['Na noite da tempestade, alguém ficou acordado a contar os bichos que fugiam, para que nenhum fosse esquecido.', 'A corujinha dorme de dia. Mas se lhe levares uma baga, abre um olho.'],
    steps: [
      { text: 'Pergunta ao Tomé quem fica acordado de noite', event: 'conversa', match: { id: 'tome' }, place: 'vizinho3', says: 'Quando acendo o farol, há sempre dois olhos redondos que me respondem do meio das árvores. Nunca lhe agradeci a companhia. Dizes-lhe por mim?' },
      { text: 'Encontra a corujinha e ganha a confiança dela', event: 'animal:confianca', ...friend('coruja') },
      { text: 'Volta à corujinha até ela querer vir contigo', event: 'animal:adotado', ...friend('coruja') },
    ],
  },
  {
    title: 'Pegadas de veludo',
    reward: 60,
    pages: ['De manhã há pegadas à volta da casa. Dão uma volta, param à porta e vão-se embora.', 'Alguém quer entrar e não sabe como se pede. As raposas têm fama de espertas, e quem tem fama às vezes tem vergonha.'],
    steps: [
      { text: 'Pergunta à Íris pelas pegadas', event: 'conversa', match: { id: 'iris' }, place: 'loja', says: 'Pegadas pequeninas, em linha reta? Isso é uma raposa. Leva-me os botões e deixa-me bagas em troca. Paga sempre. Diz-lhe que a porta está aberta.' },
      { text: 'Encontra a raposa e ganha a confiança dela', event: 'animal:confianca', ...friend('raposa') },
      { text: 'Volta à raposa até ela querer vir contigo', event: 'animal:adotado', ...friend('raposa') },
    ],
  },
  {
    title: 'Quem chega por último',
    reward: 65,
    pages: ['Na noite da tempestade, um bicho partiu logo que ouviu o fio estalar. Ainda vem a caminho.', 'Não está atrasado. Está a chegar à sua velocidade, com a casa às costas e um fio castanho preso à carapaça.'],
    steps: [
      { text: 'Encontra a tartaruga e ganha a confiança dela', event: 'animal:confianca', ...friend('tartaruga') },
      { text: 'Volta à tartaruga até ela querer vir contigo', event: 'animal:adotado', ...friend('tartaruga') },
    ],
  },
  {
    title: 'Dez cores',
    reward: 80,
    pages: ['Roxo, turquesa, cor-de-rosa, creme e castanho. O novelo nunca tinha tido estas cores.', 'Leva toda a gente à praça. Há uma festa à espera.'],
    steps: [{ text: 'Volta ao Novelo Gigante com todos os teus amigos', event: 'lugar', match: { id: 'praca' }, place: 'praca' }],
    end: ['A corujinha contou os bichos, um a um. Desta vez não faltava ninguém.', 'E o novelo, que era do tamanho de uma casa, ficou do tamanho de uma família.'],
  },
  // Terceiro arco: cada capítulo espera por um número de cartas (`letters`).
  {
    title: 'Letra desconhecida',
    letters: 2,
    reward: 40,
    pages: ['As cartas não trazem morada. Trazem um A., uma nódoa de chá e um pelo de gato.', 'Alguém nesta ilha há de reconhecer a letra. Ou fingir que não.'],
    steps: [
      { text: 'Mostra as cartas à Benedita', event: 'conversa', match: { id: 'benedita' }, place: 'vizinho1', says: 'Essa letra... Não, não sei. Está aqui muito fumo, é do forno. Pergunta ao Xavier, que ele não sabe guardar segredos.' },
      { text: 'Mostra as cartas ao Xavier', event: 'conversa', match: { id: 'xavier' }, place: 'vizinho2', says: 'Um A.! Pode ser de Alguém. Ou de Alfinete. Não me perguntes mais nada, que eu prometi. Ai. Também não era para dizer que prometi.' },
      { text: 'Mostra as cartas ao Tomé, no farol', event: 'conversa', match: { id: 'tome' }, place: 'vizinho3', says: 'Só te digo isto: as cartas não vêm de fora. Já cá estavam antes de ti.' },
    ],
  },
  {
    title: 'A cadeira à porta',
    letters: 5,
    reward: 45,
    pages: ['Quem escreveu as cartas sentava-se à porta, à espera de visitas. Mas à porta de que casa?', 'Talvez os bichos se lembrem. Eles não sabem ler, mas sabem onde se estava bem.'],
    steps: [
      { text: 'Põe uma peça tua em casa ou no jardim, para quem vier', event: 'decor:pos' },
      { text: 'Faz festas aos teus bichos e vê para onde olham', event: 'animal:festas', n: 4 },
      { text: 'Pergunta à Íris quem se sentava à porta', event: 'conversa', match: { id: 'iris' }, place: 'loja', says: 'Quando abri a loja já lá não havia cadeira, só a marca dela no chão. Repara nas tábuas da tua entrada. Quatro pontinhos.' },
      { text: 'Volta a casa e procura a marca', event: 'lugar', match: { id: 'casa' }, place: 'casa' },
    ],
  },
  {
    title: 'O que o lago sabe de cor',
    letters: 9,
    reward: 50,
    pages: ['Na gruta há um lago que ouve desejos. Um deles foi pedido tantas vezes que ficou agarrado às pedras.', 'Os lagos não contam segredos. Mas alguns têm eco.'],
    steps: [
      { text: 'Entra na Gruta dos Cristais', event: 'casa:entrou', match: { id: 'gruta' }, place: 'gruta' },
      { text: 'Pede um desejo ao lago, com uma concha ou uma flor', event: 'lago:desejo', place: 'gruta' },
      { text: 'Conta ao Tomé o que o eco respondeu', event: 'conversa', match: { id: 'tome' }, place: 'vizinho3', says: '«Que venha alguém.» Foi isso que ouviste? Todas as noites, durante anos, o mesmo desejo. E depois três piscadelas para a tua janela. Para a tua, sim.' },
    ],
  },
  {
    title: 'A última bobina',
    letters: 12,
    reward: 55,
    pages: ['Há um filme que nunca teve final. Quem o via inventava um, em voz alta, e os bichos escolhiam o preferido.', 'Hoje à noite o ecrã acende-se. Leva companhia e presta atenção ao que falta.'],
    steps: [
      { text: 'Vê um filme até ao fim no cinema, à noite', event: 'filme', place: 'cinema' },
      { text: 'Pergunta à Íris pela bobina que falta', event: 'conversa', match: { id: 'iris' }, place: 'loja', says: 'A bobina? Está na gaveta, ao lado de um vestido sem bainha. Pediram-me que a entregasse a quem perguntasse pelo fim. Demoraste, mas perguntaste.' },
    ],
    end: ['A última bobina tinha só um minuto.', 'Uma casa. Uma porta redonda. Umas mãos enrugadas a pousar uma caixa no chão e a ajeitar uma mantinha lá dentro.', 'Depois, as mãos dão uma festa. Ouve-se um «miau». E o filme acaba antes de se ver a cara.'],
  },
  {
    title: 'A ponta cortada',
    letters: 14,
    reward: 60,
    pages: ['Se foi alguém que pôs a caixa, então sabia que tu vinhas. E, se sabia que tu vinhas, talvez soubesse da tempestade.', 'O Xavier mediu o fio três vezes. Falta perguntar-lhe pelas pontas.'],
    steps: [
      { text: 'Vai ver o Novelo Gigante de perto', event: 'lugar', match: { id: 'praca' }, place: 'praca' },
      { text: 'Pergunta ao Xavier como eram as pontas do fio', event: 'conversa', match: { id: 'xavier' }, place: 'vizinho2', says: 'Um fio que rebenta fica desfiado. Aquelas pontas eram direitinhas. Direitinhas como quem corta com... Está bem. Com uma tesoura. Fui eu que a afiei.' },
      { text: 'Pede à Benedita que te conte a verdade', event: 'conversa', match: { id: 'benedita' }, place: 'vizinho1', says: 'Ela fez-nos prometer. Disse que quem viesse havia de ficar por gostar, e não por pena. Agora que já gostas, posso chorar à vontade.' },
    ],
  },
  {
    title: 'Um fio só cansa-se',
    letters: 16,
    reward: 65,
    pages: ['Foi de propósito. Deu um pedacinho a cada bicho e deixou que o vento os levasse, para que alguém os fosse buscar um a um.', 'Tu julgavas que andavas a consertar um novelo. Andavas a dar nós.', 'Um fio só, por mais forte que seja, um dia cansa-se. Muitos fios, atados uns aos outros, aguentam uma ilha.'],
    steps: [
      { text: 'Brinca com os teus bichos', event: 'animal:brincou', n: 3 },
      { text: 'Cumpre os pedidos de dois vizinhos', event: 'pedido', n: 2 },
      { text: 'Pergunta ao Tomé para onde foi ela', event: 'conversa', match: { id: 'tome' }, place: 'vizinho3', says: 'Foi num barquinho, com uma mala e muita lã. Há ilhas frias lá longe. Disse que só voltava quando visse a nossa luz do outro lado do mar. E a luz ainda não chega lá.' },
    ],
  },
  {
    title: 'Luz para quem vem longe',
    letters: 18,
    reward: 70,
    pages: ['O farol sozinho não chega. Mas uma ilha inteira acesa vê-se de muito longe.', 'É preciso lenha, é preciso brilho e é preciso toda a gente.'],
    steps: [
      { text: 'Apanha coisas pela ilha para a grande luz', event: 'item:apanhado', n: 12 },
      { text: 'Apanha um cristal na gruta', event: 'item:apanhado', match: { kind: 'cristal' }, place: 'gruta' },
      { text: 'Pede ao Xavier que monte a lente', event: 'conversa', match: { id: 'xavier' }, place: 'vizinho2', says: 'Uma lente de cristal! Se isto funcionar, vê-se do outro lado do mar. Se não funcionar, fazemos um candeeiro muito bonito.' },
      { text: 'Leva a lente ao Tomé, no farol', event: 'conversa', match: { id: 'tome' }, place: 'vizinho3', says: 'Fecha os olhos. Conta comigo. Três piscadelas... Agora esperamos. Nisso, esta ilha tem muita prática.' },
    ],
    end: ['Um, dois, três. A luz correu por cima da água e desapareceu.', 'O mar ficou calado muito tempo.', 'E então, lá ao fundo, tão pequenina que podia ser uma estrela a cair de sono, uma luz piscou três vezes.'],
  },
  {
    title: 'A segunda chávena',
    letters: 20,
    reward: 120,
    pages: ['A última carta trazia um nome. Aurora.', 'Vem um barco a caminho, e não se recebe ninguém de mesa vazia.'],
    steps: [
      { text: 'Convida a Benedita para o lanche', event: 'conversa', match: { id: 'benedita' }, place: 'vizinho1', says: 'O pão a mais! Afinal hoje são precisos dois. Vai andando, que eu levo o Alberto ao colo.' },
      { text: 'Semeia, rega e colhe na horta para a mesa', event: 'horta:colheu', place: 'horta' },
      { text: 'Convida a Íris. Ela tem uma bainha para acabar', event: 'conversa', match: { id: 'iris' }, place: 'loja', says: 'Já sei o tamanho, disse-me ela. É o de quem fica. Dá cá um abraço e cuidado com os alfinetes.' },
      { text: 'Espera na praia pelo barco', event: 'lugar', match: { id: 'praia' }, place: 'praia' },
    ],
    end: [
      'O barco encostou devagarinho. Desceu uma senhora de casaco às riscas, com uma mala pequena e os sapatos cheios de sal.',
      '{gatinho} foi à frente. Cheirou-lhe as mãos, deu uma volta e sentou-se entre as duas pessoas, como quem apresenta.',
      '«Então és tu», disse ela. «Tens exatamente a cara de quem dá nós.»',
      'Nessa tarde, à porta de casa, houve duas chávenas na mesa. E, pela primeira vez, não sobrou nenhuma.',
      'A Aurora ficou no toco, porque a casa agora é tua. Diz que tem muitas histórias para contar e que não tem pressa nenhuma.',
    ],
  },
];
