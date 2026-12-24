import * as THREE from 'three';

/** Valores partilhados por tudo o que abana com o vento. */
export const wind = { uTime: { value: 0 }, uWind: { value: 1 }, uDay: { value: 1 } };

/** 1 é a ilha com todas as cores; mais baixo, cores mais deslavadas. */
export const vivid = { uVivid: { value: 1 } };

/** Quanto se nota do outono nas folhas e da neve no chão. Dentro de casa ficam a zero. */
export const season = { uAutumn: { value: 0 }, uSnow: { value: 0 } };

/** Cabeça de quem joga: o que ficar entre ela e a câmara abre-se. */
export const sight = { uHead: { value: new THREE.Vector3(0, -999, 0) } };

/** Abre um túnel entre a câmara e a cabeça: tudo aberto até `inner` metros do eixo, tudo fechado a partir de `outer`. */
const part = (inner, outer, until) => `
  vec3 head = (viewMatrix * vec4(uHead, 1.0)).xyz;
  float reach = dot(head, head);
  if (reach < 400.0) {
    float t = clamp(dot(-vViewPosition, head) / reach, 0.0, ${until.toFixed(2)});
    float off = length(-vViewPosition - head * t);
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (smoothstep(${inner.toFixed(2)}, ${outer.toFixed(2)}, off) < grain) discard;
  }`;

export function fadeWithIsland(shader) {
  Object.assign(shader.uniforms, vivid, season);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uVivid, uAutumn, uSnow;')
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      float upward = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.98), smoothstep(0.25, 0.75, upward) * uSnow);`,
    )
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

/** Material simples, com a cor guardada nos vértices. Com `snowy` a falso, a neve não o cobre. */
export function solidMaterial({ snowy = true } = {}) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    fadeWithIsland(shader);
    Object.assign(shader.uniforms, sight);
    // Mais estreito do que nas folhas e sem chegar ao pé da pessoa, para o soalho ficar inteiro.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uHead;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${part(0.35, 0.85, 0.8)}`);
    if (!snowy) shader.uniforms.uSnow = { value: 0 };
  };
  material.customProgramCacheKey = () => 'solido';
  return material;
}

/** `sway` diz quantos metros a planta abana por cada metro de altura; com `greenStems` a cor da flor não tinge o caule. */
export function plantMaterial({ sway, map = null, seasonal = false, greenStems = false }) {
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    map,
    alphaTest: map ? 0.4 : 0,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wind, sight);
    makeSoft(shader);
    fadeWithIsland(shader);
    if (seasonal) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `#include <alphatest_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(2.3, 0.85, 0.22) * diffuseColor.g, uAutumn * 0.85);`,
      );
    }
    // Luz que atravessa as folhas: sem ela o lado da sombra fica cinzento.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDay;\nuniform vec3 uHead;')
      // As flores são baixas e não tapam nada.
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${greenStems ? '' : part(0.75, 1.7, 0.93)}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uDay * 0.24;');
    if (greenStems) shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (color.g > color.r * 1.25) vColor.rgb = color.rgb;');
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
  material.customProgramCacheKey = () => `planta-${sway}-${seasonal}-${greenStems}`;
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
