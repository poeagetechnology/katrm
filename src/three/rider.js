import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { model } from './assets';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);

function tube(a, b, radius, material, radiusEnd = radius) {
  const from = V(...a);
  const to = V(...b);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusEnd, radius, from.distanceTo(to), 14), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y, to.sub(from).normalize());
  mesh.castShadow = true;
  return mesh;
}

const curveTube = (points, radius, material, segments = 24) => {
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), segments, radius, 8), material);
  mesh.castShadow = true;
  return mesh;
};

const R = 0.36;
const CRANK = V(-0.08, 0.3, 0);

function buildBike(root, materials, grip) {
  const { frame, black, steel, alloy, rubber, leather, bag } = materials;
  const rear = [-0.53, R, 0];
  const front = [0.57, R, 0];
  const c = CRANK.toArray();
  const seatTop = [-0.25, 0.9, 0];
  const headTop = [0.34, 0.95, 0];
  const headLow = [0.38, 0.8, 0];
  const { x: gx, y: gy, z: gz } = grip;

  const wheels = [rear, front].map(([x, y]) => {
    const wheel = new THREE.Group();
    wheel.position.set(x, y, 0);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(R - 0.03, 0.03, 14, 72), rubber);
    const tread = new THREE.TorusGeometry(R - 0.004, 0.006, 4, 90);
    [-0.014, 0.014].forEach((z) => {
      const knobs = new THREE.Mesh(tread, rubber);
      knobs.position.z = z;
      wheel.add(knobs);
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.068, 0.014, 8, 64), black);
    const braking = new THREE.Mesh(new THREE.TorusGeometry(R - 0.066, 0.006, 6, 64), alloy);
    braking.position.z = 0.016;
    wheel.add(tyre, rim, braking);
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      const b = a + (i % 2 ? 0.5 : -0.5);
      wheel.add(tube([Math.cos(a) * 0.026, Math.sin(a) * 0.026, i % 2 ? 0.035 : -0.035], [Math.cos(b) * (R - 0.072), Math.sin(b) * (R - 0.072), 0], 0.0018, steel));
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 16), alloy);
    hub.rotation.x = Math.PI / 2;
    const rotor = new THREE.Mesh(new THREE.RingGeometry(0.052, 0.082, 36), steel);
    rotor.position.z = -0.048;
    wheel.add(hub, rotor);
    wheel.traverse((part) => { part.castShadow = true; });
    root.add(wheel);
    return wheel;
  });

  root.add(
    // Frame
    tube(c, seatTop, 0.022, frame), tube(c, headLow, 0.034, frame, 0.03), tube([-0.21, 0.82, 0], [0.34, 0.93, 0], 0.022, frame),
    tube(headLow, headTop, 0.032, frame),
    tube([c[0], c[1], 0.04], [rear[0], rear[1], 0.062], 0.014, frame), tube([c[0], c[1], -0.04], [rear[0], rear[1], -0.062], 0.014, frame),
    tube([-0.22, 0.83, 0.02], [rear[0], rear[1], 0.062], 0.011, frame), tube([-0.22, 0.83, -0.02], [rear[0], rear[1], -0.062], 0.011, frame),
    // Suspension fork: chrome stanchions into black sliders.
    tube([0.385, 0.78, 0.062], [0.46, 0.62, 0.062], 0.017, alloy), tube([0.385, 0.78, -0.062], [0.46, 0.62, -0.062], 0.017, alloy),
    tube([0.46, 0.62, 0.064], [front[0], front[1], 0.064], 0.026, black), tube([0.46, 0.62, -0.064], [front[0], front[1], -0.064], 0.026, black),
    tube([0.385, 0.785, -0.085], [0.385, 0.785, 0.085], 0.02, black),
    // Seat post, stem, handlebar
    tube(seatTop, [-0.275, 1.0, 0], 0.015, alloy), tube(headTop, [0.34, gy - 0.04, 0], 0.016, black), tube([0.34, gy - 0.04, 0], [gx + 0.03, gy - 0.008, 0], 0.018, black),
    curveTube([[gx, gy, -gz - 0.02], [gx + 0.035, gy - 0.008, -gz * 0.55], [gx + 0.035, gy - 0.008, gz * 0.55], [gx, gy, gz + 0.02]], 0.012, black),
  );
  [-gz, gz].forEach((z) => {
    root.add(tube([gx, gy, z - 0.055], [gx, gy, z + 0.055], 0.019, rubber));
    // Brake levers reach down in front of the fingers.
    root.add(curveTube([[gx + 0.03, gy - 0.004, z * 0.66], [gx + 0.085, gy - 0.014, z * 0.76], [gx + 0.075, gy - 0.05, z * 0.9]], 0.006, alloy, 8));
    // Cables loop from the bar down to the brakes.
    root.add(curveTube([[gx + 0.04, gy - 0.005, z * 0.55], [gx + 0.13, gy - 0.05, z * 0.3], [0.45, 0.86, z * 0.2], [z > 0 ? 0.55 : -0.5, z > 0 ? 0.42 : 0.5, z > 0 ? 0.07 : -0.07]], 0.004, rubber, 30));
  });

  // Saddle, shaped from a top view and a little padding.
  const shape = new THREE.Shape();
  shape.moveTo(0.14, 0);
  shape.bezierCurveTo(0.1, 0.03, 0.02, 0.028, -0.04, 0.05);
  shape.bezierCurveTo(-0.14, 0.09, -0.15, 0.02, -0.14, 0);
  shape.bezierCurveTo(-0.15, -0.02, -0.14, -0.09, -0.04, -0.05);
  shape.bezierCurveTo(0.02, -0.028, 0.1, -0.03, 0.14, 0);
  const saddleGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 });
  saddleGeometry.rotateX(Math.PI / 2);
  const saddle = new THREE.Mesh(saddleGeometry, leather);
  saddle.position.set(-0.27, 1.045, 0);
  saddle.castShadow = true;
  root.add(saddle);

  // Water bottle on the down tube.
  root.add(tube([0.04, 0.45, 0], [0.17, 0.59, 0], 0.036, alloy), tube([0.17, 0.59, 0], [0.19, 0.615, 0], 0.018, black));
  // Touring rack and bags, as in the journey photographs.
  root.add(tube([-0.33, 0.8, 0.06], [-0.82, 0.78, 0.06], 0.008, alloy), tube([-0.33, 0.8, -0.06], [-0.82, 0.78, -0.06], 0.008, alloy));
  [-0.155, 0.155].forEach((z) => {
    const pannier = new THREE.Mesh(new RoundedBoxGeometry(0.27, 0.29, 0.12, 4, 0.045), bag);
    pannier.position.set(-0.65, 0.6, z);
    pannier.castShadow = true;
    const lid = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.08, 0.13, 3, 0.035), bag);
    lid.position.set(-0.65, 0.735, z);
    root.add(pannier, lid);
    [-0.07, 0.07].forEach((x) => root.add(tube([-0.65 + x, 0.778, z + Math.sign(z) * 0.066], [-0.65 + x, 0.64, z + Math.sign(z) * 0.066], 0.006, black)));
  });
  const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 8, 20), bag);
  roll.rotation.x = Math.PI / 2;
  roll.position.set(-0.66, 0.862, 0);
  roll.castShadow = true;
  root.add(roll);
  [-0.08, 0.08].forEach((z) => {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.071, 0.006, 6, 24), black);
    strap.position.set(-0.66, 0.862, z);
    root.add(strap);
  });

  // Chainset with teeth, chain and rear sprockets.
  const cranks = new THREE.Group();
  cranks.position.copy(CRANK);
  [[0.095, 0.058], [0.07, 0.048]].forEach(([r, z]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 48), alloy);
    ring.position.z = z;
    cranks.add(ring);
    for (let i = 0; i < 36; i += 1) {
      const a = (i / 36) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.011, 0.004), alloy);
      tooth.position.set(Math.cos(a) * (r + 0.008), Math.sin(a) * (r + 0.008), z);
      tooth.rotation.z = a - Math.PI / 2;
      cranks.add(tooth);
    }
  });
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    cranks.add(tube([0, 0, 0.055], [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.058], 0.008, black));
  }
  cranks.add(tube([0, 0, 0.085], [0.17, 0, 0.085], 0.014, black), tube([0, 0, -0.085], [-0.17, 0, -0.085], 0.014, black));
  root.add(cranks);
  root.add(curveTube([[CRANK.x, CRANK.y + 0.1, 0.058], [rear[0], R + 0.046, 0.058], [rear[0] - 0.045, R, 0.058], [rear[0], R - 0.046, 0.058], [-0.43, 0.22, 0.058], [CRANK.x, CRANK.y - 0.1, 0.058], [CRANK.x + 0.09, CRANK.y, 0.058], [CRANK.x, CRANK.y + 0.1, 0.058]], 0.0055, steel, 80));
  for (let i = 0; i < 4; i += 1) {
    const sprocket = new THREE.Mesh(new THREE.TorusGeometry(0.045 - i * 0.006, 0.0035, 5, 28), steel);
    sprocket.position.set(rear[0], R, 0.052 - i * 0.008);
    root.add(sprocket);
  }
  const pedals = [1, -1].map((side) => {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.085), black);
    pedal.castShadow = true;
    root.add(pedal);
    return { side, pedal };
  });
  return { wheels, cranks, pedals };
}

