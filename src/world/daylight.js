import * as THREE from 'three';

// Hora do dia de 0 a 1: 0 é meia-noite, 0.25 nasce o sol, 0.5 é meio-dia, 0.75 põe-se o sol.
const KEYS = [
  { t: 0.0, top: '#0d1a44', horizon: '#2b3f78', sun: '#8fb0ff', sunPower: 0.75, ground: '#26304f', ambient: 1.19, night: 1 },
  { t: 0.2, top: '#1c2a62', horizon: '#6a5a92', sun: '#8fa6ff', sunPower: 0.6, ground: '#2f3556', ambient: 1.19, night: 0.9 },
  { t: 0.27, top: '#5b86c9', horizon: '#ffc1a1', sun: '#ffb27a', sunPower: 1.9, ground: '#7d6a62', ambient: 1.50, night: 0.15 },
  { t: 0.36, top: '#4a9be6', horizon: '#cfe9f5', sun: '#fff0cf', sunPower: 2.9, ground: '#8f9a63', ambient: 1.81, night: 0 },
  { t: 0.62, top: '#3f93e3', horizon: '#d3ecf4', sun: '#fff2d6', sunPower: 3.0, ground: '#949c63', ambient: 1.81, night: 0 },
  { t: 0.71, top: '#5a86c8', horizon: '#ffd59a', sun: '#ffc077', sunPower: 2.6, ground: '#a08a62', ambient: 1.68, night: 0 },
  { t: 0.77, top: '#4a4f96', horizon: '#ff9a7c', sun: '#ff8d5e', sunPower: 2.0, ground: '#8d6a74', ambient: 1.72, night: 0.35 },
  { t: 0.84, top: '#18265c', horizon: '#54508c', sun: '#8fa6ff', sunPower: 0.6, ground: '#2c3355', ambient: 1.19, night: 0.95 },
  { t: 1.0, top: '#0d1a44', horizon: '#2b3f78', sun: '#8fb0ff', sunPower: 0.75, ground: '#26304f', ambient: 1.19, night: 1 },
].map((key) => ({
  ...key,
  top: new THREE.Color(key.top),
  horizon: new THREE.Color(key.horizon),
  sun: new THREE.Color(key.sun),
  ground: new THREE.Color(key.ground),
}));

/** Preenche `out` com as cores e forças da luz a uma dada hora. */
export function sampleDaylight(time, out) {
  const t = ((time % 1) + 1) % 1;
  const next = Math.max(1, KEYS.findIndex((key) => key.t > t));
  const a = KEYS[next - 1];
  const b = KEYS[next];
  const k = (t - a.t) / (b.t - a.t);
  for (const name of ['top', 'horizon', 'sun', 'ground']) out[name].lerpColors(a[name], b[name], k);
  for (const name of ['sunPower', 'ambient', 'night']) out[name] = a[name] + (b[name] - a[name]) * k;

  const angle = (t - 0.25) * Math.PI * 2;
  out.sunDirection.set(Math.cos(angle), Math.sin(angle), 0.45).normalize();
  // De noite quem ilumina é a lua, do lado contrário ao sol.
  out.moonDirection.set(-Math.cos(angle), -Math.sin(angle), 0.45).normalize();
  const isDay = out.sunDirection.y > -0.06;
  out.lightDirection.copy(isDay ? out.sunDirection : out.moonDirection);
  out.lightDirection.y = Math.max(out.lightDirection.y, 0.22);
  out.lightDirection.normalize();
  // A luz apaga-se por um instante quando o sol passa o testemunho à lua.
  out.sunPower *= THREE.MathUtils.smoothstep(Math.abs(out.sunDirection.y + 0.06), 0, 0.09);
  return out;
}

export const createDaylight = () => ({
  top: new THREE.Color(),
  horizon: new THREE.Color(),
  sun: new THREE.Color(),
  ground: new THREE.Color(),
  sunPower: 0,
  ambient: 0.00,
  night: 0,
  sunDirection: new THREE.Vector3(),
  moonDirection: new THREE.Vector3(),
  lightDirection: new THREE.Vector3(),
});
