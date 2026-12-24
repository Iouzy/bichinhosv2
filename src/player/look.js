/**
 * O aspeto de uma pessoa, em dados simples. Todas as peças servem a toda a
 * gente: o corpo muda as medidas e a roupa adapta-se.
 */
export const SHAPES = {
  height: { name: 'Altura', def: 0.5 },
  build: { name: 'Largura', def: 0.4 },
  shoulders: { name: 'Ombros', def: 0.45 },
  hips: { name: 'Ancas', def: 0.45 },
  bust: { name: 'Peito', def: 0.2 },
  head: { name: 'Cabeça', def: 0.5 },
};

export const CHOICES = {
  eyes: { name: 'Olhos', options: { redondos: 'Redondos', amendoa: 'Amêndoa', grandes: 'Grandes', felizes: 'Felizes', sono: 'De sono' } },
  brows: { name: 'Sobrancelhas', options: { suaves: 'Suaves', grossas: 'Grossas', retas: 'Retas', atrevidas: 'Atrevidas', nenhuma: 'Nenhumas' } },
  mouth: { name: 'Boca', options: { sorriso: 'Sorriso', riso: 'Riso', calma: 'Calma', maroto: 'Maroto', beicinho: 'Beicinho' } },
  beard: { name: 'Barba', options: { nenhuma: 'Nenhuma', bigode: 'Bigode', pera: 'Pera', curta: 'Curta', cheia: 'Cheia' } },
  hairStyle: {
    name: 'Penteado',
    options: {
      careca: 'Sem cabelo', rapado: 'Rapado', curto: 'Curto', espetado: 'Espetado', risca: 'Risca ao lado', ondas: 'Ondas', bob: 'Pelo queixo', comprido: 'Comprido', rabo: 'Rabo de cavalo',
      carrapito: 'Carrapito', dois: 'Dois carrapitos', trancas: 'Tranças', caracois: 'Caracóis', afro: 'Afro', estrela: 'Ondas de cinema', colmeia: 'Colmeia', permanente: 'Permanente', rastas: 'Rastas',
    },
  },
  fringe: { name: 'Franja', options: { nenhuma: 'Nenhuma', madeixas: 'Madeixas', reta: 'Reta', lado: 'Para o lado', cortina: 'Cortina' } },
};

export const TOGGLES = { lashes: 'Pestanas', cheeks: 'Bochechas rosadas', freckles: 'Sardas', lipstick: 'Batom' };

/** Cores soltas do corpo e da cara. */
export const TINTS = {
  skin: { name: 'Pele', colors: ['#fbdcc4', '#f3c6a2', '#e2a878', '#c98d63', '#a86d47', '#84543a', '#5f3a28', '#43291d'] },
  eyeColor: { name: 'Cor dos olhos', colors: ['#5b3a24', '#8a5a2b', '#3f7d58', '#3b78b0', '#6f7f8c', '#7b5ea7'] },
  hair: { name: 'Cor do cabelo', colors: ['#1f1715', '#3b231b', '#6b3a22', '#a9552b', '#d99a4e', '#f0d08a', '#cfcac4', '#e8615a', '#e989b4', '#7d6bc4', '#3f8fb5', '#4fa37a'] },
  lips: { name: 'Cor do batom', colors: ['#c8323c', '#e4637a', '#a8324f', '#d9774f', '#7a2b45', '#3a2230'] },
};

