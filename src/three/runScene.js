import * as THREE from 'three';
import { disposeScene } from './kit';

/**
 * Runs one scene on one canvas. It renders only while `isVisible()` is true,
 * and lowers the resolution if the device cannot keep up.
 */
export default async function runScene({ canvas, create, options, getTarget, isVisible, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  // Every tier keeps shadows: without them nothing stands on the ground.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(window.devicePixelRatio || 1, options.quality === 'high' ? 1.75 : 1.4);
  renderer.setPixelRatio(ratio);

  let world;
  try {
    world = await create({ ...options, renderer });
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  const size = { width: 1, height: 1 };

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    size.width = Math.max(1, box.width);
    size.height = Math.max(1, box.height);
    renderer.setSize(size.width, size.height, false);
    world.camera.aspect = size.width / size.height;
    world.resize?.(size);
    world.camera.updateProjectionMatrix();
  }
  resize();
  // Let the graphics driver build the shaders in the background, so the page stays responsive.
  world.update({ p: getTarget(), time: 0, dt: 0, size });
  await renderer.compileAsync(world.scene, world.camera).catch(() => {});
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement);

  let progress = getTarget();
  let last = performance.now();
  let time = 0;
  let slowFrames = 0;
  let measured = 0;

  renderer.setAnimationLoop((now) => {
    const elapsed = (now - last) / 1000;
    last = now;
    if (!isVisible()) return;
    const dt = Math.min(elapsed, 0.05);
    time += dt;
    const target = getTarget();
    progress += (target - progress) * (1 - Math.exp(-Math.min(elapsed, 0.25) * 7));
    if (Math.abs(target - progress) < 0.0002) progress = target;

    world.update({ p: progress, time, dt, size });
    if (world.render) world.render(renderer);
    else renderer.render(world.scene, world.camera);
    onFrame(progress, target);

    measured += 1;
    if (elapsed > 0.03 && elapsed < 0.5) slowFrames += 1;
    if (measured === 60) {
      if (slowFrames > 36 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.8);
        renderer.setPixelRatio(ratio);
        resize();
      }
      measured = 0;
      slowFrames = 0;
    }
  });

  return {
    world,
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      world.dispose?.();
      disposeScene(world.scene);
      renderer.dispose();
    },
  };
}
