import * as THREE from 'three';
import { canvasTexture, clamp01, lerp, seeded, smooth, span } from './kit';
import { model } from './assets';
import { lightFrom } from './surroundings';
import { buildBack, FILM_HEIGHT, FILM_Y, FILM_Z } from './cameraBack';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** When each part of the story happens. The page uses the same numbers. */
export const TIMELINE = { door: 0.4, film: 0.58, gallery: 0.85, prints: 0.95 };
const DOOR_ANGLE = (105 * Math.PI) / 180;
const REAR = -3.6; // yaw that shows the back, turned a little so the chamber has depth

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

/** Draws `image` to fill the box, cropping what does not fit. */
function cover(ctx, image, x, y, w, h) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
}

const FRAME = 480; // pixels of film per photograph

/** The exposed film: dark base, real sprocket holes and a photograph per frame. */
function filmTexture(images) {
  const width = Math.min(8192, images.length * FRAME);
  const step = width / images.length;
  const texture = canvasTexture(width, 384, (ctx) => {
    ctx.clearRect(0, 0, width, 384);
    ctx.fillStyle = '#35231a';
    ctx.fillRect(0, 0, width, 384);
    // The strip runs from the camera towards its tip, so the first photograph is painted last.
    [...images].reverse().forEach((image, i) => {
      const x = i * step;
      cover(ctx, image, x + 12, 62, step - 24, 260);
      ctx.fillStyle = '#e2b46a';
      ctx.font = '600 17px Manrope, sans-serif';
      ctx.fillText(`KATRM 400   ▸ ${String(images.length - i).padStart(2, '0')}`, x + 14, 345);
    });
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    for (let x = 10; x < width; x += step / 8) {
      [16, 354].forEach((y) => {
        ctx.beginPath();
        ctx.roundRect(x, y, step / 8 - 26, y === 16 ? 26 : 18, 5);
        ctx.fill();
      });
    }
    ctx.globalCompositeOperation = 'source-over';
  });
  texture.wrapS = THREE.RepeatWrapping; // the roll keeps feeding, so the strip never breaks
  return texture;
}

/** A paper print with a white border. */
function printTexture(image) {
  return canvasTexture(640, 500, (ctx) => {
    ctx.fillStyle = '#fdfcf8';
    ctx.fillRect(0, 0, 640, 500);
    cover(ctx, image, 24, 24, 592, 400);
    const random = seeded(9);
    for (let i = 0; i < 2600; i += 1) {
      ctx.fillStyle = `rgba(90,70,40,${random() * 0.05})`;
      ctx.fillRect(random() * 640, random() * 500, 2, 2);
    }
  });
}

