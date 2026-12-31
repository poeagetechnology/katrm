import * as THREE from 'three';
import { canvasTexture, clamp01, lerp, patchVertex, seeded, smooth, span } from './kit';
import { model, surface, texture } from './assets';
import { grass, meadowGround, sprigTexture, sunlight } from './nature';
import { surroundings } from './surroundings';
import { ORBIT, markerShown } from './treeTimeline';
import { createMacro, dropMaterial, SUBJECT } from './macro';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// The first three limbs carry the business links: left, right and top of the final view.
const LIMBS = [
  { azimuth: 2.95, from: 1.7, rise: 0.08, length: 6.9 },
  { azimuth: 0.22, from: 1.9, rise: 0.13, length: 6.6 },
  { azimuth: 1.75, from: 2.55, rise: 0.8, length: 4.6 },
  { azimuth: 4.05, from: 2.05, rise: 0.16, length: 6.3 },
  { azimuth: 5.35, from: 2.3, rise: 0.24, length: 6.0 },
  { azimuth: 1.05, from: 2.3, rise: 0.42, length: 5.0 },
  { azimuth: 4.75, from: 2.8, rise: 1.1, length: 4.2 },
  { azimuth: 2.3, from: 2.75, rise: 0.8, length: 4.4 },
];
const ANCHORS = 3;

