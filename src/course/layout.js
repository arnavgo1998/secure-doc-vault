// Turns a course's hole description into ground-plane shapes, and answers "what is the ball lying on?".
import { polygon, ellipse, rect, ribbon, smoothClosed, contains } from '../lib/geom.js';
import { BIOMES } from '../data/biomes.js';

export function buildLayout(c) {
  const L = c.yds, lay = c.lay, Z = (v) => -v * L;
  const halfW = Math.max(100, Math.round(0.31 * (L + 70)));
  const B = { x0: -halfW, x1: halfW, z0: -(L + 50), z1: 30 };            // playable area
  const E = { x0: B.x0 - 150, x1: B.x1 + 150, z0: B.z0 - 170, z1: B.z1 + 230 }; // modelled terrain
  const Y = { L, B, E, c, lay, biome: BIOMES[c.biome] };
  Y.tee = [lay.tee || 0, 0];
  Y.teeBox = rect(Y.tee[0] - 6, -4, 12, 8);
  Y.fairways = (lay.fw || []).map((p) => ribbon(p.map(([x, v, w]) => [x, Z(v), w])));
  const g = lay.g; Y.green = { ...ellipse(g[0], Z(g[1]), g[2], g[3], g[4]), ry: g[3] };
  Y.pin = [Y.green.x + (lay.pin ? lay.pin[0] : 0), Y.green.z - (lay.pin ? lay.pin[1] : 0)];
  Y.bunkers = (lay.b || []).map((b) => { const o = b[5] || {}; return { shape: ellipse(b[0], Z(b[1]), b[2], b[3], b[4]), island: o.island ? ellipse(b[0], Z(b[1]), b[2] * 0.36, b[3] * 0.36, b[4]) : null, o }; });
  Y.sand = (lay.sand || []).map((p) => polygon(smoothClosed(p.map(([x, v]) => [x, Z(v)]))));
  // Hazard outlines often reach far beyond the terrain; push those corners further out so smoothing never rounds them inside.
  const cx0 = (E.x0 + E.x1) / 2, cz0 = (E.z0 + E.z1) / 2;
  const push = ([x, z]) => (x > E.x0 - 5 && x < E.x1 + 5 && z > E.z0 - 5 && z < E.z1 + 5 ? [x, z] : [cx0 + (x - cx0) * 4, cz0 + (z - cz0) * 4]);
  Y.hz = (lay.hz || []).map((h) => ({ k: h.k, label: h.label, hotel: !!h.hotel, at: [h.at[0], Z(h.at[1])], shape: polygon(smoothClosed(h.p.map(([x, v]) => push([x, Z(v)])))) }));
  if (lay.pews) { const pw = lay.pews, z0 = Z(pw.v1), span = Z(pw.v0) - Z(pw.v1);
    Y.pews = { shape: rect(pw.x0, z0, pw.x1 - pw.x0, span), strips: Array.from({ length: pw.n - 1 }, (_, i) => rect(pw.x0 + 1.5, z0 + (span * (i + 1)) / pw.n - 1.1, pw.x1 - pw.x0 - 3, 2.2)) }; }
  Y.slope = lay.slope || [0, 0]; Y.gElev = lay.gElev || 0; Y.sea = lay.sea; Y.plateau = lay.plateau || 0;
  Y.club = pickClubSpot(Y);
  return Y;
}

/** The surface under a point, ignoring trees. */
export function surfBase(Y, x, z) {
  for (const h of Y.hz) if (contains(h.shape, x, z)) return { s: h.k === 'oob' ? 'oob' : 'water', h };
  const B = Y.B; if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return { s: 'oob', h: { label: 'Out of bounds', k: 'oob' } };
  if (contains(Y.green, x, z)) return { s: 'green' };
  if (Y.pews && contains(Y.pews.shape, x, z)) { for (const sp of Y.pews.strips) if (contains(sp, x, z)) return { s: 'rough', name: 'Church Pews' }; return { s: 'sand', name: 'Church Pews' }; }
  for (const b of Y.bunkers) if (contains(b.shape, x, z)) { if (b.island && contains(b.island, x, z)) return { s: 'rough' }; return { s: 'sand', deep: !!b.o.deep, name: b.o.label }; }
  for (const s of Y.sand) if (contains(s, x, z)) return { s: 'sand', name: 'Waste area' };
  if (contains(Y.teeBox, x, z)) return { s: 'tee' };
  for (const f of Y.fairways) if (contains(f, x, z)) return { s: 'fairway' };
  return { s: 'rough' };
}

/** The surface under a point, including trees once they have been planted. */
export function surfAt(Y, x, z) {
  const s = surfBase(Y, x, z);
  if ((s.s === 'rough' || s.s === 'fairway') && Y.treesNear) for (const t of Y.treesNear(x, z)) if (Math.hypot(t.x - x, t.z - z) < t.r * 0.75) return { s: 'trees' };
  return s;
}

// ----- the clubhouse sits behind the tee, clear of hazards, facing the course -----
export function pickClubSpot(Y) {
  const t = Y.tee, cands = [[-50, 92], [50, 92], [0, 110], [-85, 76], [85, 76], [-45, 66], [45, 66], [0, 80]];
  for (const [ox, oz] of cands) {
    const x = t[0] + ox, z = oz; let ok = true;
    for (let i = -1; i <= 1 && ok; i += 0.25) for (let j = -1; j <= 1 && ok; j += 0.25) { const px = x + i * 34, pz = z + j * 28; for (const h of Y.hz) if (contains(h.shape, px, pz)) { ok = false; break; } }
    if (ok) { const dx = t[0] - x, dz = -z, l = Math.hypot(dx, dz); return { x, z, rot: Math.atan2(-dx, -dz), f: [dx / l, dz / l], w: 34, d: 15 }; }
  }
  return { x: t[0], z: 105, rot: 0, f: [0, -1], w: 34, d: 15 };
}
export function clubLocal(club, lx, lz) { const c = Math.cos(club.rot), s = Math.sin(club.rot); return [club.x + lx * c + lz * s, club.z - lx * s + lz * c]; }
export function clubPadBlend(club, x, z) {
  const dx = x - club.x, dz = z - club.z, c = Math.cos(club.rot), s = Math.sin(club.rot);
  const lx = dx * c - dz * s, lz = dx * s + dz * c; const d = Math.max(Math.abs(lx) - club.w / 2 - 16, Math.abs(lz) - club.d / 2 - 24, 0);
  const t = Math.min(Math.max(d / 26, 0), 1); return 1 - t * t * (3 - 2 * t);
}