const softShadow = () => canvasTexture(256, 256, (ctx) => {
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(23,34,29,.42)');
  g.addColorStop(0.55, 'rgba(23,34,29,.16)');
  g.addColorStop(1, 'rgba(23,34,29,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
});

/** A seven-bladed aperture seen through the front glass. `set(0..1)` opens it. */
function aperture() {
  const uniforms = { uOpen: { value: 0.6 }, uFade: { value: 1 } };
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.4, 64), new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec2 vAt; void main(){ vAt = position.xy / .4; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uOpen, uFade; varying vec2 vAt;
      void main(){
        float r = length(vAt), a = atan(vAt.y, vAt.x);
        float slice = 6.2831853 / 7.;
        float edge = r * cos(mod(a, slice) - slice * .5);   // distance to a heptagon's side
        float hole = mix(.16, .74, uOpen);
        if (edge < hole) discard;
        // Each blade overlaps the next, so shade them in turn with a bright lip.
        float blade = fract((a + (r - hole) * 1.3) / slice);
        vec3 colour = vec3(.035, .04, .047) + blade * .05 + smoothstep(.04, 0., edge - hole) * .22 + smoothstep(.05, 0., blade) * .12;
        gl_FragColor = vec4(colour, uFade * .96 * smoothstep(1., .92, r));
      }`,
  }));
  return { mesh, set(open, fade) { uniforms.uOpen.value = open; uniforms.uFade.value = fade; } };
}

export default async function createCameraScene({ quality, calm, renderer, photos, onPick }) {
  const high = quality === 'high';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  // Reflections of a photographed studio: its softboxes are what shape metal, leather and glass.
  const studio = await lightFrom(renderer, 'studio_small_09');
  scene.environment = studio.environment;
  scene.environmentRotation.set(0, 0.7, 0);
  scene.environmentIntensity = 1.05;
  renderer.toneMappingExposure = 1.0;

  // One large soft key from the upper left, and a narrow rim from behind.
  const key = new THREE.DirectionalLight('#fff1dc', 1.7);
  key.position.set(-4, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  key.shadow.radius = 6;
  key.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight('#dbe9ff', 1.3);
  rim.position.set(5, 2.5, -4);
  scene.add(key, rim);

  const [gltf, images] = await Promise.all([model('Camera_01'), Promise.all(photos.map((photo) => loadImage(photo.src)))]);
  await document.fonts?.load('800 40px Manrope').catch(() => {});

  // ---- The camera ----
  const rig = new THREE.Group();
  const body = gltf.scene;
  const strap = body.getObjectByName('Camera_01_strap');
  if (strap) strap.visible = false;
  body.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = true;
    part.receiveShadow = true;
    part.material.envMapIntensity = 1.3;
    if (part.material.map) part.material.map.anisotropy = 8;
  });
  const SCALE = 21;
  body.scale.setScalar(SCALE);
  body.position.set(0, -0.038 * SCALE, -0.012 * SCALE);
  rig.add(body);
  const lens = V(0.008 * SCALE, -0.004 * SCALE, (0.071 - 0.012) * SCALE);
  const iris = aperture();
  iris.mesh.position.copy(lens);
  rig.add(iris.mesh);
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 48, 16, 0, Math.PI * 2, 0, 0.55),
    new THREE.MeshPhysicalMaterial({
      color: '#10141c', transparent: true, opacity: 0.2, roughness: 0.02, metalness: 0.4, clearcoat: 1, envMapIntensity: 3,
      iridescence: 1, iridescenceIOR: 1.5, depthWrite: false,
    }),
  );
  glass.rotation.x = Math.PI / 2;
  glass.position.set(lens.x, lens.y, lens.z - 0.52);
  glass.scale.setScalar(0.62);
  rig.add(glass);
  // The maker's plate, engraved on the leather beside the lens.
  rig.updateMatrixWorld(true);
  const surfaceHit = new THREE.Raycaster(V(lens.x + 0.98, lens.y - 0.4, 6), V(0, 0, -1)).intersectObject(body)[0];
  if (surfaceHit) {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.11),
      new THREE.MeshStandardMaterial({
        map: canvasTexture(512, 128, (ctx) => {
          ctx.clearRect(0, 0, 512, 128);
          ctx.fillStyle = '#d9b678';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '800 92px Manrope, sans-serif';
          ctx.fillText('KATRM', 256, 68);
        }),
        transparent: true, metalness: 0.8, roughness: 0.32,
      }),
    );
    plate.position.copy(surfaceHit.point).z += 0.006;
    rig.add(plate);
  }
  scene.add(rig);

  // ---- The back: door, chamber, cartridge and spool ----
  const bodyMesh = body.getObjectsByProperty('isMesh', true).find((mesh) => mesh.material.name === 'Camera_01_body');
  const back = buildBack(bodyMesh);
  body.add(back.group);
  const fill = new THREE.DirectionalLight('#fff4e4', 0);
  fill.position.set(1.5, 1, 6);
  scene.add(fill);

  // On the table: a wide soft falloff, a tight dark line where the body rests, and the key's shadow.
  const contact = new THREE.Group();
  const patches = [[6.4, 3.4, 0.62], [3.7, 1.15, 1]].map(([w, d, strength]) => {
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }),
    );
    patch.rotation.x = -Math.PI / 2;
    patch.userData.strength = strength;
    contact.add(patch);
    return patch;
  });
  const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.ShadowMaterial({ color: '#3a2a18', opacity: 0.2 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.002;
  table.receiveShadow = true;
  contact.add(table);
  contact.position.y = -0.83;
  scene.add(contact);

  // ---- The film ----
  // Its path begins at the cartridge mouth, runs through the gate and out of the open back.
  const PITCH = 0.1;
  rig.rotation.set(PITCH, REAR, 0);
  rig.updateMatrixWorld(true);
  const inside = (x, z) => body.localToWorld(V(x, FILM_Y, z));
  const filmMap = filmTexture(images);
  const curve = new THREE.CatmullRomCurve3([
    inside(0.0265, FILM_Z), inside(0.012, FILM_Z), inside(-0.004, -0.0125), inside(-0.018, -0.025),
    V(1.85, -0.25, 1.7), V(2.7, -0.85, 1.3), V(1.6, -1.45, 2.1), V(-0.2, -1.4, 2.6),
    V(-2.1, -1.3, 2.0), V(-3.6, -0.6, 0.9), V(-4.8, 0.3, -0.4),
  ], false, 'centripetal');
  const length = curve.getLength();
  const segments = 320;
  const HEIGHT = FILM_HEIGHT * SCALE;
  const STRIP = (images.length * HEIGHT * FRAME) / 384; // world length of all the frames
  const position = new Float32Array((segments + 1) * 6);
  const uv = new Float32Array((segments + 1) * 4);
  const index = [];
  const upright = V(0, 1, 0).applyQuaternion(rig.quaternion);
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    // Flat in the gate, then standing on edge and twisting gently as it travels.
    const free = smooth(clamp01((t - 0.12) / 0.2));
    const up = upright.clone().lerp(V(0, 1, 0), free).normalize().applyAxisAngle(tangent, Math.sin(t * 9) * 0.28 * free);
    position.set([
      point.x - up.x * HEIGHT * 0.5, point.y - up.y * HEIGHT * 0.5, point.z - up.z * HEIGHT * 0.5,
      point.x + up.x * HEIGHT * 0.5, point.y + up.y * HEIGHT * 0.5, point.z + up.z * HEIGHT * 0.5,
    ], i * 6);
    if (i < segments) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const filmGeometry = new THREE.BufferGeometry();
  filmGeometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  filmGeometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  filmGeometry.setIndex(index);
  filmGeometry.computeVertexNormals();
  const film = new THREE.Mesh(filmGeometry, new THREE.MeshPhysicalMaterial({
    map: filmMap, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.22, clearcoat: 0.8, envMapIntensity: 0.55,
    emissive: '#ffffff', emissiveMap: filmMap, emissiveIntensity: 0.28,
  }));
  // Where the loop turns back we see the film from behind: flip each frame so it still reads.
  film.material.onBeforeCompile = (shader) => {
    const n = images.length.toFixed(1);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 frameUv = vMapUv;
        if (dFdx(vMapUv.x) < 0.) frameUv.x = (floor(vMapUv.x * ${n}) + 1. - fract(vMapUv.x * ${n})) / ${n};
        vec4 frameColor = textureGrad(map, frameUv, dFdx(vMapUv), dFdy(vMapUv));
        diffuseColor *= frameColor;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= frameColor.rgb;');
  };
  film.frustumCulled = false;
  film.castShadow = true;
  scene.add(film);

  // ---- Prints: first a curved wall of photographs, then a spread on the table ----
  const random = seeded(12);
  const columns = Math.ceil(images.length / 2);
  // A tall screen lays the prints two across, so each one stays large enough to see and tap.
  const place = (i, tall) => {
    const across = tall ? 2 : columns;
    const down = Math.ceil(images.length / across);
    return V(((i % across) - (across - 1) / 2) * 1.55, ((down - 1) / 2 - Math.floor(i / across)) * 1.44, i * 0.012);
  };
  const prints = images.map((image, i) => {
    const group = new THREE.Group();
    const geometry = new THREE.PlaneGeometry(1.6, 1.25, 16, 2);
    const at = geometry.attributes.position;
    for (let v = 0; v < at.count; v += 1) at.setZ(v, at.getX(v) ** 2 * 0.035); // paper curls slightly
    geometry.computeVertexNormals();
    // Unlit and untoned, so every photograph keeps its true colours.
    const paper = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: printTexture(image), toneMapped: false }));
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.9), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }));
    shade.position.set(0.08, -0.12, -0.05);
    // The sheet's own thickness shows as a warm grey edge below and beside it.
    const edge = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#d8d0c0', toneMapped: false }));
    edge.position.set(0.007, -0.009, -0.012);
    group.add(shade, edge, paper);
    group.userData = {
      paper,
      jitter: V((random() - 0.5) * 0.24, (random() - 0.5) * 0.18, 0),
      tilt: (random() - 0.5) * 0.24,
    };
    scene.add(group);
    return group;
  });

  // ---- Clicking a print or a frame opens it ----
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hit = (event) => {
    const box = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const shown = prints.filter((print) => print.visible).map((print) => print.userData.paper);
    const paper = ray.intersectObjects(shown)[0];
    if (paper) return prints.findIndex((print) => print.userData.paper === paper.object);
    if (!film.visible) return -1;
    const frame = ray.intersectObject(film)[0];
    if (!frame?.uv) return -1;
    return images.length - 1 - (Math.floor(THREE.MathUtils.euclideanModulo(frame.uv.x, 1) * images.length) % images.length);
  };
  const onClick = (event) => {
    const picked = hit(event);
    if (picked >= 0) onPick?.(picked);
  };
  const onMove = (event) => { renderer.domElement.style.cursor = hit(event) >= 0 ? 'zoom-in' : 'grab'; };
  renderer.domElement.addEventListener('click', onClick);
  renderer.domElement.addEventListener('pointermove', onMove);

  // Camera viewpoints: [progress, rig yaw, rig pitch, on the lens, eye x, y, z, look x, y, z].
  // "On the lens" (0..1) measures the eye and the target from the front glass.
  const views = [
    [0, -0.42, 0.02, 1, 0.55, 0.62, 4.35, 0, 0.3, 0],
    [0.09, -0.14, 0, 1, 0.05, 0.2, 3.5, 0, 0.15, 0],
    [0.2, -0.55, 0.06, 0, 0, 1.1, 8.2, 0, -0.05, 0],
    [0.3, -2.0, 0.24, 0, 0, 1.3, 8.0, 0, -0.1, 0],
    [0.4, REAR, PITCH, 0, 0, 0.9, 7.4, 0, -0.1, 0],
    [0.54, REAR, PITCH, 0, 0, 0.8, 7.4, -0.1, -0.1, 0],
    [0.61, REAR, PITCH, 0, 0, 0.45, 6.4, 0, -0.12, 0],
    [0.73, REAR, PITCH, 0, 0, 0.7, 11.2, -0.2, -0.4, 0.6],
    [0.85, REAR, PITCH, 0, 0, 0.7, 11.2, -0.2, -0.4, 0.6],
    [0.9, REAR, PITCH, 0, 0, 0.3, 9.4, 0, 0, 0],
    [1, REAR, PITCH, 0, 0, 0.1, 9.8, 0, 0, 0],
  ];
  const eye = V(0, 0, 0);
  const look = V(0, 0, 0);
  const glassAt = V(0, 0, 0);
  const at = V(0, 0, 0);
  const arc = V(0, 0, 0);
  let portrait = 0;
  let aspect = 1.6;

  return {
    scene,
    camera,
    resize({ width, height }) {
      aspect = width / height;
      portrait = clamp01((1.25 - aspect) / 0.8);
      camera.fov = lerp(28, 46, portrait);
    },
    update({ p, time, size }) {
      let i = 1;
      while (i < views.length - 1 && p > views[i][0]) i += 1;
      const a = views[i - 1];
      const b = views[i];
      const t = smooth(clamp01((p - a[0]) / (b[0] - a[0])));
      const view = a.map((value, k) => lerp(value, b[k], t));
      const sway = calm ? 0 : Math.sin(time * 0.5) * 0.025 * (1 - span(p, 0.18, 0.26));
      rig.rotation.set(view[2], view[1] + sway, 0);

      // Wide screens: camera to the right of the heading. Phones: between heading and captions.
      const reveal = 1 - span(p, 0.1, 0.2);
      const shift = (1 - portrait) * lerp(0.14 * reveal + 0.02, 0.04, span(p, 0.55, 0.64));
      camera.setViewOffset(size.width, size.height, -size.width * shift, size.height * portrait * (0.04 - 0.17 * reveal), size.width, size.height);
      glassAt.copy(lens).applyEuler(rig.rotation).multiplyScalar(view[3]);
      // On a phone the opening macro stands further back, so the whole lens fits across.
      eye.set(view[4], view[5], view[6] * lerp(1, lerp(1.18, 1.5, reveal), portrait)).add(glassAt);
      look.set(view[7], view[8], view[9]).add(glassAt);
      camera.position.copy(eye);
      camera.lookAt(look);

      // Lens: the aperture stops down and opens again.
      const front = 1 - span(p, 0.2, 0.26);
      iris.mesh.visible = front > 0.01;
      iris.set(0.62 + Math.cos(span(p, 0.02, 0.18) * Math.PI * 3) * 0.3, front);
      iris.mesh.rotation.z = span(p, 0, 0.2) * 0.9;

      // The latch drops first, then the door swings out on its hinge.
      back.release(smooth(span(p, TIMELINE.door - 0.05, TIMELINE.door - 0.005)));
      const open = smooth(span(p, TIMELINE.door, TIMELINE.door + 0.13));
      back.door.rotation.y = -open * DOOR_ANGLE;
      fill.intensity = open * 1.1;

      // The film pays out of the cartridge, then advances frame by frame.
      const unroll = span(p, TIMELINE.film, TIMELINE.film + 0.14);
      const advance = clamp01((p - 0.7) / (TIMELINE.gallery - 0.7));
      const gone = span(p, TIMELINE.gallery, TIMELINE.gallery + 0.05);
      const shownLength = unroll * length;
      film.visible = unroll > 0.001 && gone < 0.999;
      back.leader.visible = unroll < 0.3;
      back.takeup.rotation.y = unroll * 5;
      back.knob.rotation.y = -unroll * 14 - advance * 10;
      filmGeometry.setDrawRange(0, Math.floor(unroll * segments) * 6);
      if (film.visible) {
        // Frame 1 leads out of the camera and each later frame follows it from the cartridge.
        const head = lerp(Math.min(shownLength, length * 0.6), length * 0.6 + STRIP * 0.8, advance);
        for (let n = 0; n <= segments; n += 1) {
          const u = 1 - (head - (n / segments) * length) / STRIP;
          uv.set([u, 0, u, 1], n * 4);
        }
        filmGeometry.attributes.uv.needsUpdate = true;
      }
      film.position.y = -gone * 2.6;
      rig.position.y = -gone * 0.6;
      rig.scale.setScalar(Math.max(0.001, 1 - gone));
      rig.visible = gone < 0.999;
      contact.visible = rig.visible;
      patches.forEach((patch) => { patch.material.opacity = patch.userData.strength * (1 - gone); });
      table.material.opacity = 0.2 * (1 - gone);
      // The key's shadow on the table follows the turning camera and its door.
      renderer.shadowMap.needsUpdate = true;

      // Gallery: photographs on a curved wall, the current one forward.
      const gallery = span(p, TIMELINE.gallery, TIMELINE.gallery + 0.05);
      const laid = span(p, TIMELINE.prints, TIMELINE.prints + 0.045);
      const current = clamp01((p - 0.87) / (TIMELINE.prints - 0.88)) * (images.length - 1);
      const viewWidth = 2 * Math.tan((camera.fov * Math.PI) / 360) * 9.6 * aspect;
      const tall = aspect < 0.8;
      const fit = Math.min(1, viewWidth / (tall ? 3.3 : Math.max(6.4, columns * 1.75)));
      prints.forEach((print, n) => {
        print.visible = gallery > 0.001;
        if (!print.visible) return;
        const offset = n - current;
        const angle = offset * 0.42;
        const focus = clamp01(1 - Math.abs(offset));
        arc.set(Math.sin(angle) * 5.6, 0.12, Math.cos(angle) * 4 - 3.6 + focus * 1.3);
        at.copy(arc).lerp(place(n, tall).add(print.userData.jitter).multiplyScalar(fit), laid);
        print.position.copy(at);
        print.position.y -= (1 - gallery) * (2.5 + n * 0.15);
        print.rotation.set(0, lerp(-angle * 0.8, 0, laid), lerp(0, print.userData.tilt, laid));
        const base = lerp(1 + focus * 0.45, 1, laid) * lerp(1, 0.72, portrait * (1 - laid));
        print.scale.setScalar(base * lerp(1, fit * 1.05, laid) * gallery);
      });
    },
    dispose() {
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('pointermove', onMove);
    },
  };
}
