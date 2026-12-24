import { STYLES, normalizeLook } from '../player/look.js';
import { normalizeHome } from '../items/home.js';

const REACH = 1.3;
const WISH_GIFTS = ['novelo', 'cristal', 'moedas', 'biscoito', 'tarte'];
const REPAIR = { madeira: 8, flor: 4 };
const near = (pos, p, r) => Math.hypot(pos.x - p.x, pos.z - p.z) < r;

/** Portas e o que se faz dentro de cada casa. */
export function createRooms(game) {
  const { world, save, bag } = game;
  world.setRoomReady('toco', save.guesthouse.ready);
  save.home = normalizeHome(save.home);
  world.setRoomStyle('casa', save.home);

  const roomId = () => world.roomAt(game.player.position.x, game.player.position.z);

  function bringPets() {
    for (const a of game.animals.list) if (a.adopted && a.state.follow) game.animals.fetch(a, 1.4);
  }

  function pass(door) {
    game.hud.fade(() => {
      const { player, cam } = game;
      player.position.set(door.to.x, world.heightAt(door.to.x, door.to.z), door.to.z);
      player.velocity.set(0, 0, 0);
      player.yaw = player.object.rotation.y = door.to.yaw;
      cam.indoors = !door.inside;
      // Ao sair fica-se de costas para a parede: a câmara vai para a frente.
      cam.reset(player.position, door.to.yaw + (door.inside ? 0.5 : Math.PI));
      bringPets();
      if (!door.inside) game.events.emit('casa:entrou', { id: door.room });
    });
  }

  const panel = (label, icon, id, data) => ({ id: `abrir-${id}`, label, icon, run: () => game.hud.openPanel(id, data) });

  /** O propósito de cada sala: uma lista de ações por ponto de uso. */
  const USES = {
    casa: {
      espelho: () => [panel('Abrir o guarda-roupa', '👗', 'aspeto')],
      cama: () => (game.visit ? [] : [{ id: 'dormir', label: 'Dormir até de manhã', icon: '🌙', run: () => game.hud.sleep() }]),
      estante: () => [panel('Ler o diário', '📖', 'diario')],
      bichos: () => [panel('Vestir os bichos', '🎀', 'vestirBicho')],
    },
    vizinho1: { forno: () => [panel('Usar o forno', '🥧', 'fazer', { place: 'forno', title: 'O forno da Benedita' })] },
    vizinho2: { bancada: () => [panel('Usar a bancada do Xavier', '🔧', 'oficina', { special: true })] },
    farol: {
      telescopio: () => [panel('Espreitar pelo telescópio', '🔭', 'telescopio')],
      aquario: () => [panel('Ver a coleção de peixes', '🐠', 'peixes')],
    },
    moinho: { tear: () => [panel('Usar o tear', '🧵', 'fazer', { place: 'tear', title: 'O tear do moinho' })] },
    loja: {
      espelho: () => [panel('Experimentar roupa vintage', '👗', 'aspeto', 'vintage')],
      varao: () => [{ id: 'sorte', label: 'Vestir um conjunto à sorte', icon: '🎲', run: () => {
        const styles = Object.values(STYLES).filter((s) => s.look.dress.id !== game.player.person.look.dress.id || s.look.top?.id !== game.player.person.look.top.id);
        const style = styles[Math.floor(Math.random() * styles.length)];
        game.player.setLook(normalizeLook({ ...save.look, ...style.look }));
        game.player.play('vaidade');
        game.notify(`${style.icon} ${style.name}: fica-te a matar!`);
      } }],
      giradiscos: () => [panel('Escolher um disco', '🎶', 'discos')],
    },
    gruta: {
      cristais: () => (save.crystalDay === game.clock.day ? [] : [{ id: 'cristal', label: 'Apanhar um cristal', icon: '💎', run: () => {
        save.crystalDay = game.clock.day;
        bag.add('cristal', 1);
        game.player.play('apanhar');
        game.events.emit('item:apanhado', { kind: 'cristal', n: 1 });
      } }]),
      desejo: () => (save.wishDay === game.clock.day ? [] : [{ id: 'desejar', label: 'Pedir um desejo ao lago', icon: '🌠', run: wish }]),
    },
    cafe: {
      balcao: () => [panel('Pedir um batido', '🥤', 'cafe')],
      caixamusica: () => [panel('Escolher um disco', '🎶', 'discos')],
    },
    toco: { tapete: guesthouse },
  };

  /** Uma concha ou uma flor por uma surpresa, uma vez por dia. */
  function wish() {
    const paid = ['concha', 'flor'].find((k) => bag.take(k, 1));
    if (!paid) return game.notify('O lago gosta de uma concha ou de uma flor. Traz-lhe uma.');
    save.wishDay = game.clock.day;
    game.player.play('apanhar');
    const kind = WISH_GIFTS[Math.floor(Math.random() * WISH_GIFTS.length)];
    if (kind === 'moedas') {
      game.addCoins(20);
      game.notify('O lago brilhou e devolveu 20 🪙.');
    } else {
      bag.add(kind, 1);
      game.events.emit('item:apanhado', { kind, n: 1 });
    }
    game.events.emit('lago:desejo', { kind });
  }

  function guesthouse() {
    const house = save.guesthouse;
    if (!house.ready) {
      const cost = Object.entries(REPAIR);
      return [{ id: 'arranjar', label: 'Arranjar a casa', icon: '🧹', run: () => {
        if (!cost.every(([k, n]) => bag.count(k) >= n)) return game.notify(`Para arranjar a casa são precisas ${REPAIR.madeira} madeiras e ${REPAIR.flor} flores.`);
        for (const [k, n] of cost) bag.take(k, n);
        house.ready = true;
        world.setRoomReady('toco', true);
        game.notify('A casa-toco ficou linda! Agora é a casa de hóspedes dos bichos.');
        game.events.emit('toco:arranjado', {});
      } }];
    }
    if (house.day === game.clock.day) return [];
    return [{ id: 'presente', label: 'Ver o que os bichos deixaram', icon: '🎁', run: () => {
      house.day = game.clock.day;
      const friends = game.animals.list.filter((a) => a.adopted).length;
      const kind = ['novelo', 'concha', 'baga', 'flor', 'cogumelo'][game.clock.day % 5];
      const n = kind === 'novelo' ? 1 : 1 + friends;
      bag.add(kind, n);
      game.events.emit('item:apanhado', { kind, n });
    } }];
  }

  return {
    get id() {
      return roomId();
    },
    /** Depois de carregar uma gravação feita dentro de casa. */
    restore() {
      game.cam.indoors = roomId() !== null;
      if (roomId()) bringPets();
    },
    actions(pos) {
      const out = [];
      const id = roomId();
      for (const [spot, use] of Object.entries(USES[id] ?? {})) {
        const at = world.rooms[id].spots[spot];
        if (at && near(pos, at, REACH)) out.push(...use());
      }
      const door = world.doors.find((d) => near(pos, d, d.r + 0.4));
      if (door) out.push({ id: door.inside ? 'sair' : 'entrar', label: door.inside ? 'Sair' : `Entrar: ${door.name}`, icon: '🚪', run: () => pass(door) });
      return out;
    },
    /** O que há para usar agora nesta sala: `[{ x, z, icon }]`. */
    uses: () => Object.entries(USES[roomId()] ?? {}).flatMap(([spot, use]) => {
      const at = world.rooms[roomId()].spots[spot];
      const [first] = use();
      return at && first ? [{ x: at.x, z: at.z, icon: first.icon }] : [];
    }),
    /** Só dentro da casa do jogador. */
    decorate: () => (roomId() === 'casa' && !game.visit ? [panel('Decorar a casa', '🎨', 'decorar')] : []),
    /** Numa visita, a casa muda quando a outra pessoa a muda. */
    show: (home) => world.setRoomStyle('casa', (save.home = home)),
    paint(changes) {
      if (game.visit) return;
      save.home = normalizeHome({ ...save.home, ...changes });
      world.setRoomStyle('casa', save.home);
    },
  };
}
