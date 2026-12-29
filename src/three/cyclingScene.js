import * as THREE from 'three';
import { canvasTexture, clamp01, glowTexture, lerp, rod, seeded, smooth, span } from './kit';
import { surface, texture } from './assets';
import { crowns, grass, sprigTexture, sunlight } from './nature';
import { journeyPlaces, meanColor } from './surroundings';
import { COAST, CROSSING, FINISH, ROAD_LENGTH, roadShare } from './rideTimeline';
import { buildRider } from './rider';
import { palms } from './props';

const LENGTH = ROAD_LENGTH; // the road runs from z = 0 to z = -LENGTH
const ROAD = 3.6; // half width

const roadX = (z) => Math.sin(z * 0.021) * 15 * clamp01(-z / 60) + Math.sin(z * 0.0087 + 1) * 11 * clamp01(-z / 90);
// A gentle start, a climb into the hills and a long descent to the coast.
const roadY = (z) => {
  const t = clamp01(-z / LENGTH);
  return 4 + 16 * smooth(clamp01((t - 0.2) / 0.32)) * (1 - smooth(clamp01((t - 0.55) / 0.3))) - 4 * smooth(clamp01((t - 0.75) / 0.2))
    + Math.sin(z * 0.045) * 0.6 * clamp01(-z / 50) * (1 - t);
};
const roadPoint = (z, out = new THREE.Vector3()) => out.set(roadX(z), roadY(z), z);

const noise = (x, z) => Math.sin(x * 0.061 + z * 0.043) * 0.5 + Math.sin(x * 0.13 - z * 0.092 + 2) * 0.28
  + Math.sin(x * 0.31 + z * 0.27) * 0.13 + Math.sin(x * 0.72 - z * 0.61) * 0.06 + 0.5;

// Landscape along the way: [share of the road, hill height, photographed place it belongs to]
// An artistic route from mountains to the coast; only the two ends are real places.
const LANDS = [
  [0, 1, 0],
  [0.2, 2.5, 0],
  [0.36, 6, 0],
  [0.55, 8, 0],
  [0.68, 4, 1],
  [0.77, 1.2, 1],
  [0.87, 1, 2],
  [1, 0.3, 2],
];
/** Hill height at `t`; with `grounds` (one colour per place) also fills `color`. */
function landAt(t, color, grounds) {
  let i = 1;
  while (i < LANDS.length - 1 && t > LANDS[i][0]) i += 1;
  const [from, ha, a] = LANDS[i - 1];
  const [to, hb, b] = LANDS[i];
  const k = clamp01((t - from) / (to - from));
  color?.copy(grounds[a]).lerp(grounds[b], k);
  return lerp(ha, hb, k);
}
/** Which two photographs show at `t`, and how far from the first to the second. */
function skyAt(t) {
  if (t < 0.66) return [0, 1, span(t, 0.5, 0.66)];
  return [1, 2, span(t, 0.76, 0.87)];
}
const groundY = (x, z) => {
  const t = clamp01(-z / LENGTH);
  const off = Math.abs(x - roadX(z));
  const rise = smooth(clamp01((off - 7) / 40));
  // In the high country one side of the road drops into a valley.
  const valley = smooth(clamp01((t - 0.38) / 0.1)) * (1 - smooth(clamp01((t - 0.6) / 0.08))) * smooth(clamp01((x - roadX(z) - 7) / 16)) * 26;
  return roadY(z) - 0.1 + rise * landAt(t) * noise(x, z) - valley;
};