const none = 'nenhum';
/** Peças de roupa por lugar. */
export const SLOTS = {
  top: { name: 'Parte de cima', options: { tshirt: 'T-shirt', manga: 'Camisola', camisa: 'Camisa', alcas: 'Alças', gola: 'Gola alta', capuz: 'Camisola com capuz', curtinho: 'Top curto', croche: 'Top de croché', folgada: 'Camisola folgada' } },
  bottom: { name: 'Parte de baixo', options: { calcas: 'Calças', largas: 'Calças largas', calcoes: 'Calções', saia: 'Saia curta', saiaMidi: 'Saia rodada', saiaLonga: 'Saia comprida', justas: 'Leggings', tutu: 'Tutu', kilt: 'Kilt', evase: 'Calças à boca de sino', ganga: 'Ganga de cintura subida' } },
  dress: { name: 'Vestidos e macacões', options: { [none]: 'Nenhum', curto: 'Vestido curto', rodado: 'Vestido rodado', comprido: 'Vestido comprido', baile: 'Vestido de baile', sereia: 'Vestido sereia', folhos: 'Vestido de folhos', quimono: 'Quimono', cha: 'Vestido de chá', cetim: 'Vestido de cetim', renda: 'Vestido de renda', baileRetro: 'Vestido de gala anos 80', macacao: 'Macacão', jardineiras: 'Jardineiras' } },
  coat: { name: 'Casacos', options: { [none]: 'Nenhum', casaco: 'Casaco', gabardina: 'Gabardina', colete: 'Colete', blazer: 'Blazer', blusao: 'Blusão de ganga', cabedal: 'Casaco de cabedal', pelinho: 'Casaco de pelo falso' } },
  shoes: { name: 'Calçado', options: { tenis: 'Ténis', galochas: 'Galochas', botas: 'Botas', saltos: 'Saltos altos', cunha: 'Botins de salto', sabrinas: 'Sabrinas', sapatos: 'Sapatos', sandalias: 'Sandálias', plataformas: 'Plataformas', altas: 'Botas altas', pantufas: 'Pantufas de coelho', boneca: 'Sapatos de boneca', patins: 'Patins', descalco: 'Pés descalços' } },
  socks: { name: 'Meias', options: { [none]: 'Nenhumas', curtas: 'Curtas', joelho: 'Pelo joelho', collants: 'Collants' } },
  gloves: { name: 'Luvas', options: { [none]: 'Nenhumas', curtas: 'Curtas', compridas: 'Compridas', pulseiras: 'Pulseiras' } },
  bag: { name: 'Malas', options: { [none]: 'Nenhuma', mao: 'Mala de mão', tiracolo: 'A tiracolo', cesto: 'Cestinho' } },
  hat: { name: 'Chapéus', options: { [none]: 'Nenhum', palha: 'Palha', gorro: 'Gorro', bone: 'Boné', boina: 'Boina', cartola: 'Cartola', bruxa: 'Mago', cozinha: 'Cozinha', flores: 'Coroa de flores', laco: 'Laço', orelhas: 'Orelhas de gato', coroa: 'Coroa', vaqueiro: 'Vaqueiro', coco: 'Coco', coelho: 'Orelhas de coelho', tiara: 'Tiara', fones: 'Auscultadores', natal: 'Gorro de Natal', lencoCabeca: 'Lenço na cabeça', bandolete: 'Bandolete', rosas: 'Coroa de rosas', abaLarga: 'Aba larga' } },
  glasses: { name: 'Óculos', options: { [none]: 'Nenhuns', redondos: 'Redondos', quadrados: 'Quadrados', sol: 'De sol', coracao: 'Corações', gato: 'Olho de gato', redondosSol: 'Redondos de sol' } },
  neck: { name: 'Pescoço', options: { [none]: 'Nada', cachecol: 'Cachecol', gravata: 'Gravata', laco: 'Laço', colar: 'Colar', lenco: 'Lenço', perolas: 'Pérolas', gargantilha: 'Gargantilha', medalhao: 'Medalhão' } },
  ears: { name: 'Brincos', options: { [none]: 'Nenhuns', perolas: 'Pérolas', argolas: 'Argolas', estrelas: 'Estrelas', gotas: 'Gotas', coracoes: 'Corações' } },
  back: { name: 'Costas', options: { [none]: 'Nada', mochila: 'Mochila', capa: 'Capa', asas: 'Asas' } },
};

