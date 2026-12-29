import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Loaders for the files in public/assets. All are CC0 (see public/assets/CREDITS.md).
 * The browser caches the files, so returning to a page is quick.
 */
const base = '/assets';

export function texture(path, { srgb = true, repeat, anisotropy = 8 } = {}) {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(`${base}/${path}`, (map) => {
      if (srgb) map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = anisotropy;
      if (repeat) {
        map.wrapS = THREE.RepeatWrapping;
        map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(...repeat);
      }
      resolve(map);
    }, undefined, reject);
  });
}

/** Colour, normal and roughness maps for one surface. */
export async function surface(name, repeat = [1, 1]) {
  const [map, normalMap, roughnessMap] = await Promise.all([
    texture(`textures/${name}/diff.jpg`, { repeat }),
    texture(`textures/${name}/nor.jpg`, { srgb: false, repeat }),
    texture(`textures/${name}/rough.jpg`, { srgb: false, repeat }),
  ]);
  return { map, normalMap, roughnessMap };
}

export async function material(name, repeat, options) {
  return new THREE.MeshStandardMaterial({ ...(await surface(name, repeat)), ...options });
}

/** `model('name')` loads models/name/name.gltf; a path ending in .glb loads that file. */
export function model(name) {
  const path = name.endsWith('.glb') ? name : `${name}/${name}.gltf`;
  return new GLTFLoader().loadAsync(`${base}/models/${path}`);
}
