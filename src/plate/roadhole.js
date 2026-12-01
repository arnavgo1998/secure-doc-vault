// The Road Hole as an engraved pictorial plate. The course model and physics are the shared ones; only the way of seeing changes.
import { COURSES } from '../data/courses.js';
import { buildLayout, surfAt } from '../course/layout.js';
import { buildTerrain } from '../course/terrain.js';
import { plantVegetation, indexTrees } from '../course/vegetation.js';
import { contains } from '../lib/geom.js';
import { mulberry, makeNoise, clamp, TAU } from '../lib/math.js';
import { PALETTE as C, FONTS, makeCanvas, paperSheet, distress, handLine, spacedText } from './ink.js';

export const PW = 880, PH = 1280;                 // plate size in its own units
export const MAP = { x0: 60, y0: 250, x1: 820, y1: 1190 };
const KY = 0.84, KH = 0.9;                        // ground foreshortening and how tall upright things stand
export const VIEWS = {
  full:  { key: 'full',  s: 1.9, cx: 10, zBottom: 38 },
  green: { key: 'green', s: 8.6, cx: 2,  zBottom: -495 + 66 },
};
/** World (yards) to plate coordinates. h lifts a point off the ground, as on a pictorial map. */
export const project = (v, x, z, h = 0) => [440 + (x - v.cx) * v.s, MAP.y1 + (z - v.zBottom) * v.s * KY - h * v.s * KH];
export const unproject = (v, px, py) => [(px - 440) / v.s + v.cx, (py - MAP.y1) / (v.s * KY) + v.zBottom];

// ----- the hole -----
export function buildRoadHole() {
  const c = COURSES.find((k) => k.id === 'sa');
  const Y = plantVegetation(buildTerrain(buildLayout(c)), 1);
  const road = Y.hz.find((h) => h.label === 'The road'), pts = road.shape.pts;
  const segs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (Math.max(Math.abs(a[0]), Math.abs(b[0])) < 400 && Math.max(Math.abs(a[1]), Math.abs(b[1])) < 900) segs.push([a, b]); }
  const dSeg = (x, z, [a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  Y.roadEdge = (x, z) => { let m = 1e9; for (const s of segs) m = Math.min(m, dSeg(x, z, s)); return m; };
  Y.ROAD_W = 11;
  /** At St Andrews the road is played as it lies; only beyond the wall is out of bounds. */
  Y.lieAt = (x, z) => { const s = surfAt(Y, x, z); if (s.s === 'oob' && s.h && s.h.label === 'The road') return Y.roadEdge(x, z) < Y.ROAD_W ? { s: 'road' } : { s: 'oob', h: { label: 'Over the wall', k: 'oob' } }; return s; };
  Y.roadShape = road.shape; Y.hotelShape = Y.hz.find((h) => h.hotel).shape;
  Y.gorse = Y.trees.filter((t) => t.kind === 'gorse' && !contains(Y.roadShape, t.x, t.z) && !contains(Y.hotelShape, t.x, t.z));
  Y.trees = Y.trees.filter((t) => Y.gorse.includes(t)); indexTrees(Y);
  return Y;
}

// ----- drawing -----
const HOTEL = [ // footprint x0, z0, x1, z1 (z towards the tee is larger), height in yards, roof colour
  { x0: 58, z0: -196, x1: 96, z1: -150, h: 7, roof: C.slate, wall: C.paperDeep, shed: true },
  { x0: 92, z0: -150, x1: 128, z1: -46, h: 15, roof: C.slate, wall: '#e9dcc0' },
  { x0: 128, z0: -112, x1: 190, z1: -74, h: 12, roof: C.slate, wall: '#e9dcc0' },
];
const GHOSTS = { second: [[-118, 30, 46], [-124, -160, 50], [-112, -330, 46], [-96, -440, 40]], first: { x: -92, z: -512, rx: 20, rz: 15 } };

function tracePoly(x, v, pts) { x.beginPath(); pts.forEach((p, i) => { const q = project(v, p[0], p[1]); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); }
function ellipsePts(e, n = 56, grow = 0) { const out = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, lx = Math.cos(a) * (e.rx + grow), lz = Math.sin(a) * (e.rz + grow); out.push([e.x + lx * e.c - lz * e.s, e.z + lx * e.s + lz * e.c]); } return out; }
function ribbonPts(pts) { const L = [], R = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const w = pts[i][2] / 2; L.push([pts[i][0] - tz * w, pts[i][1] + tx * w]); R.push([pts[i][0] + tz * w, pts[i][1] - tx * w]); } return [...L, ...R.reverse()]; }

