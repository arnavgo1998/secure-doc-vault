// Photo-scanned materials (CC0, Poly Haven) and textures drawn in code: leaf cards, water ripples, golf-ball dimples.
import * as THREE from 'three';
import grassDiff from '../../assets/textures/grass_diff.jpg';
import grassNor from '../../assets/textures/grass_nor.jpg';
import sandDiff from '../../assets/textures/sand_diff.jpg';
import sandNor from '../../assets/textures/sand_nor.jpg';
import rockDiff from '../../assets/textures/rock_diff.jpg';
import rockNor from '../../assets/textures/rock_nor.jpg';
import barkDiff from '../../assets/textures/bark_diff.jpg';
import { mulberry, TAU } from '../lib/math.js';

const loader = new THREE.TextureLoader();
let photo = null;
function load(url, srgb) {
  return new Promise((res) => loader.load(url, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; res(t); }, undefined, () => res(null)));
}
/** Loads the photo textures once; they stay shared between courses. */
export async function photoTextures() {
  if (photo) return photo;
  const [gd, gn, sd, sn, rd, rn, bd] = await Promise.all([load(grassDiff, true), load(grassNor), load(sandDiff, true), load(sandNor), load(rockDiff, true), load(rockNor), load(barkDiff, true)]);
  photo = { grassDiff: gd, grassNor: gn, sandDiff: sd, sandNor: sn, rockDiff: rd, rockNor: rn, barkDiff: bd };
  return photo;
}
export function canvasTexture(cv, srgb = true) { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/** Tileable ripple normals for water, built from integer-frequency waves. */
export function waterNormals(size = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size);
  const rr = mulberry(42), W = [];
  for (let i = 0; i < 26; i++) { let kx = 0, ky = 0; while (!kx && !ky) { kx = Math.round((rr() - 0.5) * 18); ky = Math.round((rr() - 0.5) * 18); } W.push([kx, ky, rr() * TAU, 1 / Math.pow(Math.hypot(kx, ky), 1.1)]); }
  const h = (x, y) => { let s = 0; for (const w of W) s += Math.sin(((x * w[0] + y * w[1]) / size) * TAU + w[2]) * w[3]; return s * 3; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), l = Math.hypot(dx * 0.6, dy * 0.6, 1), i = (y * size + x) * 4;
    img.data[i] = (-dx * 0.6 / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy * 0.6 / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Normal map of a golf ball's dimples (equirectangular). */
export function dimpleNormals() {
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'); const img = ctx.createImageData(W, H);
  const hgt = new Float32Array(W * H), rows = 22;
  for (let j = 0; j < rows; j++) { const lat = (j + 0.5) / rows; const n = Math.max(1, Math.round(Math.sin(lat * Math.PI) * 40));
    for (let i = 0; i < n; i++) { const cx = ((i + (j % 2) * 0.5) / n) * W, cy = lat * H, rx = (W / n) * 0.42, ry = (H / rows) * 0.42;
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, d = u * u + v * v; if (d < 1 && y >= 0 && y < H) hgt[y * W + ((x + W) % W)] = -(1 - d); } } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const g = (xx, yy) => hgt[Math.min(H - 1, Math.max(0, yy)) * W + ((xx + W) % W)];
    const dx = (g(x + 1, y) - g(x - 1, y)) * 1.6, dy = (g(x, y + 1) - g(x, y - 1)) * 1.6, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
  ctx.putImageData(img, 0, 0); return new THREE.CanvasTexture(cv);
}

/** Foliage cards: clusters of leaves, needles, scales or blossom with a transparent background. */
export function foliageTexture(kind, blossom = '#ffffff') {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); const r = mulberry(kind.length * 977 + 13);
  const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  const leaf = (cx, cy, len, wid, ang, col) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.5, -wid, len, 0); x.quadraticCurveTo(len * 0.5, wid, 0, 0); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(len * 0.9, 0); x.stroke(); x.restore(); };
  const sprays = 14;
  for (let s = 0; s < sprays; s++) {
    const cx = S * (0.18 + r() * 0.64), cy = S * (0.18 + r() * 0.64), R = S * 0.2;
    if (kind === 'pine') { for (let i = 0; i < 140; i++) { const a = r() * TAU, l = R * (0.4 + r() * 0.6); x.strokeStyle = hsl(95 + r() * 25, 30 + r() * 15, 18 + r() * 16); x.lineWidth = 1.6 + r(); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.stroke(); } }
    else if (kind === 'cypress') { for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; x.fillStyle = hsl(110 + r() * 25, 22 + r() * 12, 16 + r() * 14); x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.6, 9 + r() * 10, 5 + r() * 5, r() * TAU, 0, TAU); x.fill(); } }
    else if (kind === 'gorse') { for (let i = 0; i < 160; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
        if (r() < 0.3) { x.fillStyle = hsl(48 + r() * 6, 95, 52 + r() * 12); x.beginPath(); x.arc(px, py, 3 + r() * 3, 0, TAU); x.fill(); } else { x.strokeStyle = hsl(90 + r() * 20, 30, 18 + r() * 12); x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 16, py + (r() - 0.5) * 16); x.stroke(); } } }
    else if (kind === 'blossom') { for (let i = 0; i < 120; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
        if (r() < 0.7) { x.fillStyle = blossom; x.globalAlpha = 0.75 + r() * 0.25; for (let p = 0; p < 5; p++) { const pa = (p / 5) * TAU + r(); x.beginPath(); x.ellipse(px + Math.cos(pa) * 4, py + Math.sin(pa) * 4, 4, 2.6, pa, 0, TAU); x.fill(); } x.globalAlpha = 1; }
        else leaf(px, py, 16 + r() * 10, 5, r() * TAU, hsl(100 + r() * 20, 35, 26 + r() * 10)); } }
    else { const teatree = kind === 'teatree'; for (let i = 0; i < 110; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R;
        leaf(cx + Math.cos(a) * d, cy + Math.sin(a) * d, (teatree ? 12 : 20) + r() * 12, teatree ? 3 : 7, a + (r() - 0.5) * 1.2, teatree ? hsl(85 + r() * 20, 14 + r() * 10, 32 + r() * 14) : hsl(85 + r() * 35, 35 + r() * 20, 20 + r() * 18)); } }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** A butterfly wing with soft edges and markings. */
export function wingTexture(col) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d');
  x.fillStyle = col; x.beginPath(); x.moveTo(2, 34); x.bezierCurveTo(10, 2, 58, 0, 60, 18); x.bezierCurveTo(62, 30, 40, 34, 30, 36); x.bezierCurveTo(46, 40, 52, 56, 40, 62); x.bezierCurveTo(26, 64, 8, 50, 2, 34); x.fill();
  x.fillStyle = 'rgba(30,20,10,.55)'; x.beginPath(); x.arc(46, 16, 5, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(30,20,10,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(2, 34); x.bezierCurveTo(10, 2, 58, 0, 60, 18); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
