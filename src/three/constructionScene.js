import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, clamp01, glowTexture, lerp, seeded, span } from './kit';
import { model, surface, texture } from './assets';
import { crowns, grass, meadowGround, sprigTexture, sunlight } from './nature';
import { surroundings } from './surroundings';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const G = 3.25; // ground-floor ceiling height
const F = 3.05; // first-floor height

/** A box whose textures keep their real size: one repeat every `tile` metres. */
function block(w, h, d, mat, tile = 1.6) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv;
  const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let face = 0; face < 6; face += 1) {
    for (let v = 0; v < 4; v += 1) {
      const i = face * 4 + v;
      uv.setXY(i, (uv.getX(i) * sizes[face][0]) / tile, (uv.getY(i) * sizes[face][1]) / tile);
    }
  }
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function at(mesh, x, y, z, parent) {
  mesh.position.set(x, y, z);
  parent?.add(mesh);
  return mesh;
}

/**
 * A wall with rectangular openings. It runs along `axis` from `from` to `to`,
 * at `offset` on the other axis, standing on height `base`.
 */
function wall(parent, mat, { axis, from, to, offset, base, height, thick = 0.23, holes = [], tile }) {
  const cutsA = [from, to, ...holes.flatMap((h) => [h[0], h[1]])].sort((a, b) => a - b);
  const cutsY = [0, height, ...holes.flatMap((h) => [h[2], h[3]])].sort((a, b) => a - b);
  for (let i = 0; i < cutsA.length - 1; i += 1) {
    for (let j = 0; j < cutsY.length - 1; j += 1) {
      const [a0, a1, y0, y1] = [cutsA[i], cutsA[i + 1], cutsY[j], cutsY[j + 1]];
      if (a1 - a0 < 0.01 || y1 - y0 < 0.01) continue;
      const mid = (a0 + a1) / 2;
      const midY = (y0 + y1) / 2;
      if (holes.some((h) => mid > h[0] && mid < h[1] && midY > h[2] && midY < h[3])) continue;
      const mesh = axis === 'x'
        ? block(a1 - a0, y1 - y0, thick, mat, tile)
        : block(thick, y1 - y0, a1 - a0, mat, tile);
      at(mesh, axis === 'x' ? mid : offset, base + midY, axis === 'x' ? offset : mid, parent);
    }
  }
}

// The house: front faces +z. Openings are [from, to, sill, head] on each wall.
const GROUND = [
  { axis: 'x', from: -6, to: 6, offset: 3.9, holes: [[-5.2, -1.4, 0.05, 2.75], [-0.2, 1.3, 0, 2.6], [3.7, 5.4, 0.9, 2.5]] },
  { axis: 'x', from: -6, to: 6, offset: -3.9, holes: [[-4, -2, 1, 2.4], [2, 4, 1, 2.4]] },
  { axis: 'z', from: -3.78, to: 3.78, offset: -5.9, holes: [[-1, 1, 1, 2.4]] },
  { axis: 'z', from: -3.78, to: 3.78, offset: 5.9, holes: [[-2.6, -0.6, 0.9, 2.5], [1.2, 2.6, 0.9, 2.5]] },
];
const UPPER = [
  { axis: 'x', from: -6.2, to: 2.2, offset: 4.55, holes: [[-5.2, -2.2, 0.1, 2.5], [-0.9, 1.3, 0.8, 2.5]] },
  { axis: 'x', from: -6, to: 2, offset: -3.9, holes: [[-4, -2, 1, 2.3]] },
  { axis: 'z', from: -3.78, to: 4.43, offset: -5.9, holes: [[-1, 1, 1, 2.3]] },
  { axis: 'z', from: -3.78, to: 4.43, offset: 1.9, holes: [[-1.6, 0.4, 0.05, 2.4], [1.8, 3.4, 0.9, 2.3]] },
];
const COLUMNS = [];
[-5.9, -2.9, 0, 1.9, 5.9].forEach((x) => [-3.9, 0, 3.9].forEach((z) => COLUMNS.push([x, z])));

/** The plaster photograph as an even light tone: its grain without its stains. */
function evened(image) {
  const texture = canvasTexture(512, 512, (ctx) => {
    ctx.filter = 'grayscale(1) contrast(.35) brightness(1.55)';
    ctx.drawImage(image, 0, 0, 512, 512);
  }, { repeat: [1, 1] });
  return texture;
}