/** Every branch and root, built once. The shader reveals and thickens them as the tree ages. */
function buildSkeleton(random, dense) {
  const data = { position: [], offset: [], normal: [], uv: [], birth: [], limb: [], index: [] };
  const twigs = [];
  const young = [];
  const rootStarts = [];
  const anchors = [];

  function tube(points, radii, births, sides, limb = -1, flute = 0) {
    const base = data.birth.length;
    let normal = V(0, 0, 1);
    let run = 0;
    const wraps = Math.max(1, Math.round((radii[0] * TAU) / 1.1));
    points.forEach((point, i) => {
      const tangent = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
      normal = normal.clone().sub(tangent.clone().multiplyScalar(normal.dot(tangent)));
      if (normal.lengthSq() < 1e-4) normal = V(1, 0, 0).cross(tangent);
      normal.normalize();
      const side = tangent.clone().cross(normal);
      if (i) run += point.distanceTo(points[i - 1]);
      for (let j = 0; j <= sides; j += 1) {
        const a = (j / sides) * TAU;
        // Banyan trunks are fluted, with ridges that flare into the soil.
        const lobes = 1 + flute * Math.exp(-Math.max(0, point.y) * 1.4) * (0.55 * Math.sin(a * 5 + 0.6) + 0.35 * Math.sin(a * 9 + point.y))
          + (flute ? 0.09 * Math.sin(a * 7 + point.y * 1.6) + 0.05 * Math.sin(a * 13 - point.y * 3) : 0);
        const direction = normal.clone().multiplyScalar(Math.cos(a)).add(side.clone().multiplyScalar(Math.sin(a)));
        const offset = direction.clone().multiplyScalar(radii[i] * lobes);
        data.position.push(point.x + offset.x, point.y + offset.y, point.z + offset.z);
        data.offset.push(offset.x, offset.y, offset.z);
        data.normal.push(direction.x, direction.y, direction.z);
        data.uv.push((j / sides) * wraps, run / 1.5);
        data.birth.push(births[i]);
        data.limb.push(limb);
        if (i && j < sides) {
          const p = base + (i - 1) * (sides + 1) + j;
          const q = p + sides + 1;
          data.index.push(p, p + 1, q, q, p + 1, q + 1);
        }
      }
    });
  }

  function branch(start, direction, length, radius, depth, birth, duration, limb) {
    const steps = [0, 14, 8, 6, 4][depth];
    const points = [start.clone()];
    const heading = direction.clone().normalize();
    for (let i = 1; i <= steps; i += 1) {
      const wander = 0.15 + depth * 0.06;
      heading.add(V(random() - 0.5, (random() - 0.5) * 0.7, random() - 0.5).multiplyScalar(wander));
      heading.y += depth === 1 ? -0.004 : 0.02;
      heading.normalize();
      points.push(points[i - 1].clone().add(heading.clone().multiplyScalar(length / steps)));
    }
    const births = points.map((_, i) => birth + (i / steps) * duration);
    tube(points, points.map((_, i) => radius * lerp(1, 0.32, i / steps)), births, [0, 14, 8, 5, 4][depth], limb);

    if (depth === 1 && limb < ANCHORS) {
      const at = Math.round(steps * 0.78);
      anchors[limb] = { point: points[at].clone(), birth: births[at] };
    }
    if (depth <= 2) {
      const count = depth === 1 ? 7 : 1;
      for (let i = 0; i < count; i += 1) {
        const at = 2 + Math.floor(random() * (steps - 2));
        rootStarts.push({ point: points[at], birth: births[at], limb });
      }
    }
    points.forEach((point, i) => {
      if (!i) return;
      if (depth >= 3) twigs.push({ point, birth: births[i], limb, fade: 9 });
      else {
        if (depth === 2) twigs.push({ point, birth: births[i], limb, fade: 9 });
        // Young limbs carry leaves of their own until the outer canopy fills in.
        young.push({ point, birth: births[i], limb, fade: births[i] + 0.3 + random() * 0.14 });
      }
    });
    if (depth === 4) return;

    const children = [0, 8, 5, 4][depth] - (dense ? 0 : depth >= 2 ? 1 : 0);
    for (let i = 0; i < children; i += 1) {
      const s = i === children - 1 ? 1 : lerp(depth === 1 ? 0.3 : 0.25, 0.95, (i + random() * 0.7) / children);
      const at = Math.min(steps, Math.max(1, Math.round(s * steps)));
      const along = points[at].clone().sub(points[at - 1]).normalize();
      const spin = V(random() - 0.5, random() * 0.6 - 0.12, random() - 0.5).normalize();
      branch(
        points[at],
        along.multiplyScalar(s === 1 ? 1.1 : 0.55).add(spin.multiplyScalar(0.95)),
        length * lerp(0.36, 0.52, random()),
        radius * lerp(0.36, 0.48, random()),
        depth + 1,
        births[at] + 0.015,
        duration * 0.62,
        limb,
      );
    }
  }

  const trunk = [];
  for (let i = 0; i <= 20; i += 1) {
    const y = -0.12 + (i / 20) * 3.1;
    trunk.push(V(Math.sin(y * 1.1) * 0.12, y, Math.cos(y * 1.5) * 0.09 - 0.09));
  }
  tube(
    trunk,
    trunk.map((point, i) => (0.48 + 0.62 * Math.exp(-Math.max(0, point.y) * 2.4)) * (i > 15 ? lerp(1, 0.16, (i - 15) / 5) : 1)),
    trunk.map((_, i) => (i / 20) * 0.16),
    48,
    -1,
    0.6,
  );
  trunk.forEach((point, i) => {
    if (point.y < 1.55) return;
    const leaf = { point, birth: (i / 20) * 0.16, limb: -1, fade: 0.3 + random() * 0.14 };
    young.push(leaf);
    if (i === 20) young.push(leaf, leaf);
  });
  // A banyan's trunk is several stems grown together.
  for (let s = 0; s < 6; s += 1) {
    const angle = (s / 6) * TAU + random();
    const top = 1.6 + random() * 1.1;
    const points = [];
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10;
      const r = lerp(0.95, 0.3, Math.sqrt(t));
      const a = angle + t * (s % 2 ? 0.9 : -0.9);
      points.push(V(Math.cos(a) * r, -0.12 + t * top, Math.sin(a) * r - 0.06));
    }
    tube(points, points.map((_, i) => lerp(0.2, 0.11, i / 10)), points.map((_, i) => 0.3 + s * 0.02 + (i / 10) * 0.12), 8);
  }

  LIMBS.forEach((limb, i) => {
    const out = V(Math.cos(limb.azimuth), limb.rise, Math.sin(limb.azimuth));
    const start = V(Math.sin(limb.from * 1.1) * 0.12, limb.from, Math.cos(limb.from * 1.5) * 0.09 - 0.09);
    branch(start, out, limb.length, 0.25 - i * 0.008, 1, 0.12 + i * 0.022, 0.4, i);
  });

  // Aerial roots: a few props that reach the soil and thicken into young trunks, and
  // short bunches of fine strands elsewhere.
  let props = 0;
  rootStarts.forEach(({ point, birth, limb }) => {
    if (point.y < 1.4) return;
    const far = Math.hypot(point.x, point.z);
    const grounded = props < 11 && far > 1.8 && far < 5.2 && random() < 0.3;
    if (grounded) props += 1;
    else if (random() > 0.3) return;
    const strands = grounded ? 4 : 2 + Math.floor(random() * 3);
    for (let k = 0; k < strands; k += 1) {
      const x = point.x + (random() - 0.5) * (k ? 0.22 : 0.06);
      const z = point.z + (random() - 0.5) * (k ? 0.22 : 0.06);
      const bottom = grounded ? -0.1 : point.y * lerp(0.55, 0.86, random());
      const thick = grounded && k === 0 ? 0.075 + random() * 0.07 : 0.006 + random() * 0.009;
      const points = [];
      const sway = random() * 6;
      for (let i = 0; i <= 8; i += 1) {
        const t = i / 8;
        const bow = Math.sin(t * Math.PI) * (grounded ? 0.17 : 0.09) + (grounded ? Math.sin(t * 13 + sway) * 0.035 : 0);
        points.push(V(x + Math.sin(sway + t * 6) * bow, lerp(point.y, bottom, t), z + Math.cos(sway + t * 5) * bow));
      }
      const born = Math.max(birth + 0.1, 0.4 + random() * 0.24 + (grounded ? 0.08 : 0));
      tube(
        points,
        points.map((_, i) => thick * (grounded ? lerp(0.7, 0.95, i / 8) * (1 + Math.sin(i * 2.3 + sway) * 0.2) + Math.max(0, i - 5) * 0.36 : lerp(1, 0.45, i / 8))),
        points.map((_, i) => born + (i / 8) * 0.22),
        thick > 0.05 ? 12 : 4,
        limb,
      );
    }
  });
  // Broad roots that run out from the trunk and go under the soil.
  for (let r = 0; r < 9; r += 1) {
    const angle = (r / 9) * TAU + random() * 0.5;
    const length = 1.6 + random() * 1.6;
    const points = [];
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10;
      const a = angle + Math.sin(t * 3 + r) * 0.22;
      const out = 0.55 + t * length;
      points.push(V(Math.cos(a) * out, 0.34 * (1 - t) ** 2.4 + Math.sin(t * 9 + r) * 0.018 * (1 - t) - t * 0.05, Math.sin(a) * out - 0.06));
    }
    tube(points, points.map((_, i) => lerp(0.24, 0.02, (i / 10) ** 0.7)), points.map((_, i) => 0.2 + (i / 10) * 0.3), 9);
  }

  return { data, twigs, young, anchors };
}

const GROW = `attribute float aBirth; attribute float aLimb; uniform float uAge; uniform float uHover; uniform float uTime; uniform float uWind; varying float vLift;
  vec3 sway(vec3 p, float limb) {
    float out_ = smoothstep(.8, 6.5, length(p.xz));
    float a = uTime * .62 + limb * 1.9 + p.x * .21 + p.z * .17;
    return vec3(sin(a), sin(a * 1.31 + 1.) * .6, cos(a * .83)) * .055 * out_ * uWind;
  }`;
