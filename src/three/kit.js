import * as THREE from 'three';

export const clamp01 = (value) => Math.min(1, Math.max(0, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
/** Eased 0..1 progress of `p` through the window a..b. */
export const span = (p, a, b) => smooth(clamp01((p - a) / (b - a)));

/** Seeded random numbers, so every visitor sees the same scene. */
export function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTexture(width, height, draw, { srgb = true, repeat } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

/** Speckled surface texture for soil, plaster, asphalt and similar. */
export function grainTexture(base, specks, { size = 512, count = 9000, max = 2.2, repeat = [1, 1], seed = 5 } = {}) {
  const random = seeded(seed);
  return canvasTexture(size, size, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < count; i += 1) {
      ctx.globalAlpha = 0.08 + random() * 0.4;
      ctx.fillStyle = specks[Math.floor(random() * specks.length)];
      const r = 0.4 + random() * max;
      ctx.fillRect(random() * size, random() * size, r, r);
    }
    ctx.globalAlpha = 1;
  }, { repeat });
}

/** Round, soft-edged dot used for glows and dust. */
export function glowTexture(color = '255,255,255') {
  return canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${color},1)`);
    g.addColorStop(0.25, `rgba(${color},.45)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** Adds uniforms and vertex code to a built-in material. */
export function patchVertex(material, uniforms, head, body, extra) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${head}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`);
    extra?.(shader);
  };
  return material;
}

/** Cylinder between two points. */
export function rod(a, b, radius, material, segments = 8) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), segments), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  mesh.castShadow = true;
  return mesh;
}

export function disposeScene(scene) {
  scene.traverse((object) => {
    object.geometry?.dispose();
    [object.material, object.customDepthMaterial].flat().filter(Boolean).forEach((material) => {
      Object.values(material).forEach((value) => value?.isTexture && value.dispose());
      material.dispose();
    });
    if (object.isInstancedMesh) object.dispose();
    object.skeleton?.dispose();
    object.shadow?.map?.dispose();
  });
  scene.environment?.dispose?.();
  scene.background?.dispose?.();
}
