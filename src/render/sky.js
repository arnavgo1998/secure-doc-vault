// Sky dome with drifting clouds, the light of each course, and the environment map it lends to every surface.
import * as THREE from 'three';

export const LIGHTS = {
  clear:    { top: '#3d7fd8', hor: '#cfe3f3', sun: '#fff3df', el: 50, az: -35, I: 8.0, hemi: 1.6, hs: '#bcd8ff', hg: '#5a6a38', cloud: 0.3,  fog: '#c6dcec', dens: 0.00085, exp: 0.82,
              grade: { shadow: [0.97, 1.0, 1.04], high: [1.03, 1.0, 0.96], sat: 1.05, contrast: 1.04 } },
  golden:   { top: '#4c77b6', hor: '#f3d3a8', sun: '#ffcf94', el: 17, az: 58, I: 7.6, hemi: 1.4, hs: '#ffdcb6', hg: '#5d5a34', cloud: 0.32, fog: '#e6d2b8', dens: 0.0009, exp: 0.88,
              grade: { shadow: [0.95, 0.97, 1.05], high: [1.07, 1.0, 0.9], sat: 1.08, contrast: 1.05 } },
  overcast: { top: '#7d8d9e', hor: '#d2d7da', sun: '#efefe8', el: 38, az: 20, I: 4.4, hemi: 2.1, hs: '#d4dde6', hg: '#4f5a36', cloud: 0.78, fog: '#bfc6ca', dens: 0.0013, exp: 0.86,
              grade: { shadow: [0.97, 1.0, 1.03], high: [1.0, 1.01, 1.02], sat: 0.93, contrast: 1.06 } },
  hazy:     { top: '#6a93c6', hor: '#e4e2d6', sun: '#fff0d4', el: 40, az: -60, I: 6.8, hemi: 1.8, hs: '#dfe4ea', hg: '#5e6a3a', cloud: 0.42, fog: '#dcdbcf', dens: 0.0011, exp: 0.84,
              grade: { shadow: [0.98, 0.99, 1.02], high: [1.04, 1.01, 0.97], sat: 0.98, contrast: 1.0 } },
};

const VS = `varying vec3 vDir; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vDir = wp.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * wp; gl_Position.z = gl_Position.w; }`;
const FS = `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float cloud; uniform float time; varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ s += a * vnoise(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
void main(){
  vec3 d = normalize(vDir); float y = max(d.y, 0.0);
  vec3 col = mix(hor, top, pow(y, 0.5));
  float sd = max(dot(d, sunDir), 0.0);
  col += sunCol * (pow(sd, 1600.0) * 30.0 + pow(sd, 24.0) * 0.3 + pow(sd, 4.0) * 0.1);
  if (d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.1) * 0.8; vec2 drift = vec2(time * 0.012, time * 0.004);
    float c = fbm(uv * 1.4 + drift); c = smoothstep(1.0 - cloud - 0.1, 1.0 - cloud + 0.32, c + 0.15);
    float thick = fbm(uv * 2.6 + drift * 1.3 + 3.1);
    float fade = smoothstep(0.0, 0.22, d.y);
    vec3 lit = mix(vec3(0.97), sunCol, 0.15 + 0.3 * pow(sd, 6.0));
    vec3 cc = mix(lit, lit * vec3(0.62, 0.66, 0.74), smoothstep(0.35, 0.8, thick) * 0.8);
    col = mix(col, cc, c * fade * 0.94);
  } else col = mix(hor, hor * 0.8, clamp(-d.y * 5.0, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function buildSky(lightKey, renderer, track) {
  const LT = LIGHTS[lightKey];
  const el = (LT.el * Math.PI) / 180, az = (LT.az * Math.PI) / 180;
  const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
  const mat = track(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(LT.top) }, hor: { value: new THREE.Color(LT.hor) }, sunDir: { value: sunDir }, sunCol: { value: new THREE.Color(LT.sun) }, cloud: { value: LT.cloud }, time: { value: 0 } } }));
  const mesh = new THREE.Mesh(track(new THREE.SphereGeometry(5000, 48, 24)), mat); mesh.frustumCulled = false; mesh.renderOrder = -1;
  const envScene = new THREE.Scene(); envScene.add(mesh);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(envScene, 0.02); pm.dispose(); envScene.remove(mesh);
  track(env);
  return { mesh, mat, sunDir, env: env.texture, LT };
}