function gantry(title, note) {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#d9dcd8', roughness: 0.35, metalness: 0.8 });
  [-1, 1].forEach((side) => [0, 0.45].forEach((gap) => group.add(rod([side * (4.7 + gap), 0, 0], [side * (4.7 + gap), 6.3, 0], 0.07, steel))));
  const face = canvasTexture(1408, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f8faf7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#184d3b';
    ctx.fillRect(0, h - 18, w, 18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 112px Manrope, sans-serif';
    ctx.fillText(title, w / 2, h / 2 - 6, w - 460);
    ctx.font = '700 40px Manrope, sans-serif';
    ctx.fillStyle = '#b18a52';
    [150, w - 150].forEach((x) => ctx.fillText(note, x, h / 2 - 6, 230));
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(11, 1.5, 0.25), [steel, steel, steel, steel,
    ...[0, 1].map(() => new THREE.MeshStandardMaterial({ map: face, roughness: 0.7, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: 0.3 }))]);
  board.position.y = 5.65;
  board.castShadow = true;
  group.add(board);
  return group;
}

/** Indian-style kilometre stone: white, with a coloured top. */
function milestone(name) {
  const face = canvasTexture(256, 320, (ctx) => {
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#f0b400';
    ctx.fillRect(0, 0, 256, 120);
    ctx.fillStyle = '#14181a';
    ctx.textAlign = 'center';
    ctx.font = '800 42px Manrope, sans-serif';
    name.split(' ').forEach((word, i) => ctx.fillText(word, 128, 190 + i * 54, 236));
  });
  const shape = new THREE.Shape();
  shape.moveTo(-0.55, 0);
  shape.lineTo(-0.55, 1.1);
  shape.absarc(0, 1.1, 0.55, Math.PI, 0, true);
  shape.lineTo(0.55, 0);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
  const uv = geometry.attributes.uv;
  const at = geometry.attributes.position;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, at.getX(i) / 1.1 + 0.5, at.getY(i) / 1.65);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: face, roughness: 0.75 }));
  mesh.castShadow = true;
  mesh.scale.setScalar(0.8);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

