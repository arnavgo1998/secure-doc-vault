// Trees built from leaf cards around an organic crown, with photo bark. Each species has its own foliage and shape.
import * as THREE from 'three';
import { foliageTexture } from './textures.js';
import { addSway } from './sway.js';
import { mulberry, TAU } from '../lib/math.js';

// crown recipe: trunk [radiusBase, height, lean], blobs [x, y, z, rx, ry, rz], cards per blob, card size
const SPECIES = {
  oak:     { trunk: [0.5, 5.5, 0], blobs: [[0, 7.2, 0, 3.8, 3, 3.8], [2.4, 6.4, 1, 3, 2.4, 3], [-2.4, 6.6, -1, 3, 2.5, 3], [0.6, 9, -0.5, 2.8, 2.2, 2.8], [-1, 6, 2.4, 2.6, 2, 2.6], [1.6, 7.4, -2.4, 2.6, 2, 2.6]], cards: 46, card: 2.9, flex: 0.005, colors: ['#ffffff', '#e8f0dc', '#f5f0e0'] },
  pine:    { trunk: [0.38, 17, 0.12], blobs: [[0, 17.4, 0, 3.6, 1.8, 3.6], [2.2, 16, 0.8, 2.6, 1.4, 2.6], [-2.2, 16.4, -0.8, 2.8, 1.5, 2.8], [0.4, 19.2, 0.3, 2.4, 1.3, 2.4], [-1.2, 14.8, 1.8, 2.2, 1.2, 2.2], [1.6, 14, -1.8, 2.1, 1.1, 2.1]], cards: 42, card: 3.0, flex: 0.0014, colors: ['#ffffff', '#eef2e6', '#e4ead8'] },
  cypress: { trunk: [0.65, 6, 0.6], blobs: [[1.5, 6.4, 0, 5.4, 1.2, 4.2], [3.6, 7.4, 1, 3.8, 1, 3], [-1.6, 5.6, -0.6, 3.6, 1, 2.8], [4.8, 5.8, -1.2, 3, 0.9, 2.4], [0.6, 7.8, -1.4, 3.2, 0.8, 2.6]], cards: 44, card: 3.0, flex: 0.004, colors: ['#ffffff', '#eef0ea'] },
  gorse:   { trunk: null, blobs: [[0, 0.75, 0, 1.5, 0.9, 1.5], [1, 0.6, 0.5, 1.1, 0.7, 1.1], [-1, 0.55, -0.4, 1.1, 0.7, 1.1]], cards: 30, card: 1.3, flex: 0.05, colors: ['#ffffff', '#f2f2e8'] },
  teatree: { trunk: [0.22, 3.2, 0.5], blobs: [[0.8, 3.9, 0, 2.3, 1.5, 2.3], [-1, 3.5, 0.6, 2, 1.3, 2], [0, 4.7, -0.6, 1.9, 1.2, 1.9], [1.6, 3.1, -0.8, 1.5, 1, 1.5]], cards: 34, card: 2.0, flex: 0.012, colors: ['#ffffff', '#eceee6'] },
  blossom: { trunk: [0.25, 3.4, 0.4], blobs: [[0.8, 4.1, 0, 2.4, 1.6, 2.4], [-1, 3.7, 0.6, 2.1, 1.4, 2.1], [0, 5, -0.6, 2, 1.3, 2], [1.6, 3.3, -0.8, 1.6, 1.1, 1.6]], cards: 38, card: 2.0, flex: 0.012, colors: ['#ffffff', '#f6f2f0'] },
};