export const PATTERNS = { liso: 'Liso', riscas: 'Riscas', bolinhas: 'Bolinhas', xadrez: 'Xadrez', flores: 'Flores', coracoes: 'Corações', estrelas: 'Estrelas', rosas: 'Rosas', cerejas: 'Cerejas', luas: 'Luas', arcade: 'Anos 80', leopardo: 'Leopardo' };
/** Lugares onde o padrão se vê. */
export const PATTERNED = ['top', 'bottom', 'dress', 'coat', 'hat', 'neck', 'back', 'socks'];
export const CLOTH_COLORS = ['#fff4e2', '#ffb627', '#f08a3c', '#e4572e', '#d8454c', '#f28fa5', '#c74b8b', '#7b5ea7', '#27476e', '#3f8fd6', '#2aa1a8', '#4b8f6b', '#a5c94f', '#8a5a3a', '#8f979c', '#24262e'];

const wear = (id, color = '#fff4e2', color2 = '#fff4e2', pattern = 'liso') => ({ id, color, color2, pattern });

const BASE = {
  skin: '#e2a878', eyes: 'redondos', eyeColor: '#5b3a24', brows: 'suaves', mouth: 'sorriso', beard: 'nenhuma', hairStyle: 'curto', fringe: 'madeixas', hair: '#6b3a22',
  lips: '#e4637a', lashes: false, cheeks: true, freckles: false, lipstick: false,
  top: wear('tshirt', '#ffb627'), bottom: wear('calcas', '#27476e'), dress: wear(none, '#f28fa5'), coat: wear(none, '#2aa1a8'),
  shoes: wear('tenis', '#fff4e2', '#d8454c'), hat: wear(none, '#e8c56f', '#d8454c'), glasses: wear(none, '#24262e'), neck: wear(none, '#d8454c'), ears: wear(none, '#ffc94d'), back: wear(none, '#4b8f6b'),
  socks: wear(none, '#fff4e2', '#d8454c'), gloves: wear(none, '#fff4e2', '#ffb627'), bag: wear(none, '#8a5a3a', '#ffb627'),
};
for (const [k, s] of Object.entries(SHAPES)) BASE[k] = s.def;

/** Pontos de partida. A seguir muda-se tudo. */
export const PRESETS = {
  mulher: {
    name: 'Mulher',
    look: { ...BASE, height: 0.45, build: 0.32, shoulders: 0.3, hips: 0.62, bust: 0.6, lashes: true, hairStyle: 'comprido', fringe: 'cortina', eyes: 'grandes', top: wear('manga', '#fff4e2', '#d8454c', 'riscas'), bottom: wear('saiaMidi', '#e4572e'), shoes: wear('botas', '#6b3f2a'), neck: wear(none, '#ffb627') },
  },
  homem: {
    name: 'Homem',
    look: { ...BASE, height: 0.65, build: 0.45, shoulders: 0.8, hips: 0.25, bust: 0, brows: 'grossas', beard: 'curta', hairStyle: 'risca', hair: '#3b231b', fringe: 'nenhuma', top: wear('camisa', '#d8454c', '#27476e', 'xadrez'), bottom: wear('calcas', '#27476e'), shoes: wear('botas', '#8a5a3a') },
  },
};
export const DEFAULT_LOOK = PRESETS.mulher.look;