/* ---------- Helmet and glasses ----------
 * Authored in the character's own rest-pose space (metres, y up, +z the way the face
 * looks) and then handed to the head bone, so they follow every movement of the head.
 */
const SKULL = V(0, 1.722, -0.01);
const SHELL = V(0.113, 0.108, 0.138);
// Height of the helmet's lower edge, relative to its centre, going round from the front.
const rimAt = (turn) => {
  const side = Math.abs(Math.sin(turn));
  const back = Math.max(0, -Math.cos(turn));
  return -0.004 - 0.046 * side ** 1.5 - 0.04 * back;
};

function shellPoint(turn, rise, scale = 1, out = V(0, 0, 0)) {
  const low = Math.asin(THREE.MathUtils.clamp(rimAt(turn) / SHELL.y, -0.9, 0.9));
  const lift = low + (Math.PI / 2 - low) * rise;
  return out.set(
    SKULL.x + Math.sin(turn) * Math.cos(lift) * SHELL.x * scale,
    SKULL.y + Math.sin(lift) * SHELL.y * scale,
    SKULL.z + Math.cos(turn) * Math.cos(lift) * SHELL.z * scale,
  );
}

/** A grid over the shell, coloured by `paint(x, z, rise)`. */
function shellGeometry(scale, paint) {
  const AROUND = 96;
  const UP = 28;
  const position = [];
  const color = [];
  const place = [];
  const index = [];
  const point = V(0, 0, 0);
  for (let j = 0; j <= UP; j += 1) {
    for (let i = 0; i <= AROUND; i += 1) {
      shellPoint((i / AROUND) * Math.PI * 2, j / UP, scale, point);
      position.push(point.x, point.y, point.z);
      const x = (point.x - SKULL.x) / SHELL.x;
      const z = (point.z - SKULL.z) / SHELL.z;
      place.push(x, z);
      const shade = paint(x, z, j / UP);
      color.push(shade.r, shade.g, shade.b);
      if (j < UP && i < AROUND) {
        const at = j * (AROUND + 1) + i;
        const up = at + AROUND + 1;
        index.push(at, at + 1, up, at + 1, up + 1, up);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute('aPlace', new THREE.Float32BufferAttribute(place, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Cuts the vents per pixel, so their edges stay smooth: [distance off centre, width, back, front]. */
function cutVents(material) {
  const slots = [[0.18, 0.1, -0.74, 0.86], [0.52, 0.11, -0.7, 0.8], [0.8, 0.085, -0.56, 0.5]];
  const test = slots.map(([at, width, from, to]) => {
    const n = (value) => value.toFixed(3);
    const along = `(vPlace.y - ${n((from + to) / 2)}) / ${n((to - from) / 2)}`;
    return `if (abs(abs(vPlace.x) - ${n(at)}) < ${n(width)} * (1.0 - pow(${along}, 2.0))) discard;`;
  }).join('\n');
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aPlace; varying vec2 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = aPlace;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPlace;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${test}`);
  };
  return material;
}

function buildHeadwear() {
  const group = new THREE.Group();
  const ivory = new THREE.Color('#efeee8');
  const forest = new THREE.Color('#173d31');
  const shell = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: '#141617', roughness: 0.55, side: THREE.DoubleSide });
  // Long vents run front to back, with shorter ones low on the sides.
  const outer = new THREE.Mesh(shellGeometry(1, (x, z, rise) => (rise < 0.14 ? forest : ivory)), cutVents(shell));
  // The dark foam liner that shows through the vents.
  const liner = new THREE.Mesh(shellGeometry(0.91, () => black.color), black);
  outer.castShadow = true;
  group.add(outer, liner);

  const rim = Array.from({ length: 72 }, (_, i) => shellPoint((i / 72) * Math.PI * 2, 0, 0.995));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 144, 0.0045, 6, true), black));

  // Straps in front of and behind each ear, joining under the chin.
  [-1, 1].forEach((side) => {
    group.add(curveTube([[0.097 * side, 1.69, 0.016], [0.094 * side, 1.628, 0.028], [0.068 * side, 1.562, 0.056], [0.032 * side, 1.537, 0.086], [0, 1.532, 0.093]], 0.0032, black, 28));
    group.add(curveTube([[0.098 * side, 1.672, -0.052], [0.099 * side, 1.632, -0.012], [0.094 * side, 1.628, 0.028]], 0.0032, black, 12));
  });

  // Wraparound glasses: a tinted shield with a slim frame.
  const WRAP = 0.108;
  const REACH = 0.98;
  const lensPoint = (u, v) => {
    const turn = u * REACH;
    const notch = Math.max(0, 1 - Math.abs(u) / 0.16) * 0.012; // room for the nose
    const height = 0.042 - 0.012 * u * u;
    const bottom = 1.657 - height / 2 + notch;
    const y = bottom + v * (1.657 + height / 2 - bottom);
    return V(Math.sin(turn) * WRAP * 0.93, y, -0.004 + Math.cos(turn) * WRAP * 1.04);
  };
  const lensGeometry = new THREE.PlaneGeometry(1, 1, 48, 6);
  const at = lensGeometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const p = lensPoint(at.getX(i) * 2, at.getY(i) + 0.5);
    at.setXYZ(i, p.x, p.y, p.z);
  }
  lensGeometry.computeVertexNormals();
  const tint = new THREE.MeshPhysicalMaterial({ color: '#2a3430', roughness: 0.06, metalness: 0.85, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.5 });
  group.add(new THREE.Mesh(lensGeometry, tint));
  const brow = Array.from({ length: 25 }, (_, i) => lensPoint((i / 12) - 1, 1.04).toArray());
  group.add(curveTube(brow, 0.0028, black, 48));
  [-1, 1].forEach((side) => {
    const hinge = lensPoint(side, 0.9).toArray();
    group.add(curveTube([hinge, [0.102 * side, 1.668, 0.02], [0.101 * side, 1.66, -0.028], [0.092 * side, 1.64, -0.048]], 0.0028, black, 16));
  });
  return group;
}

/**
 * The cyclist: the CC0 character from public/assets/models/rider, already posed for
 * this bicycle. Tries the model suited to the device, then the other one.
 */
async function loadCharacter(light) {
  const files = ['rider/rider.glb', 'rider/rider-mobile.glb'];
  if (light) files.reverse();
  for (const file of files) {
    try {
      return await model(file);
    } catch (error) {
      console.warn(`Could not load ${file}`, error);
    }
  }
  return null; // The bicycle still rides; the rest of the scene is unaffected.
}

const UP = V(0, 1, 0);

/** Where the posed hands close, averaged left and right (see tools/dress-rider.cjs). */
function handsOf(character) {
  const rest = character.asset?.extras?.grips ?? character.parser?.json.asset.extras?.grips;
  let skinned = null;
  character.scene.traverse((part) => { if (part.isSkinnedMesh) skinned = part; });
  if (!rest || !skinned) return { x: 0.383, y: 1.049, z: 0.3 };
  const mixer = new THREE.AnimationMixer(character.scene);
  const clip = THREE.AnimationClip.findByName(character.animations, 'KATRM_Pedal') ?? character.animations[0];
  if (clip) mixer.clipAction(clip).play();
  mixer.setTime(0);
  character.scene.updateMatrixWorld(true);
  const { bones, boneInverses } = skinned.skeleton;
  const at = ['Left', 'Right'].map((side) => {
    const i = bones.findIndex((bone) => bone.name === `${side}Hand`);
    return V(...rest[side.toLowerCase()]).applyMatrix4(skinned.bindMatrix).applyMatrix4(boneInverses[i]).applyMatrix4(bones[i].matrixWorld);
  });
  mixer.stopAllAction();
  return { x: (at[0].x + at[1].x) / 2, y: (at[0].y + at[1].y) / 2, z: Math.abs(at[0].z - at[1].z) / 2 };
}

/**
 * Bicycle and rider facing +x, wheels on y = 0, sizes in metres.
 * `ride(distance, pedalled)` turns the wheels by the distance covered; the pedalling animation
 * is set from the crank angle, so the feet stay on the pedals forwards and backwards.
 */
export async function buildRider({ light = false } = {}) {
  const root = new THREE.Group();
  const materials = {
    frame: new THREE.MeshPhysicalMaterial({ color: '#1f4a3b', roughness: 0.3, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.1 }),
    black: new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.42, metalness: 0.35 }),
    steel: new THREE.MeshStandardMaterial({ color: '#c9ced2', roughness: 0.24, metalness: 1 }),
    alloy: new THREE.MeshStandardMaterial({ color: '#aab1b6', roughness: 0.3, metalness: 0.95 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#141516', roughness: 0.92 }),
    leather: new THREE.MeshStandardMaterial({ color: '#1c1a19', roughness: 0.6 }),
    bag: new THREE.MeshStandardMaterial({ color: '#39443c', roughness: 0.8 }),
  };
  const character = await loadCharacter(light);
  const bike = buildBike(root, materials, character ? handsOf(character) : { x: 0.383, y: 1.049, z: 0.3 });
  let mixer = null;
  let duration = 1;
  let head = null;
  const rest = new THREE.Quaternion();
  const axis = V(0, 1, 0);
  const turned = new THREE.Quaternion();

  if (character) {
    const body = character.scene;
    root.add(body);
    let skinned = null;
    body.traverse((part) => {
      if (!part.isSkinnedMesh) return;
      skinned = part;
      part.castShadow = true;
      part.receiveShadow = true;
      part.frustumCulled = false;
      part.material.side = THREE.FrontSide;
    });
    mixer = new THREE.AnimationMixer(body);
    const clip = THREE.AnimationClip.findByName(character.animations, 'KATRM_Pedal') ?? character.animations[0];
    if (clip) {
      duration = clip.duration;
      mixer.clipAction(clip).play();
      mixer.setTime(0);
    }

    body.updateMatrixWorld(true);
    const bones = skinned.skeleton.bones;
    head = bones.find((bone) => bone.name === 'Head');
    if (head) {
      const headwear = buildHeadwear();
      // From rest-pose space into the head bone's own space.
      headwear.applyMatrix4(skinned.skeleton.boneInverses[bones.indexOf(head)].clone().multiply(skinned.bindMatrix));
      head.add(headwear);
      rest.copy(head.quaternion);
      axis.copy(UP).applyQuaternion(head.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    }
  }

  return {
    root,
    /** Turns the head, in radians about the vertical. */
    look(angle) {
      head?.quaternion.copy(rest).premultiply(turned.setFromAxisAngle(axis, angle));
    },
    ride(distance, pedalled = distance) {
      bike.wheels.forEach((wheel) => { wheel.rotation.z = -distance / R; });
      const turn = -pedalled * 1.6; // the cranks stand still while the rider freewheels
      bike.cranks.rotation.z = turn;
      bike.pedals.forEach(({ side, pedal }) => {
        const a = turn + (side > 0 ? 0 : Math.PI);
        // The platform sits just under the sole of the shoe.
        pedal.position.set(CRANK.x + Math.cos(a) * 0.17, CRANK.y + Math.sin(a) * 0.17 + 0.012, 0.125 * side);
      });
      // One revolution of the cranks is one loop of the animation.
      mixer?.setTime((((-turn / (2 * Math.PI)) % 1 + 1) % 1) * duration);
    },
  };
}
