// One round on one hole: building the course, the swing, playing back the physics, penalties, and the walk to the next shot.
import * as THREE from 'three';
import { buildLayout, surfAt } from '../course/layout.js';
import { buildTerrain } from '../course/terrain.js';
import { plantVegetation } from '../course/vegetation.js';
import { paintCourse } from '../render/paint.js';
import { photoTextures } from '../render/textures.js';
import { buildCourseScene } from '../render/scene.js';
import { buildPost } from '../render/post.js';
import { resolveQuality, lowerLevel, QUALITY } from '../render/quality.js';
import { SWAY } from '../render/sway.js';
import { planShot, idealFlight, strike, afterFlight } from '../physics/shot.js';
import { LIES } from '../physics/clubs.js';
import { scoreName } from '../data/tiers.js';
import { SND } from '../audio/audio.js';
import { introPaths, introPose, addressPose, followPose, holedPose } from './camera.js';
import * as HUD from './hud.js';
import { clamp, TAU } from '../lib/math.js';

const { $ } = HUD;
const FIXED = 1 / 240, ROLL_PACE = 1.3;
let renderer = null, camera = null, post = null, Q = resolveQuality(), G = null;
const pose = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

function ensureRenderer() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  $('#stage').appendChild(renderer.domElement); renderer.domElement.id = 'gl';
  camera = new THREE.PerspectiveCamera(50, 1, 0.05, 12000);
  window.addEventListener('resize', resize); bindInput();
}
function resize() {
  if (!renderer) return; const el = $('#stage'), w = el.clientWidth, h = el.clientHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pixelRatio)); renderer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix(); if (post) post.setSize(w, h);
}
export function setQuality(choice) { Q = resolveQuality(choice); }
export function currentQuality() { return Q; }

export async function startHole(c, onDone, progress = () => {}) {
  ensureRenderer(); Q = resolveQuality(); $('#play').hidden = false; resize();
  if (G) endHole(true);
  progress('Laying out the hole'); await nextFrame(); const Y = buildLayout(c);
  progress('Shaping the land'); await nextFrame(); buildTerrain(Y);
  progress('Planting trees and flowers'); await nextFrame(); plantVegetation(Y, Q.vegetation);
  progress('Mowing fairways and raking bunkers'); await nextFrame(); const paint = paintCourse(Y);
  const photo = await photoTextures();
  progress('Raising the clubhouse flag'); await nextFrame();
  const S = buildCourseScene(Y, paint, photo, renderer, Q);
  renderer.toneMappingExposure = S.LT.exp;
  post = buildPost(renderer, S.scene, camera, Q, S.LT.grade); resize();
  const wa = Math.random() * TAU, mph = Math.round(2 + Math.random() * (c.wind - 2));
  G = { c, Y, S, paint, onDone, state: 'intro', t: 0, strokes: 0, ball: { x: Y.tee[0], z: -0.5, y: 0 }, prev: null, heading: 0, aimOff: 0, power: 0,
        wind: { a: wa, mph }, trail: [], preview: null, last: performance.now(), frames: [], phase: null, reported: false };
  G.ball.y = Y.hAt(G.ball.x, G.ball.z); G.lie = surfAt(Y, G.ball.x, G.ball.z); aimAtPin(); prep();
  SWAY.wind.value.set((Math.sin(wa) * mph) / 15, (-Math.cos(wa) * mph) / 15);
  G.intro = introPaths(Y); introPose(G.intro, 0, pose); camera.position.copy(pose.pos); camera.lookAt(pose.look);
  progress('Polishing the brass'); await nextFrame(); renderer.compile(S.scene, camera);
  HUD.drawIntro(c); plates(); SND.ambience(c.biome, mph); SND.music(c.cu.region);
  requestAnimationFrame(loop);
}
export function endHole(keepOpen) {
  if (G) { G.dead = true; G.S.dispose(); G = null; } if (post) { post.dispose(); post = null; }
  SND.stopAmbience(); SND.stopMusic(); if (!keepOpen) $('#play').hidden = true;
}

