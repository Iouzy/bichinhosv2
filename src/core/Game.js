import * as THREE from 'three';
import { createPace } from './pace.js';
import { createEvents } from './events.js';
import { createClock } from './clock.js';
import { newSave, writeSave } from './save.js';
import { FollowCamera } from './FollowCamera.js';
import { Input } from './Input.js';
import { createWorld } from '../world/index.js';
import { createAnimals } from '../animals/index.js';
import { createBag } from '../items/items.js';
import { createGarden } from '../items/garden.js';
import { createBuilder } from '../build/builder.js';
import { createHousehold } from '../items/household.js';
import { createBuild } from '../build/index.js';
import { createDecor } from '../items/decor.js';
import { createFishing } from '../items/fishing.js';
import { Player } from '../player/Player.js';
import { createNeighbours } from '../people/neighbours.js';
import { createDays } from '../quests/days.js';
import { createQuests } from '../quests/quests.js';
import { createYarnTrail } from '../quests/YarnTrail.js';
import { createRooms } from './rooms.js';
import { createBoat } from './boat.js';
import { createSound } from '../audio/sound.js';
import { findActions } from './actions.js';
import { createCinema } from './cinema.js';
import { createSpots } from './spots.js';
import { createHints } from './hints.js';
import { createDates } from '../quests/dates.js';
import { createPhotos } from './photos.js';
import { createHomeCinema } from './homeCinema.js';
import { setDetail } from '../player/shapes.js';
import { bringHome, createVisits } from '../net/visits.js';
import { Hud } from '../ui/Hud.js';

const SAVE_EVERY = 10; // segundos

/** Volta a abrir a página com outros parâmetros; `null` tira-os. */
function travel(changes) {
  const params = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(changes)) v === null ? params.delete(k) : params.set(k, v);
  location.search = params;
}
const DETAIL = { alta: 1, baixa: 0.6 }; // das pessoas

export class Game {
  /** `visit` é a ilha de outra pessoa (ver net/visits.js), e `own` a gravação de quem visita. */
  constructor(canvas, uiRoot, { save, cloud = null, visit = null, own = null }) {
    const params = new URLSearchParams(location.search);
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.save = save;
    this.cloud = cloud;
    this.visit = visit;
    this.own = own;
    this.events = createEvents();
    this.quality = params.get('qualidade') ?? this.save.quality ?? (matchMedia('(pointer: coarse)').matches ? 'baixa' : 'alta');
    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.cam = new FollowCamera();
    this.camera = this.cam.camera;
    this.clock = createClock(this.save.clock);
    this.bag = createBag(this.save.bag, this.events);
    this.waiting = true; // no ecrã de título
    this.paused = false;
    this.actions = [];
    this.sinceSave = 0;
    this.here = null;
    this.guide = null; // sítio aonde se pediu para ir, no quadro da ilha
  }

  start() {
    setDetail(DETAIL[this.quality] ?? 1);
    this.world = createWorld(this);
    this.build = createBuild(this);
    this.builder = createBuilder(this);
    this.decor = createDecor(this);
    this.household = createHousehold(this);
    this.player = new Player(this);
    this.animals = createAnimals(this);
    this.neighbours = createNeighbours(this);
    this.garden = createGarden(this);
    this.fishing = createFishing(this);
    this.cinema = createCinema(this);
    this.spots = createSpots(this);
    this.photos = createPhotos(this);
    this.homeCinema = createHomeCinema(this);
    this.scene.add(this.world.group, this.build.group, this.builder.group, this.player.object, this.animals.group, this.neighbours.group, this.garden.group, this.decor.group, this.fishing.group);
    this.sound = createSound(this);
    this.quests = createQuests(this);
    this.days = createDays(this);
    this.dates = createDates(this);
    for (const id of this.save.secrets) this.world.findSecret(id);
    this.warmWorld();
    this.trail = createYarnTrail(this);
    this.scene.add(this.trail.group);
    this.input = new Input(this.canvas, this);
    this.hud = new Hud(this.uiRoot, this);
    this.rooms = createRooms(this);
    this.boat = createBoat(this);
    this.hints = createHints(this);
    this.scene.add(this.hints.group);
    this.visits = createVisits(this);
    this.rooms.restore();
    this.cam.reset(this.player.position, this.world.spawn.yaw + Math.PI);

    addEventListener('resize', () => this.resize());
    const leave = () => {
      if (this.waiting) return;
      this.decor.flush();
      this.persist(true);
    };
    addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => document.hidden && leave());
    this.setQuality(this.quality);

