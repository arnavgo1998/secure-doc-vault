// Printmaking in code: paper with grain and fibres, ink layers that wear like letterpress, and hand-drawn line helpers.
import { mulberry, TAU } from '../lib/math.js';

export const PALETTE = {
  paper: '#efe6d3', paperDeep: '#e2d6bd', ink: '#27251f', inkSoft: '#4a463c', graphite: '#5d5a55',
  links: '#8f9a63', fairway: '#b9c189', green: '#6f8a57', fescue: '#c8ae6e', gorse: '#d7a41f', gorseLeaf: '#44512f',
  sand: '#e3cf9d', road: '#a9896c', stone: '#9b9485', sea: '#6c8c98', brick: '#a8553f', slate: '#56606a', flag: '#b3392c', gilt: '#c9a24a',
};

export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

/** A sheet of warm rag paper: mottling, fine tooth, a few fibres, and edges that have seen some years. */
export function paperSheet(w, h, seed = 1, tone = PALETTE.paper) {
  const cv = makeCanvas(w, h), x = cv.getContext('2d'), r = mulberry(seed);
  x.fillStyle = tone; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const px = r() * w, py = r() * h, rad = (0.08 + r() * 0.25) * Math.max(w, h); const g = x.createRadialGradient(px, py, 0, px, py, rad);
    const dark = r() < 0.5; g.addColorStop(0, dark ? 'rgba(150,120,70,0.05)' : 'rgba(255,252,240,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 13; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9; }
  x.putImageData(img, 0, 0);
  x.lineCap = 'round';
  for (let i = 0; i < (w * h) / 5200; i++) { const px = r() * w, py = r() * h, a = r() * TAU, l = 4 + r() * 16; x.strokeStyle = r() < 0.6 ? 'rgba(120,95,60,0.10)' : 'rgba(255,255,250,0.22)'; x.lineWidth = 0.5 + r() * 0.5;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + (r() - 0.5) * 5, py + Math.sin(a) * l * 0.5 + (r() - 0.5) * 5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(120,90,40,0)'); v.addColorStop(1, 'rgba(120,90,40,0.16)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  return cv;
}

/** Wear an ink layer the way a block or plate prints: pinholes, dry patches, a slightly starved edge here and there. */
export function distress(cv, seed = 3, amount = 1) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height, r = mulberry(seed);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
  for (let i = 0, n = (w * h) / 26 * amount; i < n; i++) { x.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.65})`; const s = r() < 0.85 ? 1 : 1.6 + r() * 1.4; x.fillRect(r() * w, r() * h, s, s); }
  for (let i = 0, n = (w * h) / 9000 * amount; i < n; i++) { const px = r() * w, py = r() * h, rad = 6 + r() * 40; const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(0,0,0,${0.10 + r() * 0.16})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  x.restore(); return cv;
}

/** A line drawn by hand: it wanders a little and its weight breathes. */
export function handLine(x, pts, { width = 1, jitter = 0.5, color = PALETTE.ink, alpha = 1, rand = Math.random } = {}) {
  if (pts.length < 2) return; x.save(); x.strokeStyle = color; x.globalAlpha = alpha; x.lineCap = 'round'; x.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) { x.lineWidth = width * (pass ? 0.55 : 1); x.globalAlpha = alpha * (pass ? 0.5 : 1); x.beginPath();
    pts.forEach((p, i) => { const jx = (rand() - 0.5) * jitter, jy = (rand() - 0.5) * jitter; i ? x.lineTo(p[0] + jx, p[1] + jy) : x.moveTo(p[0] + jx, p[1] + jy); }); x.stroke(); }
  x.restore();
}
export function hatchRect(x, x0, y0, w, h, { gap = 3, angle = 0.6, color = PALETTE.ink, width = 0.6, alpha = 0.7, rand = Math.random } = {}) {
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.translate(x0 + w / 2, y0 + h / 2); x.rotate(angle); x.strokeStyle = color; x.lineWidth = width; x.globalAlpha = alpha; const R = Math.hypot(w, h);
  for (let y = -R; y < R; y += gap) { x.beginPath(); x.moveTo(-R, y + (rand() - 0.5) * 0.6); x.lineTo(R, y + (rand() - 0.5) * 0.6); x.stroke(); } x.restore();
}
/** Letter-spaced text, centred or left. */
export function spacedText(x, text, px, py, sp = 0, align = 'left') {
  const chars = [...text], ws = chars.map((c) => x.measureText(c).width), total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
  let cx = align === 'center' ? px - total / 2 : align === 'right' ? px - total : px; const al = x.textAlign; x.textAlign = 'left';
  chars.forEach((c, i) => { x.fillText(c, cx, py); cx += ws[i] + sp; }); x.textAlign = al; return total;
}
export const FONTS = { title: '"IM Fell English SC", "IM Fell English", Georgia, serif', text: '"IM Fell English", Georgia, serif', hand: '"Homemade Apple", "Bradley Hand", cursive', sign: '"Mrs Saint Delafield", "Snell Roundhand", cursive', type: '"Special Elite", "Courier New", monospace', gilt: '"Cinzel", Georgia, serif' };
export async function loadFonts() {
  const specs = ['400 20px "IM Fell English SC"', '400 20px "IM Fell English"', 'italic 400 20px "IM Fell English"', '400 20px "Homemade Apple"', '400 30px "Mrs Saint Delafield"', '400 20px "Special Elite"', '700 20px "Cinzel"'];
  await Promise.all(specs.map((s) => document.fonts.load(s).catch(() => {}))); await document.fonts.ready;
}