// ----- shot state -----
const distPin = () => Math.hypot(G.Y.pin[0] - G.ball.x, G.Y.pin[1] - G.ball.z);
function aimAtPin() { G.heading = Math.atan2(G.Y.pin[0] - G.ball.x, -(G.Y.pin[1] - G.ball.z)); G.aimOff = 0; }
function prep() { G.plan = planShot(G.Y, G.ball, G.lie); }
function lieLabel() { const l = G.lie; if (l.s === 'sand') return l.name || 'Bunker'; if (l.s === 'green') return 'Green'; return (LIES[l.s] || LIES.rough).label; }
function plates() { HUD.updatePlates(G.c, { strokes: G.strokes, done: G.state === 'holed', onGreen: G.lie.s === 'green', dist: distPin(), lie: lieLabel(), club: G.plan.club.name, wind: G.wind }); }
const mode = () => (G.lie.s === 'green' ? 'putt' : distPin() < 45 ? 'chip' : 'full');

function swing() {
  const dir = G.heading + G.aimOff, p = G.power; G.heading = dir; G.aimOff = 0; G.power = 0; hideAim();
  if (p < 0.03) return;
  G.prev = { ...G.ball }; G.strokes++; G.trail = []; G.preview = null;
  const shot = strike(G.Y, G.ball, G.plan, p, dir, G.wind);
  if (shot.putt) { G.gb = shot.ground; G.acc = 0; G.state = 'ground'; SND.putt(p); }
  else { G.flight = { res: shot.flight, t: 0, i: 0 }; G.state = 'flight'; SND.strike(p); }
  plates();
}
function stepFlight(dt) {
  const F = G.flight, pts = F.res.pts; F.t = Math.min(F.res.time, F.t + dt);
  while (F.i < pts.length - 2 && pts[F.i + 1].t < F.t) F.i++;
  const a = pts[F.i], b = pts[Math.min(F.i + 1, pts.length - 1)], k = b.t > a.t ? clamp((F.t - a.t) / (b.t - a.t), 0, 1) : 1;
  G.ball.x = a.x + (b.x - a.x) * k; G.ball.y = a.y + (b.y - a.y) * k; G.ball.z = a.z + (b.z - a.z) * k; G.trail.push([G.ball.x, G.ball.y, G.ball.z]);
  if (F.t < F.res.time) return;
  const r = F.res, s = surfAt(G.Y, r.land[0], r.land[2]); G.flight = null;
  if (r.hit) { SND.tree(); HUD.toast('Clipped the trees.'); }
  else if (s.s === 'water' || s.s === 'oob') { penaltyFromFlight(r, s); return; }
  else if (Math.hypot(r.land[0] - G.Y.pin[0], r.land[2] - G.Y.pin[1]) < 0.12) { holed(); return; }
  else if (s.s === 'sand') SND.sand(); else SND.land(s.s !== 'rough');
  G.gb = afterFlight(G.Y, r); G.acc = 0; G.state = 'ground';
}
function stepGround(dt) {
  G.acc += dt * ROLL_PACE;
  while (G.acc >= FIXED) {
    G.acc -= FIXED; const ev = G.gb.step(FIXED);
    G.ball.x = G.gb.p[0]; G.ball.y = G.gb.p[1]; G.ball.z = G.gb.p[2];
    if (!ev) continue;
    if (ev.type === 'holed') { holed(); return; }
    if (ev.type === 'hazard') { penalty(ev.surf, ev.lastDry); return; }
    if (ev.type === 'rest') { G.gb = null; G.state = 'rest'; G.t = 0; return; }
  }
  if (G.trail.length < 1199) G.trail.push([G.ball.x, G.ball.y, G.ball.z]);
}
function penaltyFromFlight(r, s) {
  // drop where the ball last crossed dry land, a couple of yards back from the hazard
  const pts = r.pts; let spot = [G.prev.x, G.prev.z];
  if (s.s === 'water') for (let i = pts.length - 1; i >= 0; i--) { const q = surfAt(G.Y, pts[i].x, pts[i].z).s; if (q !== 'water' && q !== 'oob') { const j = Math.max(0, i - 3); spot = [pts[j].x, pts[j].z]; break; } }
  penalty(s, s.s === 'water' ? spot : null);
}
function penalty(s, dry) {
  G.strokes++; G.gb = null; const label = (s.h && s.h.label) || (s.s === 'oob' ? 'Out of bounds' : 'Water');
  if (s.s === 'oob' || !dry) { G.dropTo = [G.prev.x, G.prev.z]; HUD.toast(`${label}. Stroke and distance: +1, replay from where you hit.`, true); }
  else { G.dropTo = dry; SND.splash(); HUD.toast(`${label}. +1 penalty stroke, dropping beside the hazard.`, true); }
  G.state = 'penalty'; G.t = 0;
}
function settle() {
  G.lie = surfAt(G.Y, G.ball.x, G.ball.z);
  if (G.strokes >= G.c.par + 6) { HUD.toast('Picked up. Maximum score reached.'); finish(); return; }
  aimAtPin(); prep(); G.state = 'aim'; plates();
}
function holed() {
  G.flight = null; G.gb = null; G.ball.x = G.Y.pin[0]; G.ball.z = G.Y.pin[1]; G.ball.y = G.Y.hAt(G.ball.x, G.ball.z) - 0.1;
  SND.cup(); setTimeout(() => SND.cheer(), 250); HUD.banner(scoreName(G.strokes, G.c.par), G.strokes < G.c.par); finish();
}
function finish() { G.state = 'holed'; G.t = 0; plates(); }

