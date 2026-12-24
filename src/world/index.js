import * as THREE from 'three';
import { FRESH_LEVEL, PLACES } from './layout.js';
import { createRng } from './noise.js';
import { createTerrain } from './terrain.js';
import { createDaylight, sampleDaylight } from './daylight.js';
import { createSky } from './sky.js';
import { createWater } from './water.js';
import { createGrass } from './grass.js';
import { createFlora } from './flora.js';
import { createBuildings } from './buildings.js';
import { createCascade } from './cascade.js';
import { createPickups } from './pickups.js';
import { createAmbience } from './ambience.js';
import { createPhysics } from './physics.js';
import { wind } from './materials.js';

const SHADOW_REACH = 34;
const SHADOW_SIZE = 2048;

const SEED = 2412;
const WHITE = new THREE.Color('#ffffff');

/** A Ilha do Novelo. Ver docs/CONTRATO.md. */
export function createWorld({ scene, quality }) {
  const rng = createRng(SEED);
  const colliders = [];
  const decks = [];
  const terrain = createTerrain(SEED);
  const light = createDaylight();
  const group = new THREE.Group();
  group.name = 'mundo';

  const sky = createSky(light);
  const water = createWater(terrain, light);
  const buildings = createBuildings(terrain, rng, colliders, decks);
  const flora = createFlora(terrain, rng, colliders);
  const pickups = createPickups(terrain, flora, rng);
  const grass = createGrass(terrain, rng, quality === 'baixa' ? 14000 : 42000);
  const cascade = createCascade(terrain, rng, colliders);
  const ambience = createAmbience(rng, buildings.smoke);
  group.add(
    sky.mesh, terrain.createMesh(), ...water.meshes, buildings.group, flora.group,
    pickups.group, grass.mesh, cascade.group, ambience.group,
  );

  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  Object.assign(sun.shadow.camera, { left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 1, far: 160 });
  sun.shadow.normalBias = 0.06;
  sun.shadow.bias = -0.0006;
  const ambient = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
  group.add(sun, sun.target, ambient);

  scene.fog = new THREE.Fog('#ffffff', 60, 340);

  const physics = createPhysics(terrain, colliders, decks);
  const spot = (id, name, x, z, r, yaw = 0) => ({ id, name, x, z, r, y: physics.heightAt(x, z), yaw });
  const from = (id, name, place, r = place.r, yaw = 0) => spot(id, name, place.x, place.z, r, yaw);
  const { casa } = PLACES;
  // Os sítios pequenos vêm antes dos grandes que os contêm: o jogo fica com o primeiro que servir.
  const places = Object.fromEntries(
    [
      spot('caixa', 'Cesto dos novelos', casa.x + 2.4, casa.z + 4.4, 1.4),
      spot('taca', 'Taça', casa.x - 1.5, casa.z + 4.8, 1.2),
      spot('cama', 'Cama do gatinho', casa.x - 2.7, casa.z + 4.4, 1.2),
      spot('banca', 'Banca', PLACES.praca.x + 3.2, PLACES.praca.z + 2.1, 2, 1.24),
      from('casa', 'Casa', casa, 8),
      from('praca', 'Praça do Novelo', PLACES.praca),
      from('horta', 'Horta', PLACES.horta),
      from('lago', 'Lagoa dos Nenúfares', PLACES.lagoa, 18),
      from('bosque', 'Pinhal dos Cogumelos', PLACES.clareira),
      from('praia', 'Praia', PLACES.praia),
      spot('cais', 'Cais', buildings.cais.x, buildings.cais.z, 2.5),
      from('cascata', 'Cascata', PLACES.cascata, 9),
      from('moinho', 'Moinho da Alfazema', PLACES.moinho, 9),
      spot('cerejeiras', 'Cerejal', 57, 14, 16),
      spot('outono', 'Bosque do Outono', -62, 22, 16),
      from('vizinho1', 'Casa-cogumelo', PLACES.vizinho1, 5, 1.9),
      from('vizinho2', 'Casa-bule', PLACES.vizinho2, 5, -2.6),
      from('vizinho3', 'Farol', PLACES.farol, 3, -2.2),
      from('toco', 'Casa-toco', PLACES.toco, 5, 0.5),
    ].map((place) => [place.id, place]),
  );

  const habitats = [
    { species: 'coelho', x: 17, z: -22, r: 6 },
    { species: 'pato', x: -30, z: 32, r: 6 },
    { species: 'ourico', x: -60, z: 17, r: 6 },
    { species: 'cachorro', x: 20, z: 68, r: 7 },
  ];

  let elapsed = 0;
  const anchor = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();

  function update(dt, { hour = 10, playerPos = places.casa } = {}) {
    elapsed += dt;
    sampleDaylight(hour / 24, light);
    wind.uTime.value = elapsed;
    wind.uDay.value = 1 - light.night * 0.85;
    sky.uniforms.uTime.value = elapsed;
    sky.uniforms.uNight.value = light.night;
    sky.mesh.position.set(playerPos.x, 0, playerPos.z);
    water.uniforms.uTime.value = elapsed;
    water.uniforms.uBrightness.value = 1 - light.night * 0.72;
    water.uniforms.uFogNear.value = scene.fog.near;
    water.uniforms.uFogFar.value = scene.fog.far;

    scene.fog.color.copy(light.horizon);
    sun.color.copy(light.sun);
    sun.intensity = light.sunPower;
    ambient.color.copy(light.top).lerp(light.horizon, 0.78).lerp(WHITE, 0.15 + light.night * 0.25);
    ambient.groundColor.copy(light.ground);
    ambient.intensity = light.ambient;

    // A sombra acompanha quem joga em passos de um texel, para as bordas não tremerem.
    const texel = (SHADOW_REACH * 2) / SHADOW_SIZE;
    right.set(0, 1, 0).cross(light.lightDirection).normalize();
    up.copy(light.lightDirection).cross(right);
    const a = playerPos.x * right.x + playerPos.z * right.z;
    const b = playerPos.x * up.x + playerPos.y * up.y + playerPos.z * up.z;
    anchor.set(playerPos.x, playerPos.y ?? 0, playerPos.z);
    anchor.addScaledVector(right, Math.round(a / texel) * texel - a).addScaledVector(up, Math.round(b / texel) * texel - b);
    sun.target.position.copy(anchor);
    sun.position.copy(anchor).addScaledVector(light.lightDirection, 80);

    grass.update(playerPos);
    cascade.update(elapsed, light);
    buildings.update(dt, elapsed, light.night, playerPos);
    ambience.update(dt, elapsed, light.night, playerPos);
    pickups.update(dt);
  }
  update(0);

  return {
    group,
    ...physics,
    waterLevel: 0,
    freshLevel: FRESH_LEVEL,
    surfaceAt: terrain.surfaceAt,
    biomeAt: terrain.biomeAt,
    spawn: { x: casa.x, z: casa.z + 8, y: physics.heightAt(casa.x, casa.z + 8), yaw: 0 },
    places,
    habitats,
    pickups: pickups.list,
    take: pickups.take,
    light,
    update,
  };
}
