const LONG_ENOUGH = 15; // segundos de filme para a noite contar
const TREAT = 3; // ligação que os bichos ganham com a sessão

/** O Cinema ao Luar: sentar com os bichos e ver o filme, que só passa de noite. */
export function createCinema(game) {
  const { seats } = game.world.places.cinema;
  let watched = 0;
  let sitting = false;

  const company = () => game.animals.list.filter((a) => a.adopted && a.state.follow);

  function sit(seat) {
    game.player.sit({ ...seat, seat: { y: seat.y, z: 0 } });
    game.cam.reset(game.player.position, seat.yaw + Math.PI);
    game.cam.pitch = 0.1; // baixa, para o ecrã caber
    for (const a of company()) game.animals.fetch(a, 1.3);
    sitting = true;
    watched = 0;
    if (!game.world.cinema.playing) game.notify('O filme começa ao anoitecer. Mas os lugares já estão bons.');
  }

  return {
    /** Com o filme a passar, o ecrã fica livre de cartões. */
    get watching() { return sitting && !!game.player.seat && game.world.cinema.playing; },
    actions(pos) {
      const seat = seats.find((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < 1.5);
      return seat ? [{ id: 'cinema', label: game.world.cinema.playing ? 'Sentar e ver o filme' : 'Sentar', icon: '🎬', run: () => sit(seat) }] : [];
    },
    update(dt) {
      sitting &&= !!game.player.seat;
      if (!sitting || !game.world.cinema.playing || game.save.film === game.clock.day) return;
      watched += dt;
      if (watched < LONG_ENOUGH) return;
      game.save.film = game.clock.day;
      const friends = company();
      for (const { state } of friends) state.bond = Math.min(100, state.bond + TREAT);
      game.notify(friends.length ? 'Que rico filme! Os teus bichos nem pestanejaram. ❤️' : 'Que rico filme! Da próxima, traz os teus bichos.');
      game.events.emit('filme', { friends: friends.length });
    },
  };
}