/** Renders one view of the plate. Returns the paper, colour and ink layers and a compositor. */
export function renderPlate(Y, v, R = 2) {
  const W = PW * R, H = PH * R, r = mulberry(v.key === 'full' ? 1717 : 1718), noise = makeNoise(29);
  const paper = paperSheet(W, H, 11), col = makeCanvas(W, H), ink = makeCanvas(W, H);
  const cx = col.getContext('2d'), ix = ink.getContext('2d'); cx.scale(R, R); ix.scale(R, R);
  const P = (x, z, h) => project(v, x, z, h), full = v.key === 'full';
  const clipMap = (x) => { x.beginPath(); x.rect(MAP.x0, MAP.y0, MAP.x1 - MAP.x0, MAP.y1 - MAP.y0); x.clip(); };
  const fillPoly = (x, pts, color, a = 1) => { x.globalAlpha = a; x.fillStyle = color; tracePoly(x, v, pts); x.fill(); x.globalAlpha = 1; };
  const linePoly = (pts, o = {}) => handLine(ix, [...pts, pts[0]].map((p) => P(p[0], p[1])), { rand: r, jitter: 0.5, ...o });
  const label = (text, px, py, { size = 12, italic = true, color = C.ink, align = 'left', sp = 0, font = FONTS.text, a = 0.9 } = {}) => { ix.save(); ix.globalAlpha = a; ix.fillStyle = color; ix.font = `${italic ? 'italic ' : ''}400 ${size}px ${font}`; ix.textBaseline = 'middle'; spacedText(ix, text, px, py, sp, align); ix.restore(); };
  const leader = (x0, y0, x1, y1) => handLine(ix, [[x0, y0], [x1, y1]], { width: 0.5, alpha: 0.6, rand: r, jitter: 0.3 });

  // ---------- colour passes ----------
  cx.save(); clipMap(cx);
  cx.fillStyle = C.links; cx.globalAlpha = 0.3; cx.fillRect(MAP.x0, MAP.y0, MAP.x1 - MAP.x0, MAP.y1 - MAP.y0); cx.globalAlpha = 1;
  for (let i = 0; i < 260; i++) { const px = MAP.x0 + r() * (MAP.x1 - MAP.x0), py = MAP.y0 + r() * (MAP.y1 - MAP.y0), rad = 20 + r() * 70; const g = cx.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, r() < 0.5 ? 'rgba(200,174,110,0.22)' : 'rgba(120,140,84,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  // neighbouring holes, lightly: the 2nd shares this ground, the 1st green sits across the burn
  fillPoly(cx, ribbonPts(GHOSTS.second), C.fairway, 0.45);
  fillPoly(cx, ellipsePts({ x: GHOSTS.first.x, z: GHOSTS.first.z, rx: GHOSTS.first.rx, rz: GHOSTS.first.rz, c: 1, s: 0 }), C.green, 0.4);
  for (const f of Y.fairways) fillPoly(cx, f.pts, C.fairway, 0.95);
  fillPoly(cx, ellipsePts(Y.green, 56, 2.2), C.fairway, 1); fillPoly(cx, ellipsePts(Y.green), '#86a068', 0.85);
  fillPoly(cx, Y.teeBox.pts, C.green, 0.85);
  // hotel grounds, the road and the town side of the wall
  fillPoly(cx, Y.hotelShape.pts, C.paperDeep, 0.9);
  cx.save(); tracePoly(cx, v, Y.roadShape.pts); cx.clip(); cx.fillStyle = '#d9cdb4'; cx.fillRect(0, 0, PW, PH);
  cx.strokeStyle = C.road; cx.lineWidth = Y.ROAD_W * 2 * v.s * 0.92; cx.lineJoin = 'round'; tracePoly(cx, v, Y.roadShape.pts); cx.stroke(); cx.restore();
  for (const b of Y.bunkers) fillPoly(cx, ellipsePts(b.shape), C.sand, 1);
  // the Swilcan Burn, wandering across the 1st and 18th
  const burn = [[-200, -470], [-150, -476], [-118, -492], [-104, -520], [-112, -548], [-140, -565]];
  cx.strokeStyle = C.sea; cx.lineWidth = Math.max(2.4, 3.2 * v.s * 0.5); cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.beginPath(); burn.forEach((p, i) => { const q = P(p[0], p[1]); i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); }); cx.stroke();
  // gorse in flower
  for (const g of Y.gorse) { const [px, py] = P(g.x, g.z, 0.5), rad = Math.max(2.2, g.r * v.s * 0.8);
    cx.fillStyle = C.gorseLeaf; cx.globalAlpha = 0.85; for (let k = 0; k < 5; k++) { cx.beginPath(); cx.ellipse(px + (r() - 0.5) * rad * 1.3, py + (r() - 0.5) * rad * 0.7, rad * (0.45 + r() * 0.35), rad * (0.35 + r() * 0.25), 0, 0, TAU); cx.fill(); }
    cx.globalAlpha = 1; cx.fillStyle = C.gorse; for (let k = 0, n = Math.round(4 + rad * 2.2); k < n; k++) { cx.beginPath(); cx.arc(px + (r() - 0.5) * rad * 2 + 1.2, py + (r() - 0.5) * rad * 1.2 - 1, 0.6 + r() * (full ? 0.6 : 1.4), 0, TAU); cx.fill(); } }
  // hotel blocks: walls and slate roofs
  for (const b of HOTEL) { const up = b.h * v.s * KH, a = P(b.x0, b.z1), c2 = P(b.x1, b.z0);
    cx.fillStyle = b.wall; cx.fillRect(a[0], a[1] - up, c2[0] - a[0], up); cx.fillStyle = b.roof; cx.globalAlpha = 0.55; cx.fillRect(a[0], c2[1] - up, c2[0] - a[0], a[1] - c2[1]); cx.globalAlpha = 1; }
  // flag
  { const [px, py] = P(Y.pin[0], Y.pin[1]), fh = Math.max(15, 2.6 * v.s * KH); cx.fillStyle = C.flag; cx.beginPath(); cx.moveTo(px, py - fh); cx.lineTo(px + fh * 0.55, py - fh * 0.82); cx.lineTo(px, py - fh * 0.62); cx.fill(); }
  cx.restore();

  // ---------- ink: the land in hachures, tufts and stipple ----------
  ix.save(); clipMap(ix); ix.lineCap = 'round';
  const gap = full ? 6.4 : 8.5;
  for (let py = MAP.y0; py < MAP.y1; py += gap) for (let px = MAP.x0; px < MAP.x1; px += gap) {
    const qx = px + (r() - 0.5) * gap, qy = py + (r() - 0.5) * gap, [wx, wz] = unproject(v, qx, qy), lie = Y.lieAt(wx, wz), s = lie.s;
    if (s === 'road' || (s === 'oob' && contains(Y.roadShape, wx, wz))) continue;
    if (contains(Y.hotelShape, wx, wz)) { if (r() < 0.25) { ix.fillStyle = C.inkSoft; ix.globalAlpha = 0.35; ix.fillRect(qx, qy, 0.8, 0.8); ix.globalAlpha = 1; } continue; }
    const g = Y.grad(wx, wz), gm = Math.hypot(g[0], g[1]);
    if (s === 'sand') { if (r() < 0.7) { ix.fillStyle = C.ink; ix.globalAlpha = 0.5; ix.fillRect(qx, qy, 0.9, 0.9); ix.globalAlpha = 1; } continue; }
    if (s === 'green') { if (!full && gm > 0.006) { const a = Math.atan2(-g[1] * KY, -g[0]), l = clamp(gm * 260, 2, 9); ix.strokeStyle = C.ink; ix.globalAlpha = 0.34; ix.lineWidth = 0.55; ix.beginPath(); ix.moveTo(qx, qy); ix.lineTo(qx + Math.cos(a) * l, qy + Math.sin(a) * l); ix.stroke(); ix.globalAlpha = 1; } continue; }
    const short = s === 'fairway' || s === 'tee';
    if (gm > (short ? 0.05 : 0.03)) { // hachures run downhill and thicken with the slope
      const a = Math.atan2(-g[1] * KY, -g[0]) + (r() - 0.5) * 0.25, l = clamp(gm * (full ? 55 : 90), 2.5, full ? 9 : 16);
      ix.strokeStyle = C.ink; ix.globalAlpha = short ? 0.28 : 0.62; ix.lineWidth = short ? 0.5 : 0.5 + Math.min(0.7, gm * 4); ix.beginPath(); ix.moveTo(qx, qy); ix.lineTo(qx + Math.cos(a) * l, qy + Math.sin(a) * l); ix.stroke(); ix.globalAlpha = 1;
    } else if (short) { if (r() < 0.16) { ix.fillStyle = C.ink; ix.globalAlpha = 0.3; ix.fillRect(qx, qy, 0.7, 0.7); ix.globalAlpha = 1; } }
    else if (r() < 0.1) { // a tuft of fescue
      ix.strokeStyle = C.ink; ix.globalAlpha = 0.55; ix.lineWidth = 0.5; const hgt = full ? 3.4 : 6; for (let k = -1; k <= 1; k++) { ix.beginPath(); ix.moveTo(qx, qy); ix.lineTo(qx + k * hgt * 0.45, qy - hgt * (1 - Math.abs(k) * 0.25)); ix.stroke(); } ix.globalAlpha = 1;
    } else if (r() < 0.4) { const a = noise(wx / 40, wz / 40) * 2.2 + 0.2, l = 2 + r() * (full ? 3 : 5); ix.strokeStyle = C.ink; ix.globalAlpha = 0.26; ix.lineWidth = 0.45; ix.beginPath(); ix.moveTo(qx, qy); ix.lineTo(qx + Math.cos(a) * l, qy + Math.sin(a) * l * KY); ix.stroke(); ix.globalAlpha = 1; }
  }
  // outlines
  ix.setLineDash([1.2, 3]); for (const f of Y.fairways) { ix.strokeStyle = C.ink; ix.globalAlpha = 0.55; ix.lineWidth = 0.7; tracePoly(ix, v, f.pts); ix.stroke(); }
  tracePoly(ix, v, ribbonPts(GHOSTS.second)); ix.globalAlpha = 0.3; ix.stroke(); ix.setLineDash([]); ix.globalAlpha = 1;
  linePoly(ellipsePts(Y.green), { width: full ? 0.8 : 1.1, alpha: 0.85 }); linePoly(ellipsePts({ x: GHOSTS.first.x, z: GHOSTS.first.z, rx: GHOSTS.first.rx, rz: GHOSTS.first.rz, c: 1, s: 0 }), { width: 0.6, alpha: 0.4 });
  linePoly(Y.teeBox.pts, { width: 0.7, alpha: 0.7 });
  // bunkers: a firm outline and the stacked-turf face on the far side
  for (const b of Y.bunkers) { const pts = ellipsePts(b.shape, 40); linePoly(pts, { width: full ? 0.9 : 1.3, alpha: 0.9 });
    const e = b.shape, [ecx, ecy] = P(e.x, e.z), rx = e.rx * v.s, ry = e.rz * v.s * KY;
    ix.save(); tracePoly(ix, v, pts); ix.clip(); ix.strokeStyle = C.ink; ix.lineWidth = full ? 0.5 : 0.8; ix.globalAlpha = 0.75;
    for (let k = 0, n = full ? 3 : 7; k < n; k++) { const t = (k + 1) / (n + 2); ix.beginPath(); ix.ellipse(ecx, ecy + ry * t * 0.55, rx * 1.02, ry * 1.02, 0, Math.PI * 1.08, Math.PI * 1.92); ix.stroke(); } ix.restore(); }
  // the road: its edge, two wheel ruts, and the stone wall along the far side
  ix.save(); tracePoly(ix, v, Y.roadShape.pts); ix.clip(); ix.strokeStyle = C.ink; ix.globalAlpha = 0.75; ix.lineWidth = 0.9; tracePoly(ix, v, Y.roadShape.pts); ix.stroke(); ix.restore(); ix.globalAlpha = 1;
  const offsetRuns = (d) => { const runs = []; let cur = null; const p = Y.roadShape.pts;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (!l || l > 60) { cur = null; continue; }
      for (let t = 0; t < l; t += 1.5) { let hit = null; for (const sgn of [1, -1]) { const wx = a[0] + (dx * t) / l + (-dz / l) * d * sgn, wz = a[1] + (dz * t) / l + (dx / l) * d * sgn; if (contains(Y.roadShape, wx, wz) && Y.roadEdge(wx, wz) > d - 0.6) hit = [wx, wz]; }
        if (hit && Math.abs(hit[0]) < 260 && hit[1] > -640 && hit[1] < -360) { if (!cur || Math.hypot(hit[0] - cur[cur.length - 1][0], hit[1] - cur[cur.length - 1][1]) > 6) { cur = []; runs.push(cur); } cur.push(hit); } else cur = null; } }
    return runs.filter((q) => q.length > 2); };
  ix.setLineDash(full ? [3, 2.5] : [9, 6]); for (const d of [3.4, 7.2]) for (const run of offsetRuns(d)) { ix.strokeStyle = C.ink; ix.globalAlpha = 0.38; ix.lineWidth = full ? 0.5 : 0.8; ix.beginPath(); run.forEach((q, i) => { const s2 = P(q[0], q[1]); i ? ix.lineTo(s2[0], s2[1]) : ix.moveTo(s2[0], s2[1]); }); ix.stroke(); } ix.setLineDash([]); ix.globalAlpha = 1;
  { const wh = Math.max(2.6, 1.3 * v.s * KH), bl = full ? 3.2 : 8; for (const run of offsetRuns(Y.ROAD_W)) { let carry = 0;
      for (let i = 1; i < run.length; i++) { const a = P(run[i - 1][0], run[i - 1][1]), b = P(run[i][0], run[i][1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = carry;
        while (t < L) { const t1 = Math.min(L, t + bl * 0.84), x0 = a[0] + ((b[0] - a[0]) * t) / L, y0 = a[1] + ((b[1] - a[1]) * t) / L, x1 = a[0] + ((b[0] - a[0]) * t1) / L, y1 = a[1] + ((b[1] - a[1]) * t1) / L;
          ix.fillStyle = C.stone; ix.strokeStyle = C.ink; ix.lineWidth = 0.5; ix.globalAlpha = 0.95; ix.beginPath(); ix.moveTo(x0, y0); ix.lineTo(x1, y1); ix.lineTo(x1, y1 - wh); ix.lineTo(x0, y0 - wh); ix.closePath(); ix.fill(); ix.stroke(); t += bl; } carry = t - L; } } ix.globalAlpha = 1; }
  // out of bounds line beside the hotel
  ix.setLineDash([2, 4]); ix.strokeStyle = C.ink; ix.globalAlpha = 0.6; ix.lineWidth = 0.7; tracePoly(ix, v, Y.hotelShape.pts); ix.stroke(); ix.setLineDash([]); ix.globalAlpha = 1;
  // the burn's banks and the little bridge
  for (const o of [-1, 1]) handLine(ix, burn.map((p) => { const q = P(p[0], p[1]); return [q[0], q[1] + o * Math.max(1.6, 1.7 * v.s * 0.5)]; }), { width: 0.5, alpha: 0.65, rand: r });
  { const [bx, by] = P(-108, -506), w = Math.max(9, 7 * v.s * 0.6); ix.strokeStyle = C.ink; ix.fillStyle = C.stone; ix.lineWidth = 0.7; ix.beginPath(); ix.moveTo(bx - w, by + 2); ix.quadraticCurveTo(bx, by - w * 0.75, bx + w, by + 2); ix.lineTo(bx + w, by + 4.5); ix.quadraticCurveTo(bx, by - w * 0.35, bx - w, by + 4.5); ix.closePath(); ix.globalAlpha = 0.9; ix.fill(); ix.stroke(); ix.globalAlpha = 1; }
  // gorse: a few thorny strokes
  for (const g of Y.gorse) { const [px, py] = P(g.x, g.z, 0.5), rad = Math.max(2.2, g.r * v.s * 0.8); ix.strokeStyle = C.ink; ix.lineWidth = 0.5; ix.globalAlpha = 0.7;
    for (let k = 0, n = full ? 5 : 14; k < n; k++) { const a = r() * TAU, d = rad * (0.5 + r() * 0.6); ix.beginPath(); ix.moveTo(px + Math.cos(a) * d * 0.5, py + Math.sin(a) * d * 0.3); ix.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.6); ix.stroke(); } ix.globalAlpha = 1; }
  // hotel line work
  for (const b of HOTEL) { const up = b.h * v.s * KH, a = P(b.x0, b.z1), c2 = P(b.x1, b.z0), w = c2[0] - a[0], rh = a[1] - c2[1];
    ix.strokeStyle = C.ink; ix.lineWidth = 0.8; ix.globalAlpha = 0.9; ix.strokeRect(a[0], a[1] - up, w, up); ix.strokeRect(a[0], c2[1] - up, w, rh);
    ix.lineWidth = 0.45; ix.globalAlpha = 0.55; for (let k = 1, n = Math.round(rh / (full ? 2.6 : 5)); k < n; k++) { const yy = c2[1] - up + (rh * k) / n; ix.beginPath(); ix.moveTo(a[0] + 1, yy); ix.lineTo(a[0] + w - 1, yy); ix.stroke(); }
    if (!b.shed) { ix.fillStyle = C.ink; ix.globalAlpha = 0.75; const rows = Math.max(2, Math.round(up / (full ? 6 : 14))), cols = Math.max(3, Math.round(w / (full ? 5.5 : 13))); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) ix.fillRect(a[0] + ((i + 0.5) * w) / cols - 0.9, a[1] - up + ((j + 0.5) * up) / rows - 1.2, full ? 1.8 : 4, full ? 2.4 : 6); }
    ix.globalAlpha = 1; }
  // the green's contours, dotted in at four-inch intervals
  if (!full) { ix.fillStyle = C.ink; const e = Y.green, st = 0.26; for (let wz = e.z - 24; wz < e.z + 24; wz += st) for (let wx = e.x - 24; wx < e.x + 24; wx += st) { if (!contains(e, wx, wz)) continue; const h = Y.hAt(wx, wz) / 0.11, f = h - Math.floor(h); if (f < 0.07) { const q = P(wx, wz); ix.globalAlpha = 0.42; ix.fillRect(q[0], q[1], 0.9, 0.9); } } ix.globalAlpha = 1; }
  // flagstick and cup
  { const [px, py] = P(Y.pin[0], Y.pin[1]), fh = Math.max(15, 2.6 * v.s * KH); ix.strokeStyle = C.ink; ix.lineWidth = full ? 0.9 : 1.3; ix.beginPath(); ix.moveTo(px, py); ix.lineTo(px, py - fh); ix.stroke();
    ix.fillStyle = C.ink; ix.beginPath(); ix.ellipse(px, py, full ? 1.4 : 0.13 * v.s, full ? 0.9 : 0.13 * v.s * KY, 0, 0, TAU); ix.fill(); }
  // yardages pencilled in from the middle of the green, as in a caddie's book
  if (full) for (const d of [100, 150, 200, 250]) { const pts = []; for (let a = -0.5; a <= 0.5; a += 0.04) { const ang = Math.PI / 2 + a; const wx = Y.green.x + Math.cos(ang) * d, wz = Y.green.z + Math.sin(ang) * d; if (Y.lieAt(wx, wz).s === 'fairway') pts.push(P(wx, wz)); }
    if (pts.length > 2) { handLine(ix, pts, { width: 0.6, color: C.graphite, alpha: 0.55, rand: r, jitter: 0.4 }); const m = pts[Math.floor(pts.length / 2)]; label(String(d), m[0] + 4, m[1] - 7, { size: 11, color: C.graphite, a: 0.85 }); } }
  // names on the land
  if (full) {
    const nb = (i) => { const e = Y.bunkers[i].shape; return P(e.x, e.z); };
    let q = nb(1); leader(q[0] - 8, q[1] + 2, q[0] - 52, q[1] + 20); label("Cheape's", q[0] - 56, q[1] + 22, { align: 'right' });
    q = nb(2); leader(q[0] - 6, q[1] - 2, q[0] - 60, q[1] - 22); label("Scholar's", q[0] - 64, q[1] - 24, { align: 'right' });
    q = nb(0); leader(q[0] - 6, q[1], q[0] - 58, q[1] + 16); label('Road Bunker', q[0] - 62, q[1] + 18, { align: 'right' });
    q = P(86, -520); label('The Road', q[0], q[1] + 1, { size: 12, sp: 2.5 });
    q = P(-146, -486); label('Swilcan Burn', q[0] - 6, q[1] - 12, { size: 11 }); q = P(GHOSTS.first.x, GHOSTS.first.z); label('1st green', q[0], q[1] + 1, { size: 10, align: 'center', a: 0.6 });
    q = P(-122, -200); label('the 2nd, played the other way', q[0], q[1], { size: 10.5, a: 0.5, align: 'center' });
    q = P(150, -28); label('OLD COURSE HOTEL', q[0], q[1], { italic: false, font: FONTS.title, size: 10.5, sp: 1.6, align: 'center' }); label('where the railway sheds stood', q[0], q[1] + 14, { size: 10.5, align: 'center', a: 0.75 });
    q = P(77, -172); leader(q[0] - 12, q[1] + 4, q[0] - 46, q[1] + 30); label('the sheds', q[0] - 50, q[1] + 34, { size: 11, align: 'right' });
    q = P(172, -226); label('out of bounds', q[0], q[1], { size: 10.5, a: 0.6, align: 'center' });
    q = P(Y.tee[0], 6); label('Tee', q[0] + 14, q[1] + 2, { size: 12 });
  } else {
    let e = Y.bunkers[0].shape, q = P(e.x, e.z); leader(q[0] - 30, q[1] + 6, q[0] - 110, q[1] + 60); label('Road Bunker', q[0] - 114, q[1] + 66, { size: 15, align: 'right' });
    q = P(-34, -521.5); label('T h e   R o a d', q[0], q[1], { size: 17 }); q = P(-40, -534); label('the wall', q[0], q[1] - 14, { size: 13 });
    q = P(40, -462); label('falls away to the road', q[0], q[1], { size: 12.5, a: 0.7, align: 'right' });
  }
  ix.restore();

  // ---------- the furniture of the sheet ----------
  ix.strokeStyle = C.ink; ix.lineWidth = 1.4; ix.strokeRect(MAP.x0, MAP.y0, MAP.x1 - MAP.x0, MAP.y1 - MAP.y0); ix.lineWidth = 0.5; ix.strokeRect(MAP.x0 - 5, MAP.y0 - 5, MAP.x1 - MAP.x0 + 10, MAP.y1 - MAP.y0 + 10);
  // graticule ticks every 50 (or 10) yards
  { const stepYd = full ? 50 : 10; ix.lineWidth = 0.5; ix.globalAlpha = 0.7; for (let z = Math.ceil((v.zBottom - 700) / stepYd) * stepYd; z < v.zBottom + 5; z += stepYd) { const y = project(v, 0, z)[1]; if (y < MAP.y0 || y > MAP.y1) continue; ix.beginPath(); ix.moveTo(MAP.x0 - 5, y); ix.lineTo(MAP.x0, y); ix.moveTo(MAP.x1, y); ix.lineTo(MAP.x1 + 5, y); ix.stroke(); } ix.globalAlpha = 1; }
  if (full) drawSkyline(cx, ix, r); else drawInsetHeading(ix);
  drawSheetText(ix, cx, v, r);
  distress(col, 5, 0.35); distress(ink, 6, 0.3);
  return { paper, col, ink, R, view: v,
    /** Lays the passes onto the paper; colour is printed a hair out of register, as on an old press. */
    compose(target, aCol = 1, aInk = 1) { const t = target.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.drawImage(paper, 0, 0, target.width, target.height);
      t.globalCompositeOperation = 'multiply'; t.globalAlpha = aCol; t.drawImage(col, 1.6 * (target.width / PW), -1.1 * (target.width / PW), target.width, target.height); t.globalAlpha = aInk; t.drawImage(ink, 0, 0, target.width, target.height);
      t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; } };
}

