import '@fontsource-variable/grandstander/index.css';
import '@fontsource-variable/figtree/index.css';
import './ui/style.css';
import { Game } from './core/Game.js';

const game = new Game(document.getElementById('palco'), document.getElementById('ui'));
game.start();
if (import.meta.env.DEV || new URLSearchParams(location.search).has('teste')) window.jogo = game;
