import * as THREE from 'three';

/** Valores partilhados por tudo o que abana com o vento. */
export const wind = { uTime: { value: 0 }, uWind: { value: 1 }, uDay: { value: 1 } };

/** 1 é a ilha com todas as cores; mais baixo, cores mais deslavadas. */
export const vivid = { uVivid: { value: 1 } };

export function fadeWithIsland(shader) {
  Object.assign(shader.uniforms, vivid);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uVivid;')
    .replace('#include <opaque_fragment>', 'outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.3, 0.55, 0.15))), outgoingLight, uVivid);\n#include <opaque_fragment>');
}

// As folhas têm duas faces mas uma só normal, que aponta para fora da copa: assim a copa parece um volume.
const SOFT_NORMAL = `
  float faceDirection = 1.0;
  vec3 normal = normalize(vNormal);
  vec3 nonPerturbedNormal = normal;`;

export function makeSoft(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', SOFT_NORMAL);
}

/** Material simples, com a cor guardada nos vértices. */
export function solidMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = fadeWithIsland;
  return material;
}

/** `sway` diz quantos metros a planta abana por cada metro de altura. */
export function plantMaterial({ sway, map = null }) {
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    map,
    alphaTest: map ? 0.4 : 0,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wind);
    makeSoft(shader);
    fadeWithIsland(shader);
    // Luz que atravessa as folhas: sem ela o lado da sombra fica cinzento.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDay;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uDay * 0.24;');
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime, uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 root = instanceMatrix[3].xyz;
        #else
          vec3 root = vec3(0.0);
        #endif
        float gust = sin(uTime * 1.3 + root.x * 0.13 + root.z * 0.17) + 0.5 * sin(uTime * 3.1 + root.x + position.y * 2.0);
        float flutter = sin(uTime * 5.0 + position.x * 7.0 + position.z * 9.0) * 0.25;
        float bend = max(position.y, 0.0) * ${sway.toFixed(3)} * uWind;
        transformed.x += (gust + flutter) * bend;
        transformed.z += (gust * 0.5 - flutter) * bend;`,
      );
  };
  material.customProgramCacheKey = () => `planta-${sway}`;
  return material;
}

/** Tufo de folhas desenhado por cálculo: branco com sombras leves e recorte no canal alfa. */
export function leafTexture(rng, { size = 128, leaves = 46, length = 0.17, width = 0.075 } = {}) {
  const data = new Uint8Array(size * size * 4).fill(255);
  for (let i = 3; i < data.length; i += 4) data[i] = 0;
  for (let n = 0; n < leaves; n++) {
    const angle = rng() * Math.PI * 2;
    const reach = Math.sqrt(rng()) * (0.48 - length);
    const cx = 0.5 + Math.cos(angle) * reach;
    const cy = 0.5 + Math.sin(angle) * reach;
    const turn = angle + (rng() - 0.5) * 1.6;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const shade = 190 + rng() * 65;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x / size - cx;
        const dy = y / size - cy;
        const along = (dx * cos + dy * sin) / length;
        const across = (dy * cos - dx * sin) / width;
        if (Math.abs(along) >= 1 || Math.abs(across) > 1 - along * along) continue;
        const i = (y * size + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = shade * (Math.abs(across) < 0.12 ? 0.9 : 1);
        data[i + 3] = 255;
      }
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
