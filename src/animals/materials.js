import * as THREE from 'three';

/** Pelo macio: cor por vértice, um brilho aveludado na borda e um grão muito leve. */
export function furMaterial({ fuzz = 0.35 } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFuzz = { value: fuzz };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vBind;
uniform float uFuzz;
float grain(vec3 p){ return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.55); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= 0.97 + 0.06 * grain(vBind * vec3(420.0, 160.0, 420.0));`)
      .replace('#include <opaque_fragment>', `
float edge = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6);
outgoingLight += diffuseColor.rgb * edge * uFuzz * (0.35 + reflectedLight.directDiffuse + reflectedLight.indirectDiffuse);
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'bichinhos-pelo';
  return material;
}

/**
 * Olho pintado sobre a própria cabeça. As pálpebras têm a cor do pelo, por isso
 * o bicho pisca, sorri com os olhos, franze e adormece sem geometria extra.
 */
export function eyeMaterial({ iris, irisDeep, pupil = '#17131c', slit = 0 }) {
  const uniforms = {
    uIris: { value: new THREE.Color(iris) },
    uDeep: { value: new THREE.Color(irisDeep) },
    uPupilColor: { value: new THREE.Color(pupil) },
    uSlit: { value: slit },
    uPupil: { value: 0.7 },
    uGaze: { value: new THREE.Vector2() },
    uTop: { value: 0 },
    uBottom: { value: 0 },
    uMeet: { value: -0.3 },
    uCurve: { value: -0.3 },
    uTilt: { value: 0 },
    uShine: { value: 1 },
  };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 disc;\nattribute float side;\nvarying vec2 vDisc;\nvarying float vSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDisc = disc;\nvSide = side;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vDisc;
varying float vSide;
uniform vec3 uIris, uDeep, uPupilColor;
uniform float uSlit, uPupil, uTop, uBottom, uMeet, uCurve, uTilt, uShine;
uniform vec2 uGaze;
float eyeGlow;
float blob(vec2 p, vec2 c, vec2 r){ float d = length((p - c) / r); return 1.0 - smoothstep(1.0 - fwidth(d) * 1.5, 1.0, d); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 p = vDisc;
  float r = length(p);
  if (r > 1.0) discard;
  float aa = fwidth(p.y) * 1.2;
  float dome = sqrt(max(0.0, 1.0 - p.x * p.x));
  float outward = p.x * vSide;
  float meet = uMeet + uCurve * (0.45 - p.x * p.x);
  float top = mix(dome + 0.04, meet, uTop) - uTilt * outward * (1.0 - uTop) - abs(uTilt) * 0.22;
  float bottom = mix(-dome - 0.04, meet, uBottom);
  float open = smoothstep(-aa, aa, top - p.y) * smoothstep(-aa, aa, p.y - bottom);
  vec3 fur = diffuseColor.rgb;

  vec2 g = p - uGaze * 0.2;
  float ir = length(g * vec2(1.0, 0.94));
  vec3 eye = mix(uIris, uDeep, smoothstep(-0.55, 0.85, g.y));
  eye = mix(eye, uIris * 1.25, (1.0 - smoothstep(0.0, 0.55, length(g - vec2(0.0, -0.62)))) * 0.6);
  float wide = mix(1.0, mix(0.32, 1.0, smoothstep(0.35, 0.95, uPupil)), uSlit);
  float pd = length(g / vec2(uPupil * wide, uPupil));
  eye = mix(uPupilColor, eye, smoothstep(0.9, 1.06, pd));
  eye = mix(eye, uPupilColor, smoothstep(0.84, 0.95, max(ir * 0.96, r)));
  eye *= mix(0.72, 1.0, smoothstep(0.0, 0.45, top - p.y));
  float shine = blob(p, vec2(0.3, 0.38) + uGaze * 0.06, vec2(0.25, 0.27)) + 0.75 * blob(p, vec2(-0.32, -0.36) + uGaze * 0.06, vec2(0.12, 0.12));
  shine = min(shine, 1.0) * uShine;

  float shut = max(uTop, uBottom);
  float lineTop = 1.0 - smoothstep(0.07, 0.07 + aa * 2.0, abs(p.y - top));
  float lineShut = 1.0 - smoothstep(0.075, 0.075 + aa * 2.0, abs(p.y - meet));
  float line = max(lineTop * step(r, 0.985), lineShut * smoothstep(1.7, 1.9, uTop + uBottom)) * (1.0 - smoothstep(0.86, 0.96, abs(p.x)) * step(0.4, shut));
  diffuseColor.rgb = mix(fur, eye, open);
  diffuseColor.rgb = mix(diffuseColor.rgb, uPupilColor, line * mix(step(0.5, open + lineTop), 1.0, step(0.4, shut)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), shine * open);
  eyeGlow = open;
  diffuseColor.a = shine * open;
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, eyeGlow);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(0.75) * diffuseColor.a + diffuseColor.rgb * 0.12 * eyeGlow;
diffuseColor.a = 1.0;`);
  };
  material.customProgramCacheKey = () => 'bichinhos-olho';
  material.polygonOffset = true;
  material.polygonOffsetFactor = -1;
  material.userData.uniforms = uniforms;
  return material;
}

/** Boca pintada no focinho: linha que sorri ou cai, e que abre com língua. */
export function mouthMaterial({ line = '#4a2b33', inside = '#7a2b3c', tongue = '#f08fa0', cat = 1 }) {
  const uniforms = {
    uLine: { value: new THREE.Color(line) },
    uInside: { value: new THREE.Color(inside) },
    uTongue: { value: new THREE.Color(tongue) },
    uCat: { value: cat },
    uSmile: { value: 0.4 },
    uOpen: { value: 0 },
    uLick: { value: 0 },
  };
  const material = new THREE.MeshStandardMaterial({ roughness: 0.75, transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 disc;\nvarying vec2 vDisc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDisc = disc;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vDisc;
uniform vec3 uLine, uInside, uTongue;
uniform float uCat, uSmile, uOpen, uLick;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 p = vDisc;
  float aa = fwidth(p.y) * 1.3;
  float ax = abs(p.x);
  float w = 0.62;
  float t = ax / w;
  float bow = mix(t * t * 0.42 * uSmile, -0.2 * sin(min(t, 1.0) * 3.14159) + t * t * 0.3 * uSmile, uCat);
  float upper = 0.3 + bow;
  float lower = upper - uOpen * 0.95 * sqrt(max(0.0, 1.0 - pow(ax / (w * 0.72), 2.0)));
  float inW = 1.0 - smoothstep(w - 0.05, w, ax);
  float line = (1.0 - smoothstep(0.06, 0.06 + aa, abs(p.y - upper))) * inW;
  float stem = (1.0 - smoothstep(0.05, 0.05 + aa, ax)) * step(upper, p.y) * step(p.y, 0.85) * uCat;
  float hole = smoothstep(-aa, aa, upper - p.y) * smoothstep(-aa, aa, p.y - lower) * step(0.02, uOpen);
  float rim = (1.0 - smoothstep(0.05, 0.05 + aa, abs(p.y - lower))) * step(ax, w * 0.72) * step(0.02, uOpen);
  float tg = 1.0 - smoothstep(0.9, 1.0, length((p - vec2(0.0, lower + 0.05)) / vec2(0.3, 0.3 * uOpen + 0.01)));
  float lick = (1.0 - smoothstep(0.92, 1.0, length((p - vec2(0.0, 0.12)) / vec2(0.2, 0.34)))) * step(p.y, upper) * uLick;
  vec3 col = mix(uInside, uTongue, tg * hole);
  col = mix(col, uTongue, lick);
  col = mix(col, uLine, max(max(line, stem), rim));
  diffuseColor = vec4(col, max(max(max(line, stem), max(hole, rim)), lick));
  if (diffuseColor.a < 0.02) discard;
}`);
  };
  material.customProgramCacheKey = () => 'bichinhos-boca';
  material.polygonOffset = true;
  material.polygonOffsetFactor = -2;
  material.userData.uniforms = uniforms;
  return material;
}
