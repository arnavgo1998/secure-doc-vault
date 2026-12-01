// Height field for a hole: gentle noise for the land, shaped greens and tees, sunken bunkers and burns, cliffs into the sea.
import { makeGrid, rasterize, boxBlur, sampleGrid } from '../lib/geom.js';
import { makeNoise, hashStr, clamp, lerp, smooth } from '../lib/math.js';
import { clubPadBlend } from './layout.js';

function mask(Y, shapes, blur, res = 0.75, erase = []) {
  const g = makeGrid(Y.E, res); rasterize(g, shapes, 1); if (erase.length) rasterize(g, erase, 0);
  if (blur > 0) boxBlur(g, blur); return { get: (x, z) => sampleGrid(g, x, z) };
}

export function buildTerrain(Y) {
  const c = Y.c, L = Y.L, E = Y.E, noise = makeNoise(hashStr(c.id)), bio = Y.biome;
  const byKind = (k) => Y.hz.filter((h) => h.k === k).map((h) => h.shape);
  const M = {
    fw: mask(Y, Y.fairways, 6),
    green: mask(Y, [Y.green], 3.5),
    tee: mask(Y, [Y.teeBox], 2),
    bunk: mask(Y, [...Y.bunkers.map((b) => b.shape), ...(Y.pews ? [Y.pews.shape] : [])], 1.2, 1, [...Y.bunkers.filter((b) => b.island).map((b) => b.island), ...(Y.pews ? Y.pews.strips : [])]),
    water: mask(Y, byKind('water'), 2, 1),
    wide: mask(Y, byKind('water'), 10, 0.5),
    sea: mask(Y, byKind('sea'), 3, 0.75),
    chasm: mask(Y, byKind('chasm'), 4, 0.75),
  };
  const amp = bio.amp, gx = Y.green.x, gz = Y.green.z, gE = Y.gElev, sl = Y.slope, dune = Y.lay.dune, B = Y.B;
  const ramp = (z) => gE * smooth(0, 1, clamp(-z / L, 0, 1));
  function hRaw(x, z) {
    const fw = M.fw.get(x, z), gm = M.green.get(x, z), tm = M.tee.get(x, z), wide = M.wide.get(x, z);
    let n = noise.fbm(x / 60, z / 60, 4) * amp * 1.6 + noise.fbm(x / 16 + 40, z / 16, 2) * amp * 0.3;
    n += smooth(0, 120, Math.max(B.x0 - x, x - B.x1, 0)) * amp * 3.2;               // land rises gently beyond the hole
    const calm = clamp(1 - 0.6 * fw - 0.95 * Math.max(gm, tm) - 0.9 * wide, 0.05, 1);
    let h = ramp(z) + n * calm;
    if (dune) { const dx = x - dune[0], dz = z + dune[1] * L; h += 6.5 * Math.exp(-(dx * dx) / (55 * 55) - (dz * dz) / (13 * 13)); }
    const tilt = -(sl[0] * (x - gx) + sl[1] * -(z - gz)) * 0.045;                    // the green's break
    h = lerp(h, gE + 0.35 + Y.plateau + tilt, smooth(0.05, 0.85, gm));
    h = lerp(h, 0.7, smooth(0.1, 0.8, tm));
    const pb = clubPadBlend(Y.club, x, z); if (pb > 0) h = lerp(h, 0.6, pb);
    h -= 1.05 * M.bunk.get(x, z);
    h -= 2.5 * smooth(0.12, 0.7, M.water.get(x, z));
    const cm = M.chasm.get(x, z); if (cm > 0.01) h = lerp(h, ramp(z) - 15 + n * 1.5, smooth(0.2, 0.8, cm));
    if (Y.sea !== undefined) { const sm = M.sea.get(x, z); if (sm > 0.01) h = lerp(h, Y.sea - 6 + n * 0.6, smooth(0.32, 0.68, sm)); }
    return h;
  }
  const extW = E.x1 - E.x0, extH = E.z1 - E.z0;
  const step = clamp(Math.sqrt((extW * extH) / 200000), 1.4, 3);
  const nx = Math.ceil(extW / step) + 1, nz = Math.ceil(extH / step) + 1, hs = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hs[j * nx + i] = hRaw(E.x0 + i * step, E.z0 + j * step);
  Y.grid = { nx, nz, step, hs };
  Y.hAt = (x, z) => { const fx = (x - E.x0) / step, fz = (z - E.z0) / step; const i = clamp(Math.floor(fx), 0, nx - 2), j = clamp(Math.floor(fz), 0, nz - 2);
    const tx = clamp(fx - i, 0, 1), tz = clamp(fz - j, 0, 1), k = j * nx + i; return lerp(lerp(hs[k], hs[k + 1], tx), lerp(hs[k + nx], hs[k + nx + 1], tx), tz); };
  Y.grad = (x, z) => { const e = 0.35; return [(Y.hAt(x + e, z) - Y.hAt(x - e, z)) / (2 * e), (Y.hAt(x, z + e) - Y.hAt(x, z - e)) / (2 * e)]; };
  Y.M = M;
  return Y;
}
