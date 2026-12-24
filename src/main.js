import '@fontsource-variable/grandstander/index.css';
import '@fontsource-variable/figtree/index.css';
import './ui/style.css';
import { Game } from './core/Game.js';
import { newest, openCloud } from './core/cloud.js';
import { clearSave, loadSave, newSave, parseSave } from './core/save.js';

const params = new URLSearchParams(location.search);
const title = document.getElementById('titulo');
const play = title.querySelector('button');

const cloud = await openCloud();
let save = loadSave();
if (cloud?.text) save = newest(save, parseSave(cloud.text));
if (params.has('novo')) {
  clearSave();
  save = newSave();
  history.replaceState(null, '', location.pathname);
}

const game = new Game(document.getElementById('palco'), document.getElementById('ui'), { save, cloud });
game.start();
play.textContent = save.lastSeen ? 'Continuar' : 'Jogar';
play.disabled = false;
play.focus();
play.addEventListener('click', () => {
  title.classList.add('fora');
  setTimeout(() => title.remove(), 500);
  game.begin();
});
if (import.meta.env.DEV || params.has('teste')) window.jogo = game;
