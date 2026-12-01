// Heads-up display: the scoreboard plates, wind, the mini map, the pin marker, messages and the intro cards.
import * as THREE from 'three';
import { KS_LABEL } from '../ui/keepsakes.js';
import { TAU } from '../lib/math.js';

export const $ = (s) => document.querySelector(s);
export function drawIntro(c) {
  const cu = c.cu; $('#introCard').hidden = false; $('#hint').hidden = true; $('#play').classList.add('intro');
  $('#icClub').textContent = cu.club; $('#icEst').textContent = `${cu.estLabel || 'Est. ' + cu.est} · ${c.place}`;
  $('#icLore').replaceChildren(...cu.lore.map((l) => { const li = document.createElement('li'); li.textContent = l; return li; }));
  $('#icFlora').textContent = `In bloom: ${cu.floraName}`;
  $('#icCourse').textContent = c.name; $('#icPlace').textContent = c.place; $('#icHole').textContent = `No. ${c.hole}${c.hn ? ' · ' + c.hn : ''}`;
  $('#icMeta').textContent = `Par ${c.par} · ${c.yds} yards`; $('#icFact').textContent = c.fact; $('#icKs').textContent = `Keepsake: ${KS_LABEL[c.ks]}`;
  showIntroPhase('arrive');
}
export function showIntroPhase(p) { $('#icArrive').hidden = p !== 'arrive'; $('#icHoleSec').hidden = p !== 'hole'; }
export function hideIntro() { $('#introCard').hidden = true; $('#hint').hidden = false; $('#play').classList.remove('intro'); }

export function updatePlates(c, s) {
  $('#hCourse').textContent = c.name; $('#hHole').textContent = `No. ${c.hole}${c.hn ? ' · ' + c.hn : ''} · Par ${c.par} · ${c.yds} yds`;
  $('#hStroke').textContent = s.done ? s.strokes : s.strokes + 1; $('#hStrokeLbl').textContent = s.done ? 'Strokes' : 'Shot';
  $('#hPin').textContent = s.onGreen ? `${Math.max(1, Math.round(s.dist * 3))} ft` : `${Math.round(s.dist)} yds`;
  $('#hLie').textContent = s.lie; $('#hClub').textContent = s.club; $('#hWind').textContent = `${s.wind.mph} mph`;
}
export function updateWind(wind, heading) {
  const rel = wind.a - heading; $('#windArrow').style.transform = `rotate(${rel}rad)`;
  const along = Math.cos(rel), across = Math.sin(rel);
  $('#hWindDesc').textContent = wind.mph < 4 ? 'Calm' : Math.abs(along) > 0.7 ? (along > 0 ? 'Helping' : 'Into you') : across > 0 ? 'Left to right' : 'Right to left';
}
export function drawMini(Y, mini, s) {
  const cv = $('#mini'), B = Y.B, ctx = cv.getContext('2d'), W = cv.width, H = cv.height; ctx.drawImage(mini, 0, 0, W, H);
  const X = (x) => ((x - B.x0) / (B.x1 - B.x0)) * W, Z = (z) => ((z - B.z0) / (B.z1 - B.z0)) * H;
  if (s.preview && s.preview.length > 1) { ctx.strokeStyle = 'rgba(255,247,214,.95)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); s.preview.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Z(p.z)) : ctx.moveTo(X(p.x), Z(p.z)))); ctx.stroke(); ctx.setLineDash([]); }
  if (s.trail.length > 1) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); s.trail.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), Z(p[2])) : ctx.moveTo(X(p[0]), Z(p[2])))); ctx.stroke(); }
  ctx.fillStyle = '#c8202f'; ctx.beginPath(); ctx.arc(X(Y.pin[0]), Z(Y.pin[1]), 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X(s.ball.x), Z(s.ball.z), 3.2, 0, TAU); ctx.fill(); ctx.stroke();
}
const _v = new THREE.Vector3();
export function updatePinTag(Y, camera, show, dist) {
  const tag = $('#pinTag'); _v.set(Y.pin[0], Y.hAt(Y.pin[0], Y.pin[1]) + 2.7, Y.pin[1]).project(camera);
  const vis = show && _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 && dist > 6; tag.hidden = !vis; if (!vis) return;
  const el = $('#stage'); tag.style.transform = `translate(${(_v.x * 0.5 + 0.5) * el.clientWidth}px, ${(-_v.y * 0.5 + 0.5) * el.clientHeight}px)`; tag.textContent = `${Math.round(dist)} yds`;
}
let toastTimer = null;
export function toast(msg, warn) { const t = $('#toast'); t.textContent = msg; t.classList.toggle('warn', !!warn); t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 3400); }
export function banner(text, good) { const b = $('#banner'); b.textContent = text; b.classList.toggle('good', good); b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); setTimeout(() => (b.hidden = true), 2800); }
export function meter(power, text) { const m = $('#meter'); m.hidden = power <= 0; m.style.setProperty('--p', (power * 100).toFixed(1) + '%'); $('#meterVal').textContent = text; }
