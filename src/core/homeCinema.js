import * as THREE from 'three';
import { el, button } from '../ui/dom.js';

export const SCREEN = { type: 'cinemaCasa', w: 2.4, h: 1.35, y: 1.5 };
const ROOM = /^\/r\/[a-z0-9]{4,16}(\/|$)/;
const LAST = 'ilha-partilha'; // última sala aberta, só neste browser
const NEAR = 3; // metros até onde se chega ao comando, de pé
const FROM_SEAT = 7;

/** O endereço que o cinema abre: a última sala, ou a página de entrada da Partilha. */
export const startPath = (last) => (ROOM.test(last ?? '') ? last.match(/^\/r\/[a-z0-9]+/)[0] : '/');

/** Quanto encolher o ecrã, em largura e altura, para a imagem não ficar esticada. */
export function fitScreen(width, height, aspect = SCREEN.w / SCREEN.h) {
  const a = width / height;
  return a > aspect ? [1, aspect / a] : [a / aspect, 1];
}

/** O que se vê quando ninguém está a partilhar: uma noite de lua com um gatinho no telhado. */
function idleCard() {
  const canvas = el('canvas', { width: 960, height: 540 });
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 540);
  sky.addColorStop(0, '#1d2350');
  sky.addColorStop(1, '#8a5a8f');
  c.fillStyle = sky;
  c.fillRect(0, 0, 960, 540);
  c.fillStyle = '#fff1d6';
  for (let i = 0; i < 60; i++) c.fillRect((i * 197) % 960, (i * 83) % 330, 2 + (i % 3), 2 + (i % 3));
  const blob = (color, ...ellipses) => {
    c.fillStyle = color;
    for (const [x, y, rx, ry, turn = 0] of ellipses) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
      c.fill();
    }
  };
  blob('#ffe3ae', [720, 170, 96, 96]);
  const ink = '#141735';
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(0, 540);
  c.lineTo(430, 408);
  c.lineTo(960, 440);
  c.lineTo(960, 540);
  c.fill();
  // O gatinho, de costas, a ver a lua
  blob(ink, [715, 372, 50, 66], [715, 292, 38, 33]);
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(715 + s * 37, 286);
    c.lineTo(715 + s * 31, 240);
    c.lineTo(715 + s * 6, 264);
  }
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 15;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(752, 418);
  c.bezierCurveTo(840, 420, 780, 330, 836, 322);
  c.stroke();
  c.fillStyle = '#fff1d6';
  c.font = "700 64px 'Grandstander Variable', sans-serif";
  c.fillText('Cinema em casa', 60, 150);
  c.font = "600 32px 'Figtree Variable', sans-serif";
  c.fillText('A sessão começa quando', 62, 210);
  c.fillText('alguém partilhar o ecrã.', 62, 252);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * O cinema em casa mostra a Partilha, o site onde o jogo está alojado. Abre-se
 * por cima do jogo ou deixa-se ligada, e o vídeo da sala passa para o ecrã 3D.
 * Só dá no mesmo endereço do site: noutro sítio o browser não deixa.
 */
