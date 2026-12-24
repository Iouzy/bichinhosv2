import * as THREE from 'three';
import { Person } from '../player/Person.js';
import { el } from './dom.js';

const WIDTH = 150; // píxeis do ecrã
const HEIGHT = 220;
const KEEP = 48;
const seen = new Map(); // aspeto → imagem

/**
 * Retratos de corpo inteiro para os botões do guarda-roupa. Tiram-se um por imagem do jogo,
 * na tela do próprio jogo, que volta a desenhar-se logo a seguir.
 */
export function createPortraits({ renderer, scene, camera, canvas }) {
  const queue = [];
  let studio = null;
  let running = false;

  function open() {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#dcefec');
    const sun = new THREE.DirectionalLight('#fff3df', 2.4);
    sun.position.set(1.5, 2.5, 3);
    room.add(sun, new THREE.HemisphereLight('#ffffff', '#c9b8a8', 1.9));
    return { room, person: null, eye: new THREE.PerspectiveCamera(24, WIDTH / HEIGHT, 0.1, 20) };
  }

  function take(look) {
    studio ??= open();
    const { room, eye } = studio;
    if (studio.person) studio.person.setLook(look);
    else room.add((studio.person = new Person(look)).object);
    const { person } = studio;
    person.time = 1;
    person.animate(0);
    person.object.rotation.y = 0.32;
    const tall = person.height + 0.2; // com folga para o chapéu
    eye.position.set(0, tall * 0.56, tall / 2 / Math.tan(THREE.MathUtils.degToRad(12)) + 0.15);
    eye.lookAt(0, tall * 0.49, 0);

    const auto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setViewport(0, 0, WIDTH, HEIGHT);
    renderer.setScissor(0, 0, WIDTH, HEIGHT);
    renderer.setScissorTest(true);
    renderer.render(room, eye);
    const k = renderer.getPixelRatio();
    const paper = el('canvas', { width: WIDTH, height: HEIGHT });
    paper.getContext('2d').drawImage(canvas, 0, canvas.height - HEIGHT * k, WIDTH * k, HEIGHT * k, 0, 0, WIDTH, HEIGHT);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = auto;
    return paper.toDataURL('image/jpeg', 0.8);
  }

  function next() {
    // Quem já saiu do ecrã não precisa de retrato.
    let job = queue.shift();
    while (job && !job.img.isConnected) job = queue.shift();
    if (!job) return (running = false);
    if (!seen.has(job.key)) seen.set(job.key, take(job.look));
    if (seen.size > KEEP) seen.delete(seen.keys().next().value);
    job.img.src = seen.get(job.key);
    requestAnimationFrame(next);
  }

  return {
    /** Uma `<img>` que se preenche sozinha. */
    of(look) {
      const key = JSON.stringify(look);
      const img = el('img.retrato', { alt: '', width: WIDTH, height: HEIGHT });
      if (seen.has(key)) img.src = seen.get(key);
      else {
        queue.push({ key, look, img });
        if (!running) requestAnimationFrame(next);
        running = true;
      }
      return img;
    },
    /** Arruma o estúdio quando o guarda-roupa se fecha. */
    close() {
      queue.length = 0;
      studio?.person?.dispose();
      studio = null;
    },
  };
}
