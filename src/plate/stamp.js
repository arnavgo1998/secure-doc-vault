// The keepsake: a small block print of the hole, reduced to road, wall, green and town, with four typed lines beneath it.
import { mulberry, TAU } from '../lib/math.js';
import { polygon, contains } from '../lib/geom.js';
import { PALETTE as C, FONTS, paperSheet, makeCanvas, distress } from './ink.js';

const INK = '#2c352e', LINKS = '#4f5f44', GREEN = '#8c9c63', OCHRE = '#c79a4b', BRICK = '#b0563f', SEA = '#6a8996', UMBER = '#8d6a50', CREAM = '#d9c08a';

export function drawStamp(canvas, { name, strokes, year }) {
  const W = 560, H = 760, k = canvas.width / W, x = canvas.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
  x.drawImage(paperSheet(W * 2, H * 2, 23), 0, 0, W, H);
  const art = makeCanvas(W * 2, H * 2), a = art.getContext('2d'); a.scale(2, 2); const r = mulberry(1754), ox = 92, oy = 268;
  // a field of small block-cut marks inside a shape
  const marks = (pts, color, cw, ch, gap = 1.3, skip = 0.06) => { const sh = polygon(pts.map(([px, py]) => [ox + px, oy + py])), b = sh.bbox; a.fillStyle = color;
    for (let yy = b.z0; yy < b.z1; yy += ch + gap) { let xx = b.x0 - r() * cw; while (xx < b.x1) { const w = cw * (0.6 + r() * 0.9); if (r() > skip && contains(sh, xx + w / 2, yy + ch / 2)) { a.globalAlpha = 0.82 + r() * 0.18; a.fillRect(xx, yy + (r() - 0.5) * 0.8, w, ch); } xx += w + gap; } } a.globalAlpha = 1; };
  const holes = (x0, y0, w, h, cols, rows) => { a.save(); a.globalCompositeOperation = 'destination-out'; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) a.fillRect(ox + x0 + ((i + 0.5) * w) / cols - 1.6, oy + y0 + ((j + 0.5) * h) / rows - 2.2, 3.2, 4.4); a.restore(); };
  // the bay
  for (let i = 0; i < 10; i++) { a.fillStyle = SEA; a.globalAlpha = 0.85; const yy = oy + 58 + i * 5.2, w = 150 - i * 5; a.fillRect(ox - 6 + r() * 5, yy, w - r() * 12, 3); } a.globalAlpha = 1;
  // the town: the clubhouse, the red hotel, a row of houses, a spire and the cathedral towers
  const house = (x0, y0, w, roof, color, cols, rows) => { marks([[x0, y0], [x0 + w / 2, y0 - roof], [x0 + w, y0], [x0 + w, 112], [x0, 112]], color, 6, 3.2, 1, 0.015); holes(x0 + 2, y0 + 4, w - 4, 112 - y0 - 8, cols, rows); };
  house(150, 70, 44, 10, INK, 4, 3); house(198, 44, 42, 6, BRICK, 4, 5); a.fillStyle = BRICK; a.beginPath(); a.arc(ox + 233, oy + 40, 6.5, Math.PI, 0); a.fill();
  house(244, 78, 30, 9, INK, 3, 2); house(277, 72, 34, 10, INK, 3, 3); house(314, 80, 28, 8, INK, 3, 2);
  marks([[262, 30], [267, 2], [272, 30], [272, 76], [262, 76]], INK, 5, 3.2, 1, 0);
  marks([[346, 40], [350, 22], [354, 40], [354, 112], [346, 112]], INK, 4, 3.2, 1, 0); marks([[360, 40], [364, 22], [368, 40], [368, 112], [360, 112]], INK, 4, 3.2, 1, 0);
  marks([[374, 30], [386, 30], [386, 112], [374, 112]], INK, 6, 3.2, 1, 0);
  // the wall, then the road below it
  marks([[0, 116], [380, 108], [380, 121], [0, 130]], CREAM, 7, 5, 1.6, 0.03);
  marks([[0, 133], [380, 124], [380, 150], [0, 160]], UMBER, 22, 3.2, 1.5, 0.05);
  // the links, the green with its flag, the bunker eating into it
  marks([[0, 163], [380, 153], [384, 200], [350, 236], [280, 262], [150, 270], [40, 250], [-4, 214]], LINKS, 7, 3.6, 1.4, 0.1);
  a.save(); a.globalCompositeOperation = 'destination-out'; a.beginPath(); a.ellipse(ox + 196, oy + 206, 62, 27, -0.08, 0, TAU); a.fill(); a.restore();
  marks(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * TAU; return [196 + Math.cos(t) * 58, 206 + Math.sin(t) * 23]; }), GREEN, 9, 3.4, 1.3, 0.04);
  a.save(); a.globalCompositeOperation = 'destination-out'; a.beginPath(); a.ellipse(ox + 150, oy + 216, 17, 10, 0, 0, TAU); a.fill(); a.restore();
  marks(Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * TAU; return [150 + Math.cos(t) * 15, 216 + Math.sin(t) * 8]; }), OCHRE, 6, 3, 1.2, 0.03);
  a.fillStyle = INK; a.beginPath(); a.ellipse(ox + 150, oy + 211, 15, 4.5, 0, Math.PI, 0); a.fill();
  a.fillStyle = INK; a.fillRect(ox + 212, oy + 172, 1.8, 32); a.fillStyle = BRICK; a.beginPath(); a.moveTo(ox + 214, oy + 172); a.lineTo(ox + 232, oy + 178); a.lineTo(ox + 214, oy + 185); a.fill();
  // the sheds on the right
  marks([[306, 168], [372, 164], [372, 206], [306, 212]], CREAM, 8, 4, 1.4, 0.04); holes(310, 176, 58, 26, 5, 2);
  marks([[300, 158], [378, 153], [378, 166], [300, 171]], INK, 10, 3.6, 1.2, 0.02);
  distress(art, 41, 1.5);
  // dry-brush streaks, as when a block is inked thin
  a.save(); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 240; i++) { a.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.3})`; a.fillRect(r() * art.width, r() * art.height, 30 + r() * 160, 1); } a.restore();
  x.globalCompositeOperation = 'multiply'; x.drawImage(art, 0, 0, W, H); x.globalCompositeOperation = 'source-over';
  // four typed lines
  x.fillStyle = '#2b2a26'; x.textBaseline = 'alphabetic'; x.font = `400 21px ${FONTS.type}`; const tx = ox + 2; let ty = oy + 322;
  for (const line of ['ST ANDREWS', 'No. 17', 'road / wall / wind', String(year)]) { let cx2 = tx; for (const ch of line) { x.globalAlpha = 0.78 + r() * 0.22; x.fillText(ch, cx2 + (r() - 0.5) * 0.5, ty + (r() - 0.5) * 0.7); cx2 += x.measureText(ch).width + 1.1; } ty += 31; }
  x.globalAlpha = 0.85; x.fillStyle = C.graphite; x.font = `400 15px ${FONTS.hand}`; x.fillText(`for ${name}, who took ${strokes}`, tx, H - 48); x.globalAlpha = 1;
}
