// Where trees, flowering shrubs, flower clumps and tall fescue tufts grow. Pure placement data; drawing lives in render/.
import { mulberry, hashStr, lerp, clamp, TAU } from '../lib/math.js';
import { surfBase, clubPadBlend, clubLocal } from './layout.js';

const TREE_SIZE = { oak: [4.5, 11, 3.5], pine: [3.6, 20, 11], cypress: [6, 8, 4], gorse: [1.6, 1.5, 0], teatree: [3, 6, 2], blossom: [3, 6, 2] };
const TREE_COUNT = { oak: 260, pine: 330, cypress: 70, gorse: 420, teatree: 240, fescue: 0 };

export function plantVegetation(Y, density = 1) {
  const c = Y.c, r = mulberry(hashStr(c.id) + 99), E = Y.E, B = Y.B, L = Y.L, M = Y.M, kind = c.tree, trees = [];
  let n = Math.round((TREE_COUNT[kind] || 0) * (c.sparse ? 0.3 : 1) * density);
  const sz = TREE_SIZE[kind], gx = Y.green.x, gz = Y.green.z, tee = Y.tee;
  const groundOk = (x, z) => { const s = surfBase(Y, x, z); return s.s === 'rough' || (s.s === 'oob' && s.h.k === 'oob'); };
  const corridor = (x, z, rad) => { if (c.par !== 3) return false; const v = -z / L; if (v <= -0.15 || v >= 1.12) return false; const lx = lerp(tee[0], gx, clamp(v, 0, 1)); return Math.abs(x - lx) < 34 + rad; };
  const okTree = (x, z, rad, margin) => {
    for (const [dx, dz] of [[0, 0], [rad + margin, 0], [-rad - margin, 0], [0, rad + margin], [0, -rad - margin]]) if (!groundOk(x + dx, z + dz)) return false;
    if (M.sea.get(x, z) > 0.05 || M.chasm.get(x, z) > 0.05) return false;
    if (Math.hypot(x - tee[0], z) < rad + 22 || clubPadBlend(Y.club, x, z) > 0.02) return false;
    if (Math.hypot(x - gx, z - gz) < Math.max(Y.green.rx, Y.green.ry) + rad + 10) return false;
    return !corridor(x, z, rad);
  };
  for (let tries = 0; sz && trees.length < n && tries < n * 25; tries++) {
    const inside = r() < 0.55;
    const x = inside ? lerp(B.x0, B.x1, r()) : lerp(E.x0 + 20, E.x1 - 20, r()), z = inside ? lerp(B.z0, B.z1, r()) : lerp(E.z0 + 20, E.z1 - 20, r());
    const s = 0.75 + r() * 0.6, rad = sz[0] * s; if (!okTree(x, z, rad, kind === 'gorse' ? 3 : 6)) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < (t.r + rad) * 0.8)) continue;
    trees.push({ x, z, r: rad, h: sz[1] * s, base: sz[2] * s, s, rot: r() * TAU, kind, seed: r() });
  }
  // flowering trees: dogwood, wattle, pohutukawa
  const cu = c.cu;
  if (cu.blossom) {
    const nb = Math.round((c.id === 'au' ? 34 : c.id === 'ck' ? 14 : 26) * density);
    for (let k = 0, t2 = 0; k < nb && t2 < 3000; t2++) {
      const x = lerp(B.x0 - 30, B.x1 + 30, r()), z = lerp(B.z0 - 20, B.z1 + 60, r()), s = 0.8 + r() * 0.5;
      if (!okTree(x, z, 3 * s, 4) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 3)) continue;
      trees.push({ x, z, r: 3 * s, h: 6 * s, base: 2 * s, s, rot: r() * TAU, kind: 'blossom', seed: r() }); k++;
    }
  }
  Y.trees = trees; indexTrees(Y);

  // tall fescue / marram tufts on links-type ground
  const tufts = [], tuftN = Math.round((Y.biome.tufts || 0) * density);
  for (let i = 0; i < tuftN * 3 && tufts.length < tuftN; i++) {
    const x = lerp(B.x0 - 60, B.x1 + 60, r()), z = lerp(B.z0 - 60, B.z1 + 40, r());
    if (!groundOk(x, z) || M.sea.get(x, z) > 0.05 || M.chasm.get(x, z) > 0.3 || M.fw.get(x, z) > 0.3 || M.green.get(x, z) > 0.1 || clubPadBlend(Y.club, x, z) > 0.3) continue;
    tufts.push({ x, z, s: 0.6 + r() * 0.9, rot: r() * TAU });
  }
  Y.tufts = tufts;

  // flower clumps in the rough, along the cliffs where that is their habitat, and in the clubhouse beds
  const flora = [];
  const okFlower = (x, z) => groundOk(x, z) && M.sea.get(x, z) <= 0.4 && M.chasm.get(x, z) <= 0.2 && M.water.get(x, z) <= 0.1 && M.fw.get(x, z) <= 0.25 && M.green.get(x, z) <= 0.05 && M.tee.get(x, z) <= 0.05 && clubPadBlend(Y.club, x, z) <= 0.6;
  const centres = [], want = Math.round((cu.gorse ? 30 : 46) * density);
  for (let tries = 0; centres.length < want && tries < 4000; tries++) {
    const x = lerp(B.x0 - 40, B.x1 + 40, r()), z = lerp(B.z0 - 30, B.z1 + 50, r());
    if (cu.coastFlora) { const sm = M.sea.get(x, z); if (sm < 0.03 || sm > 0.3) continue; }
    if (okFlower(x, z)) centres.push([x, z]);
  }
  for (const [cx, cz] of centres) {
    const cnt = 12 + Math.floor(r() * 26), rad = 3 + r() * 7, col = cu.flora[Math.floor(r() * cu.flora.length)];
    for (let i = 0; i < cnt; i++) { const a = r() * TAU, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!okFlower(x, z)) continue;
      flora.push({ x, z, s: 0.7 + r() * 0.7, col: r() < 0.85 ? col : cu.flora[Math.floor(r() * cu.flora.length)], rot: r() * TAU }); }
  }
  const club = Y.club;
  for (const sd of [-1, 1]) for (let i = 0; i < 120; i++) {
    const [x, z] = clubLocal(club, sd * (club.w / 2 - club.w * 0.19) + (r() - 0.5) * club.w * 0.36, -club.d / 2 - 10.4 + (r() - 0.5) * 1.8);
    flora.push({ x, z, s: 0.8 + r() * 0.5, col: cu.flora[i % cu.flora.length], rot: r() * TAU });
  }
  Y.flora = flora;
  return Y;
}

export function indexTrees(Y) {
  const cell = 20, grid = new Map();
  for (const t of Y.trees) { const k = Math.floor(t.x / cell) + ',' + Math.floor(t.z / cell); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
  Y.treesNear = (x, z) => { const out = [], cx = Math.floor(x / cell), cz = Math.floor(z / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = grid.get(cx + i + ',' + (cz + j)); if (a) out.push(...a); } return out; };
  /** A tree canopy or trunk at this point in the air, if any. */
  Y.treeAt = (x, y, z) => { for (const t of Y.treesNear(x, z)) { if (t.kind === 'gorse') continue; const d = Math.hypot(t.x - x, t.z - z), base = Y.hAt(t.x, t.z);
    if (d < t.r && y < base + t.h && y > base + t.base * 0.8) return t; if (d < 0.45 && y < base + t.base) return t; } return null; };
}
