import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { texture } from './assets';
import SUNS from './suns.json';

/**
 * A photographed place around the scene (see tools/prepare-environments.cjs).
 *
 * The photograph is projected back onto a flat ground out to `radius` metres and stands
 * upright beyond it, so the land has real parallax as the camera moves. The same
 * photograph lights the materials, and its sun casts the shadows.
 */

/** GLSL shared with anything that has to meet the photograph exactly. */
export const PHOTO_GLSL = `
  uniform sampler2D uPhoto; uniform mat3 uTurn; uniform float uHeight, uRadius;
  vec2 photoUv(vec3 d){
    vec3 e = uTurn * d;
    return vec2(atan(e.z, e.x) * .15915494 + .5, asin(clamp(e.y, -1., 1.)) * .31830989 + .5);
  }
  // Which way the photographer looked to see what is now seen from o along d.
  vec3 photoLook(vec3 o, vec3 d){
    vec3 c = vec3(0., uHeight, 0.);
    if (d.y < 0.) {
      vec3 hit = o - d * (o.y / d.y);
      if (dot(hit.xz, hit.xz) < uRadius * uRadius) return normalize(hit - c);
    }
    vec3 oc = o - c;
    float b = dot(oc, d);
    return normalize(oc + d * (sqrt(max(b * b - dot(oc, oc) + uRadius * uRadius, 0.)) - b));
  }`;

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** A small copy of an image: its colours are the photograph's, blurred. */
export function sampleImage(image, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  return { canvas, pixels: ctx.getImageData(0, 0, width, height).data };
}

/** Average linear colour of an image. */
export function meanColor(image) {
  const { pixels } = sampleImage(image, 16, 16);
  const sum = [0, 0, 0];
  for (let i = 0; i < pixels.length; i += 4) {
    for (let c = 0; c < 3; c += 1) sum[c] += linear(pixels[i + c] / 255);
  }
  return new THREE.Color(...sum.map((v) => v / (pixels.length / 4)));
}

/** The light of a photograph, without its picture. */
export async function lightFrom(renderer, name) {
  const hdr = await new HDRLoader().loadAsync(`/assets/environments/${name}.hdr`);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(hdr).texture;
  pmrem.dispose();
  hdr.dispose();
  const sun = SUNS[name];
  return {
    environment,
    sun: { direction: new THREE.Vector3(...sun.direction), color: new THREE.Color(...sun.color), irradiance: sun.irradiance },
  };
}

