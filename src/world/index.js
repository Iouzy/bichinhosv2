import * as THREE from 'three';
import { FRESH_LEVEL, HOME, PLACES } from './layout.js';
import { createRng } from './noise.js';
import { createTerrain } from './terrain.js';
import { BOX, createHomeland, createHomeRelief, joinTerrains, mooredBoat } from './homeland.js';
import { createDaylight, sampleDaylight } from './daylight.js';
import { createSky } from './sky.js';
import { createWater } from './water.js';
import { createGrass } from './grass.js';
import { createFlora } from './flora.js';
import { createBuildings } from './buildings.js';
import { createCascade } from './cascade.js';
import { createPickups } from './pickups.js';
import { createAmbience } from './ambience.js';
import { createFauna } from './fauna.js';
import { SEASON_DAYS, SEASONS, seasonAt } from './seasons.js';
import { createRain, starfall, weatherAt } from './weather.js';
import { createDetails, createFestive, createSecrets } from './details.js';
import { createInteriors } from './interiors.js';
import { createShells } from './shells.js';
import { createVintage } from './vintage.js';
import { createBeach } from './beach.js';
import { createParty } from './party.js';
import { createRoses } from './roses.js';
import { createDancefloor } from './dancefloor.js';
import { createFestivals } from './festivals.js';
import { createRainbow } from './rainbow.js';
import { createLanterns } from './lanterns.js';
import { createCave } from './cave.js';
import { createWoodlife } from './woodlife.js';
import { createPhysics } from './physics.js';
import { createBalloon } from './balloon.js';
import { createVillage } from './village.js';
import { createCulling } from './builder.js';
import { season as seasonTint, sight, solidMaterial, vivid, wind } from './materials.js';

const SHADOW_SIZE = 2048;

const SEED = 2412;
const GRAY = new THREE.Color('#93a5b5');
const INDOORS = new THREE.Color('#2c2335');
const WHITE = new THREE.Color('#ffffff');

