// The film finish: multisampled HDR render, a gentle bloom on sun glints, filmic tone mapping, then a colour grade,
// vignette and a whisper of grain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, shadowTint: { value: new THREE.Vector3(1, 1, 1) }, highTint: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, contrast: { value: 1 }, vignette: { value: 0.28 }, grain: { value: 0.028 }, time: { value: 0 }, aspect: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 shadowTint; uniform vec3 highTint; uniform float sat; uniform float contrast; uniform float vignette; uniform float grain; uniform float time; uniform float aspect; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(shadowTint, highTint, smoothstep(0.15, 0.85, l));
    c = mix(vec3(l), c, sat);
    c = (c - 0.5) * contrast + 0.5;
    vec2 q = (vUv - 0.5) * vec2(aspect, 1.0); c *= 1.0 - vignette * smoothstep(0.35, 1.05, length(q));
    c += (hash(vUv * 1000.0 + time) - 0.5) * grain;
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }`,
};

export function buildPost(renderer, scene, camera, Q, grade) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: Q.msaa });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  let bloom = null;
  if (Q.bloom) { bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.28, 0.55, 0.92); composer.addPass(bloom); }
  composer.addPass(new OutputPass());
  const gradePass = new ShaderPass(GradeShader);
  gradePass.uniforms.shadowTint.value.fromArray(grade.shadow); gradePass.uniforms.highTint.value.fromArray(grade.high);
  gradePass.uniforms.sat.value = grade.sat; gradePass.uniforms.contrast.value = grade.contrast;
  composer.addPass(gradePass);
  return {
    composer, grade: gradePass,
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); gradePass.uniforms.aspect.value = w / h; },
    render(t) { gradePass.uniforms.time.value = t % 100; composer.render(); },
    dispose() { composer.dispose(); rt.dispose(); },
  };
}
