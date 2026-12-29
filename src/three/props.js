import * as THREE from 'three';
import { canvasTexture, seeded } from './kit';

/** Gradient sky. Set `uniforms.top/horizon/glow` to change the time of day. */
export function skyDome(radius, sun) {
  const uniforms = {
    top: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    glow: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3(...sun).normalize() },
  };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, horizon, glow, sun; varying vec3 vDir;
      float wave(vec2 p){ return sin(p.x*3.1+sin(p.y*2.3))*sin(p.y*7.7+p.x*1.7)*.5+.5; }
      void main(){
        vec3 d = normalize(vDir);
        vec3 c = mix(horizon, top, pow(clamp(d.y*1.35, 0., 1.), .62));
        float near = max(dot(d, sun), 0.);
        c += glow * (pow(near, 5.) * .55 + pow(near, 60.) * .7);
        vec2 q = d.xz / (d.y + .28);
        float cloud = wave(q*1.3) * wave(q*2.9+4.) * wave(q*.6+1.);
        c = mix(c, horizon + glow*.22, smoothstep(.1,.55,cloud) * .5 * smoothstep(.02,.22,d.y));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

/** A cluster of leaves on a transparent background. */
export function leafTexture() {
  const random = seeded(21);
  return canvasTexture(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 15; i += 1) {
      const angle = random() * Math.PI * 2;
      const reach = 18 + random() * 62;
      const length = 50 + random() * 22;
      ctx.save();
      ctx.translate(128 + Math.cos(angle) * reach, 128 + Math.sin(angle) * reach);
      ctx.rotate(angle + (random() - 0.5) * 1.1);
      const shade = 0.62 + random() * 0.38;
      ctx.fillStyle = `rgb(${Math.round(255 * shade)},${Math.round(255 * shade)},${Math.round(236 * shade)})`;
      ctx.beginPath();
      ctx.moveTo(-length / 2, 0);
      ctx.bezierCurveTo(-length * 0.3, -length * 0.36, length * 0.22, -length * 0.34, length / 2, 0);
      ctx.bezierCurveTo(length * 0.22, length * 0.34, -length * 0.3, length * 0.36, -length / 2, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,220,.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-length / 2, 0);
      ctx.lineTo(length / 2, 0);
      ctx.stroke();
      ctx.restore();
    }
  });
}

/** A round crown made of leaf cards, shaded as one soft volume. */
function foliageGeometry(seed, cards) {
  const random = seeded(seed * 31);
  const position = [];
  const normal = [];
  const uv = [];
  const color = [];
  const index = [];
  const out = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < cards; i += 1) {
    out.set(random() * 2 - 1, random() * 1.5 - 0.45, random() * 2 - 1).normalize();
    const r = 0.5 + random() * 0.42;
    u.set(random() - 0.5, random() - 0.5, random() - 0.5).cross(out).normalize();
    v.crossVectors(out, u).add(out.clone().multiplyScalar((random() - 0.5) * 1.1)).normalize();
    const half = 0.3 + random() * 0.14;
    const shade = 0.4 + 0.6 * ((r - 0.5) / 0.42) * (0.55 + 0.45 * out.y);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t]) => {
      position.push(out.x * r + (u.x * s + v.x * t) * half, out.y * r + (u.y * s + v.y * t) * half, out.z * r + (u.z * s + v.z * t) * half);
      normal.push(out.x, out.y, out.z);
      uv.push((s + 1) / 2, (t + 1) / 2);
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

/** Rounded shrubs and tree crowns. `spots`: [{x,y,z,size,tall?}] */
export function shrubs(spots, { from = [0.27, 0.35, 0.13], to = [0.22, 0.4, 0.26], seed = 4, cards = 110 } = {}) {
  const random = seeded(seed);
  const mesh = new THREE.InstancedMesh(foliageGeometry(seed, cards), new THREE.MeshStandardMaterial({
    map: leafTexture(), alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.9, envMapIntensity: 0.3,
  }), spots.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  spots.forEach((spot, i) => {
    dummy.position.set(spot.x, spot.y + spot.size * 0.3, spot.z);
    dummy.scale.set(spot.size, spot.size * (spot.tall || 0.85), spot.size);
    dummy.rotation.y = random() * 6.3;
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const t = random();
    color.setHSL(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t);
    mesh.setColorAt(i, color);
  });
  mesh.castShadow = true;
  return mesh;
}

/** Coconut palm, about `height` units tall. */
export function palmParts(seed = 1) {
  const random = seeded(seed);
  const lean = 0.5 + random() * 0.5;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 3.2, 0), new THREE.Vector3(lean, 6.2, 0.1));
  const trunk = new THREE.TubeGeometry(curve, 14, 0.13, 7);
  const at = trunk.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const ring = Math.floor(i / 8);
    const c = curve.getPoint(ring / 14);
    const k = (1.45 - ring * 0.045) * (ring % 2 ? 1.05 : 0.96);
    at.setXYZ(i, c.x + (at.getX(i) - c.x) * k, at.getY(i), c.z + (at.getZ(i) - c.z) * k);
  }
  const position = [];
  const index = [];
  const fronds = 17;
  for (let f = 0; f < fronds; f += 1) {
    const angle = f * 2.4;
    const rise = 0.95 - (f / fronds) * 1.35;
    const length = 2.5 + random() * 0.5;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const spine = (t) => [t * length * 0.9, rise * t * 1.7 - t * t * 1.75];
    // Leaflets hang either side of each frond's spine.
    for (let k = 1; k < 17; k += 1) {
      const t = k / 17;
      const [r, y] = spine(t);
      const [r2, y2] = spine(t + 0.045);
      const reach = 0.62 * Math.sin(Math.PI * (0.16 + t * 0.8));
      [-1, 1].forEach((side) => {
        const tip = [r + 0.36, y - 0.3 * reach - 0.1, side * reach];
        const base = position.length / 3;
        [[r, y, 0], [r2, y2, 0], tip].forEach(([px, py, pz]) => {
          position.push(lean + px * cos - pz * sin, 6.2 + py, 0.1 + px * sin + pz * cos);
        });
        index.push(base, base + 1, base + 2);
      });
    }
  }
  const crown = new THREE.BufferGeometry();
  crown.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  crown.setIndex(index);
  crown.computeVertexNormals();
  return { trunk, crown };
}