export async function surroundings(renderer, name, { small = false, yaw = 0, height = 1.7, radius = 55 } = {}) {
  const [light, photo] = await Promise.all([
    lightFrom(renderer, name),
    texture(`environments/${name}${small ? '-small' : ''}.jpg`, { anisotropy: 1 }),
  ]);
  // No mip levels: they would draw a seam where the panorama joins itself.
  photo.generateMipmaps = false;
  photo.minFilter = THREE.LinearFilter;
  photo.wrapS = THREE.RepeatWrapping;

  const turn = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(-yaw));
  light.sun.direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

  const blurred = sampleImage(photo.image, 256, 128);
  const soft = new THREE.CanvasTexture(blurred.canvas);
  soft.colorSpace = THREE.SRGBColorSpace;
  soft.wrapS = THREE.RepeatWrapping;
  soft.generateMipmaps = false;
  soft.minFilter = THREE.LinearFilter;

  const uniforms = {
    uPhoto: { value: photo }, uTurn: { value: turn }, uHeight: { value: height }, uRadius: { value: radius },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vWorld;
      void main(){
        vWorld = position + cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: `${PHOTO_GLSL}
      varying vec3 vWorld;
      void main(){
        vec3 d = normalize(vWorld - cameraPosition);
        gl_FragColor = vec4(texture2D(uPhoto, photoUv(photoLook(cameraPosition, d))).rgb, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;

  const at = new THREE.Vector3();
  /** The photograph's colour on the ground at (x, z), for grass and other things standing on it. */
  const colorAt = (x, z, target = new THREE.Color()) => {
    at.set(x, -height, z).normalize().applyMatrix3(turn);
    const px = Math.floor(((Math.atan2(at.z, at.x) / (Math.PI * 2) + 0.5) % 1) * 255.9);
    const py = Math.floor((0.5 - Math.asin(at.y) / Math.PI) * 127.9);
    const i = (py * 256 + px) * 4;
    return target.setRGB(linear(blurred.pixels[i] / 255), linear(blurred.pixels[i + 1] / 255), linear(blurred.pixels[i + 2] / 255));
  };

  return {
    ...light,
    sky,
    soft,
    photo,
    uniforms,
    colorAt,
    /** Light the scene with this place. */
    apply(scene, intensity = 1) {
      scene.add(sky);
      scene.environment = light.environment;
      scene.environmentRotation.set(0, yaw, 0);
      scene.environmentIntensity = intensity;
    },
    dispose() {
      soft.dispose();
      photo.dispose();
    },
  };
}

/** The colour of a photograph averaged along one height (`lift` radians above level). */
function bandColor(image, lift) {
  const { pixels } = sampleImage(image, 64, 128);
  const row = Math.round((0.5 - lift / Math.PI) * 127);
  const sum = [0, 0, 0];
  for (let x = 0; x < 64; x += 1) {
    for (let c = 0; c < 3; c += 1) sum[c] += linear(pixels[(row * 64 + x) * 4 + c] / 255);
  }
  return new THREE.Color(...sum.map((v) => v / 64));
}

/**
 * Several places passed on a long road: their photographs blend into one another far away.
 * `stops`: [{ name, yaw }]. `blend(a, b, t)` shows a mix of two of them.
 */
export async function journeyPlaces(renderer, stops, { small = false } = {}) {
  const places = await Promise.all(stops.map(async ({ name, yaw = 0 }) => {
    const [light, photo] = await Promise.all([
      lightFrom(renderer, name),
      texture(`environments/${name}${small ? '-small' : ''}.jpg`, { anisotropy: 1 }),
    ]);
    photo.generateMipmaps = false;
    photo.minFilter = THREE.LinearFilter;
    photo.wrapS = THREE.RepeatWrapping;
    light.sun.direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    return {
      ...light,
      yaw,
      photo,
      turn: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(-yaw)),
      haze: bandColor(photo.image, 0.02),
      ground: bandColor(photo.image, -0.16),
    };
  }));
  const uniforms = {
    uFrom: { value: places[0].photo }, uTo: { value: places[0].photo },
    uTurnFrom: { value: places[0].turn }, uTurnTo: { value: places[0].turn }, uMix: { value: 0 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vDir;
      void main(){
        vDir = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
      }`,
    fragmentShader: `uniform sampler2D uFrom, uTo; uniform mat3 uTurnFrom, uTurnTo; uniform float uMix;
      varying vec3 vDir;
      vec2 at(mat3 turn, vec3 d){
        vec3 e = turn * d;
        return vec2(atan(e.z, e.x) * .15915494 + .5, asin(clamp(e.y, -1., 1.)) * .31830989 + .5);
      }
      void main(){
        vec3 d = normalize(vDir);
        vec3 colour = texture2D(uFrom, at(uTurnFrom, d)).rgb;
        if (uMix > 0.) colour = mix(colour, texture2D(uTo, at(uTurnTo, d)).rgb, uMix);
        gl_FragColor = vec4(colour, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;

  return {
    places,
    sky,
    blend(a, b, t) {
      uniforms.uFrom.value = places[a].photo;
      uniforms.uTo.value = places[b].photo;
      uniforms.uTurnFrom.value = places[a].turn;
      uniforms.uTurnTo.value = places[b].turn;
      uniforms.uMix.value = t;
    },
    dispose() {
      places.forEach((place) => {
        place.photo.dispose();
        place.environment.dispose();
      });
    },
  };
}