export function createHomeCinema(game) {
  let site = null; // promessa: a Partilha está neste endereço?
  let node = null;
  let frame = null;
  let open = false;
  let watching = null; // o ecrã para onde a câmara olha
  let film = null; // { video, texture }
  let idle = null;
  let slow = 0;

  const hasSite = () => (site ??= fetch('/api/config', { cache: 'no-store' }).then((r) => r.json()).then((c) => typeof c.password === 'boolean').catch(() => false));

  const screens = () => game.decor.list.filter((d) => d.item.type === SCREEN.type);
  const nearest = (pos, reach) => screens().map((d) => ({ d, far: Math.hypot(d.item.x - pos.x, d.item.z - pos.z) })).filter((s) => s.far < reach).sort((a, b) => a.far - b.far)[0]?.d;

  function build() {
    frame = el('iframe', { title: 'Partilha', src: startPath(readLast()), allow: 'autoplay; fullscreen; picture-in-picture; display-capture; camera; microphone; screen-wake-lock; clipboard-write' });
    node = el('section.partilha', { 'aria-label': 'Partilha', onkeydown: (e) => {
      e.stopPropagation(); // as teclas aqui não são do jogo
      if (e.key === 'Escape') minimise();
    } },
      el('header', {}, el('h2', {}, 'Cinema em casa'), button('Ver na sala', minimise, 'principal'), button('Desligar', turnOff)),
      frame);
    document.body.append(node);
  }

  async function show() {
    watch(null);
    if (!(await hasSite())) return game.notify('Aqui o cinema não apanha a Partilha. Só funciona no jogo que está no vosso site.');
    if (!node) build();
    open = true;
    node.classList.remove('fundo');
    node.inert = false;
    game.paused = true;
    game.input.clear();
    frame.focus();
  }

  /** O site continua ligado por trás do jogo, com som. */
  function minimise() {
    if (!open) return;
    open = false;
    remember();
    node.classList.add('fundo');
    node.inert = true;
    game.paused = false;
    game.canvas.focus();
    watch(nearest(game.player.position, FROM_SEAT));
  }

  function turnOff() {
    remember();
    node.remove();
    node = frame = null;
    if (open) game.paused = false;
    open = false;
    watch(null);
    dropFilm();
    game.canvas.focus();
  }

  /** Olhar só para o ecrã: sai da frente quem lá estiver, e a interface também. `null` volta ao normal. */
  function watch(screen) {
    watching = screen ?? null;
    game.uiRoot.classList.toggle('filme', !!watching);
    game.player.object.visible = game.animals.group.visible = !watching;
  }

  function readLast() {
    try {
      return localStorage.getItem(LAST);
    } catch {
      return null;
    }
  }
  function remember() {
    try {
      const { pathname } = frame.contentWindow.location;
      if (ROOM.test(pathname)) localStorage.setItem(LAST, startPath(pathname));
    } catch {
      // sem armazenamento, abre-se a página de entrada
    }
  }

  function dropFilm() {
    film?.texture.dispose();
    film = null;
  }

  /** Procura o vídeo da sala dentro do site. */
  function findFilm() {
    const video = frame?.contentDocument?.getElementById('video');
    if (!video?.srcObject || !video.videoWidth) return dropFilm();
    if (film?.video === video && film.width === video.videoWidth && film.height === video.videoHeight) return;
    dropFilm();
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    film = { video, texture, width: video.videoWidth, height: video.videoHeight };
  }

  function paint() {
    const list = screens();
    if (!list.length) return;
    idle ??= idleCard();
    const map = film?.texture ?? idle;
    const [sx, sy] = film ? fitScreen(film.width, film.height) : [1, 1];
    for (const { object } of list) {
      const { screen } = object.userData;
      screen.scale.set(sx, sy, 1);
      if (screen.material.map === map) continue;
      screen.material.map = map;
      screen.material.color.set('#ffffff');
      screen.material.needsUpdate = true;
    }
  }

  return {
    show,
    /** O site está por cima do jogo: não vale a pena desenhar a ilha. */
    get open() {
      return open;
    },
    /** Há um filme a passar: a música da ilha cala-se. */
    get live() {
      return !!film;
    },
    actions(pos) {
      const screen = nearest(pos, game.player.seat ? FROM_SEAT : NEAR);
      if (!screen) return [];
      const out = [];
      if (watching) out.push({ id: 'cinema-largar', label: 'Voltar à sala', icon: '↩️', run: () => watch(null) });
      else if (film) out.push({ id: 'cinema-ver', label: 'Ver no ecrã', icon: '🍿', run: () => watch(screen) });
      out.push({ id: 'cinema-abrir', label: film ? 'Ecrã inteiro' : 'Abrir a Partilha', icon: '🎬', run: () => (game.save.seen.cinema ? show() : game.hud.openPanel('cinemaAjuda')) });
      if (node) out.push({ id: 'cinema-desligar', label: 'Desligar', icon: '⏻', run: turnOff });
      else if (game.save.seen.cinema) out.push({ id: 'cinema-ajuda', label: 'Como funciona', icon: '❔', run: () => game.hud.openPanel('cinemaAjuda') });
      return out;
    },
    update(dt) {
      if (watching && (game.player.speed > 0.5 || !game.decor.list.includes(watching))) watch(null);
      if ((slow -= dt) > 0) return;
      slow = 0.5;
      findFilm();
      paint();
    },
    /** Põe a câmara de frente para o ecrã, a uma distância em que ele cabe. */
    aim(camera) {
      if (!watching) return;
      const { x, z, yaw } = watching.item;
      const y = game.world.heightAt(x, z) + SCREEN.y;
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const want = Math.max(SCREEN.h / 2 / half, SCREEN.w / 2 / (half * camera.aspect)) * 1.15;
      let dist = 1.4;
      // Não recua para lá das paredes da sala.
      const covered = game.build?.house?.covered ?? (() => false);
      const inside = covered(x, z);
      while (dist < want && covered(x + Math.sin(yaw) * (dist + 0.5), z + Math.cos(yaw) * (dist + 0.5)) === inside) dist += 0.1;
      camera.position.set(x + Math.sin(yaw) * dist, y, z + Math.cos(yaw) * dist);
      camera.lookAt(x, y, z);
    },
  };
}