/** One coconut frond: many narrow leaflets along a midrib, the stalk at the left. */
function frondTexture() {
  const random = seeded(33);
  return canvasTexture(512, 256, (ctx) => {
    ctx.clearRect(0, 0, 512, 256);
    ctx.lineCap = 'round';
    for (let i = 0; i < 74; i += 1) {
      const x = 26 + (i / 74) * 460 + random() * 5;
      const reach = 122 * Math.sin(Math.PI * (0.14 + (i / 74) * 0.78)) * (0.82 + random() * 0.22);
      [-1, 1].forEach((side) => {
        const tone = 0.7 + random() * 0.5;
        ctx.strokeStyle = `rgb(${Math.round(66 * tone)},${Math.round(98 * tone)},${Math.round(36 * tone)})`;
        ctx.lineWidth = 4.2 + random() * 2.4;
        ctx.beginPath();
        ctx.moveTo(x, 128);
        ctx.quadraticCurveTo(x + reach * 0.34, 128 + side * reach * 0.55, x + reach * (0.5 + random() * 0.2), 128 + side * reach);
        ctx.stroke();
      });
    }
    ctx.strokeStyle = '#8a8a3f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(500, 128);
    ctx.stroke();
  });
}

/** The crown of a palm as curved, drooping fronds. */
function frondCrown(seed) {
  const random = seeded(seed + 40);
  const lean = 0.5 + seeded(seed)() * 0.5;
  const position = [];
  const uv = [];
  const index = [];
  const FRONDS = 19;
  const STEPS = 9;
  for (let f = 0; f < FRONDS; f += 1) {
    const angle = f * 2.4 + random() * 0.4;
    const rise = 1.1 - (f / FRONDS) * 1.6 + (random() - 0.5) * 0.3;
    const length = 2.7 + random() * 0.8;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const twist = (random() - 0.5) * 0.5;
    const first = position.length / 3;
    for (let k = 0; k <= STEPS; k += 1) {
      const t = k / STEPS;
      const out = t * length * 0.9;
      const y = rise * t * 1.7 - t * t * 1.9;
      const half = 0.56;
      [-1, 1].forEach((side) => {
        // The leaflets fold up a little from the midrib, then hang with the frond.
        const z = side * half;
        position.push(lean + out * cos - z * sin, 6.2 + y + side * twist * half - 0.16 * Math.abs(side), 0.1 + out * sin + z * cos);
        uv.push(t, (side + 1) / 2);
      });
      position.push(lean + out * cos, 6.2 + y, 0.1 + out * sin);
      uv.push(t, 0.5);
      if (k) {
        const a = first + (k - 1) * 3;
        const b = first + k * 3;
        index.push(a, a + 2, b, b, a + 2, b + 2, a + 2, a + 1, b + 2, b + 2, a + 1, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** `spots`: [{x,y,z,size}] */
export function palms(spots, seed = 3) {
  const { trunk } = palmParts(seed);
  const crown = frondCrown(seed);
  const wood = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#a2896c', roughness: 1, emissive: '#2b2017' }), spots.length); // backlit trunks must not turn black
  const leaf = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ map: frondTexture(), alphaTest: 0.4, roughness: 0.65, side: THREE.DoubleSide }), spots.length);
  const random = seeded(seed + 9);
  const dummy = new THREE.Object3D();
  spots.forEach((spot, i) => {
    dummy.position.set(spot.x, spot.y, spot.z);
    dummy.rotation.y = random() * 6.3;
    dummy.scale.setScalar(spot.size);
    dummy.updateMatrix();
    wood.setMatrixAt(i, dummy.matrix);
    leaf.setMatrixAt(i, dummy.matrix);
  });
  wood.castShadow = true;
  leaf.castShadow = true;
  const group = new THREE.Group();
  group.add(wood, leaf);
  return group;
}