// ----- aiming -----
function hideAim() { if (!G) return; G.S.aim.geometry.setDrawRange(0, 0); G.S.land.visible = false; HUD.meter(0, ''); G.preview = null; }
function showAim() {
  const S = G.S, Y = G.Y, b = G.ball, dir = G.heading + G.aimOff, a = S.aim.geometry.attributes.position; let n = 0;
  if (G.plan.putt) {
    const L = G.power * G.plan.puttMax; for (let i = 0; i <= 40; i++) { const t = i / 40, x = b.x + Math.sin(dir) * L * t, z = b.z - Math.cos(dir) * L * t; a.setXYZ(n++, x, Y.hAt(x, z) + 0.03, z); }
    const ex = b.x + Math.sin(dir) * L, ez = b.z - Math.cos(dir) * L; S.land.position.set(ex, Y.hAt(ex, ez) + 0.03, ez); S.land.scale.setScalar(0.25);
    G.preview = [{ x: b.x, z: b.z }, { x: ex, z: ez }];
    HUD.meter(G.power, `Putter · ${Math.round(L * 3)} ft`);
  } else {
    const f = idealFlight(Y, b, G.plan, Math.max(0.02, G.power), dir), pts = f.pts, step = Math.max(1, Math.ceil(pts.length / 380));
    for (let i = 0; i < pts.length && n < 399; i += step) a.setXYZ(n++, pts[i].x, pts[i].y + 0.05, pts[i].z);
    a.setXYZ(n++, f.land[0], f.land[1] + 0.05, f.land[2]);
    const carry = Math.hypot(f.land[0] - b.x, f.land[2] - b.z);
    S.land.position.set(f.land[0], f.land[1] + 0.05, f.land[2]); S.land.scale.setScalar(Math.max(0.8, carry * G.plan.disp * 0.012 + 0.6));
    G.preview = pts.filter((_, i) => i % 6 === 0); HUD.meter(G.power, `${G.plan.club.name} · ${Math.round(carry)} yds carry`);
  }
  a.needsUpdate = true; S.aim.geometry.setDrawRange(0, n); S.aim.computeLineDistances(); S.land.visible = G.power > 0.02;
}
let drag = null, bound = false;
function bindInput() {
  if (bound) return; bound = true; const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { if (!G) return; if (G.state === 'intro') { if (G.phase === 'arrive') walkToTee(); else skipIntro(); return; }
    if (G.state !== 'aim') return; SND.init(); drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!drag || !G) return; const pull = clamp(innerHeight * 0.32, 150, 300);
    G.power = clamp((e.clientY - drag.y) / pull, 0, 1); G.aimOff = clamp(-(e.clientX - drag.x) / (innerWidth * 0.55), -1, 1) * 0.42; showAim(); });
  el.addEventListener('pointerup', () => { if (!drag || !G) return; drag = null; if (G.power > 0.03) swing(); else { G.power = 0; G.aimOff = 0; hideAim(); } });
  el.addEventListener('pointercancel', () => { drag = null; if (G) { G.power = 0; G.aimOff = 0; hideAim(); } });
  window.addEventListener('keydown', (e) => {
    if (!G || $('#play').hidden) return;
    if (G.state === 'intro' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); G.phase === 'arrive' ? walkToTee() : skipIntro(); return; }
    if (G.state !== 'aim') return; const st = ((e.shiftKey ? 3 : 0.6) * Math.PI) / 180;
    if (e.key === 'ArrowLeft') { G.heading -= st; if (G.power) showAim(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { G.heading += st; if (G.power) showAim(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { G.power = clamp(G.power + 0.02, 0, 1); showAim(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { G.power = clamp(G.power - 0.02, 0, 1); showAim(); e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); SND.init(); swing(); }
  });
  const hold = (btn, fn) => { let iv = null; const stop = () => { clearInterval(iv); iv = null; }; btn.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); iv = setInterval(fn, 40); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, stop)); };
  hold($('#aimL'), () => { if (G && G.state === 'aim') { G.heading -= (0.8 * Math.PI) / 180; if (G.power) showAim(); } });
  hold($('#aimR'), () => { if (G && G.state === 'aim') { G.heading += (0.8 * Math.PI) / 180; if (G.power) showAim(); } });
  $('#aimPin').addEventListener('click', () => { if (G && G.state === 'aim') { aimAtPin(); if (G.power) showAim(); } });
  $('#mini').addEventListener('click', (e) => { if (!G || G.state !== 'aim') return; const r = e.currentTarget.getBoundingClientRect(), B = G.Y.B;
    const x = B.x0 + ((e.clientX - r.left) / r.width) * (B.x1 - B.x0), z = B.z0 + ((e.clientY - r.top) / r.height) * (B.z1 - B.z0); G.heading = Math.atan2(x - G.ball.x, -(z - G.ball.z)); G.aimOff = 0; if (G.power) showAim(); });
  $('#teeOff').addEventListener('click', skipIntro); $('#walkBtn').addEventListener('click', walkToTee); $('#skipBtn').addEventListener('click', skipIntro);
}
function skipIntro() { if (G && G.state === 'intro') { SND.init(); G.state = 'aim'; HUD.hideIntro(); } }
function walkToTee() { if (G && G.state === 'intro' && G.t < G.intro.A) G.t = G.intro.A; }