/** The town beyond the wall, standing on the top edge of the map: the bay, the clubhouse, the red hotel, spires and the ruined cathedral. */
function drawSkyline(cx, ix, r) {
  const base = MAP.y0 - 5.5, X0 = MAP.x0, X1 = MAP.x1, K = 1.22;
  // sea and sands to the left
  cx.fillStyle = C.sea; for (let y = base - 40; y < base - 4; y += 4.2) { const w = 190 - (base - y) * 0.6; cx.globalAlpha = 0.5 + r() * 0.3; cx.fillRect(X0, y, w + r() * 18, 2.2); } cx.globalAlpha = 1;
  cx.fillStyle = C.sand; cx.beginPath(); cx.moveTo(X0, base); cx.lineTo(X0 + 215, base); cx.quadraticCurveTo(X0 + 150, base - 9, X0, base - 5); cx.fill();
  handLine(ix, [[X0, base - 41], [X0 + 190, base - 41]], { width: 0.6, alpha: 0.6, rand: r });
  ix.save(); ix.fillStyle = C.ink; ix.globalAlpha = 0.75; ix.font = `italic 400 11px ${FONTS.text}`; ix.fillText('St Andrews Bay', X0 + 26, base - 50); ix.restore();
  for (const [gx, gy] of [[X0 + 150, base - 78], [X0 + 172, base - 70], [X0 + 96, base - 92]]) { ix.strokeStyle = C.ink; ix.lineWidth = 0.7; ix.globalAlpha = 0.7; ix.beginPath(); ix.moveTo(gx - 4, gy); ix.quadraticCurveTo(gx - 2, gy - 3, gx, gy); ix.quadraticCurveTo(gx + 2, gy - 3, gx + 4, gy); ix.stroke(); ix.globalAlpha = 1; }
  const block = (x, w, h0, { wall = '#e6dac0', roof = C.slate, gable = 0, hip = 0, cols = 0, rows = 0, chim = [] } = {}) => { const h = h0 * K;
    cx.fillStyle = wall; cx.fillRect(x, base - h, w, h);
    cx.fillStyle = roof; cx.globalAlpha = 0.9; cx.beginPath(); if (gable) { cx.moveTo(x - 1.5, base - h); cx.lineTo(x + w / 2, base - h - gable); cx.lineTo(x + w + 1.5, base - h); } else { cx.moveTo(x - 1.5, base - h); cx.lineTo(x + hip * 0.6, base - h - hip); cx.lineTo(x + w - hip * 0.6, base - h - hip); cx.lineTo(x + w + 1.5, base - h); } cx.fill(); cx.globalAlpha = 1;
    ix.strokeStyle = C.ink; ix.lineWidth = 0.75; ix.strokeRect(x, base - h, w, h); ix.beginPath(); if (gable) { ix.moveTo(x - 1.5, base - h); ix.lineTo(x + w / 2, base - h - gable); ix.lineTo(x + w + 1.5, base - h); } else if (hip) { ix.moveTo(x - 1.5, base - h); ix.lineTo(x + hip * 0.6, base - h - hip); ix.lineTo(x + w - hip * 0.6, base - h - hip); ix.lineTo(x + w + 1.5, base - h); } ix.stroke();
    for (const c of chim) { ix.fillStyle = C.ink; ix.fillRect(x + w * c - 1.6, base - h - (gable || hip) - 5, 3.2, 7); }
    ix.fillStyle = C.ink; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) ix.fillRect(x + ((i + 0.5) * w) / cols - 1, base - h + ((j + 0.5) * h) / rows - 1.6, 2, 3.2);
    ix.globalAlpha = 0.4; ix.lineWidth = 0.4; for (let yy = base - h + 2; yy < base; yy += 2.6) { ix.beginPath(); ix.moveTo(x + w * 0.78, yy); ix.lineTo(x + w, yy); ix.stroke(); } ix.globalAlpha = 1; };
  // far spires first, so the houses stand in front of them
  const spire = (x, w, h0, top) => { const h = h0 * K; cx.fillStyle = '#cfc5ad'; cx.fillRect(x, base - h, w, h); ix.strokeStyle = C.ink; ix.lineWidth = 0.7; ix.strokeRect(x, base - h, w, h); ix.fillStyle = C.slate; ix.beginPath(); ix.moveTo(x - 1, base - h); ix.lineTo(x + w / 2, base - h - top); ix.lineTo(x + w + 1, base - h); ix.closePath(); ix.globalAlpha = 0.9; ix.fill(); ix.globalAlpha = 1; ix.stroke(); ix.fillStyle = C.ink; ix.fillRect(x + w / 2 - 0.9, base - h + 6, 1.8, 5); };
  spire(X0 + 486, 13, 78, 34);                                   // St Salvator's
  spire(X0 + 664, 7, 66, 16); spire(X0 + 684, 7, 66, 16);         // the cathedral's east gable
  { const x = X0 + 668, w = 26; ix.strokeStyle = C.ink; ix.lineWidth = 0.7; ix.strokeRect(x + 3, base - 44, w - 9, 44); ix.beginPath(); ix.arc(x + w / 2 - 1.5, base - 30, 5, Math.PI, 0); ix.stroke(); }
  spire(X0 + 716, 12, 84, 0); ix.fillStyle = C.ink; for (let k = 0; k < 4; k++) ix.fillRect(X0 + 716 + k * 3.4, base - 84 * K - 3, 2, 3);              // St Rule's tower
  // the town
  block(X0 + 232, 74, 40, { hip: 9, cols: 7, rows: 2, chim: [0.2, 0.8] });                       // the clubhouse
  block(X0 + 256, 26, 50, { gable: 9, cols: 2, rows: 3 });
  { const fx = X0 + 269; ix.strokeStyle = C.ink; ix.lineWidth = 0.7; ix.beginPath(); ix.moveTo(fx, base - 59); ix.lineTo(fx, base - 84); ix.stroke(); cx.fillStyle = C.flag; cx.fillRect(fx + 0.5, base - 84, 11, 6.5); }
  block(X0 + 316, 62, 66, { wall: C.brick, hip: 8, cols: 6, rows: 5, chim: [0.5] });               // the red sandstone hotel
  { const x = X0 + 370; cx.fillStyle = C.brick; cx.fillRect(x, base - 80, 12, 14); cx.fillStyle = C.slate; cx.beginPath(); cx.arc(x + 6, base - 80, 6.5, Math.PI, 0); cx.fill(); ix.strokeStyle = C.ink; ix.lineWidth = 0.7; ix.strokeRect(x, base - 80, 12, 14); ix.beginPath(); ix.arc(x + 6, base - 80, 6.5, Math.PI, 0); ix.stroke(); ix.beginPath(); ix.moveTo(x + 6, base - 86.5); ix.lineTo(x + 6, base - 93); ix.stroke(); }
  let x = X0 + 386; const walls = ['#e6dac0', '#d9cdb4', '#e9dec6', '#cfc3a8'];
  while (x < X1 - 96) { const w = 20 + r() * 20, h = 28 + r() * 20; if (x + w > X0 + 660 && x < X0 + 735) { x += w; continue; } block(x, w, h, { wall: walls[Math.floor(r() * 4)], gable: r() < 0.55 ? 7 + r() * 4 : 0, hip: 6, cols: Math.max(2, Math.round(w / 8)), rows: h > 38 ? 3 : 2, chim: [0.25 + r() * 0.5] }); x += w + (r() < 0.2 ? 3 : 0); }
  // trees closing the right-hand side
  for (let i = 0; i < 9; i++) { const tx = X1 - 92 + i * 11 + r() * 4, th = 16 + r() * 16; cx.fillStyle = C.gorseLeaf; cx.globalAlpha = 0.8; cx.beginPath(); cx.ellipse(tx, base - th * 0.6, 8 + r() * 4, th * 0.55, 0, 0, TAU); cx.fill(); cx.globalAlpha = 1;
    ix.strokeStyle = C.ink; ix.lineWidth = 0.5; ix.globalAlpha = 0.6; for (let k = 0; k < 9; k++) { const a = r() * TAU, d = 3 + r() * 6; ix.beginPath(); ix.arc(tx + Math.cos(a) * d, base - th * 0.6 + Math.sin(a) * d * 0.8, 2.2, a, a + 2.2); ix.stroke(); } ix.globalAlpha = 1; }
}
function drawInsetHeading(ix) {
  ix.save(); ix.fillStyle = C.ink; ix.textBaseline = 'alphabetic'; ix.font = `400 26px ${FONTS.title}`; spacedText(ix, 'THE SEVENTEENTH GREEN', PW / 2, 196, 4, 'center');
  ix.font = `italic 400 14px ${FONTS.text}`; ix.globalAlpha = 0.8; spacedText(ix, 'enlarged, the marginal ticks ten yards apart', PW / 2, 222, 0.3, 'center'); ix.restore();
  handLine(ix, [[PW / 2 - 150, 160], [PW / 2 + 150, 160]], { width: 0.6, alpha: 0.7 });
}
function drawSheetText(ix, cx, v, r) {
  const full = v.key === 'full';
  ix.save(); ix.fillStyle = C.ink; ix.textBaseline = 'alphabetic';
  ix.font = `400 15px ${FONTS.title}`; ix.globalAlpha = 0.9; spacedText(ix, 'THE OLD COURSE AT ST ANDREWS', PW / 2, 84, 5.5, 'center');
  ix.globalAlpha = 0.6; ix.lineWidth = 0.6; ix.strokeStyle = C.ink; for (const [a, b] of [[MAP.x0, PW / 2 - 232], [PW / 2 + 232, MAP.x1]]) { ix.beginPath(); ix.moveTo(a, 79); ix.lineTo(b, 79); ix.stroke(); }
  ix.globalAlpha = 0.75; ix.font = `italic 400 11.5px ${FONTS.text}`; ix.textAlign = 'left'; ix.fillText('Paced on foot & engraved for The Grand Tour', MAP.x0, 1222); ix.textAlign = 'right'; ix.fillText('Plate XVII', MAP.x1, 1222); ix.restore();
  // plate mark: the press leaves a shallow bruise around the image
  ix.save(); ix.strokeStyle = 'rgba(90,70,40,0.22)'; ix.lineWidth = 1.2; ix.strokeRect(26, 30, PW - 52, PH - 60); ix.strokeStyle = 'rgba(255,252,240,0.5)'; ix.lineWidth = 1; ix.strokeRect(27.5, 31.5, PW - 52, PH - 60); ix.restore();
  if (!full) return;
  // cartouche
  const bx = 78, by = 1052, bw = 300, bh = 118;
  cx.save(); cx.globalCompositeOperation = 'destination-out'; cx.fillRect(bx, by, bw, bh); cx.restore(); ix.save(); ix.globalCompositeOperation = 'destination-out'; ix.fillRect(bx, by, bw, bh); ix.restore();
  ix.save(); ix.strokeStyle = C.ink; ix.lineWidth = 1.2; ix.strokeRect(bx, by, bw, bh); ix.lineWidth = 0.5; ix.strokeRect(bx + 4.5, by + 4.5, bw - 9, bh - 9);
  ix.fillStyle = C.ink; ix.font = `400 27px ${FONTS.title}`; spacedText(ix, 'THE ROAD HOLE', bx + bw / 2, by + 48, 2.5, 'center');
  handLine(ix, [[bx + 70, by + 61], [bx + bw - 70, by + 61]], { width: 0.6, alpha: 0.8, rand: r }); ix.beginPath(); ix.arc(bx + bw / 2, by + 61, 2, 0, TAU); ix.fill();
  ix.font = `italic 400 15px ${FONTS.text}`; spacedText(ix, 'the Seventeenth, 495 yards', bx + bw / 2, by + 82, 0.4, 'center');
  ix.font = `400 12px ${FONTS.title}`; spacedText(ix, 'PAR FOUR', bx + bw / 2, by + 103, 4, 'center'); ix.restore();
  // scale bar and north point
  const sx = 600, sy = 1158, len = 100 * v.s; ix.save(); ix.fillStyle = C.ink; ix.strokeStyle = C.ink; ix.lineWidth = 0.8; ix.strokeRect(sx, sy, len, 4); ix.fillRect(sx, sy, len / 4, 4); ix.fillRect(sx + len / 2, sy, len / 4, 4);
  ix.font = `italic 400 11px ${FONTS.text}`; ix.textAlign = 'center'; ix.fillText('0', sx, sy - 5); ix.fillText('50', sx + len / 2, sy - 5); ix.fillText('100 yards', sx + len, sy - 5);
  const nx = 775, ny = 1118, na = -1.15; ix.translate(nx, ny); ix.rotate(na); ix.beginPath(); ix.moveTo(0, -22); ix.lineTo(5, 6); ix.lineTo(0, 2); ix.lineTo(-5, 6); ix.closePath(); ix.fill(); ix.beginPath(); ix.arc(0, 0, 12, 0, TAU); ix.lineWidth = 0.5; ix.stroke();
  ix.font = `400 12px ${FONTS.title}`; ix.fillText('N', 0, -27); ix.restore();
}
