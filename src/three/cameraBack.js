/*
 * The working back of the camera. The rear of the real model is cut out along the door
 * line, so the door that swings is the camera's own leather and there is no solid wall
 * left behind it. All sizes are in the model's units (metres).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, seeded } from './kit';

const DOOR = { x0: -0.047, x1: 0.047, y0: 0.0058, y1: 0.0548, z: -0.0125 };
export const HINGE_X = DOOR.x1; // hinged on the cartridge side
export const FILM_Z = -0.0113; // the film plane, between the guide rails and the pressure plate
export const FILM_Y = 0.0302;
export const FILM_HEIGHT = 0.035;

/** Splits the triangles behind `DOOR.z` along the door outline: [door, everything else]. */
export function cutDoor(geometry) {
  const names = Object.keys(geometry.attributes);
  const sizes = names.map((name) => geometry.attributes[name].itemSize);
  const index = geometry.index;
  const read = (i) => names.flatMap((name, k) => {
    const attribute = geometry.attributes[name];
    return Array.from({ length: sizes[k] }, (_, c) => attribute.getComponent(i, c));
  });
  const offset = sizes.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0);
  const door = [];
  const rest = [];
  const fan = (out, polygon) => {
    for (let i = 2; i < polygon.length; i += 1) out.push(polygon[0], polygon[i - 1], polygon[i]);
  };
  // Keeps the part of a polygon where `side(vertex) >= 0`.
  const clip = (polygon, side) => {
    const kept = [];
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length];
      const da = side(a);
      const db = side(b);
      if (da >= 0) kept.push(a);
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db);
        kept.push(a.map((value, k) => value + (b[k] - value) * t));
      }
    });
    return kept;
  };
  const planes = [
    (v) => v[offset] - DOOR.x0,
    (v) => DOOR.x1 - v[offset],
    (v) => v[offset + 1] - DOOR.y0,
    (v) => DOOR.y1 - v[offset + 1],
  ];
  const count = index ? index.count : geometry.attributes.position.count;
  for (let t = 0; t < count; t += 3) {
    let polygon = [0, 1, 2].map((k) => read(index ? index.getX(t + k) : t + k));
    if (polygon.some((v) => v[offset + 2] > DOOR.z)) {
      fan(rest, polygon);
      continue;
    }
    for (const side of planes) {
      const outside = clip(polygon, (v) => -side(v));
      if (outside.length > 2) fan(rest, outside);
      polygon = clip(polygon, side);
      if (polygon.length < 3) break;
    }
    if (polygon.length > 2) fan(door, polygon);
  }
  return [door, rest].map((vertices) => {
    const out = new THREE.BufferGeometry();
    let at = 0;
    names.forEach((name, k) => {
      const data = new Float32Array(vertices.length * sizes[k]);
      vertices.forEach((v, i) => { for (let c = 0; c < sizes[k]; c += 1) data[i * sizes[k] + c] = v[at + c]; });
      out.setAttribute(name, new THREE.BufferAttribute(data, sizes[k]));
      at += sizes[k];
    });
    return out;
  });
}

/** A strip of unexposed film with sprocket holes. */
const leaderTexture = () => canvasTexture(512, 320, (ctx) => {
  ctx.fillStyle = '#6a4330';
  ctx.fillRect(0, 0, 512, 320);
  ctx.globalCompositeOperation = 'destination-out';
  for (let x = 10; x < 512; x += 32) {
    [14, 282].forEach((y) => {
      ctx.beginPath();
      ctx.roundRect(x, y, 16, 24, 4);
      ctx.fill();
    });
  }
  ctx.globalCompositeOperation = 'source-over';
});

/** Fine horizontal brush marks: what makes a flat steel plate read as steel rather than a screen. */
const brushed = () => canvasTexture(512, 360, (ctx) => {
  ctx.fillStyle = '#8c8c8e';
  ctx.fillRect(0, 0, 512, 360);
  const random = seeded(31);
  for (let i = 0; i < 2400; i += 1) {
    ctx.fillStyle = random() > 0.5 ? `rgba(255,255,255,${random() * 0.14})` : `rgba(0,0,0,${random() * 0.2})`;
    ctx.fillRect(random() * 560 - 48, random() * 360, 24 + random() * 190, 1);
  }
  ctx.fillStyle = 'rgba(20,20,22,.55)';
  ctx.font = '600 15px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('35 mm  ·  24 × 36', 256, 338);
});

