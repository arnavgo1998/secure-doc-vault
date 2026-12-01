// Real grass around the ball: thousands of instanced blade tufts in the rough, regrown wherever the ball comes to rest.
import * as THREE from 'three';
import { addSway } from './sway.js';
import { surfBase, clubPadBlend } from '../course/layout.js';
import { mulberry, TAU } from '../lib/math.js';

function tuftGeometry() {
  const pos = [], col = [], idx = [], r = mulberry(77);
  for (let b = 0; b < 6; b++) {
    const a = r() * TAU, lean = 0.12 + r() * 0.2, ox = (r() - 0.5) * 0.12, oz = (r() - 0.5) * 0.12, h = 0.7 + r() * 0.3, w = 0.018, base = pos.length / 3;
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx;
    for (let s = 0; s <= 3; s++) { const t = s / 3, ww = w * (1 - t * 0.85), bend = lean * t * t;
      pos.push(ox + dx * bend - px * ww, h * t, oz + dz * bend - pz * ww, ox + dx * bend + px * ww, h * t, oz + dz * bend + pz * ww);
      const c = 0.35 + 0.75 * t; col.push(c, c, c * 0.95, c, c, c * 0.95); }
    for (let s = 0; s < 3; s++) { const i = base + s * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

export function buildGrass(Y, scene, Q, track) {
  if (!Q.grass) return { update() {} };
  const radius = 16 + 10 * Math.min(1, Q.grass), spacing = 0.34 / Math.sqrt(Math.min(1.6, Q.grass)), max = Math.ceil((Math.PI * radius * radius) / (spacing * spacing));
  const geo = track(tuftGeometry()), mat = track(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }));
  addSway(mat, 0.9);
  const mesh = new THREE.InstancedMesh(geo, mat, max); mesh.count = 0; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const dummy = new THREE.Object3D(), roughC = new THREE.Color(Y.biome.rough).lerp(new THREE.Color('#9aa35a'), 0.15), cutC = new THREE.Color(Y.biome.fringe);
  let focus = null;
  function regrow(fx, fz) {
    focus = [fx, fz]; let n = 0; const s = spacing, i0 = Math.floor((fx - radius) / s), i1 = Math.ceil((fx + radius) / s), j0 = Math.floor((fz - radius) / s), j1 = Math.ceil((fz + radius) / s);
    for (let i = i0; i <= i1 && n < max; i++) for (let j = j0; j <= j1 && n < max; j++) {
      const r = mulberry(i * 73856093 ^ j * 19349663), x = (i + r()) * s, z = (j + r()) * s, d = Math.hypot(x - fx, z - fz); if (d > radius) continue;
      const sf = surfBase(Y, x, z); if (sf.s !== 'rough' && !(sf.s === 'oob' && sf.h.k === 'oob')) continue;
      if (clubPadBlend(Y.club, x, z) > 0.4 || Y.M.sea.get(x, z) > 0.2 || Y.M.water.get(x, z) > 0.2) continue;
      const fw = Y.M.fw.get(x, z), green = Y.M.green.get(x, z), cut = Math.max(fw, green);
      const h = (cut > 0.15 ? 0.05 : 0.11 + r() * 0.08) * (1 - Math.pow(d / radius, 3));
      dummy.position.set(x, Y.hAt(x, z) - 0.01, z); dummy.rotation.set(0, r() * TAU, 0); dummy.scale.set(1 + r() * 0.6, h / 0.85, 1 + r() * 0.6); dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix); const c = (cut > 0.15 ? cutC : roughC).clone(); c.offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.1); mesh.setColorAt(n, c); n++;
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { update(x, z) { if (!focus || Math.hypot(x - focus[0], z - focus[1]) > radius * 0.45) regrow(x, z); }, get count() { return mesh.count; } };
}
