/**
 * O que cada vizinho conta à medida que a amizade cresce: `at` é a amizade
 * precisa. Contam-se uma vez e ficam guardadas no diário.
 */
export const TALES = {
  benedita: [
    { at: 2, title: 'O fermento', pages: ['«Este fermento tem mais anos do que eu. Dou-lhe de comer todas as manhãs, como a um bicho.»', '«Chama-se Alberto. Não te rias, que ele ouve.»'] },
    { at: 5, title: 'A receita da avó', pages: ['«A minha avó dizia que o pão se amassa com as mãos e se coze com a conversa. Quando ela partiu, o forno ficou calado.»', '«Estive um inverno sem o acender. Uma manhã apareceu-me lenha à porta, sem bilhete nenhum. Percebi o recado.»'], gift: { kind: 'tarte', n: 2 } },
    { at: 9, title: 'O pão a mais', pages: ['«Faço sempre um pão a mais do que a ilha come. As pessoas julgam que me engano nas contas.»', '«É para quem ainda não chegou. O primeiro que comeste cá era esse. Já estava feito quando tu vinhas no mar.»'], gift: { kind: 'biscoito', n: 5 } },
  ],
  xavier: [
    { at: 2, title: 'A invenção número um', pages: ['«A minha primeira invenção foi um chapéu que tirava sozinho o chapéu. Era muito educado.»', '«Um dia cumprimentou o vento e nunca mais o vi.»'] },
    { at: 5, title: 'O relógio parado', pages: ['«Vês aquele relógio? Parou às quatro e um quarto e eu, que arranjo tudo, nunca lhe toquei.»', '«Foi a hora em que o meu irmão se fez ao mar para ver o que havia do outro lado. Escreve-me pouco. Tem a letra pior do que a minha.»'], gift: { kind: 'madeira', n: 6 } },
    { at: 9, title: 'Quatro e dezasseis', pages: ['«Chegou uma carta do meu irmão! Três palavras e um desenho de uma gaivota. Está bem.»', '«Dei corda ao relógio. Fez tique, engasgou-se e depois fez taque. Ficámos os dois a ouvi-lo, eu e a gaivota.»'], gift: { kind: 'cristal', n: 1 } },
  ],
  tome: [
    { at: 2, title: 'Medo das alturas', pages: ['«Posso confiar em ti? Tenho medo das alturas.»', '«Subo os degraus de olhos fechados, a contar. São noventa e dois. Lá em cima abro-os e já não me lembro do medo.»'] },
    { at: 5, title: 'O barco sem nome', pages: ['«Aquele barco na areia era meu. Prometi-lhe um nome e nunca me decidi.»', '«Um barco sem nome não sabe a quem voltar. Por isso ficou. Eu também fui ficando.»'], gift: { kind: 'peixe', n: 3 } },
    { at: 9, title: 'O nome do barco', pages: ['«Já lhe pintei o nome. Fui lá de noite, com um pincel e a lanterna, para ninguém dar palpites.»', '«Chama-se Já Volto. Achei que era o melhor nome para um barco.»'], gift: { kind: 'concha', n: 6 } },
  ],
  iris: [
    { at: 2, title: 'O alfinete da sorte', pages: ['«Este alfinete já segurou três casamentos, um cortinado e as calças do Xavier em plena festa.»', '«Empresto-to quando precisares. Mas quero-o de volta.»'] },
    { at: 5, title: 'A mala-loja', pages: ['«A loja é uma mala porque eu andava sempre de partida. Uma terra por semana, uma montra por noite.»', '«Aqui abri-a para arejar os vestidos. Quando a quis fechar, tinham feito ninho dentro dela. Que remédio.»'], gift: { kind: 'novelo', n: 2 } },
    { at: 9, title: 'A última dança', pages: ['«Houve um baile, há muitos anos, em que ninguém me tirou para dançar. Eu tinha feito os vestidos todos da sala.»', '«Então dancei sozinha, no meio, até a orquestra arrumar os violinos. Foi a melhor noite da minha vida. Quando puseres um disco, chama-me.»'], gift: { kind: 'flor', n: 8 } },
  ],
  aurora: [
    { at: 2, title: 'Meias para ilhas', pages: ['«Encontrei sete ilhas pequeninas. Levei a cada uma um novelo do tamanho de um punho.»', '«Agora são do tamanho de um gato. Deem-lhes tempo.»'] },
    { at: 5, title: 'As mãos', pages: ['«Pensei que voltava para uma ilha à minha espera. Mas a ilha não esperou, cresceu. Que alívio.»', '«As minhas mãos já podem tremer à vontade.»'], gift: { kind: 'novelo', n: 3 } },
    { at: 9, title: 'Um ponto teu', pages: ['«Dá cá a agulha. Não, segura tu. Assim. Passa por dentro, puxa devagar.»', '«Vês? Este ponto na ponta do novelo é teu. Está torto. Não lhe mexas, é assim que se sabe quem o fez.»'], gift: { kind: 'novelo', n: 5 } },
  ],
};
