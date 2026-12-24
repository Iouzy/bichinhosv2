import { findTrick } from '../animals/life/tricks.js';
import { SIDE } from '../world/dancefloor.js';

const CENTER = 4;
const FIRST = 3; // passos da primeira volta
const GOAL = 3; // voltas para a dança do dia contar
const SHOW = 0.62; // segundos por mosaico, a mostrar
const REST = 0.7;
const AWAY = 5;
const BOND = 3;
const COINS = 25;

/** Um caminho de mosaicos vizinhos, a partir de `from` e sem voltar logo atrás: dá-se um passo de cada vez. */
export function walk(from, length, random = Math.random) {
  const path = [];
  let [at, last] = [from, -1];
  for (let i = 0; i < length; i++) {
    const [col, row] = [at % SIDE, Math.floor(at / SIDE)];
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dz]) => [col + dx, row + dz])
      .filter(([c, r]) => c >= 0 && r >= 0 && c < SIDE && r < SIDE)
      .map(([c, r]) => r * SIDE + c)
      .filter((t) => t !== last);
    [last, at] = [at, next[Math.floor(random() * next.length)]];
    path.push(at);
  }
  return path;
}

/** Dança na pista: os mosaicos acendem por uma ordem e repete-se a andar. Cada volta tem mais um passo. */
export function createDance(game, state) {
  const { animals, clock, events, player, world } = game;
  const floor = world.dancefloor;
  const { pista } = world.places;
  let run = null; // { phase, t, path, step, from, rounds, missed }

  const company = () => animals.list.filter((a) => a.adopted && a.state.follow);
  const today = () => state.done.pista === clock.day;

  function light(tile, i) {
    floor.flash(tile);
    events.emit('pista:nota', { tile, step: i });
  }

  function show(path) {
    Object.assign(run, { phase: 'mostrar', t: -REST, path, step: 0 });
  }

  function begin() {
    const at = floor.center(CENTER);
    player.position.x = at.x;
    player.position.z = at.z;
    run = { rounds: 0, missed: 0, from: CENTER, on: CENTER };
    show(walk(CENTER, FIRST));
    game.notify('Vê os mosaicos que acendem e faz o mesmo caminho, a andar. 🪩');
  }

  function cheer() {
    const trick = findTrick('danca');
    company().forEach((a, i) => {
      a.begin('truque', { trick, ok: true });
      a.task.t = -0.15 * i;
      a.body.setMood('feliz');
      animals.effects.burst('nota', a.body.above(), 5, { spread: 0.4 });
    });
  }

  function win() {
    run.rounds += 1;
    run.from = run.path.at(-1);
    cheer();
    if (run.rounds === GOAL && !today()) {
      state.done.pista = clock.day;
      for (const a of company()) {
        a.state.bond = Math.min(100, a.state.bond + BOND);
        a.state.needs.diversao = Math.min(100, a.state.needs.diversao + 30);
      }
      game.addCoins(COINS);
      events.emit('danca', { rounds: run.rounds, friends: company().length });
      game.notify(`Que dança! +${COINS} 🪙 Até onde consegues ir?`);
    } else game.notify(['Boa! Mais um passo.', 'Isso mesmo! Outra vez.', 'Os teus bichos já dançam contigo!', 'Nem a bola de espelhos te apanha!'][(run.rounds - 1) % 4] + ' 🎵');
    show(walk(run.from, FIRST + run.rounds));
    run.t = -1.8;
  }

  function finish() {
    const { rounds } = run;
    run = null;
    if (!rounds) return;
    const record = rounds > (state.dance ?? 0);
    if (record) state.dance = rounds;
    game.notify(record ? `Novo recorde: ${rounds} ${rounds === 1 ? 'volta' : 'voltas'} seguidas! 🪩` : `${rounds} ${rounds === 1 ? 'volta' : 'voltas'}. O teu recorde é ${state.dance}. 🪩`);
  }

  function miss() {
    run.missed += 1;
    if (run.missed > 2) return finish();
    game.notify('Quase! Volta ao mosaico de onde saíste e vê outra vez.');
    run.phase = 'voltar';
  }

  return {
    get active() {
      return !!run;
    },
    actions(pos) {
      if (run) return [{ id: 'parar', label: 'Parar de dançar', icon: '✋', run: finish }];
      if (Math.hypot(pos.x - pista.x, pos.z - pista.z) > 3.8) return [];
      return [{ id: 'dancar', label: today() ? 'Dançar outra vez' : 'Dançar com os bichos', icon: '🪩', run: begin }];
    },
    update(dt) {
      floor.dancing = !!run;
      if (!run) return;
      if (Math.hypot(player.position.x - pista.x, player.position.z - pista.z) > AWAY) return finish();
      const tile = floor.tileAt(player.position);
      const moved = tile >= 0 && tile !== run.on;
      if (moved) run.on = tile;
      if (run.phase === 'voltar') {
        if (run.on === run.from) show(run.path);
        else if (Math.floor(run.t * 2) !== Math.floor((run.t += dt) * 2)) floor.flash(run.from);
        return;
      }
      if (run.phase === 'mostrar') {
        const before = Math.floor(run.t / SHOW);
        run.t += dt;
        const now = Math.floor(run.t / SHOW);
        if (now === before || now < 0) return;
        if (now < run.path.length) return light(run.path[now], now);
        if (run.on !== run.from) return void (run.phase = 'voltar'); // saiu do sítio enquanto via
        run.phase = 'dancar';
        return;
      }
      if (!moved) return;
      if (tile !== run.path[run.step]) return miss();
      light(tile, run.step);
      run.step += 1;
      if (run.step === run.path.length) win();
    },
  };
}