export default async function createConstructionScene({ quality, calm, renderer }) {
  const high = quality === 'high';
  const centred = new URLSearchParams(window.location.search).has('capture');
  const random = seeded(77);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 1200);
  // Still air for the two comparison photographs.
  const uniforms = { uTime: { value: 0 }, uWind: { value: calm || centred ? 0 : 1 } };
  renderer.localClippingEnabled = true;

  const [around, sprig, bloom] = await Promise.all([
    surroundings(renderer, 'dry_orchard_meadow', { small: !high, height: 4.6, radius: 62 }),
    sprigTexture(),
    model('periwinkle_plant'),
  ]);
  around.apply(scene, 0.95);
  const { sun } = around;
  renderer.toneMappingExposure = 1.0;

  // Face the house so that the morning sun lights its front.
  const turn = Math.atan2(sun.direction.x, sun.direction.z) - 0.55;
  const key = sunlight(sun.direction, { reach: 17, size: 2048, intensity: 3.6 });
  key.color.copy(sun.color);
  scene.add(key);
  renderer.shadowMap.autoUpdate = false;

  const [brick, concrete, plaster, wood, stone, paving, soil, asphalt, lawnMaps] = await Promise.all([
    surface('red_brick'), surface('concrete_floor_02'), surface('white_plaster_02'), surface('oak_wood_planks'),
    surface('rustic_stone_wall_02'), surface('rectangular_paving'), surface('red_laterite_soil_stones'),
    surface('asphalt_02'), texture('textures/leafy_grass/diff.jpg', { repeat: [1, 1] }),
  ]);
  const std = (maps, extra) => new THREE.MeshStandardMaterial({ ...maps, roughness: 1, ...extra });

  scene.add(await meadowGround({
    around,
    soil: 0.66,
    height: () => -0.05,
    fade: [58, 70], even: 0.75,
    cut: { angle: turn, x0: -9.2, x1: 9.2, z0: -6.7, z1: 9.7 },
  }));

  const site = new THREE.Group();
  site.rotation.y = turn;
  scene.add(site);

  // ---- The plot, the road and what surrounds them ----
  const flat = (w, d, mat, tile) => {
    const geometry = new THREE.PlaneGeometry(w, d);
    geometry.rotateX(-Math.PI / 2);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.receiveShadow = true;
    return mesh;
  };
  // The plot: red soil with a square hole at every column, lidded until it is dug.
  const PIT = 0.8; // half width
  const earth = std(soil, { color: new THREE.Color(1.55, 1.82, 1.76), polygonOffset: true, polygonOffsetFactor: -1 });
  const outline = (path, x0, z0, x1, z1) => {
    path.moveTo(x0, -z0);
    path.lineTo(x1, -z0);
    path.lineTo(x1, -z1);
    path.lineTo(x0, -z1);
    path.closePath();
    return path;
  };
  const plotShape = outline(new THREE.Shape(), -9.5, -7, 9.5, 10);
  COLUMNS.forEach(([x, z]) => plotShape.holes.push(outline(new THREE.Path(), x - PIT, z - PIT, x + PIT, z + PIT)));
  const plotGeometry = new THREE.ShapeGeometry(plotShape);
  plotGeometry.rotateX(-Math.PI / 2);
  const plotUv = plotGeometry.attributes.uv;
  for (let i = 0; i < plotUv.count; i += 1) plotUv.setXY(i, plotUv.getX(i) / 3, plotUv.getY(i) / 3);
  const plot = new THREE.Mesh(plotGeometry, earth);
  plot.receiveShadow = true;
  at(plot, 0, 0.001, 0, site);

  // Ground before work starts: grass and scrub that site preparation clears.
  const scrub = new THREE.Group();
  site.add(scrub);
  scrub.add(grass({
    count: high ? 900 : 450,
    blades: 9,
    uniforms,
    seed: 83,
    place: (r) => ({ x: -9 + r() * 18, z: -6.4 + r() * 15.6, y: 0, size: 0.35 + r() * 0.65 }),
  }));
  scrub.add(crowns(sprig, Array.from({ length: 26 }, () => ({ x: -8.6 + random() * 17.2, y: -0.25, z: -6 + random() * 14.6, size: 0.3 + random() * 0.55 })), { seed: 5, cards: 60, shadows: true }));
  const ends = canvasTexture(256, 4, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    [[0, '#000'], [0.22, '#fff'], [0.78, '#fff'], [1, '#000']].forEach(([stop, shade]) => g.addColorStop(stop, shade));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 4);
  }, { srgb: false });
  const tar = std(asphalt, { color: '#b9b9b6', alphaMap: ends, transparent: true, depthWrite: false });
  // The fade runs once along the whole road; the asphalt itself repeats.
  tar.alphaMap.channel = 1;
  const road = flat(90, 6, tar, 3);
  const span01 = road.geometry.attributes.uv.clone();
  for (let i = 0; i < span01.count; i += 1) span01.setXY(i, road.geometry.attributes.position.getX(i) / 90 + 0.5, 0.5);
  road.geometry.setAttribute('uv1', span01);
  at(road, 0, 0.012, 14.2, site);
  const kerb = new THREE.MeshStandardMaterial({ color: '#b9b4a6', roughness: 0.95 });
  [11.05, 17.35].forEach((z) => at(block(44, 0.12, 0.26, kerb), 0, 0.02, z, site));
  const paint = new THREE.MeshStandardMaterial({ color: '#c9c4b2', roughness: 0.75 });
  for (let x = -25; x < 26; x += 4.2) at(flat(2, 0.12, paint, 1), x, 0.024, 14.2, site);

  const under = new THREE.Color();
  const toWorld = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  site.add(grass({
    count: high ? 3600 : 2400,
    blades: 9,
    uniforms,
    seed: 41,
    place: (r) => {
      // Wild grass around the plot, not on it or on the road.
      for (;;) {
        const x = -30 + r() * 60;
        const z = -28 + r() * 50;
        if (Math.abs(x) < 9.6 && z > -7.2 && z < 11) continue;
        if (z > 10.7 && z < 17.6) continue;
        toWorld.set(x, 0, z).applyAxisAngle(up, turn);
        around.colorAt(toWorld.x, toWorld.z, under).multiplyScalar(1.3);
        return { x, z, y: -0.06, size: 0.35 + r() * 0.6, color: under };
      }
    },
  }));

  // ---- Survey, excavation, foundation ----
  const survey = new THREE.Group();
  site.add(survey);
  const peg = new THREE.MeshStandardMaterial({ color: '#e8862f', roughness: 0.6 });
  const string = new THREE.MeshBasicMaterial({ color: '#f4ecd9' });
  const corners = [[-6.6, -4.6], [6.6, -4.6], [6.6, 4.9], [-6.6, 4.9]];
  corners.forEach(([x, z], i) => {
    at(block(0.09, 0.7, 0.09, peg), x, 0.35, z, survey);
    const [nx, nz] = corners[(i + 1) % 4];
    const line = block(Math.hypot(nx - x, nz - z), 0.018, 0.018, string);
    at(line, (x + nx) / 2, 0.6, (z + nz) / 2, survey);
    line.rotation.y = -Math.atan2(nz - z, nx - x);
    line.castShadow = false;
  });
  const chalk = new THREE.MeshBasicMaterial({ color: '#fff6da', transparent: true });
  const marks = new THREE.Group();
  site.add(marks);
  [-5.9, -2.9, 0, 1.9, 5.9].forEach((x) => at(flat(0.07, 10.4, chalk, 1), x, 0.02, 0.2, marks));
  [-3.9, 0, 3.9].forEach((z) => at(flat(14, 0.07, chalk, 1), 0, 0.02, z, marks));

  const pits = new THREE.Group();
  site.add(pits);
  const cutEarth = std(soil, { color: '#ab836a', side: THREE.BackSide });
  const mound = std(soil, { color: new THREE.Color(1.25, 1.45, 1.4) });
  const moundGeometry = new THREE.ConeGeometry(0.75, 0.6, 14, 4);
  const moundAt = moundGeometry.attributes.position;
  for (let i = 0; i < moundAt.count; i += 1) {
    const bump = 0.82 + random() * 0.36;
    moundAt.setX(i, moundAt.getX(i) * bump);
    moundAt.setZ(i, moundAt.getZ(i) * bump);
  }
  moundGeometry.computeVertexNormals();
  const mounds = [];
  const lids = [];
  COLUMNS.forEach(([x, z], i) => {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(PIT * 2, 1.15, PIT * 2), cutEarth);
    shaft.receiveShadow = true;
    at(shaft, x, -0.575, z, pits);
    lids.push(at(flat(PIT * 2, PIT * 2, earth, 3), x, 0.002, z, site));
    if (i % 2) return;
    const heap = new THREE.Mesh(moundGeometry, mound);
    heap.castShadow = true;
    heap.receiveShadow = true;
    mounds.push(at(heap, x + (x > 0 ? 1.35 : -1.35), 0.28, z + 1.1, site));
  });

  // Cast concrete: an even grey with faint patches and pinholes, keeping the scanned relief.
  const cast = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#c9c6be';
    ctx.fillRect(0, 0, 512, 512);
    const speck = seeded(19);
    for (let i = 0; i < 260; i += 1) {
      ctx.fillStyle = `rgba(${speck() < 0.5 ? '110,106,98' : '236,233,224'},${0.03 + speck() * 0.06})`;
      ctx.beginPath();
      ctx.ellipse(speck() * 512, speck() * 512, 8 + speck() * 46, 5 + speck() * 28, speck() * 3, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 1400; i += 1) {
      ctx.fillStyle = 'rgba(70,66,58,.3)';
      ctx.fillRect(speck() * 512, speck() * 512, 1.6, 1.6);
    }
  }, { repeat: [1, 1] });
  const concreteMaps = { ...concrete, map: cast };
  const conc = std(concreteMaps, { color: '#e6e3da' });
  const rebar = new THREE.MeshStandardMaterial({ color: '#7a5443', roughness: 0.55, metalness: 0.7 });
  const bar = new THREE.CylinderGeometry(0.016, 0.016, 1, 6);
  bar.translate(0, 0.5, 0);
  const cages = new THREE.InstancedMesh(bar, rebar, COLUMNS.length * 4);
  cages.castShadow = true;
  site.add(cages);
  const footings = COLUMNS.map(([x, z]) => {
    const group = new THREE.Group();
    at(block(1.2, 0.34, 1.2, conc), 0, 0.17, 0, group);
    at(block(0.4, 0.95, 0.4, conc), 0, 0.81, 0, group);
    return at(group, x, -1.14, z, site);
  });
  const plinth = new THREE.Group();
  site.add(plinth);
  [-3.9, 0, 3.9].forEach((z) => at(block(12.1, 0.3, 0.32, conc), 0, 0.3, z, plinth));
  [-5.9, -2.9, 0, 1.9, 5.9].forEach((x) => at(block(0.32, 0.3, 7.5, conc), x, 0.3, 0, plinth));
  const base = at(block(12.5, 0.46, 8.5, conc, 2.4), 0, 0.23, 0, site);

  // ---- Frame: columns, beams, slabs ----
  const Y0 = 0.46;
  const Y1 = Y0 + G;
  const Y2 = Y1 + 0.22 + F;
  const post = (x, z, from, height) => {
    const geometry = block(0.3, height, 0.3, conc).geometry;
    geometry.translate(0, height / 2, 0);
    const mesh = new THREE.Mesh(geometry, conc);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return at(mesh, x, from, z, site);
  };
  const lower = COLUMNS.map(([x, z]) => post(x, z, Y0, G));
  const upper = COLUMNS.filter(([x]) => x < 3).map(([x, z]) => post(x, z, Y1 + 0.22, F));
  // Slabs are poured from the left.
  const slab = (x0, x1, z0, z1, y, mat) => {
    const geometry = block(x1 - x0, 0.22, z1 - z0, mat, 2.4).geometry;
    geometry.translate((x1 - x0) / 2, 0, 0);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return at(mesh, x0, y + 0.11, (z0 + z1) / 2, site);
  };
  const deck = std(concreteMaps, { color: '#ebe8df' });
  const slab1 = slab(-6.45, 6.45, -4.3, 4.85, Y1, deck);
  const slab2 = slab(-6.5, 2.5, -4.3, 5.05, Y2, deck);

  // Stirrups tie each column's four bars together.
  const ringGeometry = mergeGeometries([[0, -0.1, 0.22, 0.012], [0, 0.1, 0.22, 0.012], [-0.1, 0, 0.012, 0.22], [0.1, 0, 0.012, 0.22]]
    .map(([x, z, w, d]) => new THREE.BoxGeometry(w, 0.012, d).translate(x, 0, z)));
  const RINGS = 14;
  const rings = new THREE.InstancedMesh(ringGeometry, rebar, COLUMNS.length * RINGS);
  rings.frustumCulled = false;
  cages.frustumCulled = false;
  site.add(rings);

  // Ring beams carry each slab.
  const beams = [Y1 - 0.17, Y2 - 0.17].map((y, level) => {
    const group = new THREE.Group();
    const [x1, front] = level ? [2.05, 4.0] : [6.05, 4.0];
    [-3.9, 0, front].forEach((z) => at(block(x1 + 6.05, 0.34, 0.28, conc), (x1 - 6.05) / 2, 0, z, group));
    [-5.9, -2.9, 0, 1.9, 5.9].filter((x) => x < x1).forEach((x) => at(block(0.28, 0.34, front + 3.9, conc), x, 0, (front - 3.9) / 2, group));
    return at(group, 0, y, 0, site);
  });

  // Shuttering on props, with the slab steel laid out on it, before each pour.
  const ply = std(wood, { color: '#c9a878' });
  const prop = new THREE.MeshStandardMaterial({ color: '#8a7357', roughness: 0.8 });
  const steelRun = new THREE.BoxGeometry(1, 0.022, 0.022);
  const shutter = ([x0, x1, z0, z1], y, from) => {
    const forms = new THREE.Group();
    at(block(x1 - x0, 0.05, z1 - z0, ply, 2), (x0 + x1) / 2, y - 0.025, (z0 + z1) / 2, forms);
    for (let x = x0 + 0.5; x < x1; x += 1.7) {
      for (let z = z0 + 0.5; z < z1; z += 1.7) at(block(0.08, y - from - 0.05, 0.08, prop), x, (y - 0.05 + from) / 2, z, forms);
    }
    const nx = Math.floor((x1 - x0) / 0.32);
    const nz = Math.floor((z1 - z0) / 0.32);
    const grid = new THREE.InstancedMesh(steelRun, rebar, nx + nz);
    const place = new THREE.Object3D();
    for (let i = 0; i < nz; i += 1) {
      place.position.set((x0 + x1) / 2, y + 0.07, z0 + 0.2 + i * 0.32);
      place.scale.set(x1 - x0 - 0.2, 1, 1);
      place.rotation.y = 0;
      place.updateMatrix();
      grid.setMatrixAt(i, place.matrix);
    }
    for (let i = 0; i < nx; i += 1) {
      place.position.set(x0 + 0.2 + i * 0.32, y + 0.095, (z0 + z1) / 2);
      place.scale.set(z1 - z0 - 0.2, 1, 1);
      place.rotation.y = Math.PI / 2;
      place.updateMatrix();
      grid.setMatrixAt(nz + i, place.matrix);
    }
    grid.computeBoundingSphere();
    site.add(forms, grid);
    return { forms, grid };
  };
  const form1 = shutter([-6.45, 6.45, -4.3, 4.85], Y1, Y0);
  const form2 = shutter([-6.5, 2.5, -4.3, 5.05], Y2, Y1 + 0.22);

  // Dust raised by digging and building.
  const dustMap = glowTexture('190,162,128');
  const dust = Array.from({ length: 16 }, () => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustMap, transparent: true, depthWrite: false, opacity: 0 }));
    const x = -7 + random() * 14;
    const z = -3 + random() * 9;
    puff.userData = { x, z, phase: random() * TAU, size: 1.4 + random() * 2 };
    site.add(puff);
    return puff;
  });

  // ---- Walls: brick first, then plaster rising over it ----
  const planes = {};
  const clipped = (maps, extra, name) => {
    planes[name] ??= new THREE.Plane(V(0, -1, 0), 0);
    return std(maps, { clippingPlanes: [planes[name]], clipShadows: true, side: THREE.DoubleSide, ...extra });
  };
  const walls = new THREE.Group();
  site.add(walls);
  const brickLower = clipped(brick, {}, 'brickLower');
  const brickUpper = clipped(brick, {}, 'brickUpper');
  const render = { ...plaster, map: evened(plaster.map.image) };
  const skin = clipped(render, { color: '#a8a398', normalScale: new THREE.Vector2(0.45, 0.45) }, 'skin');
  GROUND.forEach((w) => {
    wall(walls, brickLower, { ...w, base: Y0, height: G, tile: 1.3 });
    wall(walls, skin, { ...w, base: Y0, height: G, thick: 0.265, tile: 2.2 });
  });
  UPPER.forEach((w) => {
    wall(walls, brickUpper, { ...w, base: Y1 + 0.22, height: F, tile: 1.3 });
    wall(walls, skin, { ...w, base: Y1 + 0.22, height: F, thick: 0.265, tile: 2.2 });
  });
  // Parapets
  const parapet = [
    { axis: 'x', from: -6.5, to: 2.5, offset: 4.92, base: Y2 + 0.22 },
    { axis: 'x', from: -6.5, to: 2.5, offset: -4.18, base: Y2 + 0.22 },
    { axis: 'z', from: -4.06, to: 4.8, offset: -6.38, base: Y2 + 0.22 },
    { axis: 'z', from: -4.06, to: 4.8, offset: 2.38, base: Y2 + 0.22 },
  ];
  const parapetMat = clipped(render, { color: '#a8a398' }, 'parapet');
  parapet.forEach((w) => wall(walls, parapetMat, { ...w, height: 0.55, thick: 0.24, tile: 2.2 }));

  // ---- Scaffolding ----
  const scaffold = new THREE.Group();
  site.add(scaffold);
  const steel = new THREE.MeshStandardMaterial({ color: '#8d939a', metalness: 0.75, roughness: 0.4 });
  const tube = new THREE.CylinderGeometry(0.028, 0.028, 1, 8);
  const pipe = (a, b, mat, parent, radius = 1) => {
    const mesh = new THREE.Mesh(tube, mat);
    const from = V(...a);
    const to = V(...b);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.scale.set(radius, from.distanceTo(to), radius);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), to.sub(from).normalize());
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  for (let x = -6.6; x <= 6.7; x += 1.65) {
    [5.35, 5.95].forEach((z) => pipe([x, 0, z], [x, x < 3 ? 6.9 : 3.9, z], steel, scaffold));
    [1.8, 3.6, 5.4].forEach((y) => (x < 3 || y < 4) && pipe([x, y, 5.35], [x, y, 5.95], steel, scaffold));
  }
  [1.8, 3.6].forEach((y) => {
    pipe([-6.6, y, 5.95], [6.6, y, 5.95], steel, scaffold);
    at(block(13.2, 0.05, 0.55, std(wood, { color: '#c4a57c' })), 0, y + 0.04, 5.65, scaffold);
  });
  pipe([-6.6, 5.4, 5.95], [2.8, 5.4, 5.95], steel, scaffold);

  // ---- Services: conduits and water lines, hidden once plastered ----
  const services = new THREE.Group();
  site.add(services);
  const conduit = new THREE.MeshStandardMaterial({ color: '#d9772c', roughness: 0.5 });
  const water = new THREE.MeshStandardMaterial({ color: '#3f79b5', roughness: 0.4 });
  [[-5.6, 3.4], [-0.9, 3.2], [2.6, 3.6]].forEach(([x, top]) => {
    pipe([x, Y0, 4.06], [x, Y0 + top - 0.4, 4.06], conduit, services, 1.1);
    pipe([x, Y0 + top - 0.4, 4.06], [x + 0.8, Y0 + top - 0.4, 4.06], conduit, services, 1.1);
  });
  pipe([5.6, Y0, 4.07], [5.6, Y2, 4.07], water, services, 1.6);
  pipe([5.2, Y0, 4.07], [5.2, Y1, 4.07], water, services, 1.2);

  // ---- Openings: frames, glass, the door ----
  const frameMat = new THREE.MeshStandardMaterial({ color: '#23282a', roughness: 0.4, metalness: 0.6 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#31444a', transparent: true, opacity: 0.6, roughness: 0.02, metalness: 0.55, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide, depthWrite: false,
  });
  const curtain = new THREE.MeshStandardMaterial({ color: '#d9cdb6', roughness: 1, side: THREE.DoubleSide });
  const joinery = new THREE.Group();
  site.add(joinery);
  const shade = std(concreteMaps, { color: '#d8d2c4' });
  function windowAt({ axis, offset }, [a0, a1, y0, y1], base2, door) {
    const group = new THREE.Group();
    const w = a1 - a0;
    const h = y1 - y0;
    const inward = offset > 0 ? -1 : 1;
    [[0, h / 2, w, 0.07], [0, -h / 2, w, 0.07], [-w / 2, 0, 0.07, h], [w / 2, 0, 0.07, h]].forEach(([x, y, fw, fh]) => {
      at(block(fw, fh, 0.14, frameMat), x, y, 0, group);
    });
    const panes = Math.max(1, Math.round(w / 1.1));
    for (let i = 1; i < panes; i += 1) at(block(0.045, h, 0.08, frameMat), -w / 2 + (w / panes) * i, 0, 0, group);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass);
    group.add(pane);
    // Folds of curtain behind the glass give the rooms depth.
    const fold = new THREE.PlaneGeometry(Math.min(0.7, w * 0.3), h - 0.12, 14, 1);
    const fp = fold.attributes.position;
    for (let i = 0; i < fp.count; i += 1) fp.setZ(i, Math.sin(fp.getX(i) * 34) * 0.045);
    fold.computeVertexNormals();
    if (!door) [-1, 1].forEach((s) => at(new THREE.Mesh(fold, curtain), s * (w / 2 - Math.min(0.36, w * 0.16)), 0, -0.22, group));
    const sill = block(w + 0.16, 0.07, 0.34, conc);
    if (y0 > 0.2) at(sill, 0, -h / 2 - 0.05, 0.06, group);
    group.position.set(
      axis === 'x' ? (a0 + a1) / 2 : offset,
      base2 + (y0 + y1) / 2,
      axis === 'x' ? offset : (a0 + a1) / 2,
    );
    if (axis === 'z') group.rotation.y = offset < 0 ? -Math.PI / 2 : Math.PI / 2;
    else if (inward > 0) group.rotation.y = Math.PI;
    // A concrete sunshade over each window, as homes here have, with its drip edge.
    if (!door && y0 > 0.2) {
      at(block(w + 0.36, 0.09, 0.56, shade), 0, h / 2 + 0.11, 0.3, group);
      at(block(w + 0.36, 0.05, 0.05, shade), 0, h / 2 + 0.05, 0.555, group);
    }
    joinery.add(group);
  }
  GROUND.forEach((w, wi) => w.holes.forEach((h, i) => {
    if (wi === 0 && i === 1) return;
    windowAt(w, h, Y0);
  }));
  UPPER.forEach((w) => w.holes.forEach((h) => windowAt(w, h, Y1 + 0.22)));
  const teak = std(wood, { color: '#b27b50', roughness: 0.6 });
  const door = new THREE.Group();
  door.position.set(0.55, Y0, 3.9);
  at(block(1.5, 2.6, 0.1, teak, 1.2), 0, 1.3, 0, door);
  [-0.79, 0.79].forEach((x) => at(block(0.1, 2.7, 0.3, frameMat), x, 1.33, 0, door));
  at(block(1.68, 0.1, 0.3, frameMat), 0, 2.66, 0, door);
  at(block(0.05, 0.6, 0.06, new THREE.MeshStandardMaterial({ color: '#c9a86a', metalness: 1, roughness: 0.28 })), 0.5, 1.2, 0.1, door);
  joinery.add(door);

  // Rooms behind the glass.
  const rooms = new THREE.Group();
  site.add(rooms);
  const floor = std(wood, { color: '#cdae85', roughness: 0.55 });
  at(flat(11.4, 7.3, floor, 2), 0, Y0 + 0.012, 0, rooms);
  const inner = new THREE.MeshStandardMaterial({ color: '#8d8272', roughness: 1 });
  at(block(11, G - 0.1, 0.1, inner), 0, Y0 + G / 2, -1.2, rooms);
  at(block(7.4, F - 0.1, 0.1, inner), -2, Y1 + 0.22 + F / 2, -0.6, rooms);
  const sofa = new THREE.MeshStandardMaterial({ color: '#8f9b89', roughness: 0.95 });
  at(block(2.3, 0.42, 0.9, sofa), -3.4, Y0 + 0.36, 1.6, rooms);
  at(block(2.3, 0.6, 0.24, sofa), -3.4, Y0 + 0.75, 1.2, rooms);
  at(block(1.0, 0.06, 0.6, teak), -3.3, Y0 + 0.42, 2.65, rooms);
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff3d8', emissive: '#ffcf85', emissiveIntensity: 0.9 });
  [[-2.2, Y1 - 0.45, 1.5], [4.4, Y1 - 0.5, 1.6], [-3.6, Y2 - 0.45, 1.8]].forEach(([x, y, z]) => {
    at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), lamp), x, y, z, rooms);
    at(block(0.015, 0.34, 0.015, frameMat), x, y + 0.3, z, rooms);
  });

  // ---- Finishing: stone, timber, railings, driveway, garden ----
  const stoneWall = new THREE.Group();
  site.add(stoneWall);
  const rubble = std(stone, { color: '#e8d9c2', normalScale: new THREE.Vector2(1.6, 1.6) });
  at(block(1.45, Y2 + 0.75, 0.34, rubble, 1.8), 2.45, (Y2 + 0.75) / 2, 4.18, stoneWall);

  const timber = new THREE.Group();
  site.add(timber);
  const slat = std(wood, { color: '#a9724a', roughness: 0.65 });
  for (let i = 0; i < 8; i += 1) at(block(0.09, F + 0.3, 0.14, slat, 1), -5.95 + i * 0.085 * 1.75, Y1 + 0.22 + F / 2, 4.84, timber);
  at(block(2.9, 0.14, 1.5, slat, 1.2), 0.6, Y0 + 2.92, 4.55, timber); // entrance canopy
  at(block(4.3, 0.12, 0.18, slat, 1.2), -3.7, Y2 - 0.22, 4.82, timber);

  const railing = new THREE.Group();
  site.add(railing);
  const rail = (x0, x1, z, y) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.95), glass);
    at(pane, (x0 + x1) / 2, y + 0.5, z, railing);
    at(block(x1 - x0, 0.05, 0.08, frameMat), (x0 + x1) / 2, y + 1, z, railing);
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.4))) at(block(0.04, 1, 0.05, frameMat), x, y + 0.5, z, railing);
  };
  rail(-5.6, -1.6, 4.82, Y1 + 0.22);
  rail(2.6, 6.35, 4.72, Y1 + 0.22);
  const sideRail = new THREE.Group();
  sideRail.position.set(6.35, 0, 0);
  railing.add(sideRail);
  const sidePane = new THREE.Mesh(new THREE.PlaneGeometry(8.9, 0.95), glass);
  sidePane.rotation.y = Math.PI / 2;
  at(sidePane, 0, Y1 + 0.72, 0.28, sideRail);
  at(block(0.08, 0.05, 8.9, frameMat), 0, Y1 + 1.22, 0.28, sideRail);

  const drive = new THREE.Group();
  site.add(drive);
  at(flat(3.1, 6.6, std(paving), 1.6), 4.3, 0.035, 7.6, drive);
  at(flat(1.7, 6.0, std(paving, { color: '#efe7da' }), 1.2), 0.55, 0.04, 7.6, drive);
  at(block(2.4, 0.16, 0.7, conc), 0.55, 0.3, 4.55, drive);
  at(block(2.0, 0.16, 0.4, conc), 0.55, 0.12, 4.95, drive);

  const lawn = new THREE.Group();
  site.add(lawn);
  const turfMat = new THREE.MeshStandardMaterial({ map: lawnMaps, color: '#8d9f6a', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  [[-4.6, 7.4, 8.4, 6.2], [8.0, 1.6, 2.9, 16.4], [-8.0, 1.6, 2.9, 16.4], [2.1, 7.4, 1.1, 6.2]].forEach(([x, z, w, d]) => at(flat(w, d, turfMat, 2), x, 0.018, z, lawn));
  lawn.add(grass({
    count: high ? 1500 : 700,
    blades: 10,
    seed: 61,
    uniforms,
    place: (r) => {
      const area = r() < 0.6 ? { x: -4.6, z: 7.4, w: 8.2, d: 6 } : { x: r() < 0.5 ? 8 : -8, z: 1.6, w: 2.6, d: 16 };
      return { x: area.x + (r() - 0.5) * area.w, z: area.z + (r() - 0.5) * area.d, y: 0, size: 0.22 + r() * 0.14 };
    },
  }));
  const bushes = [];
  for (let x = -6.2; x < -0.9; x += 0.62) bushes.push({ x, y: -0.05, z: 4.85 + random() * 0.2, size: 0.34 + random() * 0.16 });
  for (let z = -4; z < 8; z += 1.5) bushes.push({ x: -8.7, y: -0.05, z, size: 0.6 + random() * 0.3 }, { x: 8.7, y: -0.05, z, size: 0.55 + random() * 0.3 });
  [[2.2, 4.9, 0.45], [6.6, 4.6, 0.6], [-6.8, 5.4, 0.8], [-7.6, 9.2, 0.7], [-1.4, 9.4, 0.45]].forEach(([x, z, size]) => bushes.push({ x, y: -0.05, z, size }));
  const garden = crowns(sprig, bushes, { seed: 9, cards: high ? 160 : 100, shadows: true });
  lawn.add(garden);
  const flowers = [];
  bloom.scene.traverse((part) => part.isMesh && flowers.push(part));
  const beds = [];
  for (let x = -8.6; x < -1.9; x += 0.55) beds.push([x, 9.9]);
  for (let x = 6.5; x < 9.2; x += 0.55) beds.push([x, 9.9]);
  for (let z = 4.9; z < 9.4; z += 0.6) beds.push([-8.7, z], [8.75, z]);
  for (let x = -6; x < -1.2; x += 0.7) beds.push([x, 5.35]);
  const pot = new THREE.Object3D();
  flowers.slice(0, 4).forEach((part, k) => {
    part.material.side = THREE.DoubleSide;
    part.material.alphaTest = 0.5;
    const spots = beds.filter((_, i) => i % 4 === k);
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, spots.length);
    spots.forEach(([x, z], i) => {
      pot.position.set(x + (random() - 0.5) * 0.25, 0, z + (random() - 0.5) * 0.2);
      pot.rotation.y = random() * TAU;
      pot.scale.setScalar(1.1 + random() * 0.8);
      pot.updateMatrix();
      mesh.setMatrixAt(i, pot.matrix);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    lawn.add(mesh);
  });

  const compound = new THREE.Group();
  site.add(compound);
  const render2 = std(render, { color: '#dcd4c2' });
  const cap = std(stone, { color: '#d9ccb6' });
  [[-9.5, -1.6], [6.0, 9.5]].forEach(([x0, x1]) => {
    at(block(x1 - x0, 1.05, 0.22, render2, 2), (x0 + x1) / 2, 0.52, 10.6, compound);
    at(block(x1 - x0 + 0.08, 0.08, 0.32, cap), (x0 + x1) / 2, 1.09, 10.6, compound);
  });
  [-9.5, 9.5].forEach((x) => at(block(0.22, 1.05, 17.4, render2, 2), x, 0.52, 1.9, compound));
  at(block(19.2, 1.05, 0.22, render2, 2), 0, 0.52, -6.8, compound);
  [-1.6, -0.25, 1.45, 2.6, 6.0].forEach((x) => at(block(0.34, 1.5, 0.34, rubble, 1.2), x, 0.75, 10.6, compound));
  for (let x = 2.85; x < 5.9; x += 0.16) at(block(0.04, 1.15, 0.04, frameMat), x, 0.68, 10.6, compound);
  [0.3, 1.2].forEach((y) => at(block(3.2, 0.07, 0.06, frameMat), 4.35, y, 10.6, compound));

  // Fine lines the light catches: stone coping, rainwater pipes, a ramp over the kerb.
  const trim = new THREE.Group();
  site.add(trim);
  parapet.forEach(({ axis, from, to, offset, base: foot }) => {
    const length = to - from + 0.14;
    const piece = axis === 'x' ? block(length, 0.07, 0.34, cap) : block(0.34, 0.07, length, cap);
    at(piece, axis === 'x' ? (from + to) / 2 : offset, foot + 0.585, axis === 'x' ? offset : (from + to) / 2, trim);
  });
  const pvc = new THREE.MeshStandardMaterial({ color: '#c7c2b6', roughness: 0.55 });
  [[-6.06, 3.6, Y2 + 0.2], [6.06, -3.5, Y1], [6.06, 3.5, Y1]].forEach(([x, z, top]) => {
    pipe([x, 0.12, z], [x, top, z], pvc, trim, 1.9);
    pipe([x, 0.14, z], [x + Math.sign(x) * 0.18, 0.04, z], pvc, trim, 1.9);
    for (let y = 1; y < top; y += 1.5) at(block(0.11, 0.03, 0.11, frameMat), x, y, z, trim);
  });
  at(block(2.9, 0.06, 0.75, conc), 4.35, 0.03, 10.95, trim);
  at(block(2.0, 0.08, 0.3, conc), 0.55, 0.045, 5.28, trim);
  [2.82, 5.88].forEach((x) => [0.45, 1.05].forEach((y) => at(block(0.12, 0.09, 0.1, frameMat), x, y, 10.62, trim)));

  // Outdoor lights: wall lamps by the door and low posts along the drive.
  const glow = new THREE.MeshStandardMaterial({ color: '#fff1d0', emissive: '#ffbe63', emissiveIntensity: 0 });
  const lights = new THREE.Group();
  site.add(lights);
  [[-1.0, Y0 + 1.95], [1.85, Y0 + 1.95], [-5.6, Y0 + 2.2], [5.75, Y0 + 2.2]].forEach(([x, y]) => {
    at(block(0.14, 0.34, 0.08, frameMat), x, y, 4.07, lights);
    at(block(0.1, 0.22, 0.04, glow), x, y, 4.12, lights);
  });
  [2.55, 6.05].forEach((x) => [6, 8, 10].forEach((z) => {
    at(block(0.09, 0.55, 0.09, frameMat), x, 0.28, z, lights);
    at(block(0.11, 0.09, 0.11, glow), x, 0.58, z, lights);
  }));

  // ---- Animation ----
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const raw = new THREE.Color('#a8a398');
  const paintWhite = new THREE.Color('#ece7dc');
  const paintBeige = new THREE.Color('#d8c8ac');
  const edge = deck.color.clone();
  const skins = [skin, parapetMat];
  const eye = V(0, 0, 0);
  let portrait = 0;
  let view = { width: 1, height: 1 };
  let shadowAt = -1;

  const show = (object, value) => {
    object.visible = value > 0.001;
    return value;
  };
  const rise = (object, value) => {
    if (show(object, value) > 0.001) object.scale.y = Math.max(0.001, value);
  };
  const grow = (group, value) => {
    show(group, value);
    group.scale.y = Math.max(0.001, value);
  };
  // Fit the parts of a group one after another.
  const fit = (group, value) => {
    show(group, value);
    const n = group.children.length;
    group.children.forEach((child, i) => {
      const local = clamp01(value * (n + 3) - i);
      child.visible = local > 0.001;
      child.scale.setScalar(child.position.lengthSq() > 0 ? Math.max(0.001, local * (2 - local)) : 1);
    });
  };

  return {
    scene,
    camera,
    resize({ width, height }) {
      view = { width, height };
      portrait = clamp01((1.35 - width / height) / 0.9);
      camera.fov = lerp(33, 50, portrait);
      shadowAt = -1;
    },
    dispose: around.dispose,
    update({ p, time }) {
      uniforms.uTime.value = time;

      // The twelve milestones; ConstructionPage.jsx uses the same numbers.
      // 1-2: clear the plot and set it out.
      const cleared = span(p, 0.045, 0.085);
      show(scrub, 1 - cleared);
      scrub.scale.y = Math.max(0.001, 1 - cleared);
      show(survey, p > 0.06 && p < 0.2 ? 1 : 0);
      survey.scale.y = span(p, 0.06, 0.085) || 0.001;
      chalk.opacity = span(p, 0.08, 0.105) * (1 - span(p, 0.125, 0.16));
      show(marks, chalk.opacity);

      // 3: dig. Lids shrink away, spoil heaps grow; later the pits are backfilled.
      const backfill = span(p, 0.305, 0.335);
      lids.forEach((lid, i) => {
        const open = span(p, 0.115 + i * 0.004, 0.135 + i * 0.004) * (1 - backfill);
        lid.scale.setScalar(Math.max(0.001, 1 - open));
        lid.visible = open < 0.999;
      });
      show(pits, p > 0.11 && p < 0.34 ? 1 : 0);
      mounds.forEach((heap, i) => {
        rise(heap, span(p, 0.12 + i * 0.006, 0.175 + i * 0.006) * (1 - backfill));
        heap.position.y = 0.3 * heap.scale.y - 0.02;
      });

      // 4-5: footings and pedestals, then the steel.
      footings.forEach((footing, i) => {
        show(footing, p < 0.34 ? span(p, 0.195 + i * 0.004, 0.215 + i * 0.004) : 0);
        footing.scale.y = Math.max(0.001, span(p, 0.195 + i * 0.004, 0.235 + i * 0.004));
      });
      let ringCount = 0;
      let barCount = 0;
      COLUMNS.forEach(([x, z], c) => {
        const tied = span(p, 0.23 + c * 0.003, 0.29 + c * 0.003);
        // Lower cage, then the upper one above the first slab.
        const upperStage = p > 0.44 && x < 3;
        const bottom = upperStage ? Y1 + 0.22 : -0.9;
        const full = upperStage ? Y2 + 0.45 : Y0 + 1.7;
        const amount = upperStage ? span(p, 0.445, 0.46) * (p < 0.485 ? 1 : 0) : tied * (p < 0.395 ? 1 : 0);
        if (amount <= 0.001) return;
        const top = lerp(bottom, full, amount);
        [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]].forEach(([dx, dz]) => {
          dummy.position.set(x + dx, bottom, z + dz);
          dummy.scale.set(1, top - bottom, 1);
          dummy.updateMatrix();
          cages.setMatrixAt(barCount, dummy.matrix);
          barCount += 1;
        });
        dummy.scale.set(1, 1, 1);
        for (let y = bottom + 0.12, n = 0; y < top && n < RINGS; y += 0.3, n += 1) {
          dummy.position.set(x, y, z);
          dummy.updateMatrix();
          rings.setMatrixAt(ringCount, dummy.matrix);
          ringCount += 1;
        }
      });
      cages.count = barCount;
      rings.count = ringCount;
      cages.instanceMatrix.needsUpdate = true;
      rings.instanceMatrix.needsUpdate = true;
      show(cages, barCount);
      show(rings, ringCount);
      show(plinth, p > 0.3 && p < 0.37 ? 1 : 0);
      plinth.scale.y = span(p, 0.3, 0.325) || 0.001;
      rise(base, span(p, 0.33, 0.36));
      base.position.y = 0.23 * base.scale.y;

      // 6: columns, beams and the first floor slab.
      lower.forEach((column, i) => rise(column, span(p, 0.36 + i * 0.0015, 0.385 + i * 0.0015)));
      const pour = (mesh, value) => {
        if (show(mesh, value) > 0.001) mesh.scale.x = value;
      };
      const form = ({ forms, grid }, ready, laid, poured, struck) => {
        show(forms, span(p, ready, ready + 0.012) * (p < struck ? 1 : 0));
        const steelLaid = span(p, laid, laid + 0.016);
        show(grid, p < poured ? steelLaid : 0);
        grid.count = Math.ceil(steelLaid * grid.instanceMatrix.count);
      };
      show(beams[0], span(p, 0.39, 0.405));
      form(form1, 0.395, 0.405, 0.45, 0.5);
      pour(slab1, span(p, 0.425, 0.45));
      upper.forEach((column, i) => rise(column, span(p, 0.455 + i * 0.0015, 0.475 + i * 0.0015)));

      // 7-8: brickwork below, then the roof is cast, then the upper walls.
      planes.brickLower.constant = Y0 - 0.02 + span(p, 0.495, 0.57) * (G + 0.05);
      show(beams[1], span(p, 0.575, 0.59));
      form(form2, 0.575, 0.59, 0.635, 0.69);
      pour(slab2, span(p, 0.61, 0.635));
      planes.brickUpper.constant = Y1 + 0.2 + span(p, 0.635, 0.675) * (F + 0.05);
      planes.parapet.constant = Y2 + 0.2 + span(p, 0.665, 0.69) * 0.6;
      // 9: services first, then plaster climbs the whole house.
      planes.skin.constant = span(p, 0.705, 0.765) * (Y2 + 0.3);
      show(walls, p > 0.493 ? 1 : 0);

      grow(scaffold, span(p, 0.485, 0.515) * (1 - span(p, 0.865, 0.89)));
      grow(services, span(p, 0.68, 0.705) * (p < 0.765 ? 1 : 0));
      // 10: windows and doors.
      fit(joinery, span(p, 0.775, 0.83));
      show(rooms, p > 0.66 ? 1 : 0);

      // 11: exterior finishing.
      const painted = span(p, 0.835, 0.875);
      skins.forEach((mat) => mat.color.copy(color.copy(raw).lerp(paintWhite, painted)));
      skin.color.lerp(paintBeige, painted * 0.25);
      deck.color.copy(edge).lerp(paintWhite, painted * 0.6);
      grow(stoneWall, span(p, 0.845, 0.88));
      fit(timber, span(p, 0.855, 0.895));
      const railed = span(p, 0.85, 0.885);
      show(railing, railed);
      railing.children.forEach((child, i) => { child.visible = railed * railing.children.length > i; });
      grow(trim, span(p, 0.875, 0.905));
      fit(lights, span(p, 0.87, 0.9));
      glow.emissiveIntensity = span(p, 0.89, 0.93) * 1.6;
      lamp.emissiveIntensity = 0.2 + span(p, 0.89, 0.93) * 0.9;

      // 12: drive, compound wall and garden.
      grow(drive, span(p, 0.9, 0.925));
      grow(compound, span(p, 0.91, 0.94));
      grow(lawn, span(p, 0.925, 0.965));

      const stir = span(p, 0.11, 0.13) * (1 - span(p, 0.19, 0.22))
        + 0.6 * span(p, 0.49, 0.5) * (1 - span(p, 0.67, 0.7))
        + 0.5 * cleared * (1 - span(p, 0.1, 0.11));
      dust.forEach((puff) => {
        const { x, z, phase, size } = puff.userData;
        const drift = calm ? 0.5 : (time * 0.12 + phase) % 1;
        puff.visible = stir > 0.01;
        puff.position.set(x + drift * 1.6, 0.25 + drift * 1.1, z);
        puff.scale.setScalar(size * (0.6 + drift));
        puff.material.opacity = stir * 0.3 * Math.sin(drift * Math.PI);
      });

      // One viewpoint, swinging a little to show depth; identical at the start and the end.
      const swing = calm ? 0 : Math.sin(Math.PI * clamp01(p / 0.96));
      // Both comparison photographs use the finished house's viewpoint.
      const settle = centred ? 1 : span(p, 0.855, 0.955);
      const azimuth = turn + 0.42 - swing * 0.3;
      // A phone is narrow: stand further off, so the whole house stays in the frame.
      const reach = lerp(lerp(27, 45, portrait), lerp(29, 56, portrait), settle) - swing * 1.5;
      const height = lerp(lerp(7.2, 9.5, portrait) + swing * 1.6, lerp(2.5, 4, portrait), settle);
      eye.set(Math.sin(azimuth) * reach, height, Math.cos(azimuth) * reach);
      camera.position.copy(eye);
      camera.lookAt(0, lerp(2.5, height, settle), 0.8);
      // Keeping the camera level and sliding the picture, as an architect's lens does.
      const { width, height: tall } = view;
      const aside = centred ? 0 : -width * 0.15 * (1 - portrait);
      const drop = (centred ? 0 : -tall * 0.1 * portrait) - tall * lerp(0.1, 0.06, portrait) * settle;
      camera.setViewOffset(width, tall, aside, drop, width, tall);

      // Redraw shadows only while something on the site is changing.
      if (Math.abs(p - shadowAt) > 0.0006) {
        renderer.shadowMap.needsUpdate = true;
        shadowAt = p;
      }
    },
  };
}