export default async function createCyclingScene({ quality, calm, places, renderer }) {
  const high = quality === 'high';
  const random = seeded(3672);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1200);
  const uniforms = { uTime: { value: 0 }, uWind: { value: calm ? 0 : 1 } };

  const [journey, sprig, asphalt, turf, rock] = await Promise.all([
    journeyPlaces(renderer, [
      { name: 'champagne_castle_1' }, // mountains
      { name: 'hilly_terrain_01', yaw: 1.25 }, // foothills
      { name: 'umhlanga_sunrise', yaw: 2.5 }, // the coast at sunrise
    ], { small: !high }),
    sprigTexture(), surface('asphalt_02'),
    texture('textures/leafy_grass/diff.jpg', { repeat: [1, 1] }), texture('textures/rock_face_03/diff.jpg', { repeat: [1, 1] }),
  ]);
  scene.add(journey.sky);
  scene.environment = journey.places[0].environment;
  scene.fog = new THREE.Fog(journey.places[0].haze.clone(), 60, 320);
  renderer.toneMappingExposure = 1.02;
  // Each place has its own light: soft in the cloudy mountains, warm at the coast.
  const LIGHT = [{ sun: 1.7, fill: 1.15, tint: '#eef2ff' }, { sun: 2.8, fill: 1.0, tint: '#ffe2b4' }, { sun: 2.6, fill: 1.15, tint: '#ffc48c' }];
  const suns = journey.places.map((place, i) => {
    const direction = place.sun.direction.clone();
    direction.y = Math.max(direction.y, 0.42); // a very low sun would smear the shadows
    return { direction: direction.normalize(), color: new THREE.Color(LIGHT[i].tint) };
  });
  const sun = sunlight(suns[0].direction, { reach: 7, size: high ? 2048 : 1024, intensity: 2 });
  scene.add(sun, sun.target);
  // Ground colours taken from the photographs, so the land runs into them.
  const turfMean = meanColor(turf.image);
  const grounds = journey.places.map((place) => place.ground.clone());
  grounds[2].set('#85684a'); // dry coastal sand; the photograph's foreground is wet and pink
  const tints = grounds.map((ground) => new THREE.Color(ground.r / turfMean.r, ground.g / turfMean.g, ground.b / turfMean.b).multiplyScalar(1.25));

  // ---- Terrain: one grid that follows the road ----
  const rows = high ? 330 : 220;
  const offsets = [-150, -110, -82, -62, -47, -36, -28, -21, -15.5, -11, -7.5, -5, 0, 5, 7.5, 11, 15.5, 21, 28, 36, 47, 62, 82, 110, 150];
  const spread = [];
  offsets.forEach((o, i) => { if (i) spread.push((offsets[i - 1] + o) / 2); spread.push(o); });
  const terrain = { position: [], color: [], uv: [], rock: [], index: [] };
  const color = new THREE.Color();
  const START = 60;
  for (let r = 0; r <= rows; r += 1) {
    const z = START - (r / rows) * (LENGTH + START + 4);
    const t = clamp01(-z / LENGTH);
    spread.forEach((offset, k) => {
      const x = roadX(z) + offset + (Math.abs(offset) > 12 ? (random() - 0.5) * 2.4 : 0);
      terrain.position.push(x, groundY(x, z), z);
      landAt(t + (random() - 0.5) * 0.03, color, tints);
      color.multiplyScalar(0.85 + random() * 0.3);
      terrain.color.push(color.r, color.g, color.b);
      terrain.uv.push(x / 3.2, z / 3.2);
      const mountains = clamp01((t - 0.3) / 0.1) * (1 - clamp01((t - 0.6) / 0.08));
      terrain.rock.push(mountains * smooth(clamp01((noise(x * 2.7, z * 2.1) - 0.45) * 4)) * clamp01((Math.abs(offset) - 7) / 7));
      if (r && k) {
        const a = (r - 1) * spread.length + k - 1;
        const b = a + spread.length;
        terrain.index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    });
  }
  const terrainGeometry = new THREE.BufferGeometry();
  terrainGeometry.setAttribute('position', new THREE.Float32BufferAttribute(terrain.position, 3));
  terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(terrain.color, 3));
  terrainGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(terrain.uv, 2));
  terrainGeometry.setAttribute('aRock', new THREE.Float32BufferAttribute(terrain.rock, 1));
  terrainGeometry.setIndex(terrain.index);
  terrainGeometry.computeVertexNormals();
  const land = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, map: turf, side: THREE.DoubleSide });
  land.onBeforeCompile = (shader) => {
    shader.uniforms.uRock = { value: rock };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aRock; varying float vRock;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = aRock;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRock; uniform sampler2D uRock;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uRock, vMapUv * .42).rgb * 1.2, vRock);`);
  };
  const terrainMesh = new THREE.Mesh(terrainGeometry, land);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // ---- Road ----
  const side = new THREE.Vector3();
  const here = new THREE.Vector3();
  const next = new THREE.Vector3();
  function ribbon(from, to, zFrom, zTo, lift, material, tileU = 1, tileV = 7) {
    const count = Math.max(2, Math.round(Math.abs(zTo - zFrom) / 1.2));
    const position = [];
    const uv = [];
    const index = [];
    for (let i = 0; i <= count; i += 1) {
      const z = lerp(zFrom, zTo, i / count);
      roadPoint(z, here);
      roadPoint(z - 0.5, next);
      side.subVectors(next, here).setY(0).normalize();
      side.set(-side.z, 0, side.x);
      position.push(here.x + side.x * from, here.y + lift, here.z + side.z * from, here.x + side.x * to, here.y + lift, here.z + side.z * to);
      uv.push(0, -z / tileV, tileU, -z / tileV);
      if (i) { const a = (i - 1) * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  const END = -LENGTH * 0.985; // short of the shore, with the sea beyond
  ribbon(-ROAD, ROAD, 40, END, 0, new THREE.MeshStandardMaterial({ ...asphalt, color: '#a9a9a6', roughness: 0.92, normalScale: new THREE.Vector2(1.5, 1.5), side: THREE.DoubleSide }), 2.6, 2.8);
  // Road paint wears thin where the aggregate shows through.
  const worn = { roughness: 0.75, side: THREE.DoubleSide, roughnessMap: asphalt.roughnessMap, normalMap: asphalt.normalMap };
  const paint = new THREE.MeshStandardMaterial({ color: '#cfccc0', ...worn });
  const yellow = new THREE.MeshStandardMaterial({ color: '#c6993c', ...worn });
  ribbon(-ROAD + 0.14, -ROAD + 0.27, 40, END, 0.012, yellow);
  ribbon(ROAD - 0.27, ROAD - 0.14, 40, END, 0.012, yellow);
  for (let z = -34; z > END; z -= 7) ribbon(-0.07, 0.07, z, z - 3, 0.012, paint);
  // Gravel shoulders
  const gravel = new THREE.MeshStandardMaterial({ map: rock, color: '#c4ad94', roughness: 1, side: THREE.DoubleSide });
  ribbon(-ROAD - 0.9, -ROAD, -34, END, -0.015, gravel, 1, 2);
  ribbon(ROAD, ROAD + 0.9, -34, END, -0.015, gravel, 1, 2);
  // Blown sand lies over the end of the road.
  const drift = new THREE.Mesh(
    new THREE.PlaneGeometry(17, 13),
    new THREE.MeshStandardMaterial({
      color: '#9a7a58', roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
      alphaMap: canvasTexture(256, 256, (ctx) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, 256, 256);
        const speck = seeded(61);
        for (let i = 0; i < 520; i += 1) {
          const x = speck() * 256;
          const y = 40 + speck() ** 0.7 * 190;
          const r = 3 + speck() * 20;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          const strength = Math.min(1, Math.max(0, (170 - y) / 110)) * Math.max(0, 1 - Math.abs(x - 128) / 128);
          g.addColorStop(0, `rgba(255,255,255,${strength})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }, { srgb: false }),
    }),
  );
  drift.rotation.x = -Math.PI / 2;
  roadPoint(END + 3, drift.position).y += 0.03;
  scene.add(drift);
  // The race-track start: lanes, a chequered line and red-and-white kerbs.
  [-1.8, 0, 1.8].forEach((x) => ribbon(x - 0.05, x + 0.05, 40, -30, 0.012, paint));
  const chequer = canvasTexture(256, 64, (ctx) => {
    for (let i = 0; i < 16; i += 1) for (let j = 0; j < 4; j += 1) { ctx.fillStyle = (i + j) % 2 ? '#141517' : '#f3f2ec'; ctx.fillRect(i * 16, j * 16, 16, 16); }
  });
  ribbon(-ROAD, ROAD, -2.2, -3.4, 0.02, new THREE.MeshStandardMaterial({ map: chequer, roughness: 0.7, side: THREE.DoubleSide }), 1, 1.2);
  const kerb = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide, roughness: 0.65,
    map: canvasTexture(8, 64, (ctx) => { ctx.fillStyle = '#eceae2'; ctx.fillRect(0, 0, 8, 64); ctx.fillStyle = '#b8352a'; ctx.fillRect(0, 0, 8, 32); }, { repeat: [1, 1] }),
  });
  ribbon(-ROAD - 0.7, -ROAD, 40, -34, 0.04, kerb, 1, 2.4);
  ribbon(ROAD, ROAD + 0.7, 40, -34, 0.04, kerb, 1, 2.4);

  const stand = (object, z, offset = 0) => {
    roadPoint(z, here);
    roadPoint(z - 0.5, next);
    const yaw = Math.atan2(next.x - here.x, next.z - here.z) + Math.PI;
    object.position.set(here.x + Math.cos(yaw) * offset, here.y, here.z - Math.sin(yaw) * offset);
    object.rotation.y = yaw;
    scene.add(object);
    return object;
  };
  stand(gantry('START', 'KATRM'), -9);
  stand(gantry('FINISH', 'KATRM'), -LENGTH * FINISH);
  // Plain steel rails beside the start.
  const rail = new THREE.MeshStandardMaterial({ color: '#b9beba', roughness: 0.45, metalness: 0.85 });
  for (let z = 14; z > -30; z -= 3.1) {
    [-1, 1].forEach((s) => {
      const barrier = new THREE.Group();
      barrier.add(rod([0, 0, -1.3], [0, 1.05, -1.3], 0.028, rail));
      [0.55, 1.05].forEach((y) => barrier.add(rod([0, y, -1.45], [0, y, 1.6], 0.03, rail)));
      stand(barrier, z, s * 5.2);
    });
  }
  places.forEach(({ name, at }, i) => {
    const stone = stand(milestone(name), -LENGTH * at, i % 2 ? -5.4 : 5.4);
    stone.position.y = groundY(stone.position.x, stone.position.z) - 0.05;
  });

  // ---- Trees, paddy, palms and the sea ----
  const scatter = (count, from, to, near, wide, size) => Array.from({ length: count }, () => {
    const z = -LENGTH * lerp(from, to, random());
    const x = roadX(z) + (random() < 0.5 ? -1 : 1) * (near + random() ** 1.6 * wide);
    return { x, y: groundY(x, z) - 0.3, z, size: size * (0.7 + random() * 0.7) };
  });
  const many = high ? 1 : 0.6;
  const cards = high ? 120 : 80;
  scene.add(crowns(sprig, scatter(50 * many, -0.1, 0.22, 16, 60, 2.2), { cards, seed: 5 }));
  scene.add(crowns(sprig, scatter(190 * many, 0.22, 0.45, 8, 55, 2.1), { cards, seed: 8 }));
  const pines = scatter(230 * many, 0.4, 0.64, 9, 60, 1.6).map((spot) => ({ ...spot, tall: 1.8 }));
  scene.add(crowns(sprig, pines, { cards, seed: 14 }));
  scene.add(crowns(sprig, scatter(70 * many, 0.64, 0.82, 12, 55, 1.9), { cards, seed: 17 }));
  scene.add(palms(scatter(24 * many, 0.62, 0.8, 11, 40, 1), 8));
  scene.add(palms(scatter(46 * many, 0.8, 0.965, 11, 34, 1.15), 4));

  // Grass along the verges, rice paddies in the plains.
  const verge = (from, to, near, wide, size) => (r) => {
    const z = -LENGTH * lerp(from, to, r());
    const x = roadX(z) + (r() < 0.5 ? -1 : 1) * (near + r() ** 1.4 * wide);
    const green = new THREE.Color();
    landAt(-z / LENGTH, green, grounds);
    return { x, z, y: groundY(x, z) - 0.04, size: size * (0.5 + r() * 0.8), color: green.multiplyScalar(1.5) };
  };
  scene.add(grass({ count: high ? 7000 : 3600, blades: 10, uniforms, seed: 21, place: verge(-0.04, 0.95, 4.6, 11, 0.85) }));
  scene.add(grass({ count: high ? 3200 : 1400, blades: 9, uniforms, seed: 33, place: verge(0.66, 0.83, 6, 24, 1.3) }));

  // ---- Mist lying in the valley below the hill road ----
  const vapour = new THREE.SpriteMaterial({ map: glowTexture('236,242,244'), transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < (high ? 26 : 14); i += 1) {
    const z = -LENGTH * lerp(0.4, 0.62, random());
    const x = roadX(z) + 20 + random() * 45;
    const puff = new THREE.Sprite(vapour);
    puff.position.set(x, roadY(z) - 7 - random() * 8, z);
    puff.scale.set(26 + random() * 24, 9 + random() * 7, 1);
    scene.add(puff);
  }

  // ---- Confetti at the finish ----
  const confettiCount = high ? 240 : 130;
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.065), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), confettiCount);
  const bits = Array.from({ length: confettiCount }, (_, i) => {
    confetti.setColorAt(i, color.set(['#184d3b', '#ffffff', '#b18a52', '#568a60'][i % 4]));
    return { x: (random() - 0.5) * 9, y: random() * 6, z: (random() - 0.5) * 9, speed: 0.6 + random() * 0.8, spin: random() * 6 };
  });
  confetti.frustumCulled = false;
  scene.add(confetti);
  const finishAt = roadPoint(-LENGTH * FINISH); // confetti falls from the gantry

  const rider = await buildRider({ light: !high });
  scene.add(rider.root);
  // The soft dark patch under the tyres that a small shadow map is too coarse to draw.
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.62),
    new THREE.MeshBasicMaterial({
      color: '#000', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      alphaMap: canvasTexture(256, 96, (ctx) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, 256, 96);
        const patch = (x, rx, ry, a) => {
          ctx.save();
          ctx.translate(x, 48);
          ctx.scale(rx, ry);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, `rgba(255,255,255,${a})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(-1, -1, 2, 2);
          ctx.restore();
        };
        patch(128, 122, 40, 0.42);
        patch(56, 36, 14, 0.85);
        patch(204, 36, 14, 0.85);
      }, { srgb: false }),
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0.02, 0.004, 0);
  rider.root.add(contact);

  // Distance ridden along the road itself, so wheels and cranks turn by the metres covered.
  const lengths = [0];
  const before = roadPoint(0);
  const step = new THREE.Vector3();
  for (let i = 1; i <= LENGTH * 2; i += 1) {
    roadPoint(-i / 2, step);
    lengths.push(lengths[i - 1] + step.distanceTo(before));
    before.copy(step);
  }
  const ridden = (share) => {
    const at2 = share * LENGTH * 2;
    const i = Math.min(Math.floor(at2), lengths.length - 2);
    return lerp(lengths[i], lengths[i + 1], at2 - i);
  };

  const at = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const heading = new THREE.Vector3();
  const across = new THREE.Vector3();
  const look = new THREE.Vector3();
  const flat = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  let portrait = 0;

  // Camera around the rider: [progress, behind, to the side, up, look ahead, look up]
  const views = [
    [0, -3.2, 2.1, 0.55, 0.15, 0.92], // on the line
    [0.14, -0.35, 1.55, 0.4, 0.05, 0.42], // the turning wheels and chainset
    [0.25, 4.6, 1.6, 1.9, 4, 1.0], // setting off down the road
    [0.37, -3.6, 1.9, 0.38, 0, 0.82], // low, ahead of the rider
    [0.47, 0.5, -4.6, 1.15, -0.2, 1.12], // side profile in the hills
    [0.56, 0.3, -4.4, 1.2, 0.4, 1.1],
    [0.66, 2.2, 0.85, 1.95, 7, 1.05], // over the shoulder
    [0.77, 9.5, -6.5, 4.6, 3, 0.2], // the wide country
    [0.89, 5.6, -0.9, 1.9, 7, 1.35],
    [1, 11.5, 2.4, 2.7, 9, 1.1], // beyond the gate, facing the coast
  ];

  return {
    scene,
    camera,
    resize({ width, height }) {
      portrait = clamp01((1.25 - width / height) / 0.8);
      camera.fov = lerp(38, 56, portrait);
      camera.setViewOffset(width, height, -width * 0.13 * (1 - portrait), height * 0.13 * portrait, width, height);
    },
    update({ p, time }) {
      uniforms.uTime.value = time;
      // On a phone the title fills the top at first, so frame the rider lower until it shrinks.
      if (portrait && camera.view) {
        camera.view.offsetY = camera.view.fullHeight * portrait * lerp(-0.16, 0.13, span(p, 0.06, 0.16));
        camera.updateProjectionMatrix();
      }
      // The rider waits on the line for the first part of the scroll.
      const share = roadShare(p);
      const travel = clamp01((p - 0.1) / 0.2);
      const z = -LENGTH * share;
      roadPoint(z, at);
      roadPoint(z - 1, ahead);
      heading.subVectors(ahead, at).normalize();
      rider.root.position.copy(at);
      rider.root.position.y += 0.012;
      rider.root.rotation.set(0, Math.atan2(-heading.z, heading.x), 0);
      rider.root.rotateZ(Math.asin(heading.y));
      const bend = roadX(z - 5) - 2 * roadX(z) + roadX(z + 5);
      rider.root.rotateX(clamp01(Math.abs(bend) * 0.9) * Math.sign(bend) * 0.2 * travel);
      const covered = ridden(share) - ridden(roadShare(0));
      const coasted = COAST.reduce((sum, [from, to]) => sum + (share > from ? ridden(Math.min(share, to)) - ridden(from) : 0), 0);
      rider.ride(covered, covered - coasted);
      // Ready on the line: the rider looks around before setting off.
      const waiting = 1 - span(p, 0.06, 0.13);
      rider.look(waiting * (-0.45 + (calm ? 0 : Math.sin(time * 0.6) * 0.12)));

      let i = 1;
      while (i < views.length - 1 && p > views[i][0]) i += 1;
      const a = views[i - 1];
      const b = views[i];
      const t = span(p, a[0], b[0]);
      const view = a.map((value, k) => lerp(value, b[k], t));
      flat.copy(heading).setY(0).normalize();
      across.set(-flat.z, 0, flat.x);
      const back = lerp(1, 1.3, portrait);
      camera.position.copy(at).addScaledVector(flat, -view[1] * back).addScaledVector(across, view[2] * back);
      camera.position.y = Math.max(groundY(camera.position.x, camera.position.z) + 0.45, at.y + view[3] + (calm ? 0 : Math.sin(time * 0.9) * 0.02));
      look.copy(at).addScaledVector(flat, view[4]);
      look.y += view[5];
      camera.lookAt(look);

      // Far away, one place gives way to the next; its light goes with it.
      const [from, to, mix] = skyAt(share);
      journey.blend(from, to, mix);
      const nearer = mix < 0.5 ? from : to;
      scene.environment = journey.places[nearer].environment;
      scene.environmentRotation.y = journey.places[nearer].yaw;
      scene.environmentIntensity = lerp(LIGHT[from].fill, LIGHT[to].fill, mix);
      scene.fog.color.copy(journey.places[from].haze).lerp(journey.places[to].haze, mix);
      sun.intensity = lerp(LIGHT[from].sun, LIGHT[to].sun, mix);
      sun.color.copy(suns[from].color).lerp(suns[to].color, mix);
      heading.copy(suns[from].direction).lerp(suns[to].direction, mix).normalize();
      sun.position.copy(at).addScaledVector(heading, 27);
      sun.target.position.copy(at);

      // The air thickens in the hills and clears again towards the coast.
      const hazy = span(share, 0.32, 0.46) * (1 - span(share, 0.6, 0.72));
      scene.fog.near = lerp(55, 18, hazy);
      scene.fog.far = lerp(330, 190, hazy);

      // The celebration starts the moment the wheels cross, and rewinds with them.
      confetti.visible = p >= CROSSING;
      if (confetti.visible) {
        const amount = span(p, CROSSING, CROSSING + 0.025);
        bits.forEach((bit, n) => {
          const fall = calm ? bit.y : (((bit.y - time * bit.speed) % 6) + 6) % 6;
          dummy.position.set(finishAt.x + bit.x, finishAt.y + fall, finishAt.z + bit.z - 2);
          dummy.rotation.set(bit.spin + (calm ? 0 : time * 2.4), bit.spin * 2, calm ? 0 : time * bit.speed);
          dummy.scale.setScalar(amount);
          dummy.updateMatrix();
          confetti.setMatrixAt(n, dummy.matrix);
        });
        confetti.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: journey.dispose,
  };
}