function crownGeometry(sp, seed) {
  const r = mulberry(seed), pos = [], nor = [], uv = [], col = [], idx = [];
  const center = sp.blobs.reduce((a, b) => [a[0] + b[0] / sp.blobs.length, a[1] + b[1] / sp.blobs.length, a[2] + b[2] / sp.blobs.length], [0, 0, 0]);
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const b of sp.blobs) for (let k = 0; k < sp.cards; k++) {
    const u = r() * TAU, w = Math.acos(2 * r() - 1), d = 0.35 + Math.cbrt(r()) * 0.6;
    const cx = b[0] + Math.sin(w) * Math.cos(u) * b[3] * d, cy = b[1] + Math.cos(w) * b[4] * d, cz = b[2] + Math.sin(w) * Math.sin(u) * b[5] * d;
    e.set(r() * TAU, r() * TAU, r() * TAU); q.setFromEuler(e);
    const s = sp.card * (0.75 + r() * 0.5), base = pos.length / 3, tile = Math.floor(r() * 4), tu = (tile % 2) * 0.5, tv = Math.floor(tile / 2) * 0.5;
    const outward = new THREE.Vector3(cx - center[0], (cy - center[1]) * 0.7 + 0.5, cz - center[2]).normalize();
    const shade = 0.55 + 0.45 * Math.min(1, Math.max(0, (cy - (center[1] - 2.5)) / 5)) * (0.6 + 0.4 * d);
    for (const [px, py, uu, vv] of [[-0.5, -0.5, 0, 0], [0.5, -0.5, 1, 0], [0.5, 0.5, 1, 1], [-0.5, 0.5, 0, 1]]) {
      v.set(px * s, py * s, 0).applyQuaternion(q); pos.push(cx + v.x, cy + v.y, cz + v.z); nor.push(outward.x, outward.y, outward.z);
      uv.push(tu + uu * 0.5, tv + vv * 0.5); col.push(shade, shade, shade);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function trunkGeometry(sp, seed) {
  if (!sp.trunk) return null;
  const [rb, h, lean] = sp.trunk, r = mulberry(seed + 1), parts = [];
  const main = new THREE.CylinderGeometry(rb * 0.55, rb, h, 9, 6, true); main.translate(0, h / 2, 0);
  const p = main.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + (lean * y * y) / h); }
  main.computeVertexNormals(); parts.push(main);
  for (let i = 0; i < 4; i++) { const bl = h * (0.16 + r() * 0.12), b = new THREE.CylinderGeometry(rb * 0.1, rb * 0.28, bl, 6, 1, true); b.translate(0, bl / 2, 0);
    b.rotateZ(0.6 + r() * 0.4); b.rotateY(r() * TAU); b.translate(lean * 0.6, h * (0.78 + r() * 0.15), 0); parts.push(b); }
  // merge
  let n = 0; parts.forEach((g) => (n += g.index ? g.index.count : g.attributes.position.count));
  const merged = mergeIndexed(parts); parts.forEach((g) => g.dispose()); return merged;
}
function mergeIndexed(list) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g of list) { const p = g.attributes.position, nm = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nm.getX(i), nm.getY(i), nm.getZ(i)); uv.push(u.getX(i) * 2, u.getY(i) * 3); }
    for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); off += p.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(idx); return m;
}

export function buildTrees(Y, scene, photo, track) {
  const byKind = {}; for (const t of Y.trees) (byKind[t.kind] ||= []).push(t);
  const dummy = new THREE.Object3D(), r = mulberry(17);
  const barkMat = track(new THREE.MeshStandardMaterial({ map: photo.barkDiff, roughness: 0.95, color: new THREE.Color('#b8ab98') }));
  for (const kind in byKind) {
    const sp = SPECIES[kind], list = byKind[kind];
    const tex = track(foliageTexture(kind, Y.c.cu.blossom));
    const leafMat = track(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.85, alphaToCoverage: true }));
    addSway(leafMat, sp.flex);
    for (let variant = 0; variant < 2; variant++) {
      const mine = list.filter((_, i) => i % 2 === variant); if (!mine.length) continue;
      const crown = track(crownGeometry(sp, 100 + variant * 31 + kind.length)), trunk = trunkGeometry(sp, 7 + variant); if (trunk) track(trunk);
      const leaves = new THREE.InstancedMesh(crown, leafMat, mine.length); leaves.castShadow = true; leaves.receiveShadow = true;
      const stems = trunk ? new THREE.InstancedMesh(trunk, barkMat, mine.length) : null; if (stems) { stems.castShadow = true; stems.receiveShadow = true; }
      mine.forEach((t, i) => {
        dummy.position.set(t.x, Y.hAt(t.x, t.z) - 0.15, t.z); dummy.rotation.set(0, t.rot, 0); dummy.scale.setScalar(t.s); dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix); if (stems) stems.setMatrixAt(i, dummy.matrix);
        const c = new THREE.Color(sp.colors[Math.floor(r() * sp.colors.length)]); c.offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.08); leaves.setColorAt(i, c);
      });
      scene.add(leaves); if (stems) scene.add(stems);
    }
  }
}