/** Conjuntos completos com ar antigo. Mudam a roupa e o penteado, nunca o corpo nem a cara. */
const nothing = { coat: wear(none), hat: wear(none), glasses: wear(none), neck: wear(none), ears: wear(none), back: wear(none), socks: wear(none), gloves: wear(none), bag: wear(none), dress: wear(none) };
export const STYLES = {
  cha: { name: 'Tarde de verão', icon: '🌹', look: { ...nothing, hairStyle: 'estrela', fringe: 'lado', dress: wear('cha', '#fff4e2', '#d8454c', 'rosas'), shoes: wear('boneca', '#d8454c', '#24262e'), hat: wear('rosas', '#d8454c', '#f28fa5'), neck: wear('perolas', '#fff4e2'), ears: wear('perolas', '#fff4e2') } },
  estrada: { name: 'Estrada fora', icon: '🚗', look: { ...nothing, hairStyle: 'estrela', fringe: 'cortina', top: wear('curtinho', '#fff4e2', '#d8454c'), bottom: wear('ganga', '#5f86b3', '#fff4e2'), coat: wear('blusao', '#7ba0c9', '#fff4e2'), shoes: wear('tenis', '#d8454c', '#fff4e2'), glasses: wear('coracao', '#d8454c'), ears: wear('argolas', '#ffc94d') } },
  cinema: { name: 'Noite de estreia', icon: '🎬', look: { ...nothing, hairStyle: 'estrela', fringe: 'lado', dress: wear('cetim', '#8f1f35', '#24262e'), coat: wear('pelinho', '#fff4e2', '#fff4e2'), shoes: wear('saltos', '#24262e', '#24262e'), gloves: wear('compridas', '#24262e', '#ffc94d'), neck: wear('perolas', '#fff4e2'), ears: wear('gotas', '#ffc94d') } },
  baile80: { name: 'Baile de 1986', icon: '🪩', look: { ...nothing, hairStyle: 'permanente', fringe: 'madeixas', dress: wear('baileRetro', '#c74b8b', '#7b5ea7'), shoes: wear('saltos', '#c74b8b', '#c74b8b'), gloves: wear('curtas', '#24262e', '#c74b8b'), ears: wear('estrelas', '#ffc94d') } },
  noventa: { name: 'Cassete de 1995', icon: '📼', look: { ...nothing, hairStyle: 'bob', fringe: 'nenhuma', dress: wear('cetim', '#24262e', '#8f979c', 'flores'), coat: wear('casaco', '#8a5a3a', '#6b3f2a'), shoes: wear('botas', '#24262e'), socks: wear('curtas', '#fff4e2', '#fff4e2'), neck: wear('gargantilha', '#24262e', '#ffc94d'), glasses: wear('redondosSol', '#24262e') } },
  patins: { name: 'Pista de patins', icon: '🛼', look: { ...nothing, hairStyle: 'rabo', fringe: 'madeixas', top: wear('folgada', '#2aa1a8', '#f28fa5', 'arcade'), bottom: wear('justas', '#c74b8b'), shoes: wear('patins', '#fff4e2', '#d8454c'), socks: wear('joelho', '#fff4e2', '#d8454c'), hat: wear('bandolete', '#ffb627') } },
  motard: { name: 'Jaqueta e brilhantina', icon: '🏍️', look: { ...nothing, hairStyle: 'risca', fringe: 'nenhuma', top: wear('tshirt', '#fff4e2'), bottom: wear('ganga', '#3d5f8c', '#fff4e2'), coat: wear('cabedal', '#24262e', '#8f979c'), shoes: wear('botas', '#24262e'), glasses: wear('sol', '#24262e') } },
  discoteca: { name: 'Febre de sábado', icon: '🕺', look: { ...nothing, hairStyle: 'ondas', fringe: 'nenhuma', top: wear('camisa', '#e4572e', '#ffb627', 'arcade'), bottom: wear('evase', '#fff4e2'), coat: wear('colete', '#fff4e2'), shoes: wear('sapatos', '#fff4e2', '#8a5a3a'), neck: wear('medalhao', '#ffc94d') } },
  garagem: { name: 'Banda de garagem', icon: '🎸', look: { ...nothing, hairStyle: 'ondas', fringe: 'cortina', top: wear('tshirt', '#24262e', '#fff4e2', 'estrelas'), bottom: wear('ganga', '#7ba0c9', '#fff4e2'), coat: wear('casaco', '#d8454c', '#24262e', 'xadrez'), shoes: wear('botas', '#24262e'), hat: wear('gorro', '#27476e', '#27476e') } },
  biblioteca: { name: 'Biblioteca às cinco', icon: '📚', look: { ...nothing, hairStyle: 'risca', fringe: 'nenhuma', top: wear('gola', '#fff4e2'), bottom: wear('calcas', '#8a5a3a', '#ffb627', 'xadrez'), coat: wear('blazer', '#4b8f6b', '#8a5a3a'), shoes: wear('sapatos', '#6b3f2a', '#24262e'), glasses: wear('redondos', '#6b3f2a'), bag: wear('tiracolo', '#8a5a3a', '#ffb627') } },
  gala: { name: 'Orquestra à meia-noite', icon: '🎷', look: { ...nothing, hairStyle: 'risca', fringe: 'nenhuma', top: wear('camisa', '#fff4e2'), bottom: wear('calcas', '#24262e'), coat: wear('blazer', '#8f1f35', '#24262e'), shoes: wear('sapatos', '#24262e', '#24262e'), neck: wear('laco', '#24262e') } },
  aviador: { name: 'Voo da manhã', icon: '🛩️', look: { ...nothing, hairStyle: 'curto', fringe: 'madeixas', top: wear('gola', '#fff4e2'), bottom: wear('largas', '#a08a5b'), coat: wear('cabedal', '#6b3f2a', '#fff4e2'), shoes: wear('altas', '#6b3f2a'), neck: wear('lenco', '#d8454c', '#fff4e2', 'bolinhas'), glasses: wear('sol', '#6b3f2a') } },
};

