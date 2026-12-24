import '@fontsource-variable/grandstander/index.css';
import '@fontsource-variable/figtree/index.css';
import './ui/style.css';
import { cleanCode } from './net/protocol.js';
import { knock, visitSave } from './net/visits.js';
import { Game } from './core/Game.js';
import { newest, openCloud } from './core/cloud.js';
import { clearSave, loadSave, newSave, parseSave } from './core/save.js';

const params = new URLSearchParams(location.search);
const title = document.getElementById('titulo');
const play = title.querySelector('button');

const cloud = await openCloud();
let save = loadSave();
if (cloud?.text) save = newest(save, parseSave(cloud.text));
// Acabado de apagar: a data só serviu para ganhar às gravações antigas. Começa-se mesmo do princípio.
if (save.fresh) {
  delete save.fresh;
  delete save.lastSeen;
}
if (params.has('novo')) {
  clearSave();
  save = newSave();
  params.delete('novo');
}

// Com `?visita=CODIGO` abre-se a ilha de outra pessoa em vez da tua.
let own = null;
let visit = null;
let notice = params.get('aviso') ?? '';
const code = cleanCode(params.get('visita'));
if (code && !save.name) save.invited = code; // primeiro diz-se quem é
else if (code) {
  play.textContent = 'A bater à porta…';
  try {
    visit = await knock(code);
    own = save;
    save = visitSave(own, visit);
  } catch (error) {
    notice = error.message;
  }
}
for (const k of ['visita', 'aviso']) params.delete(k);
if (location.search && !visit) history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`);

const game = new Game(document.getElementById('palco'), document.getElementById('ui'), { save, cloud, visit, own });
game.start();
play.textContent = visit ? `Entrar na ilha de ${visit.owner}` : save.lastSeen ? 'Continuar' : 'Jogar';
play.disabled = false;
play.focus();
play.addEventListener('click', () => {
  title.classList.add('fora');
  setTimeout(() => title.remove(), 500);
  game.begin();
  if (notice) game.notify(notice);
  if (save.invited && !visit) game.hud.openPanel('visitas');
});
if (import.meta.env.DEV || params.has('teste')) window.jogo = game;