export function buildBack(bodyMesh) {
  const [doorGeometry, rest] = cutDoor(bodyMesh.geometry);
  bodyMesh.geometry.dispose();
  bodyMesh.geometry = rest;

  const paint = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wall = paint('#191a1b', 0.82, 0.25);
  const black = paint('#0b0b0c', 0.55, 0.5);
  const chrome = paint('#d8d4cb', 0.26, 1);
  const felt = paint('#101010', 1);
  const group = new THREE.Group();
  const add = (parent, geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (parent, material, w, h, d, x, y, z) => add(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  const drum = (parent, material, radius, height, x, y, z, segments = 32) => add(parent, new THREE.CylinderGeometry(radius, radius, height, segments), material, x, y, z);

  // ---- The chamber ----
  const midY = (DOOR.y0 + DOOR.y1) / 2;
  const w = DOOR.x1 - DOOR.x0;
  const h = DOOR.y1 - DOOR.y0;
  const depth = 0.022;
  const midZ = -0.0152 + depth / 2;
  box(group, wall, w + 0.003, 0.0015, depth, 0, DOOR.y1 + 0.0002, midZ);
  box(group, wall, w + 0.003, 0.0015, depth, 0, DOOR.y0 - 0.0002, midZ);
  [DOOR.x0 - 0.0002, DOOR.x1 + 0.0002].forEach((x) => box(group, wall, 0.0015, h, depth, x, midY, midZ));
  box(group, wall, w + 0.003, h, 0.001, 0, midY, -0.0152 + depth);

  // Film gate: shutter curtain behind a machined frame, with rails for the film to ride on.
  box(group, felt, 0.037, 0.026, 0.001, 0, FILM_Y, -0.0072);
  for (let i = -5; i <= 5; i += 1) box(group, black, 0.0009, 0.026, 0.0004, i * 0.0033, FILM_Y, -0.0078);
  [-1, 1].forEach((s) => {
    box(group, black, 0.044, 0.0036, 0.004, 0, FILM_Y + s * 0.0148, -0.0085);
    box(group, black, 0.0036, 0.026, 0.004, s * 0.0202, FILM_Y, -0.0085);
    box(group, chrome, 0.05, 0.0011, 0.0016, 0, FILM_Y + s * 0.0184, -0.0108);
    box(group, chrome, 0.05, 0.0007, 0.0012, 0, FILM_Y + s * 0.0156, -0.0106);
    [-0.021, 0.021].forEach((x) => {
      const screw = drum(group, chrome, 0.0011, 0.0008, x, FILM_Y + s * 0.0214, -0.007, 16);
      screw.rotation.x = Math.PI / 2;
    });
  });

  // Sprocket shaft that drives the film.
  drum(group, chrome, 0.0026, 0.044, -0.024, FILM_Y, -0.0078);
  [-0.0165, 0.0165].forEach((y) => {
    drum(group, chrome, 0.0034, 0.0022, -0.024, FILM_Y + y, -0.0078);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const tooth = box(group, chrome, 0.0007, 0.0012, 0.0011, -0.024 + Math.sin(a) * 0.0037, FILM_Y + y, -0.0078 - Math.cos(a) * 0.0037);
      tooth.rotation.y = -a;
    }
  });

  // ---- Take-up spool ----
  const takeup = new THREE.Group();
  takeup.position.set(-0.0362, FILM_Y, -0.0064);
  group.add(takeup);
  drum(takeup, black, 0.0046, 0.041, 0, 0, 0);
  [-0.0198, 0.0198].forEach((y) => drum(takeup, chrome, 0.0078, 0.0013, 0, y, 0));
  drum(takeup, paint('#5a3a2a', 0.3, 0.2), 0.0057, FILM_HEIGHT, 0, 0, 0);
  box(takeup, chrome, 0.0012, 0.037, 0.0012, 0, 0, -0.0056);
  drum(takeup, chrome, 0.0022, 0.004, 0, 0.0222, 0, 16);

  // ---- The 35 mm cartridge ----
  const cartridge = new THREE.Group();
  cartridge.position.set(0.0361, FILM_Y, -0.0058);
  group.add(cartridge);
  const label = canvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = '#173d31';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#b39358';
    ctx.fillRect(0, 186, 512, 20);
    ctx.fillStyle = '#faf9f5';
    ctx.font = '800 66px Manrope, sans-serif';
    [0, 256].forEach((x) => ctx.fillText('KATRM', x + 14, 112));
    ctx.font = '700 36px Manrope, sans-serif';
    [0, 256].forEach((x) => ctx.fillText('400 · 36', x + 18, 164));
  });
  const can = drum(cartridge, new THREE.MeshStandardMaterial({ map: label, roughness: 0.38, metalness: 0.45 }), 0.0087, 0.036, 0, 0, 0, 40);
  can.rotation.y = 2.2;
  [-0.019, 0.019].forEach((y) => drum(cartridge, chrome, 0.0091, 0.0026, 0, y, 0, 40));
  const knob = drum(cartridge, black, 0.0034, 0.0044, 0, -0.022, 0, 12);
  drum(cartridge, chrome, 0.0016, 0.0016, 0, 0.0208, 0, 16);
  // The felt-lined mouth the film comes out of.
  box(cartridge, chrome, 0.0042, 0.036, 0.0022, -0.0072, 0, -0.0062);
  box(cartridge, felt, 0.0012, 0.036, 0.0024, -0.0092, 0, -0.0062);

  // ---- The leader, already threaded from the cartridge to the spool ----
  const leader = add(
    group,
    new THREE.PlaneGeometry(0.0625, FILM_HEIGHT),
    new THREE.MeshStandardMaterial({ map: leaderTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.25, metalness: 0.15 }),
    -0.0042, FILM_Y, FILM_Z + 0.0005,
  );

  // ---- The door ----
  const door = new THREE.Group();
  door.position.set(HINGE_X, 0, -0.0162);
  doorGeometry.translate(-HINGE_X, 0, 0.0162);
  const skin = new THREE.Mesh(doorGeometry, bodyMesh.material);
  skin.castShadow = true;
  door.add(skin);
  const inner = new THREE.Group();
  inner.position.set(-HINGE_X, 0, 0.0162);
  door.add(inner);
  const rounded = (parent, material, sw, sh, sd, radius, x, y, z) => add(parent, new RoundedBoxGeometry(sw, sh, sd, 3, radius), material, x, y, z);
  box(inner, paint('#161617', 0.62, 0.35), w - 0.001, h - 0.001, 0.0012, 0, midY, -0.0149);
  // A rolled lip round the door: it catches the light and gives the leaf its depth.
  const lip = paint('#2a2a2c', 0.34, 0.85);
  [-1, 1].forEach((s) => {
    rounded(inner, lip, w - 0.001, 0.0022, 0.0024, 0.0008, 0, midY + s * (h / 2 - 0.0016), -0.014);
    rounded(inner, lip, 0.0022, h - 0.0046, 0.0024, 0.0008, s * (w / 2 - 0.0016), midY, -0.014);
  });
  // Pressure plate on two leaf springs, with felt light seals either side.
  const steel = brushed();
  const plate = new THREE.MeshStandardMaterial({ map: steel, roughnessMap: steel, color: '#d4d4d8', roughness: 0.62, metalness: 0.9 });
  [-0.0135, 0.0135].forEach((x) => rounded(inner, lip, 0.0052, 0.038, 0.0006, 0.0002, x, FILM_Y, -0.0142));
  rounded(inner, plate, 0.047, 0.0315, 0.0014, 0.0006, 0, FILM_Y, -0.01325);
  [-1, 1].forEach((s) => [-1, 1].forEach((t) => {
    const rivet = drum(inner, chrome, 0.00085, 0.0005, s * 0.0135, FILM_Y + t * 0.0174, -0.0137, 14);
    rivet.rotation.x = Math.PI / 2;
  }));
  [-0.034, 0.034].forEach((x) => box(inner, felt, 0.0032, h - 0.008, 0.0009, x, midY, -0.0139));
  // The catch that drops into the body when the door closes.
  rounded(inner, chrome, 0.0022, 0.008, 0.0036, 0.0006, DOOR.x0 + 0.0042, midY, -0.0126);
  group.add(door);

  // The latch on the body: it slides down to free the door.
  const latch = new THREE.Group();
  latch.position.set(DOOR.x0 - 0.0036, midY, -0.0168);
  rounded(latch, chrome, 0.0046, 0.013, 0.0016, 0.0007, 0, 0, 0);
  for (let i = -3; i <= 3; i += 1) box(latch, black, 0.0034, 0.00045, 0.0004, 0, i * 0.0012, -0.00095);
  group.add(latch);
  const release = (amount) => { latch.position.y = midY - amount * 0.0055; };

  // Hinge barrel.
  [-0.016, 0, 0.016].forEach((y) => drum(group, chrome, 0.0014, 0.012, HINGE_X + 0.0006, midY + y, -0.0167, 16));

  return { group, door, takeup, knob, leader, release };
}
