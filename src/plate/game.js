// Playing the hole on the plate: the ball is a dot of ink, each shot a pen line, and the caddie pencils one line of advice.
import { planShot } from '../physics/shot.js';
import { simulateFlight, launchFor, MPH_TO_YDS } from '../physics/flight.js';
import { GroundBall, puttSpeed } from '../physics/ground.js';
import { LIES } from '../physics/clubs.js';
import { clamp, TAU } from '../lib/math.js';
import { PALETTE as C, FONTS, makeCanvas } from './ink.js';
import { PW, PH, MAP, VIEWS, project, unproject, renderPlate } from './roadhole.js';
import { SOUND } from './sound.js';

const KY = 0.84, FIXED = 1 / 240;
const NUM = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export function createGame(Y, canvas, ui, onHoled) {
  const plates = {}, comp = {};
  for (const k of ['full', 'green']) { plates[k] = renderPlate(Y, VIEWS[k], 2); comp[k] = makeCanvas(PW * 2, PH * 2); plates[k].compose(comp[k]); }
  const ctx = canvas.getContext('2d');
  const env = { surf: Y.lieAt, hAt: Y.hAt, grad: Y.grad, pin: Y.pin, greenDecel: Y.c.gs };
  const wa = Math.random() * TAU, mph = Math.round(6 + Math.random() * 11);
  const G = { state: 'printing', t: 0, strokes: 0, ball: { x: Y.tee[0], z: -0.5, y: 0 }, prev: null, heading: 0, power: 0, wind: { a: wa, mph }, shots: [], cur: null,
              view: 'full', fade: 1, from: 'full', preview: null, last: performance.now(), intro: 0, dead: false, lore: 0 };
  G.ball.y = Y.hAt(G.ball.x, G.ball.z);
  const windV = [Math.sin(wa) * mph * MPH_TO_YDS, -Math.cos(wa) * mph * MPH_TO_YDS];
  const distPin = () => Math.hypot(Y.pin[0] - G.ball.x, Y.pin[1] - G.ball.z);
  const aimAtPin = () => { G.heading = Math.atan2(Y.pin[0] - G.ball.x, -(Y.pin[1] - G.ball.z)); };
  const inGreenWindow = (x, z) => { const [px, py] = project(VIEWS.green, x, z); return px > MAP.x0 + 40 && px < MAP.x1 - 40 && py > MAP.y0 + 40 && py < MAP.y1 - 30; };

  function resize() { const r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.width * d * (PH / PW)); }
  resize(); window.addEventListener('resize', resize);

  // ----- the caddie -----
  function windWords() { const rel = G.wind.a - G.heading, along = Math.cos(rel), across = Math.sin(rel); if (G.wind.mph < 5) return 'Hardly a breath.';
    const where = Math.abs(along) > 0.72 ? (along > 0 ? 'behind you' : 'in your face') : across > 0 ? 'off the bay, left to right' : 'from the hotel side, right to left'; return `Wind ${where}, ${G.wind.mph}.`; }
  function advice() {
    const d = distPin(), s = G.lie.s, club = G.plan.club.name;
    if (s === 'green') { const ft = Math.max(1, Math.round(d * 3)), g = Y.grad(G.ball.x, G.ball.z), dx = Math.sin(G.heading), dz = -Math.cos(G.heading);
      const side = g[0] * dz - g[1] * dx, up = g[0] * dx + g[1] * dz; const br = Math.abs(side) < 0.006 ? 'Straight' : side > 0 ? 'It moves to the right' : 'It moves to the left';
      return `${ft} feet. ${br}${up > 0.01 ? ', and uphill' : up < -0.01 ? ', and quick' : ''}.`; }
    if (s === 'road') return 'On the road. It is played as it lies here, and always has been.';
    if (s === 'sand') return G.lie.deep ? 'The Road Bunker. Out first, sideways if you must. Then we think.' : 'Sand. Out first, then we think.';
    if (s === 'trees') return 'In the whins. Take your medicine and chip out.';
    if (s === 'tee') return `${club}. Over the corner of the sheds, and trust it. ${windWords()}`;
    if (d < 55) return `A soft ${club.toLowerCase()}. Land it short and let it run to the flag.`;
    const lieNote = s === 'rough' ? 'It is sitting down a little. ' : '';
    return `${lieNote}${club}, ${Math.round(d)} to the flag. Long finds the road, so short and left is the miss. ${windWords()}`;
  }
  const LORE = [
    'For a century the drive was played over the railway sheds. The hotel stands on their ground now.',
    'In 1978 Tommy Nakajima needed four strokes to leave the Road Bunker. The sand was called the Sands of Nakajima afterwards.',
    'In 1984 Tom Watson’s approach finished by the wall, and Seve Ballesteros won the Open.',
    'Old Tom Morris kept these greens for almost forty years.',
  ];
  function prep() {
    G.lie = Y.lieAt(G.ball.x, G.ball.z); G.plan = planShot(Y, G.ball, G.lie); aimAtPin();
    const want = (G.lie.s === 'green' || distPin() < 48) && inGreenWindow(G.ball.x, G.ball.z) ? 'green' : 'full'; setView(want);
    G.lore = G.lie.s === 'tee' ? 0 : G.lie.s === 'green' ? 3 : G.lie.s === 'sand' && G.lie.deep ? 1 : distPin() < 120 ? 2 : G.lore;
    ui.note(advice()); ui.status({ strokes: G.strokes, dist: distPin(), lie: lieName(), club: G.plan.club.name, onGreen: G.lie.s === 'green', wind: G.wind, lore: LORE[G.lore] });
  }
  const lieName = () => (G.lie.s === 'sand' ? (G.lie.deep ? 'Road Bunker' : 'Bunker') : G.lie.s === 'green' ? 'Green' : G.lie.s === 'trees' ? 'Whins' : (LIES[G.lie.s] || LIES.rough).label);
  function setView(k) { if (k === G.view) return; G.from = G.view; G.view = k; G.fade = 0; }

  // ----- the shot -----
  function idealPreview() {
    const dir = G.heading;
    if (G.plan.putt) { const L = G.power * G.plan.puttMax; return { putt: true, pts: [[G.ball.x, G.ball.y, G.ball.z], [G.ball.x + Math.sin(dir) * L, 0, G.ball.z - Math.cos(dir) * L]], land: [G.ball.x + Math.sin(dir) * L, G.ball.z - Math.cos(dir) * L], len: L }; }
    const Ln = launchFor({ club: G.plan.club, lieKey: G.plan.lieKey, carry: Math.max(2, G.power * G.plan.maxCarry), dir, power: G.power });
    const f = simulateFlight({ pos: [G.ball.x, G.ball.y, G.ball.z], ...Ln, groundAt: Y.hAt, dt: 1 / 120 });
    return { putt: false, pts: f.pts.map((p) => [p.x, p.y, p.z]), land: [f.land[0], f.land[2]], carry: Math.hypot(f.land[0] - G.ball.x, f.land[2] - G.ball.z) };
  }
  function swing() {
    const p = G.power, dir = G.heading; G.power = 0; G.preview = null; if (p < 0.03) return;
    G.prev = { ...G.ball }; G.strokes++; G.cur = { n: G.strokes, pts: [[G.ball.x, G.ball.y, G.ball.z]], from: [G.ball.x, G.ball.z] }; G.shots.push(G.cur);
    if (G.plan.putt) { const sp = puttSpeed(p * G.plan.puttMax * (1 + (Math.random() - 0.5) * 0.03), Y.c.gs), d = dir + (Math.random() - 0.5) * 0.012;
      G.gb = new GroundBall(env, [G.ball.x, G.ball.y, G.ball.z], [Math.sin(d) * sp, 0, -Math.cos(d) * sp], 0, { rolling: true }); G.acc = 0; G.state = 'ground'; SOUND.tap(p); }
    else { const Ln = launchFor({ club: G.plan.club, lieKey: G.plan.lieKey, carry: Math.max(2, p * G.plan.maxCarry), dir, power: p, rand: Math.random });
      G.flight = { res: simulateFlight({ pos: [G.ball.x, G.ball.y, G.ball.z], ...Ln, wind: windV, groundAt: Y.hAt }), t: 0, i: 0 }; G.state = 'flight'; SOUND.strike(p); SOUND.scratch(true); }
    ui.note(''); ui.status({ strokes: G.strokes, dist: distPin(), lie: lieName(), club: G.plan.club.name, onGreen: G.plan.putt, wind: G.wind, lore: LORE[G.lore], moving: true });
  }
  function stepFlight(dt) {
    const F = G.flight, pts = F.res.pts; F.t = Math.min(F.res.time, F.t + dt * 1.15);
    while (F.i < pts.length - 2 && pts[F.i + 1].t < F.t) F.i++;
    const a = pts[F.i], b = pts[Math.min(F.i + 1, pts.length - 1)], k = b.t > a.t ? clamp((F.t - a.t) / (b.t - a.t), 0, 1) : 1;
    G.ball.x = a.x + (b.x - a.x) * k; G.ball.y = a.y + (b.y - a.y) * k; G.ball.z = a.z + (b.z - a.z) * k; G.cur.pts.push([G.ball.x, G.ball.y, G.ball.z]);
    if (G.view === 'green' && !inGreenWindow(G.ball.x, G.ball.z)) setView('full');
    if (F.t < F.res.time) return;
    SOUND.scratch(false); const r = F.res, s = Y.lieAt(r.land[0], r.land[2]); G.flight = null;
    if (s.s === 'oob' || s.s === 'water') { penalty(s); return; }
    if (Math.hypot(r.land[0] - Y.pin[0], r.land[2] - Y.pin[1]) < 0.12) { holed(); return; }
    SOUND.land(s.s); G.gb = new GroundBall(env, r.land, r.vel, r.spinRpm); G.acc = 0; G.state = 'ground';
  }
  function stepGround(dt) {
    G.acc += dt * 1.3;
    while (G.acc >= FIXED) { G.acc -= FIXED; const ev = G.gb.step(FIXED); G.ball.x = G.gb.p[0]; G.ball.y = G.gb.p[1]; G.ball.z = G.gb.p[2];
      if (!ev) continue; if (ev.type === 'holed') { holed(); return; } if (ev.type === 'hazard') { penalty(ev.surf); return; }
      if (ev.type === 'rest') { G.gb = null; G.cur.rest = [G.ball.x, G.ball.z]; G.state = 'rest'; G.t = 0; return; } }
    G.cur.pts.push([G.ball.x, G.ball.y, G.ball.z]);
  }
  function penalty(s) {
    G.strokes++; G.gb = null; G.cur.lost = [G.ball.x, G.ball.z]; const where = (s.h && s.h.label) || 'Out of bounds';
    ui.note(`${where === 'Out of bounds' ? 'Out of bounds' : where}. We go again from the same spot, one stroke dearer.`); G.state = 'penalty'; G.t = 0;
  }
  function holed() {
    G.flight = null; G.gb = null; G.ball.x = Y.pin[0]; G.ball.z = Y.pin[1]; G.ball.y = Y.hAt(Y.pin[0], Y.pin[1]); G.cur.pts.push([G.ball.x, G.ball.y, G.ball.z]); G.cur.holed = true;
    SOUND.cup(); G.state = 'holed'; G.t = 0; const d = G.strokes - Y.c.par;
    const line = G.strokes === 1 ? 'One. I have nothing to say, and I have carried here a long time.' : d <= -2 ? 'A two at the Road Hole. Say nothing, nobody will believe you.' : d === -1 ? 'Three. You may tell people about that.' : d === 0 ? 'Four. A four here is as good as a three anywhere else.' : d === 1 ? 'Five. No disgrace in a five on this hole.' : d === 2 ? 'Six. The Road Hole has done worse to better players.' : 'It has beaten champions. Come back tomorrow.';
    ui.note(line); ui.status({ strokes: G.strokes, dist: 0, lie: 'In the hole', club: '', onGreen: true, wind: G.wind, lore: LORE[3], done: true });
  }

  // ----- input: pull back and let go, like drawing a line with a pencil -----
  let drag = null;
  const toPlate = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * PW, ((e.clientY - r.top) / r.height) * PH]; };
  canvas.addEventListener('pointerdown', (e) => { if (G.state !== 'aim') return; SOUND.init(); drag = toPlate(e); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag || G.state !== 'aim') return; const p = toPlate(e), dx = p[0] - drag[0], dy = (p[1] - drag[1]) / KY, len = Math.hypot(dx, dy);
    if (len > 6) { G.heading = Math.atan2(-dx, dy); G.power = clamp((len - 6) / 230, 0, 1); G.preview = idealPreview(); liveNote(); } else { G.power = 0; G.preview = null; } });
  const release = () => { if (!drag) return; drag = null; if (G.state === 'aim' && G.power > 0.03) swing(); else { G.power = 0; G.preview = null; if (G.state === 'aim') ui.note(advice()); } };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  const onKey = (e) => { if (G.dead || G.state !== 'aim' || e.target.tagName === 'INPUT') return; const st = ((e.shiftKey ? 3 : 0.6) * Math.PI) / 180; let used = true;
    if (e.key === 'ArrowLeft') G.heading -= st; else if (e.key === 'ArrowRight') G.heading += st; else if (e.key === 'ArrowUp') G.power = clamp(G.power + 0.02, 0, 1); else if (e.key === 'ArrowDown') G.power = clamp(G.power - 0.02, 0, 1);
    else if (e.key === ' ' || e.key === 'Enter') { SOUND.init(); swing(); e.preventDefault(); return; } else used = false;
    if (used) { e.preventDefault(); G.preview = G.power > 0 ? idealPreview() : null; if (G.power > 0) liveNote(); } };
  window.addEventListener('keydown', onKey);
  function liveNote() { const pv = G.preview; if (!pv) return; ui.live(pv.putt ? `Putter · ${Math.max(1, Math.round(pv.len * 3))} feet` : `${G.plan.club.name} · ${Math.round(pv.carry)} yards`); }

  // ----- drawing -----
  function drawOverlay(v, k, alpha) {
    const P = (x, z, h) => { const q = project(v, x, z, h); return [q[0] * k, q[1] * k]; };
    ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.rect(MAP.x0 * k, (MAP.y0 - 130) * k, (MAP.x1 - MAP.x0) * k, (MAP.y1 - MAP.y0 + 130) * k); ctx.clip(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ballR = (v.key === 'full' ? 3 : 4) * k;
    for (const sh of G.shots) {
      // where it travelled along the ground, in pencil
      ctx.strokeStyle = C.graphite; ctx.globalAlpha = alpha * 0.45; ctx.lineWidth = 0.7 * k; ctx.setLineDash([2 * k, 3 * k]); ctx.beginPath(); sh.pts.forEach((p, i) => { const q = P(p[0], p[2], 0); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.setLineDash([]);
      // the flight itself, in ink
      ctx.strokeStyle = C.ink; ctx.globalAlpha = alpha * 0.92; ctx.lineWidth = 1.15 * k; ctx.beginPath(); sh.pts.forEach((p, i) => { const q = P(p[0], p[2], Math.max(0, p[1] - Y.hAt(p[0], p[2]))); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke();
      const mark = sh.rest || sh.lost; if (mark) { const q = P(mark[0], mark[1], 0); ctx.globalAlpha = alpha * 0.9; ctx.lineWidth = 0.8 * k;
        if (sh.lost) { ctx.beginPath(); ctx.moveTo(q[0] - 3 * k, q[1] - 3 * k); ctx.lineTo(q[0] + 3 * k, q[1] + 3 * k); ctx.moveTo(q[0] + 3 * k, q[1] - 3 * k); ctx.lineTo(q[0] - 3 * k, q[1] + 3 * k); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(q[0], q[1], 3.4 * k, 0, TAU); ctx.stroke(); }
        ctx.fillStyle = C.ink; ctx.font = `italic 400 ${12 * k}px ${FONTS.text}`; ctx.textAlign = 'left'; ctx.fillText(String(sh.n), q[0] + 6 * k, q[1] - 5 * k); }
    }
    // the line you are about to draw
    if (G.preview && G.state === 'aim') { const pv = G.preview; ctx.strokeStyle = '#3a3d4a'; ctx.globalAlpha = alpha; ctx.lineWidth = 1.5 * k;
      if (!pv.putt) { ctx.setLineDash([5 * k, 4 * k]); ctx.beginPath(); pv.pts.forEach((p, i) => { const q = P(p[0], p[2], Math.max(0, p[1] - Y.hAt(p[0], p[2]))); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.setLineDash([]); }
      const a = P(G.ball.x, G.ball.z, 0), b = P(pv.land[0], pv.land[1], 0); ctx.globalAlpha = alpha * 0.7; ctx.lineWidth = 1 * k; ctx.setLineDash([1.5 * k, 3.5 * k]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1.4 * k;
      const rr = (pv.putt ? 0.5 : Math.max(2.5, pv.carry * (G.plan.disp || 2) * 0.014)) * v.s * k; ctx.globalAlpha = alpha * 0.85; ctx.beginPath(); ctx.ellipse(b[0], b[1], Math.max(3 * k, rr), Math.max(3 * k, rr) * KY, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b[0] - 4 * k, b[1]); ctx.lineTo(b[0] + 4 * k, b[1]); ctx.moveTo(b[0], b[1] - 4 * k); ctx.lineTo(b[0], b[1] + 4 * k); ctx.stroke(); }
    // the ball: a dot of ink, lifted off its shadow when it flies
    if (G.state !== 'holed' && G.state !== 'printing') { const hgt = Math.max(0, G.ball.y - Y.hAt(G.ball.x, G.ball.z)), g = P(G.ball.x, G.ball.z, 0), q = P(G.ball.x, G.ball.z, hgt);
      if (hgt > 0.3) { ctx.fillStyle = C.graphite; ctx.globalAlpha = alpha * 0.4; ctx.beginPath(); ctx.ellipse(g[0], g[1], ballR, ballR * 0.6, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = alpha; ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(q[0], q[1], ballR + 1.2 * k, 0, TAU); ctx.fill(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(q[0], q[1], ballR, 0, TAU); ctx.fill(); }
    ctx.restore();
    // weather vane in the corner of the map
    { const cx0 = (MAP.x1 - 46) * k, cy0 = (MAP.y0 + (v.key === 'full' ? 150 : 52)) * k, a = Math.atan2(windV[1] * KY, windV[0]); ctx.save(); ctx.globalAlpha = alpha * 0.9; ctx.translate(cx0, cy0);
      ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = 0.7 * k; ctx.beginPath(); ctx.arc(0, 0, 17 * k, 0, TAU); ctx.stroke(); ctx.font = `italic 400 ${10.5 * k}px ${FONTS.text}`; ctx.textAlign = 'center'; ctx.fillText(`wind ${G.wind.mph}`, 0, 31 * k);
      ctx.rotate(a + Math.sin(G.t * 1.7) * 0.05); ctx.beginPath(); ctx.moveTo(13 * k, 0); ctx.lineTo(-9 * k, 4.5 * k); ctx.lineTo(-5 * k, 0); ctx.lineTo(-9 * k, -4.5 * k); ctx.closePath(); ctx.fill(); ctx.restore(); }
  }
  function draw() {
    const k = canvas.width / PW; ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (G.state === 'printing') { const a = clamp(G.t / 1.4, 0, 1), b = clamp((G.t - 1.1) / 1.6, 0, 1); plates.full.compose(canvas, b, a); return; }
    const f = G.fade; if (f < 1) { ctx.globalAlpha = 1; ctx.drawImage(comp[G.from], 0, 0, canvas.width, canvas.height); drawOverlay(VIEWS[G.from], k, 1 - f); ctx.globalAlpha = f; ctx.drawImage(comp[G.view], 0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; drawOverlay(VIEWS[G.view], k, f); }
    else { ctx.globalAlpha = 1; ctx.drawImage(comp[G.view], 0, 0, canvas.width, canvas.height); drawOverlay(VIEWS[G.view], k, 1); }
  }
  function loop(now) {
    if (G.dead) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (now - G.last) / 1000); G.last = now; G.t += dt; G.fade = Math.min(1, G.fade + dt / 0.7);
    if (G.state === 'printing' && G.t > 3) { G.state = 'aim'; prep(); }
    else if (G.state === 'flight') stepFlight(dt); else if (G.state === 'ground') stepGround(dt);
    else if (G.state === 'rest' && G.t > 0.7) { if (G.strokes >= Y.c.par + 6) { G.cur.pts.push([Y.pin[0], 0, Y.pin[1]]); holed(); } else { G.state = 'aim'; prep(); } }
    else if (G.state === 'penalty' && G.t > 2.4) { G.ball.x = G.prev.x; G.ball.z = G.prev.z; G.ball.y = Y.hAt(G.ball.x, G.ball.z); G.state = 'aim'; prep(); }
    else if (G.state === 'holed' && G.t > 3.4 && !G.reported) { G.reported = true; onHoled({ strokes: G.strokes, shots: G.shots }); }
    draw();
  }
  requestAnimationFrame(loop);
  return {
    /** The finished print: the full plate with every shot of the round drawn on it, signed and dated. */
    print(target, name, date) {
      plates.full.compose(target); const t = target.getContext('2d'), k = target.width / PW; t.save(); t.lineCap = 'round'; t.lineJoin = 'round';
      for (const sh of G.shots) {
        t.strokeStyle = C.ink; t.globalAlpha = 0.9; t.lineWidth = 1.15 * k; t.beginPath();
        sh.pts.forEach((p, i) => { const q = project(VIEWS.full, p[0], p[2], Math.max(0, p[1] - Y.hAt(p[0], p[2]))); i ? t.lineTo(q[0] * k, q[1] * k) : t.moveTo(q[0] * k, q[1] * k); }); t.stroke();
        const m = sh.rest || sh.lost; if (!m) continue; const q = project(VIEWS.full, m[0], m[1]); t.lineWidth = 0.8 * k; t.beginPath(); t.arc(q[0] * k, q[1] * k, 3.2 * k, 0, TAU); t.stroke();
        t.fillStyle = C.ink; t.font = `italic 400 ${12 * k}px ${FONTS.text}`; t.textAlign = 'left'; t.fillText(String(sh.n), (q[0] + 6) * k, (q[1] - 5) * k);
      }
      t.globalAlpha = 0.92; t.fillStyle = C.ink; t.textAlign = 'center'; t.font = `400 ${34 * k}px ${FONTS.sign}`; t.fillText(name, (PW / 2) * k, 1228 * k);
      t.globalAlpha = 0.75; t.font = `italic 400 ${11.5 * k}px ${FONTS.text}`; t.fillText(`${NUM[G.strokes] || G.strokes} strokes · ${date}`, (PW / 2) * k, 1246 * k); t.restore();
    },
    stop() { G.dead = true; window.removeEventListener('keydown', onKey); window.removeEventListener('resize', resize); SOUND.scratch(false); },
    get strokes() { return G.strokes; },
  };
}
