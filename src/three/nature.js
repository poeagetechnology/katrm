import * as THREE from 'three';
import { clamp01, lerp, patchVertex, seeded } from './kit';
import { surface, texture } from './assets';
import { meanColor, PHOTO_GLSL } from './surroundings';

/** Value noise for the ground shader. */
const NOISE = `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y); }`;

/**
 * The ground near the camera, inside a photographed place (`around`).
 *
 * Its colour is the photograph's own, sharpened by scanned grass, soil and leaf litter, so
 * that far away it turns into the photograph with no edge. `worn` metres around the centre
 * are bare earth and fallen leaves. Colour and normals use the same metre coordinates.
 * `cut` removes a rotated rectangle (site coordinates), so that something can be dug there.
 */
export async function meadowGround({ around, worn = 0, soil = 0.62, height = () => 0, cut, fade = [26, 44], even = 0 } = {}) {
  const [grass, earth, fallen] = await Promise.all([
    surface('leafy_grass', [1, 1]),
    surface('red_laterite_soil_stones', [1, 1]),
    texture('textures/leaves_forest_ground/diff.jpg', { repeat: [1, 1] }),
  ]);
  // The ground's average colour round the middle, for views from above (see `even`).
  const average = new THREE.Color(0, 0, 0);
  const sample = new THREE.Color();
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    average.add(around.colorAt(Math.cos(a) * 14, Math.sin(a) * 14, sample));
  }
  average.multiplyScalar(1 / 48);
  const geometry = new THREE.RingGeometry(0.01, fade[1] + 8, 144, 80);
  geometry.rotateX(-Math.PI / 2);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i);
    const z = at.getZ(i);
    // Flat again before it meets the photograph.
    at.setY(i, height(x, z) * (1 - clamp01((Math.hypot(x, z) - 16) / 8)));
  }
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({ map: grass.map, roughness: 0.96, envMapIntensity: 0.6 });
  const uniforms = {
    ...around.uniforms,
    uSoft: { value: around.soft },
    uEarth: { value: earth.map },
    uFallen: { value: fallen },
    uGrassN: { value: grass.normalMap },
    uEarthN: { value: earth.normalMap },
    uGrassMean: { value: meanColor(grass.map.image) },
    uEarthMean: { value: meanColor(earth.map.image) },
    uFallenMean: { value: meanColor(fallen.image) },
    uWorn: { value: worn },
    uSoil: { value: soil },
    uFade: { value: new THREE.Vector2(...fade) },
    uEven: { value: even },
    uAverage: { value: average },
  };
  const [c, s] = cut ? [Math.cos(cut.angle), Math.sin(cut.angle)].map((v) => v.toFixed(6)) : [1, 0];
  const [x0, x1, z0, z1] = cut ? [cut.x0, cut.x1, cut.z0, cut.z1].map((v) => v.toFixed(3)) : [];
  const hole = cut
    ? `vec2 site = vec2(g.x * ${c} - g.y * ${s}, g.x * ${s} + g.y * ${c});
       if (site.x > ${x0} && site.x < ${x1} && site.y > ${z0} && site.y < ${z1}) discard;`
    : '';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSpot;
        uniform sampler2D uSoft, uEarth, uFallen, uGrassN, uEarthN;
        uniform vec3 uGrassMean, uEarthMean, uFallenMean, uAverage; uniform float uWorn, uSoil, uEven; uniform vec2 uFade;
        ${PHOTO_GLSL}
        ${NOISE}`)
      .replace('#include <map_fragment>', `
        vec2 g = vSpot.xz;
        ${hole}
        float reach = length(g);
        float n = vnoise(g * .21) * .6 + vnoise(g * .83) * .28 + vnoise(g * 3.1) * .12;
        float bare = smoothstep(uSoil, uSoil + .16, n);
        float litter = 0.;
        if (uWorn > 0.) {
          float inside = 1. - smoothstep(uWorn * .45, uWorn, reach + (n - .5) * 3.5);
          bare = max(bare, inside);
          litter = inside * smoothstep(.42, .74, vnoise(g * 1.7 + 4.)) * .8 * smoothstep(.15, 1., reach);
        }
        vec3 blade = texture2D(map, g * .55).rgb;
        vec3 dirt = texture2D(uEarth, g * .42).rgb;
        // Close up, a second finer layer keeps the soil grainy.
        dirt *= mix(1., dot(texture2D(uEarth, g * 2.3).rgb, vec3(.3, .6, .1)) / max(dot(uEarthMean, vec3(.3, .6, .1)), .01), 1. - smoothstep(1., 5., reach));
        vec3 dead = texture2D(uFallen, g * .5).rgb * vec3(.82, .72, .6);
        vec3 scan = mix(mix(blade, dirt, bare), dead, litter);
        vec3 mean = mix(mix(uGrassMean, uEarthMean, bare), uFallenMean, litter);
        vec3 seen = texture2D(uSoft, photoUv(normalize(vec3(g.x, -uHeight, g.y)))).rgb;
        // A photograph's ground smears into rays when seen from above its camera, so a scene
        // that looks down takes the average colour instead, broken up into soft patches.
        if (uEven > 0.) seen = mix(seen, uAverage * (.74 + .34 * vnoise(g * .11) + .18 * vnoise(g * .47)), uEven);
        // Fine detail from the scan, colour from the photograph.
        float detail = dot(scan, vec3(.3, .6, .1)) / max(dot(mean, vec3(.3, .6, .1)), .01);
        vec3 ground = seen * mix(1., detail, .8) * 1.08;
        ground = mix(ground, scan * vec3(1.05, .96, .9), max(bare * .55, litter * .7));
        diffuseColor.rgb = ground;`)
      .replace('#include <normal_fragment_maps>', `
        vec3 bump = mix(texture2D(uGrassN, g * .55).xyz, texture2D(uEarthN, g * .42).xyz, bare) * 2. - 1.;
        // On flat ground the texture's u runs along x and its v along z.
        vec3 tilted = normalize(vec3(bump.x, bump.z * 1.4, bump.y));
        normal = normalize(mix(normal, (viewMatrix * vec4(tilted, 0.)).xyz, .75 * (1. - smoothstep(8., 22., reach))));`)
      .replace('#include <dithering_fragment>', `
        vec3 behind = texture2D(uPhoto, photoUv(normalize(vSpot - vec3(0., uHeight, 0.)))).rgb;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(behind, 1.)).rgb, smoothstep(uFade.x, uFade.y, reach));
        #include <dithering_fragment>`);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** One clump of curved blades, darker at the roots. */