    const timer = new THREE.Timer();
    timer.connect(document);
    this.renderer.setAnimationLoop((t) => {
      timer.update(t);
      const dt = timer.getDelta();
      this.step(Math.min(dt, 0.05));
      if (this.homeCinema.open) return;
      if (!this.waiting && this.pace.frame(dt)) this.resize();
      this.draw();
    });
  }

  draw() {
    // No modo rápido as sombras refazem-se imagem sim, imagem não.
    const shadows = this.renderer.shadowMap;
    shadows.autoUpdate = this.quality === 'alta';
    this.odd = !this.odd;
    if (this.odd) shadows.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }

  /** O que se vê no título: a caixa à porta de casa ou, para quem volta, tu e os teus bichos. */
  portrait() {
    const { caixa } = this.world.places;
    const p = this.player.position;
    if (!this.save.lastSeen) return { x: caixa.x - 0.6, z: caixa.z, yaw: this.world.spawn.yaw + 0.2, dist: 7.5 };
    // As salas são abertas do lado de onde se entra.
    const room = this.world.rooms[this.rooms?.id];
    if (room) return { x: p.x, z: p.z, yaw: room.yaw, dist: 4.5 };
    return { x: p.x, z: p.z, yaw: this.player.yaw, dist: 6 };
  }

  /** Sai do ecrã de título e começa a jogar. */
  begin() {
    this.waiting = false;
    this.input.lock();
    this.uiRoot.hidden = false;
    this.camera.clearViewOffset();
    // Da primeira vez chega-se virado para a caixa, com a casa logo atrás dela.
    const { caixa } = this.world.places;
    const p = this.player.position;
    if (!this.save.lastSeen) this.player.yaw = this.player.object.rotation.y = Math.atan2(caixa.x - p.x, caixa.z - p.z);
    this.cam.reset(p, this.player.yaw + Math.PI + (this.save.lastSeen ? 0 : -0.3));
    this.canvas.focus();
    this.hud.welcome();
  }

  /** Avança o jogo `dt` segundos, sem desenhar. */
  step(dt) {
    this.input.update(dt);
    if (this.waiting) {
      this.cam.showcase(dt, this.portrait(), this.world);
      this.world.update(dt, { hour: this.clock.hour, playerPos: this.player.position });
      this.animals.update(dt);
      return;
    }
    if (!this.paused) {
      this.clock.advance(dt);
      const move = this.input.move();
      this.builder.update(dt, move);
      this.player.update(dt, this.builder.active ? { x: 0, z: 0, run: false } : move, this.cam.yaw);
      this.household.update();
      if (!this.spots.flying) this.animals.update(dt);
      this.rooms.update();
      this.neighbours.update(dt);
      this.garden.update(dt);
      this.decor.update();
      this.fishing.update(dt);
      this.cinema.update(dt);
      this.spots.update(dt);
      this.photos.update(dt);
      this.dates.update(dt);
      if (!this.spots.flying) this.visitPlaces();
      this.trail.update(dt);
      this.hints.update(dt);
    } else if (this.hud.wardrobe) this.player.person.animate(dt);
    this.world.update(dt, { hour: this.clock.hour, playerPos: this.player.position });
    this.decor.clearAround(this.hud.wardrobe ? this.player.position : null);
    const friend = this.hud.friend;
    if (friend) {
      // Enquanto lhe escolhes o nome, o bicho olha para ti.
      friend.position.y = this.world.heightAt(friend.position.x, friend.position.z);
      friend.yaw = friend.body.group.rotation.y = this.cam.meet(friend, this.player.position, this.world);
      friend.body.update(dt);
      this.animals.effects.update(dt);
    } else this.cam.part();
    if (!friend && this.hud.wardrobe) this.cam.portrait(dt, this.player, this.hud.wardrobe.closeUp, this.world);
    else if (!friend) this.cam.update(dt, this.builder.active ? this.builder.focus : this.player.position, this.world);
    this.build.update(dt);
    this.homeCinema.update(dt);
    this.homeCinema.aim(this.camera);
    this.sound.update(dt);
    this.visits.update(dt);
    this.actions = this.paused || this.builder.active ? [] : findActions(this);
    this.hud.update(dt);
    this.sinceSave += dt;
    this.warmWorld();
    if (this.sinceSave > SAVE_EVERY) this.persist();
  }

  /** A ilha ganha cor à medida que os cinco primeiros pedaços do fio voltam, e já não a perde. */
  warmWorld() {
    if (this.visit) return this.world.setWarmth(1);
    const first = this.quests.wool().slice(0, 5);
    this.world.setWarmth(0.35 + 0.65 * (first.filter((w) => w.found).length / first.length));
  }

  /** Aonde se vai agora: o que se pediu no quadro ou o passo da história. Na outra ilha, é o cais. */
  get goal() {
    const goal = this.guide ?? this.quests.now()?.target ?? null;
    return this.world.wayTo(goal, this.player.position);
  }

  visitPlaces() {
    const { x, z } = this.player.position;
    const inside = Object.values(this.world.places).find((p) => Math.hypot(p.x - x, p.z - z) < p.r + 1);
    if (inside?.id === this.here) return;
    this.here = inside?.id ?? null;
    if (inside) this.events.emit('lugar', { id: inside.id });
  }

  doAction(index) {
    this.actions[index]?.run();
  }

  addCoins(n) {
    this.save.coins += n;
    this.events.emit('moedas', { n });
  }

  notify(text) {
    this.events.emit('aviso', { text });
  }

  /** Vai à ilha com este código. */
  goVisit(code) {
    this.persist(true);
    this.visits.close();
    travel({ visita: code });
  }

  goHome(message = '') {
    this.visits.leave();
    this.persist(true);
    travel({ visita: null, aviso: message || null });
  }

  /** Troca o jogo todo por outra gravação e volta a abrir a página. */
  async replaceSave(save) {
    this.persist = () => {}; // ao sair, a gravação antiga não pode passar por cima
    save.lastSeen = Date.now();
    writeSave(save);
    await this.cloud?.store(save, true);
    location.reload();
  }

  /** Apaga tudo e começa do princípio. Só ficam os gráficos escolhidos, que são do aparelho. */
  async eraseAll() {
    this.visits.close();
    this.photos.forget();
    await this.replaceSave({ ...newSave(), quality: this.save.quality, fresh: true });
  }

  persist(leaving = false) {
    this.sinceSave = 0;
    const { x, z } = this.spots.ground ?? this.player.position;
    this.save.player = { x, z };
    // Numa visita só se guarda o que se traz: a tua ilha fica como a deixaste.
    const mine = this.visit ? bringHome(this.own, this.save) : this.save;
    mine.lastSeen = Date.now();
    writeSave(mine);
    this.cloud?.store(mine, leaving);
  }

  setQuality(quality) {
    this.quality = quality;
    this.pace = createPace();
    this.save.quality = quality;
    setDetail(DETAIL[quality] ?? 1);
    this.resize();
    this.events.emit('qualidade', { quality });
  }

  resize() {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.quality === 'alta' ? 2 : 1.25) * this.pace.scale);
    this.renderer.setSize(innerWidth, innerHeight);
    this.cam.setAspect(innerWidth / innerHeight);
  }
}
