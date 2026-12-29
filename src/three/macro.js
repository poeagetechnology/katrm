import * as THREE from 'three';

/**
 * Depth of field for a close-up: everything on layer 0 is drawn small and blurred, then
 * the subject (layer 1) is drawn sharp on top. Costs less than a full-screen DoF pass.
 */
export const SUBJECT = 1;

export function createMacro() {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const material = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: target.texture }, uRadius: { value: new THREE.Vector2() }, uAmount: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D uMap; uniform vec2 uRadius; uniform float uAmount; varying vec2 vUv;
      void main(){
        // Golden-angle disc: an even blur with round bokeh.
        vec3 sum = vec3(0.);
        for (int i = 0; i < 28; i++) {
          float r = sqrt((float(i) + .5) / 28.), a = float(i) * 2.39996;
          sum += texture2D(uMap, vUv + vec2(cos(a), sin(a)) * r * uRadius).rgb;
        }
        float edge = smoothstep(.95, .35, length(vUv - .5));
        gl_FragColor = vec4(sum / 28. * mix(1., .82 + .18 * edge, uAmount), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const screen = new THREE.Scene().add(quad);
  const flat = new THREE.OrthographicCamera();
  const size = new THREE.Vector2();

  return {
    /** `amount` 0..1 is the strength of the blur; at 0 the scene is drawn normally. */
    render(renderer, scene, camera, amount) {
      if (amount < 0.02) {
        camera.layers.enableAll();
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      const width = Math.max(2, Math.round(size.x / 3));
      const height = Math.max(2, Math.round(size.y / 3));
      if (target.width !== width || target.height !== height) target.setSize(width, height);

      camera.layers.set(0);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      material.uniforms.uAmount.value = amount;
      material.uniforms.uRadius.value.set((26 * amount) / size.x, (26 * amount) / size.y);
      renderer.render(screen, flat);

      const { background } = scene;
      scene.background = null;
      renderer.autoClear = false;
      renderer.clearDepth();
      camera.layers.set(SUBJECT);
      renderer.render(scene, camera);
      renderer.autoClear = true;
      scene.background = background;
      camera.layers.enableAll();
    },
    dispose() {
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}

/**
 * A water droplet. It bends the sky behind it upside down, as real dew does, with a
 * bright rim and a sharp glint from the sun.
 */
export function dropMaterial(sky, sun) {
  return new THREE.ShaderMaterial({
    uniforms: { uSky: { value: sky }, uSun: { value: sun } },
    transparent: true,
    vertexShader: `varying vec3 vNormal; varying vec3 vView;
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vView = normalize(world.xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `uniform sampler2D uSky; uniform vec3 uSun; varying vec3 vNormal; varying vec3 vView;
      vec3 look(vec3 d){
        vec2 uv = vec2(atan(d.z, d.x) * .1591549 + .5, asin(clamp(d.y, -1., 1.)) * .3183099 + .5);
        return texture2D(uSky, uv).rgb;
      }
      void main(){
        vec3 n = normalize(vNormal);
        float facing = max(dot(n, -vView), 0.);
        float rim = pow(1. - facing, 3.);
        vec3 inside = look(refract(vView, n, .72) * vec3(1., -1., 1.)) * vec3(.82, .98, .72);
        vec3 colour = mix(inside, look(reflect(vView, n)) * 1.4, rim);
        colour += vec3(1., .97, .9) * pow(max(dot(reflect(vView, n), uSun), 0.), 90.) * 6.;
        colour += vec3(.55, .62, .4) * pow(max(dot(n, vec3(0., -1., 0.)), 0.), 3.) * .6;
        gl_FragColor = vec4(colour, .55 + rim * .4);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
