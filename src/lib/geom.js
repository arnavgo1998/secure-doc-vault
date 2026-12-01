// Pure 2D geometry on the ground plane (x = right, z = towards the tee; yards).
// Shapes are plain data so the course can be built and tested without a browser.
import { TAU } from './math.js';

export function bboxOf(pts) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return { x0, z0, x1, z1 };
}
export function polygon(pts) { return { type: 'poly', pts, bbox: bboxOf(pts) }; }
export function ellipse(x, z, rx, rz, rot = 0) {
  const r = Math.max(rx, rz);
  return { type: 'ellipse', x, z, rx, rz, rot, c: Math.cos(rot), s: Math.sin(rot), bbox: { x0: x - r, z0: z - r, x1: x + r, z1: z + r } };
}
export function rect(x, z, w, h) { return polygon([[x, z], [x + w, z], [x + w, z + h], [x, z + h]]); }

export function contains(sh, x, z) {
  const b = sh.bbox; if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false;
  if (sh.type === 'ellipse') {
    const dx = x - sh.x, dz = z - sh.z;
    const lx = dx * sh.c + dz * sh.s, lz = -dx * sh.s + dz * sh.c;
    return (lx * lx) / (sh.rx * sh.rx) + (lz * lz) / (sh.rz * sh.rz) <= 1;
  }
  const p = sh.pts; let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Closed curve through the midpoints of a polygon (quadratic smoothing), returned as sampled points. */
export function smoothClosed(pts, steps = 10) {
  const n = pts.length, mid = (i) => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
  const out = []; let m0 = mid(n - 1);
  for (let i = 0; i < n; i++) {
    const c = pts[i], m1 = mid(i);
    for (let k = 0; k < steps; k++) { const t = k / steps; out.push([(1 - t) * (1 - t) * m0[0] + 2 * (1 - t) * t * c[0] + t * t * m1[0], (1 - t) * (1 - t) * m0[1] + 2 * (1 - t) * t * c[1] + t * t * m1[1]]); }
    m0 = m1;
  }
  return out;
}

/** Catmull-Rom through [x, z, width] points. */
export function spline(pts, seg = 12) {
  if (pts.length < 2) return pts.slice();
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < seg; j++) {
      const t = j / seg, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([f(0), f(1), f(2)]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

/** A ribbon (fairway) of varying width with round caps, as a polygon. */
export function ribbon(pts) {
  const s = spline(pts), n = s.length, L = [], R = [], tan = [];
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; tan.push([tx, tz]);
    const nx = -tz, nz = tx, w = s[i][2] / 2;
    L.push([s[i][0] + nx * w, s[i][1] + nz * w]); R.push([s[i][0] - nx * w, s[i][1] - nz * w]);
  }
  const out = [...L];
  const cap = (i, from) => { const [tx, tz] = tan[i], an = Math.atan2(tx, -tz) + from, w = s[i][2] / 2; for (let k = 1; k < 12; k++) { const a = an - (k * Math.PI) / 12; out.push([s[i][0] + Math.cos(a) * w, s[i][1] + Math.sin(a) * w]); } };
  cap(n - 1, 0); for (let i = n - 1; i >= 0; i--) out.push(R[i]); cap(0, Math.PI);
  return { ...polygon(out), center: s };
}

/** Trace a shape into a CanvasRenderingContext2D / Path2D-like object. */
export function trace(ctx, sh) {
  if (sh.type === 'ellipse') { ctx.moveTo(sh.x + sh.rx * sh.c, sh.z + sh.rx * sh.s); ctx.ellipse(sh.x, sh.z, sh.rx, sh.rz, sh.rot, 0, TAU); return; }
  sh.pts.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
  ctx.closePath();
}

/** Rasterise shapes into a coverage grid (1 inside, 0 outside). Pure JS so it also runs in tests. */
export function rasterize(grid, shapes, value = 1) {
  const { x0, z0, res, w, h, data } = grid;
  for (const sh of shapes) {
    const b = sh.bbox;
    const j0 = Math.max(0, Math.floor((b.z0 - z0) * res)), j1 = Math.min(h - 1, Math.ceil((b.z1 - z0) * res));
    const i0 = Math.max(0, Math.floor((b.x0 - x0) * res)), i1 = Math.min(w - 1, Math.ceil((b.x1 - x0) * res));
    if (sh.type === 'ellipse') {
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (contains(sh, x0 + (i + 0.5) / res, z0 + (j + 0.5) / res)) data[j * w + i] = value;
      continue;
    }
    const p = sh.pts, xs = [];
    for (let j = j0; j <= j1; j++) {
      const z = z0 + (j + 0.5) / res; xs.length = 0;
      for (let a = 0, c = p.length - 1; a < p.length; c = a++) {
        const za = p[a][1], zc = p[c][1];
        if ((za > z) !== (zc > z)) xs.push(p[a][0] + ((z - za) * (p[c][0] - p[a][0])) / (zc - za));
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const ia = Math.max(i0, Math.ceil((xs[k] - x0) * res - 0.5)), ib = Math.min(i1, Math.floor((xs[k + 1] - x0) * res - 0.5));
        for (let i = ia; i <= ib; i++) data[j * w + i] = value;
      }
    }
  }
  return grid;
}
export function makeGrid(E, res) {
  const w = Math.ceil((E.x1 - E.x0) * res), h = Math.ceil((E.z1 - E.z0) * res);
  return { x0: E.x0, z0: E.z0, res, w, h, data: new Float32Array(w * h) };
}
export function boxBlur(grid, radiusYd) {
  const { w, h, data: a } = grid, r = Math.max(1, Math.round(radiusYd * grid.res)), t = new Float32Array(a.length);
  const cl = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) { let acc = 0; const row = y * w; for (let x = -r; x <= r; x++) acc += a[row + cl(x, 0, w - 1)];
      for (let x = 0; x < w; x++) { t[row + x] = acc / (2 * r + 1); acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += t[cl(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = acc / (2 * r + 1); acc += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  }
  return grid;
}
export function sampleGrid(grid, x, z) {
  const { x0, z0, res, w, h, data } = grid;
  const fx = (x - x0) * res - 0.5, fz = (z - z0) * res - 0.5;
  const i = Math.min(Math.max(Math.floor(fx), 0), w - 2), j = Math.min(Math.max(Math.floor(fz), 0), h - 2);
  const tx = Math.min(Math.max(fx - i, 0), 1), tz = Math.min(Math.max(fz - j, 0), 1), k = j * w + i;
  return (data[k] * (1 - tx) + data[k + 1] * tx) * (1 - tz) + (data[k + w] * (1 - tx) + data[k + w + 1] * tx) * tz;
}
