// Paints the hole from above: the colour map draped over the terrain, a material map the terrain shader reads
// (sand, short grass, putting surface), baked shade under trees and buildings, and a small map for the HUD.
import { trace } from '../lib/geom.js';
import { mulberry, hashStr, TAU } from '../lib/math.js';
import { clubLocal } from '../course/layout.js';

const fillShape = (ctx, sh, col) => { ctx.fillStyle = col; ctx.beginPath(); trace(ctx, sh); ctx.fill(); };
const strokeShape = (ctx, sh, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); trace(ctx, sh); ctx.stroke(); };
const clipShape = (ctx, sh) => { ctx.beginPath(); trace(ctx, sh); ctx.clip(); };

export function paintCourse(Y) {
  const E = Y.E, bio = Y.biome, extW = E.x1 - E.x0, extH = E.z1 - E.z0, r = mulberry(hashStr(Y.c.id) + 7);
  const ppy = Math.min(5.5, 4096 / Math.max(extW, extH));
  const cv = document.createElement('canvas'); cv.width = Math.round(extW * ppy); cv.height = Math.round(extH * ppy);
  const ctx = cv.getContext('2d'); ctx.setTransform(ppy, 0, 0, ppy, -E.x0 * ppy, -E.z0 * ppy);
  // material map: R = sand, G = short grass, B = putting surface
  const ipy = 1.5, id = document.createElement('canvas'); id.width = Math.round(extW * ipy); id.height = Math.round(extH * ipy);
  const ix = id.getContext('2d'); ix.setTransform(ipy, 0, 0, ipy, -E.x0 * ipy, -E.z0 * ipy); ix.fillStyle = '#000'; ix.fillRect(E.x0, E.z0, extW, extH);

  ctx.fillStyle = bio.rough; ctx.fillRect(E.x0, E.z0, extW, extH);
  const blob = (x, z, rad, col, a) => { const g = ctx.createRadialGradient(x, z, 0, x, z, rad); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - rad, z - rad, rad * 2, rad * 2); ctx.globalAlpha = 1; };
  for (let i = 0, n = Math.round((extW * extH) / 900); i < n; i++) blob(E.x0 + r() * extW, E.z0 + r() * extH, 6 + r() * 30, r() < 0.55 ? bio.rough2 : bio.deep, 0.35 + r() * 0.3);
  for (let i = 0, n = Math.round(extW * extH * 0.6); i < n; i++) { const v = r(); ctx.fillStyle = v < 0.33 ? 'rgba(0,0,0,.10)' : v < 0.66 ? 'rgba(255,255,230,.07)' : 'rgba(60,70,20,.10)'; const s = 0.25 + r() * 0.6; ctx.fillRect(E.x0 + r() * extW, E.z0 + r() * extH, s, s); }

  for (const h of Y.hz) {
    if (h.k === 'sea') { strokeShape(ctx, h.shape, '#6d6556', 9); fillShape(ctx, h.shape, '#2a5058'); }
    else if (h.k === 'chasm') { strokeShape(ctx, h.shape, '#625a4b', 7); fillShape(ctx, h.shape, '#4e5f33'); }
    else if (h.k === 'water') { strokeShape(ctx, h.shape, '#3c6328', 3); fillShape(ctx, h.shape, '#3f4a33'); }
    else if (h.k === 'oob') {
      ctx.save(); clipShape(ctx, h.shape); ctx.fillStyle = 'rgba(30,40,10,.12)'; ctx.fillRect(E.x0, E.z0, extW, extH);
      if (h.label === 'The road') { strokeShape(ctx, h.shape, '#6e6a63', 18); ctx.setLineDash([3, 3]); strokeShape(ctx, h.shape, '#e9e6da', 0.3); ctx.setLineDash([]); }
      if (h.hotel) { ctx.fillStyle = '#7d786f'; ctx.fillRect(48, -0.36 * Y.L, 130, 0.32 * Y.L); }
      ctx.restore();
    }
  }
  paintClubGrounds(ctx, ix, Y);
  for (const f of Y.fairways) {
    strokeShape(ctx, f, bio.fringe, 2.4); fillShape(ctx, f, bio.fw);
    ctx.save(); clipShape(ctx, f); ctx.fillStyle = bio.fw2; for (let z = E.z0; z < E.z1; z += 22) ctx.fillRect(E.x0, z, extW, 11); ctx.restore();
    fillShape(ix, f, '#00b000');
  }
  fillShape(ctx, Y.teeBox, bio.green); ctx.save(); clipShape(ctx, Y.teeBox); ctx.fillStyle = bio.green2; for (let x = -10; x < 10; x += 3) ctx.fillRect(Y.tee[0] + x, -5, 1.5, 10); ctx.restore(); fillShape(ix, Y.teeBox, '#00ff00');
  for (const s of Y.sand) { fillShape(ctx, s, bio.sand2); fillShape(ix, s, '#ff0000');
    ctx.save(); clipShape(ctx, s); for (let i = 0; i < 9000; i++) { const x = E.x0 + r() * extW, z = E.z0 + r() * extH, sc = r() < 0.12; ctx.fillStyle = sc ? 'rgba(60,80,30,.55)' : 'rgba(255,250,230,.25)'; const s2 = sc ? 0.8 + r() * 1.6 : 0.3; ctx.fillRect(x, z, s2, s2); } ctx.restore(); }
  const bunker = (sh, island) => { strokeShape(ctx, sh, bio.deep, 1.4); fillShape(ctx, sh, bio.sand); ctx.save(); clipShape(ctx, sh); strokeShape(ctx, sh, 'rgba(140,110,60,.25)', 2.2); ctx.restore();
    fillShape(ix, sh, '#ff0000'); if (island) { fillShape(ctx, island, bio.rough); fillShape(ix, island, '#000000'); } };
  Y.bunkers.forEach((b) => bunker(b.shape, b.island));
  if (Y.pews) { bunker(Y.pews.shape); Y.pews.strips.forEach((s) => { fillShape(ctx, s, bio.rough); fillShape(ix, s, '#000000'); }); }
  strokeShape(ctx, Y.green, bio.fringe, 3.2); fillShape(ctx, Y.green, bio.green);
  ctx.save(); clipShape(ctx, Y.green); ctx.fillStyle = bio.green2; ctx.translate(Y.green.x, Y.green.z); ctx.rotate(0.7); for (let x = -40; x < 40; x += 6) ctx.fillRect(x, -40, 3, 80); ctx.restore();
  strokeShape(ix, Y.green, '#00c000', 3.2); fillShape(ix, Y.green, '#00ffff');
  if (Y.c.par > 3 && Y.fairways[0]) { const cl = Y.fairways.flatMap((f) => f.center);
    for (const [d, col] of [[100, '#c8202f'], [150, '#ffffff'], [200, '#2b5fb3']]) { let best = null, bd = 1e9; for (const p of cl) { const dd = Math.abs(Math.hypot(p[0] - Y.pin[0], p[1] - Y.pin[1]) - d); if (dd < bd) { bd = dd; best = p; } }
      if (best && bd < 4) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(best[0], best[1], 0.45, 0, TAU); ctx.fill(); } } }
  // baked shade: soft darkening under every canopy and around the clubhouse
  for (const t of Y.trees) { const g = ctx.createRadialGradient(t.x, t.z, 0, t.x, t.z, t.r * 1.25); g.addColorStop(0, 'rgba(20,30,10,.42)'); g.addColorStop(1, 'rgba(20,30,10,0)'); ctx.fillStyle = g; ctx.fillRect(t.x - t.r * 1.3, t.z - t.r * 1.3, t.r * 2.6, t.r * 2.6); }
  ctx.save(); ctx.translate(Y.club.x, Y.club.z); ctx.rotate(-Y.club.rot); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3 * ppy; ctx.fillStyle = 'rgba(40,40,30,.5)'; ctx.fillRect(-Y.club.w / 2, -Y.club.d / 2, Y.club.w, Y.club.d); ctx.restore();
  // a touch of overall depth
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#dcdcd4'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over';
  // HUD map of the playable area
  const B = Y.B, mw = 220, mh = Math.round((mw * (B.z1 - B.z0)) / (B.x1 - B.x0)), mini = document.createElement('canvas'); mini.width = mw; mini.height = mh;
  mini.getContext('2d').drawImage(cv, (B.x0 - E.x0) * ppy, (B.z0 - E.z0) * ppy, (B.x1 - B.x0) * ppy, (B.z1 - B.z0) * ppy, 0, 0, mw, mh);
  return { color: cv, ids: id, mini, ppy };
}