// ----- frame loop -----
let hudTick = 0;
function loop(now) {
  if (!G || G.dead) return; requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - G.last) / 1000); G.last = now; G.t += dt; const S = G.S, Y = G.Y;
  watchPerformance(dt);
  if (G.state === 'intro' && G.t > G.intro.A + G.intro.B + 1.6) skipIntro();
  if (G.state === 'flight') stepFlight(dt);
  else if (G.state === 'ground') stepGround(dt);
  else if (G.state === 'rest' && G.t > 0.9) settle();
  else if (G.state === 'penalty' && G.t > 1.8) { G.ball.x = G.dropTo[0]; G.ball.z = G.dropTo[1]; G.ball.y = Y.hAt(G.ball.x, G.ball.z); G.trail = []; settle(); }
  else if (G.state === 'holed' && G.t > 3.2 && !G.reported) { G.reported = true; const cb = G.onDone, s = G.strokes; setTimeout(() => cb(s), 0); }

  // ball, its contact shadow and the tracer
  S.ball.position.set(G.ball.x, G.ball.y + 0.06, G.ball.z); S.ball.visible = G.state !== 'holed' || G.t < 0.2;
  S.ball.rotation.x -= G.state === 'flight' ? dt * 40 : G.state === 'ground' ? dt * 8 : 0;
  const gy = Y.hAt(G.ball.x, G.ball.z), hgt = Math.max(0, G.ball.y - gy); S.blob.position.set(G.ball.x, gy + 0.02, G.ball.z); S.blob.scale.setScalar(1 + hgt * 0.08); S.blob.material.opacity = Math.max(0.05, 0.35 - hgt * 0.01);
  const tp = S.tracer.geometry.attributes.position, n = Math.min(G.trail.length, 1200); for (let i = 0; i < n; i++) tp.setXYZ(i, G.trail[i][0], G.trail[i][1] + 0.06, G.trail[i][2]); tp.needsUpdate = true; S.tracer.geometry.setDrawRange(0, n);
  S.pin.visible = !(G.state === 'holed' && G.t > 0.4);

  // camera
  let k = 3.2;
  if (G.state === 'intro') { const ph = introPose(G.intro, G.t, pose); if (ph !== G.phase) { G.phase = ph; HUD.showIntroPhase(ph); } k = 2.4; if (G.t > G.intro.A + G.intro.B) { addressPose(Y, G.ball, G.heading, mode(), distPin(), pose); k = 1.4; } }
  else if (['flight', 'ground', 'rest', 'penalty'].includes(G.state)) { followPose(Y, G.ball, G.trail, !!G.flight, G.flight ? Math.hypot(G.flight.res.land[0] - G.prev.x, G.flight.res.land[2] - G.prev.z) : 0, G.heading, pose); k = G.flight ? 2.6 : 2.2; }
  else if (G.state === 'holed') { holedPose(Y, G.t, pose); k = 1.5; }
  else addressPose(Y, G.ball, G.heading, mode(), distPin(), pose);
  const f = 1 - Math.exp(-dt * k); G.camPos = (G.camPos || camera.position.clone()).lerp(pose.pos, f); G.camLook = (G.camLook || pose.look.clone()).lerp(pose.look, f);
  camera.position.copy(G.camPos); camera.lookAt(G.camLook);

  const focus = G.state === 'intro' ? G.camLook : S.ball.position;
  S.animate(dt, G.t, G.wind, focus); S.sky.mesh.position.copy(camera.position);
  if (G.state === 'aim' || G.state === 'rest') S.grass.update(G.ball.x, G.ball.z); else if (G.state === 'intro' && G.phase === 'hole') S.grass.update(Y.tee[0], 0);
  post.render(G.t);
  HUD.updatePinTag(Y, camera, G.state !== 'intro' && G.state !== 'holed', distPin()); HUD.updateWind(G.wind, G.heading);
  if (hudTick++ % 3 === 0) { HUD.drawMini(Y, G.paint.mini, { ball: G.ball, trail: G.trail, preview: G.preview }); plates(); }
}
/** On automatic quality, step down once if the first seconds run slowly. */
function watchPerformance(dt) {
  if (!Q.auto || G.tuned || G.state !== 'intro' || G.t < 1) return;
  G.frames.push(dt); if (G.frames.length < 120) return;
  const avg = G.frames.reduce((a, b) => a + b, 0) / G.frames.length; G.tuned = true;
  if (avg > 0.034 && Q.key !== 'low') { const k = lowerLevel(Q.key); Q = { key: k, ...QUALITY[k], auto: true }; post.dispose(); post = buildPost(renderer, G.S.scene, camera, Q, G.S.LT.grade); resize(); }
}
