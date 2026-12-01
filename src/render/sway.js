// Wind sway shared by everything that grows: the top of a plant moves more than its base, in the direction the wind blows.
import * as THREE from 'three';
export const SWAY = { time: { value: 0 }, wind: { value: new THREE.Vector2() } };
export function addSway(mat, flex) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = SWAY.time; sh.uniforms.uWind = SWAY.wind; sh.uniforms.uFlex = { value: flex };
    sh.vertexShader = 'uniform float uTime; uniform vec2 uWind; uniform float uFlex;\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
  float hh = max(transformed.y - 0.15, 0.0);
  float ph = mvPosition.x * 0.06 + mvPosition.z * 0.045;
  float sw = 0.7 + 0.45 * sin(uTime * 1.2 + ph) + 0.18 * sin(uTime * 3.1 + ph * 2.3);
  mvPosition.xz += uWind * hh * hh * uFlex * sw;
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'sway:' + (prev ? 'x' : '') + mat.type;
}