function clumpGeometry(seed, blades) {
  const random = seeded(seed);
  const position = [];
  const color = [];
  const normal = [];
  const index = [];
  for (let b = 0; b < blades; b += 1) {
    const angle = random() * Math.PI * 2;
    const out = random() * 0.14;
    const x = Math.cos(angle) * out;
    const z = Math.sin(angle) * out;
    const h = 0.12 + random() * 0.2;
    const lean = 0.05 + random() * 0.16;
    const face = random() * Math.PI;
    const wx = Math.cos(face) * 0.013;
    const wz = Math.sin(face) * 0.013;
    const first = position.length / 3;
    for (let s = 0; s <= 3; s += 1) {
      const t = s / 3;
      const px = x + Math.cos(angle) * lean * t * t;
      const pz = z + Math.sin(angle) * lean * t * t;
      const w = 1 - t * 0.92;
      position.push(px - wx * w, h * t, pz - wz * w, px + wx * w, h * t, pz + wz * w);
      const shade = 0.45 + t * 0.75;
      color.push(shade, shade, shade * 0.9, shade, shade, shade * 0.9);
      normal.push(Math.cos(angle) * 0.35, 0.94, Math.sin(angle) * 0.35, Math.cos(angle) * 0.35, 0.94, Math.sin(angle) * 0.35);
    }
    for (let s = 0; s < 3; s += 1) {
      const a = first + s * 2;
      index.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Grass that sways. `place(random)` returns { x, y, z, size } for each clump. */
export function grass({ count, blades = 14, seed = 8, place, uniforms }) {
  const random = seeded(seed);
  const head = 'uniform float uTime; uniform float uWind;';
  const body = `
    #ifdef USE_INSTANCING
      float wave = sin(uTime * 1.7 + instanceMatrix[3].x * .55 + instanceMatrix[3].z * .4) + .45 * sin(uTime * 3.1 + instanceMatrix[3].z);
      transformed.x += wave * .09 * uWind * position.y * position.y * 3.;
    #endif`;
  const material = patchVertex(
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.8 }),
    uniforms, head, body,
    (shader) => {
      // Both faces of a blade are lit from above.
      shader.fragmentShader = shader.fragmentShader.replace('normal *= faceDirection;', '');
    },
  );
  const mesh = new THREE.InstancedMesh(clumpGeometry(seed, blades), material, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const spot = place(random);
    dummy.position.set(spot.x, spot.y || 0, spot.z);
    dummy.rotation.y = random() * 6.3;
    dummy.scale.setScalar(spot.size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (spot.color) color.copy(spot.color).multiplyScalar(0.8 + random() * 0.5);
    else color.setHSL(lerp(0.19, 0.28, random()), lerp(0.4, 0.62, random()), lerp(0.15, 0.28, random()));
    mesh.setColorAt(i, color);
  }
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** A round crown of leaf sprigs, for trees and shrubs seen from a distance. */
function crownGeometry(seed, cards) {
  const random = seeded(seed);
  const position = [];
  const normal = [];
  const uv = [];
  const color = [];
  const index = [];
  const out = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < cards; i += 1) {
    out.set(random() * 2 - 1, random() * 1.6 - 0.55, random() * 2 - 1).normalize();
    const r = 0.45 + random() * 0.45;
    u.set(random() - 0.5, random() - 0.5, random() - 0.5).cross(out).normalize();
    v.crossVectors(out, u).add(out.clone().multiplyScalar((random() - 0.5) * 1.2)).normalize();
    const half = 0.34 + random() * 0.18;
    const shade = 0.55 + 0.6 * clamp01((r - 0.45) / 0.45) * (0.55 + 0.45 * out.y);
    const side = random() < 0.5 ? 0 : 0.5;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t]) => {
      position.push(out.x * r + (u.x * s + v.x * t) * half, out.y * r + (u.y * s + v.y * t) * half, out.z * r + (u.z * s + v.z * t) * half);
      normal.push(out.x, out.y, out.z);
      uv.push(side + (s + 1) / 4, (t + 1) / 2);
      color.push(shade, shade, shade);
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

export const sprigTexture = () => texture('textures/leaf/sprigs.webp');

/** Trees and shrubs made of sprigs. `spots`: [{ x, y, z, size, tall? }] */
export function crowns(map, spots, { seed = 4, cards = 130, shadows = false } = {}) {
  const random = seeded(seed);
  const material = new THREE.MeshStandardMaterial({
    map, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.75, envMapIntensity: 0.9,
  });
  material.onBeforeCompile = (shader) => {
    // Light each crown as one volume.
    shader.fragmentShader = shader.fragmentShader.replace('normal *= faceDirection;', '');
  };
  const mesh = new THREE.InstancedMesh(crownGeometry(seed, cards), material, spots.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  spots.forEach((spot, i) => {
    dummy.position.set(spot.x, spot.y + spot.size * 0.45, spot.z);
    dummy.scale.set(spot.size, spot.size * (spot.tall || 0.8), spot.size);
    dummy.rotation.y = random() * 6.3;
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.setHSL(lerp(0.2, 0.3, random()), lerp(0.15, 0.45, random()), lerp(0.55, 0.85, random()));
    mesh.setColorAt(i, color);
  });
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
  return mesh;
}

/** Hazy blue ranges on the horizon. */
export function hills({ radius = 430, height = 34, color = '#8ea7b4', seed = 2 } = {}) {
  const random = seeded(seed);
  const waves = Array.from({ length: 4 }, (_, i) => ({ f: 3 + i * 4 + Math.floor(random() * 3), p: random() * 6.3, a: 1 / (i + 1) }));
  const group = new THREE.Group();
  [[radius, height, color], [radius * 0.82, height * 0.45, '#9db4a6']].forEach(([r, h, tint], layer) => {
    const geometry = new THREE.CylinderGeometry(r, r, 1, 240, 1, true);
    const at = geometry.attributes.position;
    for (let i = 0; i < at.count; i += 1) {
      if (at.getY(i) < 0) {
        at.setY(i, -6);
        continue;
      }
      const angle = Math.atan2(at.getZ(i), at.getX(i));
      const ridge = waves.reduce((sum, w) => sum + w.a * Math.sin(angle * w.f + w.p + layer * 2), 0);
      at.setY(i, h * (0.45 + ridge * 0.25));
    }
    group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: tint, side: THREE.BackSide, fog: false })));
  });
  return group;
}

/** A sun whose shadows cover `reach` metres around the origin. */
export function sunlight(direction, { intensity = 2.6, reach = 12, size = 2048, shadows = true } = {}) {
  const light = new THREE.DirectionalLight('#fff0d8', intensity);
  light.position.copy(direction).multiplyScalar(reach * 3);
  if (shadows) {
    light.castShadow = true;
    light.shadow.mapSize.set(size, size);
    Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 6 });
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.04;
    light.shadow.radius = 4;
  }
  return light;
}
