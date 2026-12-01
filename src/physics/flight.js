// Ball flight: gravity, aerodynamic drag and Magnus lift from backspin, in yards and seconds.
import { CLUBS, LIES } from './clubs.js';

export const GRAV = 10.72;                       // 9.81 m/s^2 in yd/s^2
const M_TO_YD = 1 / 0.9144;
const K_AERO = (0.5 * 1.225 * 0.001432) / 0.04593 * 0.9144; // 0.5 rho A / m, per yard
const R_BALL = 0.02135 * M_TO_YD;
export const RPM = (2 * Math.PI) / 60;
export const MPH_TO_YDS = 0.48889;

function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

/**
 * Integrates a flight until the ball comes down onto the ground (or `maxT`).
 * opts: pos [x,y,z], speed (yd/s), launch (deg), dir (heading rad, 0 = toward -z), spin (rpm), tilt (rad, + curves right),
 *       wind [wx, wz] (yd/s), groundAt(x,z), blocked(x,y,z) -> obstacle | null.
 */
export function simulateFlight(o) {
  const dt = o.dt || 1 / 240, la = (o.launch * Math.PI) / 180;
  const fx = Math.sin(o.dir), fz = -Math.cos(o.dir);
  let v = [fx * Math.cos(la) * o.speed, Math.sin(la) * o.speed, fz * Math.cos(la) * o.speed];
  let p = o.pos.slice(); let w = o.spin * RPM;
  // backspin axis = forward x up, tilted around the direction of travel for draw/fade
  // Backspin axis = forward x up, so lift = axis x velocity points up. Tilting it curves the ball (+ = to the right).
  const t = o.tilt || 0, b = cross([fx, 0, fz], [0, 1, 0]);
  const axis = [b[0] * Math.cos(t), -Math.sin(t), b[2] * Math.cos(t)];
  const ground0 = o.groundAt ? o.groundAt(p[0], p[2]) : 0;
  const pts = [{ t: 0, x: p[0], y: p[1], z: p[2] }];
  const wind = o.wind || [0, 0];
  let time = 0, apex = p[1], hit = null;
  for (let step = 0; step < (o.maxT || 14) / dt; step++) {
    const hAbove = Math.max(0, p[1] - ground0), wf = Math.min(1.2, 0.55 + 0.45 * (hAbove / 25));
    const vr = [v[0] - wind[0] * wf, v[1], v[2] - wind[1] * wf];
    const s = Math.hypot(vr[0], vr[1], vr[2]) || 1e-6;
    const S = (w * R_BALL) / s;
    const Cd = Math.min(0.42, 0.22 + 0.2 * S), Cl = Math.min(0.33, 1.25 * S);
    const lift = cross(axis, [vr[0] / s, vr[1] / s, vr[2] / s]);
    const a = [
      -K_AERO * Cd * s * vr[0] + K_AERO * Cl * s * s * lift[0],
      -GRAV - K_AERO * Cd * s * vr[1] + K_AERO * Cl * s * s * lift[1],
      -K_AERO * Cd * s * vr[2] + K_AERO * Cl * s * s * lift[2],
    ];
    v = [v[0] + a[0] * dt, v[1] + a[1] * dt, v[2] + a[2] * dt];
    const np = [p[0] + v[0] * dt, p[1] + v[1] * dt, p[2] + v[2] * dt];
    w *= Math.exp(-dt / 22);
    time += dt;
    if (o.blocked && time > 0.05) { const b = o.blocked(np[0], np[1], np[2]); if (b) { hit = b; p = np; pts.push({ t: time, x: p[0], y: p[1], z: p[2] }); break; } }
    const g = o.groundAt ? o.groundAt(np[0], np[2]) : 0;
    if (np[1] <= g && v[1] < 0) {
      const f = (p[1] - g) / Math.max(1e-6, p[1] - np[1]);
      p = [p[0] + (np[0] - p[0]) * f, g, p[2] + (np[2] - p[2]) * f];
      pts.push({ t: time, x: p[0], y: p[1], z: p[2] });
      return { pts, land: p, vel: v, spinRpm: w / RPM, time, apex: apex - ground0, hit: null };
    }
    p = np; if (p[1] > apex) apex = p[1];
    if (step % 4 === 0) pts.push({ t: time, x: p[0], y: p[1], z: p[2] });
  }
  return { pts, land: p, vel: v, spinRpm: w / RPM, time, apex: apex - ground0, hit };
}

/** Carry on flat ground in still air. */
export function flatCarry(speed, launch, spin) {
  const r = simulateFlight({ pos: [0, 0, 0], speed, launch, dir: 0, spin, dt: 1 / 120 });
  return Math.hypot(r.land[0], r.land[2]);
}

const speedCache = new Map();
/** Ball speed that carries `carry` yards for this club (bisection, cached). */
export function speedForCarry(club, carry) {
  const key = club.name + ':' + Math.round(carry * 2);
  if (speedCache.has(key)) return speedCache.get(key);
  let lo = 3, hi = 130;
  for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2; const sp = spinFor(club, mid); if (flatCarry(mid, club.launch, sp) < carry) lo = mid; else hi = mid; }
  const s = (lo + hi) / 2; speedCache.set(key, s); return s;
}
/** Softer swings make less spin. */
export function spinFor(club, speed) { const full = fullSpeed(club); return club.spin * Math.pow(Math.min(1, speed / full), 0.6); }
const fullCache = new Map();
function fullSpeed(club) {
  if (fullCache.has(club.name)) return fullCache.get(club.name);
  let lo = 10, hi = 130; for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2; if (flatCarry(mid, club.launch, club.spin) < club.carry) lo = mid; else hi = mid; }
  const s = (lo + hi) / 2; fullCache.set(club.name, s); return s;
}

/** Builds the launch conditions for a swing. `rand` = null gives the ideal (preview) strike. */
export function launchFor({ club, lieKey: lk, carry, dir, rand = null, power = 1 }) {
  const lie = LIES[lk] || LIES.rough;
  const base = speedForCarry(club, carry);
  let speed = base * lie.speed, spin = spinFor(club, base) * lie.spin, launch = club.launch + lie.launch, tilt = 0, d = dir;
  if (rand) {
    const g = () => { let u = 0, v = 0; while (!u) u = rand(); while (!v) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const k = (0.3 + 0.7 * power * power) * (lie.disp * Math.PI) / 180;
    d += g() * k * 0.6; tilt = g() * k * 2.2; speed *= 1 + g() * 0.012; launch += g() * 0.6;
  }
  return { speed, spin, launch, tilt, dir: d };
}