const LIFT = 'vLift = (uHover > -.5 && abs(aLimb - uHover) < .5) ? 1. : 0.;';

async function buildWood(data, uniforms, shadows) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.position, 3));
  geometry.setAttribute('aOffset', new THREE.Float32BufferAttribute(data.offset, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  geometry.setAttribute('aBirth', new THREE.Float32BufferAttribute(data.birth, 1));
  geometry.setAttribute('aLimb', new THREE.Float32BufferAttribute(data.limb, 1));
  geometry.setIndex(data.index);

  const head = `${GROW}\nattribute vec3 aOffset;`;
  const body = `
    float shown = smoothstep(aBirth, aBirth + .05, uAge);
    float thick = shown * mix(.09, 1., smoothstep(aBirth, min(1., aBirth + .75), uAge));
    transformed -= aOffset * (1. - thick);
    transformed += sway(position - aOffset, aLimb);
    ${LIFT}`;
  const bark = await surface('bark_brown_02', [1, 1]);
  const material = patchVertex(
    new THREE.MeshStandardMaterial({ ...bark, roughness: 1, normalScale: new THREE.Vector2(1.7, 1.7) }),
    uniforms, head, body,
    (shader) => {
      // Banyan bark is a pale grey-brown.
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vLift; uniform float uAge;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float grey = dot(diffuseColor.rgb, vec3(.299, .587, .114));
          diffuseColor.rgb = mix(vec3(grey), diffuseColor.rgb, .5) * vec3(1.5, 1.46, 1.36);
          diffuseColor.rgb = mix(vec3(.19, .2, .09) + grey * .5, diffuseColor.rgb, smoothstep(.12, .7, uAge));
          diffuseColor.rgb *= 1. + vLift * .55;`);
    },
  );
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  if (shadows) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.customDepthMaterial = patchVertex(new THREE.MeshDepthMaterial(), uniforms, head, body);
  }
  return mesh;
}

/** Thousands of sprigs of real leaf photographs, growing out from the twigs. */
function buildCanopy(map, twigs, young, random, grown, uniforms, shadows) {
  const count = grown + young.length * 5;
  const geometry = new THREE.PlaneGeometry(1, 1, 2, 2);
  geometry.translate(0, 0.46, 0);
  const bent = geometry.attributes.position;
  for (let i = 0; i < bent.count; i += 1) bent.setZ(i, -0.22 * ((bent.getY(i) - 0.45) ** 2 + bent.getX(i) ** 2));
  geometry.computeVertexNormals();

  const births = new Float32Array(count);
  const deaths = new Float32Array(count);
  const phases = new Float32Array(count);
  const sides = new Float32Array(count);
  const limbs = new Float32Array(count);
  const outward = new Float32Array(count * 3);

  const head = `${GROW} attribute float aDeath; attribute float aPhase; attribute float aSide; attribute vec3 aOut;`;
  const body = `
    float open = smoothstep(aBirth, aBirth + .09, uAge) * (1. - smoothstep(aDeath, aDeath + .16, uAge));
    float gust = .6 + .4 * sin(uTime * .55 + aOut.x * 2.2 + aOut.z);
    float flutter = sin(uTime * 2.3 + aPhase) * .08 + sin(uTime * 4.9 + aPhase * 1.7) * .035;
    transformed.z += flutter * gust * uWind * position.y * 1.8;
    transformed.x += flutter * gust * uWind * position.y * .7;
    transformed *= open;
    ${LIFT}`;
  const extra = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = vMapUv.x * .5 + aSide;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        mvPosition.xyz += (viewMatrix * modelMatrix * vec4(sway(instanceMatrix[3].xyz, aLimb), 0.)).xyz;
        gl_Position = projectionMatrix * mvPosition;`)
      // Light the canopy as one soft volume rather than thousands of flat cards.
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize(normalMatrix * aOut);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLift; uniform vec3 uSunView;')
      .replace('normal *= faceDirection;', '')
      // Sunlight glowing through the leaves.
      .replace('#include <opaque_fragment>', `
        float through = pow(max(dot(normalize(-vViewPosition), uSunView), 0.), 3.);
        outgoingLight = totalDiffuse + totalSpecular * .15 + totalEmissiveRadiance;
        outgoingLight += diffuseColor.rgb * vec3(1.0, 1.15, .5) * through * .4;
        outgoingLight *= 1. + vLift * .5;
        #include <opaque_fragment>`);
    shader.uniforms.uSunView = uniforms.uSunView;
  };
  const material = patchVertex(
    new THREE.MeshStandardMaterial({
      map, alphaTest: 0.36, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.85,
    }),
    uniforms, head, body, extra,
  );

  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const centre = V(0, 3.4, 0);
  const full = grown > 8000;
  // Spread the sprigs evenly over the twigs.
  const outer = twigs.filter((twig) => twig.point.y > 2.25);
  for (let i = 0; i < count; i += 1) {
    const juvenile = i >= grown;
    const twig = juvenile ? young[(i - grown) % young.length] : outer[(i * 7919) % outer.length];
    dummy.position.copy(twig.point).add(V(random() - 0.5, random() - 0.4, random() - 0.5).multiplyScalar(juvenile ? 0.75 : 0.62));
    const out = dummy.position.clone().sub(centre);
    out.y *= 1.8;
    const reach = clamp01(out.length() / 6.5);
    out.normalize();
    // Sprigs point outwards and up, with plenty of variety.
    const lay = out.clone().multiplyScalar(0.8).add(V(random() - 0.5, random() * 0.9 - 0.35, random() - 0.5).multiplyScalar(1.5)).normalize();
    dummy.quaternion.setFromUnitVectors(V(0, 1, 0), lay);
    dummy.rotateY(random() * TAU);
    dummy.scale.setScalar((0.44 + random() * 0.34) * (full ? 1.12 : 1.34) * (juvenile ? 1.15 : 1));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    births[i] = Math.min(0.92, twig.birth + random() * 0.06);
    deaths[i] = twig.fade;
    phases[i] = random() * TAU;
    sides[i] = random() < 0.5 ? 0 : 0.5;
    limbs[i] = twig.limb;
    out.add(V(random() - 0.5, random() * 0.6, random() - 0.5).multiplyScalar(0.7)).normalize();
    outward.set([out.x, out.y, out.z], i * 3);
    // Inner and lower leaves sit in shade; the outer ones are fresh and bright.
    const light = lerp(0.46, 1.16, reach ** 1.6) * lerp(0.72, 1.12, clamp01((dummy.position.y - 2) / 3.6));
    // Banyan leaves are a deep, slightly blue green; the young ones are fresher and yellower.
    if (juvenile) color.setRGB(1.08 * light, 1.04 * light, 0.8 * light);
    else {
      // Every so often an older, yellowing leaf cluster.
      const old = random() < 0.07 ? 0.3 : 0;
      color.setRGB((lerp(0.84, 1.1, random()) + old) * light, lerp(0.84, 1.02, random()) * light, lerp(0.8, 1.08, random()) * light);
    }
    mesh.setColorAt(i, color);
  }
  geometry.setAttribute('aBirth', new THREE.InstancedBufferAttribute(births, 1));
  geometry.setAttribute('aDeath', new THREE.InstancedBufferAttribute(deaths, 1));
  geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  geometry.setAttribute('aSide', new THREE.InstancedBufferAttribute(sides, 1));
  geometry.setAttribute('aLimb', new THREE.InstancedBufferAttribute(limbs, 1));
  geometry.setAttribute('aOut', new THREE.InstancedBufferAttribute(outward, 3));
  mesh.frustumCulled = false;
  if (shadows) {
    mesh.castShadow = true;
    // Leaves shade one another, which is what gives a crown its depth.
    mesh.receiveShadow = true;
    mesh.customDepthMaterial = patchVertex(
      new THREE.MeshDepthMaterial({ map, alphaTest: 0.36, side: THREE.DoubleSide }), uniforms, head, body,
      (shader) => {
        shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = vMapUv.x * .5 + aSide;');
      },
    );
  }
  return mesh;
}

/** A single broad leaf, cupped along its midrib. Its stalk is at the origin. */
function leafGeometry() {
  const geometry = new THREE.PlaneGeometry(0.48, 1, 16, 24);
  geometry.translate(0, 0.5, 0);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i);
    const y = at.getY(i);
    at.setZ(i, x * x * 1.1 - (y - 0.35) ** 2 * 0.16 + Math.sin(y * 17) * Math.abs(x) * 0.018);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The young plant of the opening shot: real leaves with veins, and morning dew. */
async function buildSapling(random, sky, sun) {
  const [map, normalMap] = await Promise.all([
    texture('textures/leaf/leaf.webp'),
    texture('textures/leaf/leaf-nor.jpg', { srgb: false }),
  ]);
  const group = new THREE.Group();
  const stemMaterial = new THREE.MeshStandardMaterial({ color: '#6c7443', roughness: 0.8 });
  const curve = new THREE.CatmullRomCurve3([V(0, -0.05, 0), V(0.03, 0.3, 0.01), V(-0.02, 0.62, 0), V(0.01, 0.96, 0.02)]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.018, 10), stemMaterial);
  stem.castShadow = true;
  group.add(stem);

  const geometry = leafGeometry();
  const material = new THREE.MeshPhysicalMaterial({
    map, normalMap, normalScale: new THREE.Vector2(1.6, 1.6), alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide,
    color: '#c4d9b4', roughness: 0.42, clearcoat: 0.65, clearcoatRoughness: 0.28, envMapIntensity: 0.9, emissive: '#2c400c', emissiveMap: map, emissiveIntensity: 0.34,
  });
  const leaves = [];
  const add = (height, turn, tilt, size) => {
    const holder = new THREE.Group();
    holder.position.copy(curve.getPoint(height));
    holder.rotation.y = turn;
    const petiole = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.09, 6), stemMaterial);
    petiole.rotation.x = tilt;
    petiole.position.set(0, Math.cos(tilt) * 0.045, Math.sin(tilt) * 0.045);
    const leaf = new THREE.Mesh(geometry, material);
    leaf.position.set(0, Math.cos(tilt) * 0.085, Math.sin(tilt) * 0.085);
    leaf.rotation.x = tilt;
    leaf.scale.setScalar(size);
    leaf.castShadow = true;
    holder.add(petiole, leaf);
    group.add(holder);
    leaves.push({ holder, phase: random() * TAU, turn });
    return leaf;
  };
  for (let i = 0; i < 9; i += 1) {
    add(0.3 + (i / 9) * 0.66, i * 2.4 + 2.2, 0.75 + random() * 0.55, 0.22 + random() * 0.12);
  }
  // The leaf the story opens on, turned to the camera.
  const hero = add(0.83, 0.12, 1.86, 0.44);
  hero.rotation.y = Math.PI; // upper face to the sky
  add(1, -0.9, 0.3, 0.2);

  // Dew resting on the hero leaf, and the one drop that runs to the tip and falls.
  const water = dropMaterial(sky, sun);
  const bead = new THREE.SphereGeometry(1, 28, 20);
  const surfaceAt = (x, y) => x * x * 1.1 - (y - 0.35) ** 2 * 0.16;
  [[0.09, 0.56, 0.02], [-0.085, 0.38, 0.013], [0.1, 0.33, 0.009], [-0.06, 0.69, 0.011], [0.045, 0.24, 0.007], [-0.12, 0.52, 0.008]].forEach(([x, y, size]) => {
    const dew = new THREE.Mesh(bead, water);
    dew.scale.set(size, size, size * 0.66);
    dew.position.set(x, y, surfaceAt(x, y) + size * 0.5);
    hero.add(dew);
  });
  const runner = new THREE.Mesh(bead, water);
  group.add(runner);
  return { group, leaves, hero, runner, surfaceAt };
}