/** Tall fescue and marram in the links rough: thin blades that lean with the wind. */
export function buildTufts(Y, scene, track) {
  if (!Y.tufts.length) return;
  const pos = [], col = [], r = mulberry(5);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + r(), lean = 0.25 + r() * 0.2, h = 0.7 + r() * 0.45, w = 0.025;
    const bx = Math.cos(a) * 0.05, bz = Math.sin(a) * 0.05, tx = Math.cos(a) * lean, tz = Math.sin(a) * lean, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, h, tz); col.push(0.45, 0.45, 0.4, 0.45, 0.45, 0.4, 1.15, 1.1, 0.95); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
  const m = track(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })); addSway(m, 0.22);
  const im = new THREE.InstancedMesh(g, m, Y.tufts.length), dummy = new THREE.Object3D();
  const tc = Y.c.biome === 'sandbelt' ? ['#7d6a7a', '#8f7d6c'] : ['#b4a46a', '#9f9a5c', '#c2b27a', '#8c8f52'];
  Y.tufts.forEach((t, i) => { dummy.position.set(t.x, Y.hAt(t.x, t.z) - 0.05, t.z); dummy.rotation.set(0, t.rot, 0); dummy.scale.set(t.s * 1.4, t.s, t.s * 1.4); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, new THREE.Color(tc[i % tc.length])); });
  im.receiveShadow = true; scene.add(im);
}

/** Flower clumps: a small mound of leaves topped with blooms in the place's own colours. */
export function buildFlora(Y, scene, track) {
  if (!Y.flora.length) return;
  const r = mulberry(9), bloomGeos = [];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r(), g = new THREE.IcosahedronGeometry(0.075, 0); g.scale(1, 0.8, 1); g.translate(Math.cos(a) * (i ? 0.17 : 0), 0.34 + r() * 0.12, Math.sin(a) * (i ? 0.17 : 0)); bloomGeos.push(g); }
  const bloom = track(mergeNonIndexed(bloomGeos)); const leaf = track(new THREE.IcosahedronGeometry(0.3, 1)); leaf.scale(1, 0.55, 1); leaf.translate(0, 0.1, 0);
  const bm = track(new THREE.MeshStandardMaterial({ roughness: 0.6 })), lm = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#3e5e2a'), roughness: 0.9 }));
  addSway(bm, 0.5); addSway(lm, 0.3);
  const n = Y.flora.length, ib = new THREE.InstancedMesh(bloom, bm, n), il = new THREE.InstancedMesh(leaf, lm, n), dummy = new THREE.Object3D();
  Y.flora.forEach((f, i) => { dummy.position.set(f.x, Y.hAt(f.x, f.z) - 0.04, f.z); dummy.rotation.set(0, f.rot, 0); dummy.scale.setScalar(f.s); dummy.updateMatrix(); ib.setMatrixAt(i, dummy.matrix); il.setMatrixAt(i, dummy.matrix); ib.setColorAt(i, new THREE.Color(f.col)); });
  ib.castShadow = true; il.receiveShadow = true; scene.add(ib); scene.add(il);
}
function mergeNonIndexed(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position, nm = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nm.getX(i), nm.getY(i), nm.getZ(i)); } }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return m;
}