/** A Ilha do Novelo. Ver docs/CONTRATO.md. */
export function createWorld({ scene, camera, quality, events, clock }) {
  const rng = createRng(SEED);
  const colliders = [];
  const decks = [];
  const common = createTerrain(SEED);
  const terrain = joinTerrains(common, createHomeRelief(SEED + 20));
  const light = createDaylight();
  const group = new THREE.Group();
  group.name = 'mundo';

  const sky = createSky(light);
  const water = createWater(terrain, light);
  const buildings = createBuildings(terrain, rng, colliders, decks);
  const interiors = createInteriors(terrain, colliders);
  const shells = createShells(interiors.rooms, colliders, buildings.lamps);
  buildings.smoke.push(shells.spout);
  const details = createDetails(terrain, rng, colliders, buildings.smoke);
  const festive = createFestive(terrain, colliders);
  const party = createParty(terrain, colliders);
  const vintage = createVintage(terrain, colliders, buildings.lamps);
  const dancefloor = createDancefloor(terrain, colliders, decks);
  const cave = createCave(terrain, createRng(SEED + 8), colliders, decks, buildings.lamps);
  const beach = createBeach(terrain, createRng(SEED + 9), colliders, buildings.lamps, buildings.smoke);
  const roses = createRoses(terrain, createRng(SEED + 10), colliders, buildings.lamps);
  const village = createVillage(terrain, colliders, buildings.lamps);
  const lanterns = createLanterns(terrain, createRng(SEED + 11), colliders, buildings.lamps);
  const ground = common.createMesh();
  const homeGround = terrain.mine.createMesh();
  const homeland = createHomeland(terrain, colliders, decks);
  const flora = createFlora(terrain, rng, colliders);
  const pickups = createPickups(terrain, flora, rng);
  const grass = createGrass(terrain, rng);
  const cascade = createCascade(terrain, rng, colliders);
  const ambience = createAmbience(rng, buildings.smoke);
  const island = new THREE.Group();
  const homeIsland = new THREE.Group(); // só se desenha a ilha onde se está
  const shared = new THREE.Group();
  let atHome = null;
  const fauna = createFauna(terrain, rng);
  const rain = createRain(rng);
  group.add(shared, island, homeIsland, interiors.group);
  shared.add(sky.mesh, water.sea, grass.mesh, rain.mesh);
  homeIsland.add(homeGround.group, homeland.group, flora.homeGroup);
  const ferry = mooredBoat(solidMaterial(), { x: buildings.dock.x + 2, z: buildings.dock.z - 0.4, yaw: 0 });
  island.add(
    ferry.boat, details.group, festive.group, party.group, village.group, dancefloor.group, vintage.group, cave.group, beach.group,
    roses.group, lanterns.group, lanterns.heavens,
    fauna.group,
    ground.group, water.fresh, buildings.group, shells.group, flora.group,
    pickups.group, cascade.group, ambience.group,
  );

  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  Object.assign(sun.shadow.camera, { near: 1, far: 160 });
  let shadowReach = 0;
  sun.shadow.normalBias = 0.06;
  sun.shadow.bias = -0.0006;
  const ambient = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
  group.add(sun, sun.target, ambient);

  function setQuality(level) {
    const size = level === 'baixa' ? 1024 : SHADOW_SIZE;
    culling.setReach(level === 'baixa' ? 32 : 75);
    grass.setDensity(level === 'baixa' ? 0.24 : 1);
    details.setReach(level === 'baixa' ? 42 : 85);
    beach.setReach(level === 'baixa' ? 60 : 130);
    roses.setReach(level === 'baixa' ? 45 : 90);
    village.setReach(level === 'baixa' ? 50 : 100);
    vintage.setReach(level === 'baixa' ? 60 : 110);
    pickups.setShadows(level !== 'baixa');
    woodlife.setShadows(level !== 'baixa');
    flora.setDetail(level === 'baixa' ? 0.5 : 1);
    ground.setDetail(level !== 'baixa');
    homeGround.setDetail(true); // plano: não pesa
    shadowReach = level === 'baixa' ? 20 : 34;
    Object.assign(sun.shadow.camera, { left: -shadowReach, right: shadowReach, top: shadowReach, bottom: -shadowReach });
    sun.shadow.camera.updateProjectionMatrix();
    if (sun.shadow.mapSize.x === size) return;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }

  scene.fog = new THREE.Fog('#ffffff', 60, 340);

  // O que assenta no monte por cima da gruta não estorva lá em baixo.
  const { gruta } = interiors.rooms;
  for (const c of colliders) if (!c.inside && Math.hypot(c.x - gruta.x, c.z - gruta.z) < gruta.shape.r + 0.5) c.off = true;

  // As estações trazem obstáculos: precisam do chão, e só depois se faz a grelha final.
  const first = createPhysics(terrain, colliders, decks, interiors);
  const festivals = createFestivals(first.heightAt, first.resolve, colliders, createRng(SEED + 12));
  const rainbow = createRainbow(first.heightAt, first.resolve, colliders);
  const balloon = createBalloon(first.heightAt, colliders);
  const physics = createPhysics(terrain, colliders, decks, interiors);
  const woodlife = createWoodlife(terrain, flora, physics.isWater, createRng(SEED + 6));
  island.add(woodlife.group, festivals.group, rainbow.group, balloon.group);
  const culling = createCulling(island);
  setQuality(quality);
  events?.on('qualidade', (change) => setQuality(change.quality));
  const secrets = createSecrets(physics.heightAt);
  island.add(secrets.mesh);
  const spot = (id, name, x, z, r, yaw = 0) => ({ id, name, x, z, r, y: physics.heightAt(x, z), yaw });
  const from = (id, name, place, r = place.r, yaw = 0) => spot(id, name, place.x, place.z, r, yaw);
  // De uma casa, o sítio é diante da porta.
  const door = (id, name, room = id, r = 5) => spot(id, name, interiors.rooms[room].outside.x, interiors.rooms[room].outside.z, r, interiors.rooms[room].yaw);
  // Os sítios pequenos vêm antes dos grandes que os contêm: o jogo fica com o primeiro que servir.
  const places = Object.fromEntries(
    [
      spot('caixa', 'Caixa de cartão', BOX.x, BOX.z, 1.4),
      spot('banca', 'Banca', PLACES.praca.x + 3.2, PLACES.praca.z + 2.1, 2, 1.24),
      spot('quadro', 'Quadro da ilha', buildings.board.x, buildings.board.z, 2),
      // Quem constrói muda-as de sítio: src/build/index.js.
      spot('horta', 'Horta', HOME.x + 9, HOME.z + 3, 3),
      spot('casa', 'Casa', HOME.x, HOME.z, 8),
      from('coreto', 'Coreto', PLACES.coreto, 4.5),
      from('praca', 'Praça do Novelo', PLACES.praca),
      from('lago', 'Lagoa dos Nenúfares', PLACES.lagoa, 18),
      from('bosque', 'Pinhal dos Cogumelos', PLACES.clareira),
      door('cafe', 'Café da Maré'),
      { ...from('fogueira', 'Fogueira da Praia', PLACES.fogueira, 4), seats: beach.seats },
      from('praia', 'Praia', PLACES.praia),
      spot('cais', 'Cais', buildings.cais.x, buildings.cais.z, 2.5),
      from('roseiral', 'Jardim das Rosas', PLACES.roseiral, 7),
      from('aldeia', 'Roda dos Bichos', PLACES.aldeia, 8.5),
      from('balao', 'Balão da Ilha', PLACES.balao, 4.5),
      from('pista', 'Pista de Dança', PLACES.pista),
      from('lanternas', 'Miradouro das Lanternas', PLACES.lanternas),
      from('gruta', 'Gruta dos Cristais', PLACES.gruta, 2.5, PLACES.gruta.yaw),
      from('cascata', 'Cascata', PLACES.cascata, 9),
      door('moinho', 'Moinho da Alfazema', 'moinho', 6),
      { ...from('baloico', 'Baloiço das Cerejeiras', PLACES.baloico, 4), seats: [{ x: PLACES.baloico.x, z: PLACES.baloico.z, yaw: 0, y: 0.58 }] },
      { ...from('cinema', 'Cinema ao Luar', PLACES.cinema, 8), seats: vintage.state.seats },
      door('loja', 'Baú da Lua'),
      from('aboboras', 'Canteiro das Abóboras', PLACES.aboboras, 4),
      from('barco', 'Barco Encalhado', PLACES.barco, 4),
      // Dentro de água, encostado às pedras.
      { ...from('termas', 'Termas', PLACES.termas, 4), seats: [0.6, 2.2, 3.8, 5.4].map((a) => ({ x: PLACES.termas.x + Math.sin(a) * 1.45, z: PLACES.termas.z + Math.cos(a) * 1.45, yaw: a + Math.PI, y: 0.06 })) },
      from('pedras', 'Pedras das Orelhas', PLACES.pedras, 5),
      from('arvore', 'Casa na Árvore', PLACES.arvore, 4),
      spot('cerejeiras', 'Cerejal', 57, 14, 16),
      spot('outono', 'Bosque do Outono', -62, 22, 16),
      door('vizinho1', 'Casa-cogumelo'),
      door('vizinho2', 'Casa-bule'),
      door('vizinho3', 'Farol', 'farol'),
      door('toco', 'Casa-toco'),
    ].map((place) => [place.id, place]),
  );

  const habitats = [
    { species: 'coelho', x: 17, z: -22, r: 6 },
    { species: 'pato', x: -30, z: 32, r: 6 },
    { species: 'ourico', x: -60, z: 17, r: 6 },
    { species: 'cachorro', x: 20, z: 68, r: 7 },
    { species: 'ovelha', x: 10, z: -46, r: 6 },
    { species: 'lontra', x: 26, z: 14, r: 6 },
    { species: 'coruja', x: -58, z: -42, r: 6 },
    { species: 'raposa', x: -72, z: 32, r: 6 },
    { species: 'tartaruga', x: -4, z: 80, r: 6 },
  ];

  const weather = { rain: 0, snow: 0, rainbow: 0, stars: 0 };
  const season = {};
  // ?estacao=inverno mostra logo essa estação.
  const asked = SEASONS.findIndex((s) => s.id === new URLSearchParams(globalThis.location?.search ?? '').get('estacao'));
  let warmth = 1;
  let warmthGoal = 1;
  let elapsed = 0;
  let cutaway = null; // a casa que se vê aberta por cima
  const anchor = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();

  function update(dt, { hour = 10, playerPos = places.casa } = {}) {
    elapsed += dt;
    warmth += (warmthGoal - warmth) * (1 - Math.exp(-dt * 0.7));
    vivid.uVivid.value = 0.6 + warmth * 0.4;
    sampleDaylight(hour / 24, light);
    const day = clock?.day ?? 1;
    Object.assign(season, asked < 0 ? seasonAt(day, hour) : seasonAt((asked + 4) * SEASON_DAYS + 3, 0));
    Object.assign(weather, weatherAt(day, hour));
    weather.stars = starfall(day, hour) * (1 - weather.rain);
    sky.uniforms.uShower.value = weather.stars;
    // No inverno a chuva cai como neve.
    const wet = weather.rain;
    weather.snow = season.winter > 0.5 ? wet : 0;
    weather.rain = wet - weather.snow;
    // Com chuva o céu fica cinzento, o sol esconde-se e vê-se menos ao longe.
    const gray = GRAY.clone().multiplyScalar(1 - light.night * 0.82);
    light.top.lerp(gray, wet * 0.6);
    light.horizon.lerp(gray, wet * 0.55);
    light.sunPower *= 1 - wet * 0.7;
    wind.uWind.value = 1 + wet * 0.9;
    sky.uniforms.uCloudiness.value = 0.35 + wet * 0.6;
    scene.fog.near = 60 - wet * 35;
    scene.fog.far = 340 - wet * 160;
    wind.uTime.value = elapsed;
    wind.uDay.value = 1 - light.night * 0.85;
    sky.uniforms.uTime.value = elapsed;
    sky.uniforms.uNight.value = light.night;
    sky.mesh.position.set(playerPos.x, 0, playerPos.z);
    water.uniforms.uTime.value = elapsed;
    water.uniforms.uBrightness.value = 1 - light.night * 0.72;
    water.uniforms.uNight.value = light.night;
    water.uniforms.uFogNear.value = scene.fog.near;
    water.uniforms.uFogFar.value = scene.fog.far;

    scene.fog.color.copy(light.horizon);
    sun.color.copy(light.sun);
    sun.intensity = light.sunPower;
    ambient.color.copy(light.top).lerp(light.horizon, 0.78).lerp(WHITE, 0.15 + light.night * 0.25);
    ambient.groundColor.copy(light.ground);
    ambient.intensity = light.ambient;

    // A sombra acompanha quem joga em passos de um texel, para as bordas não tremerem.
    const texel = (shadowReach * 2) / sun.shadow.mapSize.x;
    right.set(0, 1, 0).cross(light.lightDirection).normalize();
    up.copy(light.lightDirection).cross(right);
    const a = playerPos.x * right.x + playerPos.z * right.z;
    const b = playerPos.x * up.x + playerPos.y * up.y + playerPos.z * up.z;
    const room = interiors.roomAt(playerPos.x, playerPos.z);
    const deep = room === 'gruta'; // debaixo da terra não se vê a ilha
    // Ao sair, a casa só volta a fechar-se quando a câmara também já saiu.
    cutaway = room ?? (cutaway && cutaway !== 'gruta' && camera && interiors.covers(cutaway, camera.position) ? cutaway : null);
    const home = terrain.isHome(playerPos.x);
    shared.visible = !deep;
    island.visible = !deep && !home;
    homeIsland.visible = home;
    if (home !== atHome) {
      atHome = home;
      const relief = terrain.reliefAt(playerPos.x);
      water.setGround(relief);
      grass.setGround(relief);
    }
    seasonTint.uSnow.value = deep ? 0 : season.winter;
    seasonTint.uAutumn.value = deep ? 0 : season.autumn;
    scene.background = deep ? INDOORS : null;
    interiors.update(elapsed, cutaway, camera, light, playerPos);
    shells.update(dt, cutaway, playerPos, light.night);
    if (deep) {
      // Debaixo da terra é sempre penumbra azulada.
      light.lightDirection.set(-0.35, 1, 0.5).normalize();
      sun.color.set('#cfe4ff');
      sun.intensity = 1.1;
      ambient.color.set('#c9c2ff');
      ambient.groundColor.set('#4fb8c4');
      ambient.intensity = 1.35;
    }
    anchor.set(playerPos.x, playerPos.y ?? 0, playerPos.z);
    anchor.addScaledVector(right, Math.round(a / texel) * texel - a).addScaledVector(up, Math.round(b / texel) * texel - b);
    sun.target.position.copy(anchor);
    sun.position.copy(anchor).addScaledVector(light.lightDirection, 80);

    grass.update(playerPos);
    homeland.update(elapsed, light.night);
    ferry.rock(elapsed);
    flora.update(anchor, season);
    woodlife.update(dt, elapsed, season, playerPos, light.night, wet);
    festive.update(elapsed, season.winter, light.night);
    party.update(elapsed);
    cascade.update(elapsed, light);
    buildings.update(dt, elapsed, light.night, playerPos, warmth, cutaway);
    ambience.update(dt, elapsed, light.night, playerPos, weather.snow);
    culling.update(playerPos);
    sight.uHead.value.copy(playerPos).y += 1.1;
    dancefloor.update(dt, light.night, playerPos);
    festivals.update(dt, season.id, playerPos);
    village.update(dt, playerPos);
    balloon.update(elapsed, light.night);
    rainbow.update(dt, weather.rainbow, playerPos, 1 - light.night);
    details.update(dt, elapsed, light.night, anchor);
    cave.update(light.night);
    beach.update(elapsed, light.night, wet, playerPos);
    roses.update(dt, light.night, playerPos);
    lanterns.update(dt, elapsed, light.night, wet, playerPos);
    vintage.update(elapsed, light.night, Math.min(1, light.sunPower * 0.4 + 0.25), playerPos);
    secrets.update(elapsed, playerPos);
    fauna.update(dt, elapsed, (1 - light.night) * (1 - wet) * (1 - season.winter), playerPos);
    rain.update(elapsed, weather.rain, light.night, playerPos);
    pickups.update(dt, playerPos);
  }
  update(0);

  const islands = {
    comum: { id: 'comum', x: 0, z: 0, dock: buildings.dock },
    /** `build` é meio lado do quadrado plano, à altura `level`, com cantos em metros inteiros. */
    minha: { id: 'minha', ...HOME, dock: homeland.dock },
  };

  const islandAt = (x) => (terrain.isHome(x) ? islands.minha : islands.comum);

  return {
    party,
    islands,
    /** A ilha onde fica `x`: `comum` ou `minha`. */
    islandAt,
    /** Por onde se vai: o próprio sítio ou, se for na outra ilha, o cais desta. */
    wayTo: (goal, from) => (goal && islandAt(goal.x) !== islandAt(from.x) ? islandAt(from.x).dock : goal),
    /** A caixa do gatinho, enquanto lá está. */
    kittenBox: homeland.box,
    /** Onde se constrói não nasce relva nem flores: recebe os quadrados cobertos, por canto. */
    setCovered(cells) {
      const covered = new Set(cells.map(({ x, z }) => `${x},${z}`));
      terrain.mine.setBare(cells.flatMap(({ x, z }) => [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]]));
      flora.clearFlowers((x, z) => {
        for (let dx = -0.3; dx <= 0.3; dx += 0.3) for (let dz = -0.3; dz <= 0.3; dz += 0.3) if (covered.has(`${Math.floor(x + dx)},${Math.floor(z + dz)}`)) return true;
        return false;
      });
    },
    group,
    ...physics,
    waterLevel: 0,
    freshLevel: FRESH_LEVEL,
    surfaceAt: terrain.surfaceAt,
    biomeAt: terrain.biomeAt,
    spawn: { x: HOME.x, z: HOME.z + 8.5, y: HOME.level, yaw: 0 },
    places,
    /** Salas por id: `spots`, `owner`, `doorway` (a soleira) e `outside` (diante da porta). */
    rooms: interiors.rooms,
    roomAt: interiors.roomAt,
    /** A casa que se está a ver por dentro, sem telhado: a câmara passa-lhe pelas paredes. */
    get cutaway() {
      return cutaway;
    },
    /** A casa-toco começa abandonada (false) e fica arranjada (true). */
    setRoomReady: (id, ready) => (interiors.rooms[id].ready = ready),
    habitats,
    pickups: pickups.list,
    take: pickups.take,
    /** Novelinhos dourados: `findSecret(id)` esconde-o de vez; devolve false se já estava encontrado. */
    secrets: secrets.list,
    findSecret: secrets.find,
    /** `playing` diz se o filme está a passar: só de noite. */
    cinema: vintage.state,
    /** O baloiço: `rotation.x` é o ângulo das cordas. */
    swing: details.swing,
    stones: details.stones,
    /** O que só há numa estação: `eggs`, `castle`, `leaves` e `igloo`. */
    festivals,
    rainbow,
    village,
    balloon,
    dancefloor,
    pumpkin: details.pumpkin,
    /** Roseiras, uma por espécie: `bushes` e `grow(species, 0..5, now)`. */
    roses,
    /** Lanternas de papel: `launch(pos)` solta uma e `setCount(n)` diz quantas já são estrelas. */
    lanterns,
    light,
    weather,
    season,
    /** O que é alto demais para a câmara atravessar, com o topo em `y + h`. */
    colliders: colliders
      .filter((c) => c.h)
      .map((c) => ({ x: c.x, z: c.z, r: c.r, hw: c.hw, hd: c.hd, yaw: c.yaw, room: c.room, y: terrain.groundHeightAt(c.x, c.z), h: c.h })),
    /** 0: novelo desfeito e ilha deslavada. 1: tudo com cor. Muda aos poucos, menos antes do primeiro instante. */
    setWarmth(value) {
      warmthGoal = Math.min(1, Math.max(0, value));
      if (elapsed === 0) warmth = warmthGoal;
    },
    /** Baixa a erva entre dois pontos; sem argumentos, volta a crescer. */
    setTrail: grass.setTrail,
    update,
  };
}