function paintClubGrounds(ctx, ix, Y) {
  const club = Y.club, bio = Y.biome, w = club.w, d = club.d;
  for (const c of [ctx, ix]) { c.save(); c.translate(club.x, club.z); c.rotate(-club.rot); }
  ctx.fillStyle = bio.fringe; ctx.fillRect(-w / 2 - 20, -d / 2 - 26, w + 40, d + 44);
  ctx.fillStyle = bio.fw2; for (let x = -w / 2 - 20; x < w / 2 + 20; x += 6) ctx.fillRect(x, -d / 2 - 26, 3, d + 44);
  ix.fillStyle = '#00ff00'; ix.fillRect(-w / 2 - 20, -d / 2 - 26, w + 40, d + 44);
  ctx.fillStyle = '#cdbf9f'; ctx.fillRect(-w / 2 - 3, -d / 2 - 9, w + 6, 9);
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(-w / 2, -d / 2 - 11.5, w * 0.38, 2.2); ctx.fillRect(w / 2 - w * 0.38, -d / 2 - 11.5, w * 0.38, 2.2);
  ctx.fillStyle = bio.green; ctx.beginPath(); ctx.ellipse(w / 2 + 14, -d / 2 - 15, 9, 7, 0, 0, TAU); ctx.fill();
  ix.fillStyle = '#00ffff'; ix.beginPath(); ix.ellipse(w / 2 + 14, -d / 2 - 15, 9, 7, 0, 0, TAU); ix.fill();
  ctx.fillStyle = '#222'; for (const [px, pz] of [[w / 2 + 11, -d / 2 - 17], [w / 2 + 17, -d / 2 - 13], [w / 2 + 14, -d / 2 - 19]]) { ctx.beginPath(); ctx.arc(px, pz, 0.12, 0, TAU); ctx.fill(); }
  for (const c of [ctx, ix]) c.restore();
  const [fx, fz] = clubLocal(club, 0, -d / 2 - 9), t = Y.tee;
  ctx.strokeStyle = '#c9b994'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx, fz); ctx.quadraticCurveTo((fx + t[0]) / 2 + 12, (fz + 6) / 2, t[0] + 5, 6); ctx.stroke();
}