/** Só a roupa de um aspeto, para a vestir noutro corpo. */
export const clothesOf = (look) => Object.fromEntries(Object.keys(SLOTS).map((k) => [k, { ...look[k] }]));
const isColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/** Completa e corrige um aspeto guardado. Nunca lança erros. */
export function normalizeLook(raw, base = DEFAULT_LOOK) {
  const look = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const k of Object.keys(SHAPES)) out[k] = Number.isFinite(look[k]) ? Math.min(1, Math.max(0, look[k])) : base[k];
  for (const k of Object.keys(CHOICES)) out[k] = Object.hasOwn(CHOICES[k].options, look[k] ?? '') ? look[k] : base[k];
  for (const k of Object.keys(TOGGLES)) out[k] = typeof look[k] === 'boolean' ? look[k] : base[k];
  for (const k of Object.keys(TINTS)) out[k] = isColor(look[k]) ? look[k] : base[k];
  for (const k of Object.keys(SLOTS)) {
    const it = look[k] && typeof look[k] === 'object' ? look[k] : {};
    out[k] = {
      id: Object.hasOwn(SLOTS[k].options, it.id ?? '') ? it.id : base[k].id,
      color: isColor(it.color) ? it.color : base[k].color,
      color2: isColor(it.color2) ? it.color2 : base[k].color2,
      pattern: Object.hasOwn(PATTERNS, it.pattern ?? '') ? it.pattern : base[k].pattern,
    };
  }
  return out;
}

/** Um aspeto ao calhas, mas que se possa usar na rua. */
export function randomLook(random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const chance = (p) => random() < p;
  const base = pick(Object.values(PRESETS)).look;
  const look = { ...base };
  for (const k of Object.keys(SHAPES)) look[k] = Math.min(1, Math.max(0, base[k] + (random() - 0.5) * 0.4));
  for (const k of Object.keys(CHOICES)) look[k] = pick(Object.keys(CHOICES[k].options));
  look.beard = chance(0.3) ? look.beard : 'nenhuma';
  for (const k of Object.keys(TOGGLES)) look[k] = chance(0.4);
  for (const k of Object.keys(TINTS)) look[k] = pick(TINTS[k].colors);
  const often = { dress: 0.3, coat: 0.3, hat: 0.45, glasses: 0.25, neck: 0.35, ears: 0.3, back: 0.2, socks: 0.4, gloves: 0.2, bag: 0.25 };
  for (const k of Object.keys(SLOTS)) {
    const id = k in often && !chance(often[k]) ? none : pick(Object.keys(SLOTS[k].options));
    look[k] = wear(id, pick(CLOTH_COLORS), pick(CLOTH_COLORS), PATTERNED.includes(k) && chance(0.4) ? pick(Object.keys(PATTERNS)) : 'liso');
  }
  return look;
}