/** Crumbs of earth and small stones around the sapling, and the splash of the falling drop. */
async function buildSoil(random, high) {
  const earth = await surface('red_laterite_soil_stones', [1, 1]);
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  [[high ? 900 : 560, 0.003, 0.01, '#e9cdb6'], [high ? 48 : 30, 0.008, 0.021, '#d8c7b4']].forEach(([count, small, large, tint], kind) => {
    const geometry = new THREE.SphereGeometry(1, kind ? 14 : 8, kind ? 10 : 6);
    const at = geometry.attributes.position;
    for (let i = 0; i < at.count; i += 1) {
      const lump = 1 + Math.sin(at.getX(i) * 7 + at.getY(i) * 5) * Math.cos(at.getZ(i) * 6) * 0.22;
      at.setXYZ(i, at.getX(i) * lump, at.getY(i) * lump * 0.62, at.getZ(i) * lump);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ map: earth.map, normalMap: earth.normalMap, color: new THREE.Color(tint).multiplyScalar(1.5), roughness: 0.96 }), count);
    for (let i = 0; i < count; i += 1) {
      const angle = random() * TAU;
      const r = 0.05 + random() ** 1.6 * 2.6;
      const size = small + random() ** 3 * (large - small);
      dummy.position.set(Math.cos(angle) * r, 0.1 * Math.exp(-r * 0.9) + size * 0.15, Math.sin(angle) * r);
      dummy.rotation.set(random() * 0.6, random() * TAU, random() * 0.6);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      // Lumps of earth and the odd pale grit stone, so they never read as identical pellets.
      const grit = random();
      const shade = 0.65 + random() * 0.6;
      color.setRGB(shade, shade * (grit > 0.72 ? 1.14 : 0.98), shade * (grit > 0.72 ? 1.3 : 0.96));
      mesh.setColorAt(i, color);
    }
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  // Earth turns dark where the water lands, soaking unevenly, and a few grains jump.
  const round = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 128, 128);
    const blot = (x, y, r, a) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.62, `rgba(255,255,255,${a * 0.7})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    blot(64, 64, 34, 1);
    for (let i = 0; i < 22; i += 1) {
      const a = random() * TAU;
      const d = 14 + random() * 30;
      blot(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 5 + random() * 14, 0.45 + random() * 0.4);
    }
  }, { srgb: false });
  const damp = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ map: earth.map, color: '#846446', alphaMap: round, transparent: true, depthWrite: false, roughness: 0.55 }),
  );
  damp.rotation.x = -Math.PI / 2;
  const grains = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1),
    new THREE.MeshStandardMaterial({ map: earth.map, color: new THREE.Color(1.6, 1.4, 1.25), roughness: 0.9 }),
    16,
  );
  const throws = Array.from({ length: 16 }, () => ({ a: random() * TAU, far: 0.03 + random() * 0.09, up: 0.015 + random() * 0.05, size: 0.0025 + random() * 0.0035 }));
  grains.frustumCulled = false;
  group.add(damp, grains);
  /** Where the grains are, `t` (0..1) after the drop lands at `from`. */
  const splash = (from, t) => {
    grains.visible = t > 0 && t < 1;
    if (!grains.visible) return;
    throws.forEach((g, i) => {
      dummy.position.set(from.x + Math.cos(g.a) * g.far * t, from.y + g.up * 4 * t * (1 - t), from.z + Math.sin(g.a) * g.far * t);
      dummy.rotation.set(t * 5 + i, t * 3, i);
      dummy.scale.setScalar(g.size);
      dummy.updateMatrix();
      grains.setMatrixAt(i, dummy.matrix);
    });
    grains.instanceMatrix.needsUpdate = true;
  };
  return { group, damp, splash };
}

async function buildUndergrowth(random, high) {
  const gltf = await model('periwinkle_plant');
  const plants = [];
  gltf.scene.traverse((object) => object.isMesh && plants.push(object));
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  plants.slice(0, high ? 4 : 2).forEach((plant) => {
    plant.material.side = THREE.DoubleSide;
    plant.material.alphaTest = 0.5;
    const count = high ? 16 : 8;
    const mesh = new THREE.InstancedMesh(plant.geometry, plant.material, count);
    for (let i = 0; i < count; i += 1) {
      const angle = random() * TAU;
      const r = 3 + random() ** 0.8 * 13;
      dummy.position.set(Math.cos(angle) * r, -0.02, Math.sin(angle) * r);
      dummy.rotation.y = random() * TAU;
      dummy.scale.setScalar(0.8 + random() * 0.8);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.receiveShadow = true;
    group.add(mesh);
  });
  return group;
}

function fallenLeaves(map, random, count) {
  const geometry = leafGeometry();
  geometry.translate(0, -0.5, 0);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({
    map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8,
  }), count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const angle = random() * TAU;
    const r = 0.5 + random() ** 1.3 * 9;
    dummy.position.set(Math.cos(angle) * r, 0.02 + random() * 0.025, Math.sin(angle) * r);
    dummy.rotation.set((random() - 0.5) * 0.5, random() * TAU, (random() - 0.5) * 0.5);
    dummy.scale.setScalar(0.14 + random() * 0.1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    // Dry leaves: the green photograph pushed towards straw and rust.
    color.setRGB(1.05 + random() * 0.8, 0.7 + random() * 0.3, 0.45 + random() * 0.25);
    mesh.setColorAt(i, color);
  }
  mesh.receiveShadow = true;
  return mesh;
}

function buildBirds(random, count) {
  const material = new THREE.MeshBasicMaterial({ color: '#2c2a28', side: THREE.DoubleSide });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.1, 0, 0, 0.13, 0.36, 0.03, 0.0, 0.36, 0.03, 0, 0, 0, 0.13, 0.72, 0, 0.17], 3));
  const body = new THREE.ConeGeometry(0.055, 0.5, 5);
  body.rotateX(-Math.PI / 2);
  return Array.from({ length: count }, (_, i) => {
    const bird = new THREE.Group();
    const right = new THREE.Mesh(wing, material);
    const left = new THREE.Mesh(wing, material);
    left.scale.x = -1;
    bird.add(right, left, new THREE.Mesh(body, material));
    bird.scale.setScalar(0.38 + random() * 0.18);
    bird.userData = {
      left, right, radius: 13 + random() * 12, height: 7.5 + random() * 4,
      speed: 0.09 + random() * 0.05, phase: Math.floor(i % 2) * 3.3 + random() * 0.8, beat: 8 + random() * 4,
    };
    return bird;
  });
}

/** Smooth curve through [progress, value] pairs. */
function path(keys, p) {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1][0]) i += 1;
  const [a, b] = [keys[i], keys[i + 1]];
  const t = clamp01((p - a[0]) / (b[0] - a[0]));
  const slope = (j) => {
    const before = keys[Math.max(0, j - 1)];
    const after = keys[Math.min(keys.length - 1, j + 1)];
    return (after[1] - before[1]) / (after[0] - before[0]);
  };
  const h = b[0] - a[0];
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * slope(i)
    + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * slope(i + 1);
}

const AGE = [[0, 0], [0.24, 0], [0.3, 0.12], [0.42, 0.34], [0.54, 0.58], [0.66, 0.82], [0.76, 1], [1, 1]];
const DISTANCE = [[0.24, 2.3], [0.32, 4.4], [0.42, 8], [0.54, 12.5], [0.66, 16.5], [0.78, 21], [1, 20]];
const EYE = [[0.24, 0.85], [0.32, 1.35], [0.42, 1.9], [0.54, 2.4], [0.66, 2.8], [0.78, 3.1], [1, 2.9]];
const LOOK = [[0.24, 0.42], [0.32, 0.9], [0.42, 1.5], [0.54, 2.3], [0.66, 2.9], [0.78, 3.4], [1, 3.35]];
const SIZE = [[0, 0.25], [0.24, 0.25], [0.3, 0.32], [0.42, 0.55], [0.54, 0.74], [0.66, 0.9], [0.76, 1], [1, 1]];

export default async function createTreeScene({ quality, calm, renderer, onAnchors }) {
  const high = quality === 'high';
  const random = seeded(2018);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.03, 1200);
  const uniforms = {
    uAge: { value: 0 }, uTime: { value: 0 }, uWind: { value: calm ? 0 : 1 }, uHover: { value: -1 }, uSunView: { value: V(0, 0, 1) },
  };

  const [around, sprig] = await Promise.all([
    surroundings(renderer, 'pretoria_gardens', { small: !high, height: 1.7, radius: 55 }),
    sprigTexture(),
  ]);
  around.apply(scene, 0.85);
  const { sun } = around;
  renderer.toneMappingExposure = 1.16; // the park is in open shade: lift it a little

  // Turn the whole journey so the sun sits to the front-left of the final view.
  const home = Math.atan2(sun.direction.x, sun.direction.z) + 0.85;
  const key = sunlight(sun.direction, { reach: 12, size: high ? 2048 : 1024, intensity: 3 });
  key.color.copy(sun.color);
  key.layers.enableAll();
  scene.add(key);
  // Shadows are the dearest part of a frame here, so redraw them only when something moved.
  renderer.shadowMap.autoUpdate = false;
  const macro = createMacro();

  const height = (x, z) => {
    const r = Math.hypot(x, z);
    return (Math.sin(x * 0.19 + 1) * Math.cos(z * 0.16) * 0.35 + Math.sin(x * 0.61) * Math.sin(z * 0.5) * 0.09) * clamp01((r - 9) / 10)
      + 0.1 * Math.exp(-r * 0.9);
  };
  const [ground, sapling, undergrowth, soil] = await Promise.all([
    meadowGround({ around, worn: 6.8, soil: 0.68, height }),
    buildSapling(random, around.photo, sun.direction),
    buildUndergrowth(random, high),
    buildSoil(random, high),
  ]);
  scene.add(ground, undergrowth, soil.group);
  sapling.group.traverse((part) => part.layers.set(SUBJECT));
  const under = new THREE.Color();
  scene.add(grass({
    count: high ? 11000 : 6500,
    blades: high ? 11 : 8,
    uniforms,
    place: (r) => {
      const angle = r() * TAU;
      const reach = 1.3 + r() ** 1.25 * 23;
      const x = Math.cos(angle) * reach;
      const z = Math.sin(angle) * reach;
      // Grass gathers in patches, thins out in the shade, and leaves the earth near the trunk bare.
      const patch = Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2) * Math.sin(z * 1.1 - x * 0.4) + Math.sin(x * 0.23 - z * 0.31);
      const shaded = reach < 6.5 ? (reach / 6.5) ** 2 : 1;
      const size = patch + r() * 1.6 > 0.3 && r() < shaded ? (0.26 + r() * 0.56) * lerp(0.55, 1, shaded) : 0;
      around.colorAt(x, z, under).multiplyScalar(1.35);
      return { x, z, y: height(x, z) * (1 - clamp01((reach - 16) / 8)) - 0.015, size, color: under };
    },
  }));
  scene.add(fallenLeaves(await texture('textures/leaf/leaf.webp'), random, high ? 420 : 220));

  const tree = new THREE.Group();
  tree.rotation.y = home;
  sapling.group.rotation.y = home;
  scene.add(tree, sapling.group);
  const { data, twigs, young, anchors } = buildSkeleton(random, high);
  const wood = await buildWood(data, uniforms, true);
  tree.add(wood, buildCanopy(sprig, twigs, young, random, high ? 10000 : 6600, uniforms, true));

  const birds = calm ? [] : buildBirds(random, high ? 9 : 6);
  birds.forEach((bird) => scene.add(bird));

  const point = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const heroSpot = new THREE.Vector3();
  const report = anchors.map(() => ({ x: 0, y: 0, shown: 0, behind: false }));
  let portrait = 0;
  let view = { width: 1, height: 1 };
  const final = { reach: 20, shift: 0 };
  let focus = -1;
  let focusAmount = 0;
  const focusAt = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const drop = new THREE.Vector3();
  const landing = new THREE.Vector3();
  let blur = 1;
  let shadowAge = -1;
  let frame = 0;

  // 360° view: how far the visitor has turned the camera, and the drag that turns it.
  let spin = 0;
  let circling = false;
  let drag = null;
  const canvas = renderer.domElement;
  const onDown = (event) => {
    if (!circling) return;
    drag = event.clientX;
    canvas.setPointerCapture?.(event.pointerId);
  };
  const onMove = (event) => {
    if (drag === null) return;
    spin -= ((event.clientX - drag) / view.width) * TAU;
    drag = event.clientX;
  };
  const onUp = () => { drag = null; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  // The outline of the grown tree, in the world.
  const outline = twigs.filter((_, i) => i % 3 === 0).map((twig) => twig.point.clone().add(V(0, 0.5, 0)).applyAxisAngle(V(0, 1, 0), home));
  outline.push(V(0, -0.1, 0));
  const probe = new THREE.PerspectiveCamera();
  const projected = new THREE.Vector3();
  /** How far back the last view must be, and how far to shift it, so the whole tree shows from every side. */
  function frameTree() {
    const { width, height: h } = view;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 76;
    const phone = width < 760;
    const top = 1 - 2 * (header / h + 0.06);
    // Room under the tree for the business links of the 360° view.
    const bottom = -1 + 2 * (phone ? Math.min(0.3, 230 / h) : Math.min(0.24, (width < 1200 ? 150 : 90) / h));
    const side = phone ? 1.12 : 0.9;
    probe.fov = camera.fov;
    probe.aspect = width / h;
    probe.updateProjectionMatrix();
    let near = 8;
    let far = 60;
    let box;
    const measure = (reach) => {
      box = { x: 0, low: Infinity, high: -Infinity };
      for (let turn = 0; turn < 8; turn += 1) {
        const angle = home + (turn / 8) * TAU;
        probe.position.set(Math.sin(angle) * reach, 2.7, Math.cos(angle) * reach);
        probe.lookAt(0, 3, 0);
        probe.updateMatrixWorld();
        outline.forEach((point) => {
          projected.copy(point).project(probe);
          box.x = Math.max(box.x, Math.abs(projected.x));
          box.low = Math.min(box.low, projected.y);
          box.high = Math.max(box.high, projected.y);
        });
      }
      return box.x <= side && box.high - box.low <= top - bottom;
    };
    for (let i = 0; i < 18; i += 1) {
      const middle = (near + far) / 2;
      if (measure(middle)) far = middle;
      else near = middle;
    }
    measure(far);
    final.reach = far;
    final.shift = (top + bottom - box.high - box.low) / 2;
  }

  return {
    scene,
    camera,
    render(target) {
      macro.render(target, scene, camera, blur);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      macro.dispose();
      around.dispose();
    },
    /** Move towards a business branch (0, 1, 2), or back with -1. */
    focus(index) {
      focus = index;
      if (index >= 0) focusAt.copy(anchors[index].point).applyMatrix4(tree.matrixWorld);
    },
    hover(index) {
      uniforms.uHover.value = index;
    },
    resize({ width, height: h }) {
      view = { width, height: h };
      portrait = clamp01((1.3 - width / h) / 0.85);
      camera.fov = lerp(34, 46, portrait);
      camera.aspect = width / h;
      frameTree();
    },
    update({ p, time, dt, size }) {
      const age = clamp01(path(AGE, p));
      uniforms.uAge.value = age;
      uniforms.uTime.value = time;
      wood.material.normalScale.setScalar(lerp(0.45, 1.15, age));
      tree.scale.setScalar(path(SIZE, p));
      tree.visible = age > 0.005;
      tree.updateMatrixWorld(true);

      const leave = 1 - span(p, 0.27, 0.36);
      sapling.group.visible = leave > 0.01;
      sapling.group.scale.setScalar(Math.max(0.001, leave));
      sapling.leaves.forEach(({ holder, phase }) => {
        holder.rotation.z = calm ? 0 : Math.sin(time * 1.6 + phase) * 0.028;
      });
      sapling.group.updateMatrixWorld(true);

      // The drop gathers on the hero leaf, slides to the tip, hangs, then falls to the soil.
      const slide = span(p, 0.015, 0.115);
      const fall = clamp01((p - 0.135) / 0.055) ** 2;
      const along = lerp(0.38, 0.985, slide);
      drop.set(0, along, sapling.surfaceAt(0, along) + 0.03);
      sapling.hero.localToWorld(drop);
      tip.set(0, 0.985, sapling.surfaceAt(0, 0.985) + 0.03);
      sapling.hero.localToWorld(tip);
      landing.set(tip.x, 0.1 * Math.exp(-Math.hypot(tip.x, tip.z) * 0.9) + 0.012, tip.z);
      if (fall > 0) drop.lerpVectors(tip, landing, fall);
      sapling.runner.position.copy(drop);
      sapling.group.worldToLocal(sapling.runner.position);
      const stretch = 1 + span(p, 0.12, 0.135) * 0.45 + fall * 0.3;
      sapling.runner.scale.set(0.017 / Math.sqrt(stretch), 0.017 * stretch, 0.017 / Math.sqrt(stretch));
      sapling.runner.visible = fall < 0.995;

      const wet = span(p, 0.187, 0.2) * (1 - span(p, 0.3, 0.4));
      soil.damp.visible = wet > 0.01;
      soil.damp.position.copy(landing).y += 0.006;
      soil.damp.scale.setScalar(0.12 + wet * 0.34);
      soil.damp.material.opacity = wet * 0.8;
      soil.splash(landing, clamp01((p - 0.19) / 0.04));

      // The camera circles the tree once; the land stays where it is.
      const orbit = calm ? 0 : (smooth(clamp01((p - 0.3) / 0.68)) - 1) * 0.75;
      circling = p >= ORBIT;
      if (circling) {
        // Turns slowly by itself until the visitor takes hold of it.
        if (drag === null && !calm) spin += dt * 0.12;
      } else {
        // Scrolling back up: return to the front by the shorter way round.
        drag = null;
        spin = Math.atan2(Math.sin(spin), Math.cos(spin)) * Math.exp(-dt * 4);
      }
      const azimuth = home + orbit + spin;
      const settle = span(p, 0.5, 0.78);
      const reach = lerp(path(DISTANCE, Math.max(0.24, p)) * lerp(1, 1.42, portrait), final.reach, settle);
      eye.set(Math.sin(azimuth) * reach, lerp(path(EYE, Math.max(0.24, p)), 2.7, settle), Math.cos(azimuth) * reach);
      lookAt.set(0, lerp(path(LOOK, Math.max(0.24, p)), 3, settle), 0);
      // At the start the tree sits right of the heading; at the end it takes the centre.
      const aside = -view.width * 0.09 * (1 - portrait) * (1 - span(p, 0.2, 0.7));
      const lift = view.height * lerp(0.02 * portrait, final.shift / 2, settle);
      camera.setViewOffset(view.width, view.height, aside, lift, view.width, view.height);

      // Opening: a macro view of the leaf that follows the drop down to the ground.
      const open = 1 - span(p, 0.21, 0.3);
      if (open > 0.001) {
        heroSpot.set(0, 0.56, 0).applyMatrix4(sapling.hero.matrixWorld).lerp(drop, span(p, 0.07, 0.16));
        const near = lerp(0.82, 1.15, portrait) * lerp(1, 1.35, span(p, 0.19, 0.25));
        point.set(Math.sin(home + 0.5) * 0.78, 0.55, Math.cos(home + 0.5) * 0.78).multiplyScalar(near).add(heroSpot);
        eye.lerp(point, open);
        lookAt.lerp(heroSpot, open);
      }
      blur = calm ? 0 : 1 - span(p, 0.155, 0.21);

      frame += 1;
      if (Math.abs(age - shadowAge) > 0.004 || p < 0.3 || frame % 6 === 0) {
        renderer.shadowMap.needsUpdate = true;
        shadowAge = age;
      }

      focusAmount += ((focus >= 0 ? 1 : 0) - focusAmount) * (1 - Math.exp(-dt * 2.4));
      if (focusAmount > 0.001) {
        eye.lerp(focusAt, focusAmount * 0.45);
        lookAt.lerp(focusAt, focusAmount * 0.8);
      }
      const breathe = calm ? 0 : Math.sin(time * 0.23) * 0.004 * reach;
      camera.position.set(eye.x + breathe, eye.y, eye.z);
      camera.lookAt(lookAt);
      camera.updateMatrixWorld();
      uniforms.uSunView.value.copy(sun.direction).transformDirection(camera.matrixWorldInverse);

      birds.forEach((bird) => {
        const d = bird.userData;
        const angle = time * d.speed + d.phase;
        bird.position.set(Math.cos(angle) * d.radius, d.height + Math.sin(time * 0.7 + d.phase) * 0.6, Math.sin(angle) * d.radius);
        bird.rotation.y = -angle;
        bird.rotation.z = 0.18;
        const flap = Math.sin(time * d.beat) * 0.65 * clamp01(0.55 + Math.sin(time * 0.6 + d.phase * 3)) + 0.12;
        d.right.rotation.z = flap;
        d.left.rotation.z = -flap;
      });

      anchors.forEach((anchor, i) => {
        point.copy(anchor.point).applyMatrix4(tree.matrixWorld);
        // How far round the back of the trunk the branch currently is.
        const behind = point.x * camera.position.x + point.z * camera.position.z < -reach * 1.2;
        point.project(camera);
        report[i].x = (point.x * 0.5 + 0.5) * size.width;
        report[i].y = (-point.y * 0.5 + 0.5) * size.height;
        report[i].shown = point.z < 1 ? markerShown(p, i) * clamp01((age - anchor.birth) / 0.04) : 0;
        report[i].behind = behind;
      });
      onAnchors?.(report, size, circling);
    },
  };
}
