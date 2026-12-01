// The ground: a height-field mesh dressed with the painted course, photo-scanned grass and raked sand up close,
// and sandstone rock wherever the land falls away steeply.
import * as THREE from 'three';
import { canvasTexture } from './textures.js';

const ROCK_TINT = { coast: [1.0, 0.95, 0.9], links: [0.82, 0.85, 0.88], dunes: [1.0, 0.95, 0.85], park: [0.9, 0.88, 0.85], pine: [0.9, 0.88, 0.85], sandbelt: [1, 0.95, 0.9] };

export function buildTerrainMesh(Y, paint, photo, renderer, track) {
  const E = Y.E, extW = E.x1 - E.x0, extH = E.z1 - E.z0, { nx, nz, step, hs } = Y.grid;
  const geo = track(new THREE.BufferGeometry());
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = E.x0 + i * step, z = E.z0 + j * step;
    pos[k * 3] = x; pos[k * 3 + 1] = hs[k]; pos[k * 3 + 2] = z; uv[k * 2] = (x - E.x0) / extW; uv[k * 2 + 1] = (z - E.z0) / extH; }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let o = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();

  const map = track(canvasTexture(paint.color)); map.flipY = false; map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const ids = track(canvasTexture(paint.ids, false)); ids.flipY = false;
  const mat = track(new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 }));
  const tint = ROCK_TINT[Y.c.biome] || [1, 1, 1];
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      idMap: { value: ids }, grassTex: { value: photo.grassDiff }, grassNor: { value: photo.grassNor }, sandTex: { value: photo.sandDiff }, sandNor: { value: photo.sandNor },
      rockTex: { value: photo.rockDiff }, rockTint: { value: new THREE.Vector3(...tint) },
    });
    sh.vertexShader = 'varying vec3 vWPos; varying vec3 vWNorm;\n' + sh.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\n vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNorm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D idMap, grassTex, grassNor, sandTex, sandNor, rockTex; uniform vec3 rockTint; varying vec3 vWPos; varying vec3 vWNorm;\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 idv = texture2D(idMap, vMapUv).rgb;
  vec3 g1 = texture2D(grassTex, vWPos.xz / 2.6).rgb, g2 = texture2D(grassTex, vWPos.xz / 13.0 + 0.37).rgb;
  float gl1 = dot(g1, vec3(0.2126, 0.7152, 0.0722)) / 0.24, gl2 = dot(g2, vec3(0.2126, 0.7152, 0.0722)) / 0.24;
  float detailAmt = mix(0.85, mix(0.42, 0.22, idv.b), idv.g) * (1.0 - idv.r);
  vec3 gdet = mix(vec3(gl1), g1 / vec3(0.32, 0.235, 0.1) * 0.33, 0.25) * (0.82 + 0.18 * gl2);
  diffuseColor.rgb *= mix(vec3(1.0), clamp(gdet, 0.0, 2.2), detailAmt);
  vec3 sd = texture2D(sandTex, vWPos.xz / 5.0).rgb; float sl = dot(sd, vec3(0.2126, 0.7152, 0.0722)) / 0.28;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(vec3(sl), sd / vec3(0.35, 0.26, 0.22) * 0.3, 0.3), idv.r);
  float steep = smoothstep(0.8, 0.55, vWNorm.y) * (1.0 - idv.r);
  if (steep > 0.001) {
    vec3 bw = pow(abs(vWNorm), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
    vec3 rock = texture2D(rockTex, vWPos.zy / 9.0).rgb * bw.x + texture2D(rockTex, vWPos.xz / 9.0).rgb * bw.y + texture2D(rockTex, vWPos.xy / 9.0).rgb * bw.z;
    float rl = dot(rock, vec3(0.2126, 0.7152, 0.0722));
    rock = mix(vec3(rl), rock, 0.75) * rockTint * 1.1;
    diffuseColor.rgb = mix(diffuseColor.rgb, rock, steep);
  }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 gn = texture2D(grassNor, vWPos.xz / 2.6).xyz * 2.0 - 1.0, sn = texture2D(sandNor, vWPos.xz / 5.0).xyz * 2.0 - 1.0;
    vec3 idn = texture2D(idMap, vMapUv).rgb;
    vec3 dn = mix(gn * mix(0.55, 0.2, idn.g), sn * 0.9, idn.r);
    normal = normalize(normal + (viewMatrix * vec4(dn.x, 0.0, -dn.y, 0.0)).xyz);
  }`);
  };
  mat.customProgramCacheKey = () => 'terrain-v2';
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true;
  return mesh;
}
