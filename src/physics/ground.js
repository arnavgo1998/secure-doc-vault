// What the ball does once it touches the ground: bounces, skids, rolls, breaks on slopes and drops (or lips out).
import { GRAV } from './flight.js';

/** Rolling resistance (yd/s^2) per surface. Greens come from the course's green speed. */
export const ROLL_DECEL = { tee: 2.4, fairway: 2.4, rough: 8.5, sand: 30, trees: 16, road: 1.7, oob: 2.4, water: 2.4 };
const RESTITUTION = { tee: 0.3, fairway: 0.3, green: 0.2, rough: 0.12, sand: 0.03, trees: 0.05, road: 0.5 };
export const CUP_RADIUS = 0.12;      // capture radius (yd), a little generous for playability
export const CUP_SPEED = 1.75;       // faster than this and the ball lips out

function tangentRetention(s, spinK) {
  if (s === 'green') return Math.min(0.8, Math.max(0.06, 0.66 - 0.055 * spinK));
  if (s === 'fairway' || s === 'tee') return Math.min(0.85, Math.max(0.2, 0.76 - 0.04 * spinK));
  if (s === 'rough') return 0.38;
  if (s === 'road') return 0.72;
  if (s === 'sand') return 0.06;
  return 0.2;
}

/**
 * Steps a ball on the ground with a fixed time step.
 * env: { surf(x,z) -> {s,...}, hAt(x,z), grad(x,z) -> [dh/dx, dh/dz], pin: [x,z], greenDecel }
 */
export class GroundBall {
  constructor(env, pos, vel, spinRpm = 0, { rolling = false } = {}) {
    this.env = env; this.p = pos.slice(); this.v = vel.slice(); this.spinK = spinRpm / 1000;
    this.mode = rolling ? 'roll' : 'impact'; this.t = 0; this.lipped = false; this.bounces = 0; this.lastDry = [pos[0], pos[2]];
    this.firstSurface = null; this.skid = !rolling; // a landing ball skids and grips before it rolls freely
  }
  decel(s) { return s === 'green' ? this.env.greenDecel : ROLL_DECEL[s] ?? 8; }
  normal(x, z) { const g = this.env.grad(x, z); const l = Math.hypot(g[0], 1, g[1]); return [-g[0] / l, 1 / l, -g[1] / l]; }

  /** Advance by dt. Returns null while moving, or an event: {type:'rest'|'holed'|'hazard', surf}. */
  step(dt) {
    const E = this.env; this.t += dt;
    const here = E.surf(this.p[0], this.p[2]);
    if (here.s === 'water' || here.s === 'oob') return { type: 'hazard', surf: here, lastDry: this.lastDry };
    this.lastDry = [this.p[0], this.p[2]];
    if (!this.firstSurface) this.firstSurface = here.s;

    if (this.mode === 'impact') {
      const n = this.normal(this.p[0], this.p[2]); const vn = this.v[0] * n[0] + this.v[1] * n[1] + this.v[2] * n[2];
      const vt = [this.v[0] - vn * n[0], this.v[1] - vn * n[1], this.v[2] - vn * n[2]];
      const e = RESTITUTION[here.s] ?? 0.1, f = tangentRetention(here.s, this.spinK);
      this.v = [vt[0] * f - vn * n[0] * e, vt[1] * f - vn * n[1] * e, vt[2] * f - vn * n[2] * e];
      this.spinK *= 0.45; this.bounces++;
      const up = -vn * e;
      if (up < 1.1) { this.mode = 'roll'; this.v[1] = 0; if (here.s === 'green' && this.bounces === 1) { this.v[0] *= 0.8; this.v[2] *= 0.8; } }
      else this.mode = 'hop';
      if (Math.hypot(this.p[0] - E.pin[0], this.p[2] - E.pin[1]) < CUP_RADIUS * 0.9 && Math.hypot(this.v[0], this.v[2]) < CUP_SPEED * 1.5) return { type: 'holed' };
      return null;
    }
    if (this.mode === 'hop') {
      this.v[1] -= GRAV * dt;
      this.p = [this.p[0] + this.v[0] * dt, this.p[1] + this.v[1] * dt, this.p[2] + this.v[2] * dt];
      const g = E.hAt(this.p[0], this.p[2]);
      if (this.p[1] <= g) { this.p[1] = g; this.mode = 'impact'; }
      return null;
    }
    // rolling
    const s = here.s, gr = E.grad(this.p[0], this.p[2]);
    let dec = this.decel(s);
    if (this.skid) { const spd = Math.hypot(this.v[0], this.v[2]); if (spd < 1.2 || this.t > 1.5) this.skid = false; else if (s === 'green') dec = Math.max(dec, 3.2); }
    const k = s === 'green' ? 1 : 0.55; // longer grass resists gravity on slopes
    const ax = -GRAV * gr[0] * k, az = -GRAV * gr[1] * k;
    let sp = Math.hypot(this.v[0], this.v[2]);
    if (sp > 0) { const nd = Math.max(0, sp - dec * dt); this.v[0] *= nd / sp; this.v[2] *= nd / sp; }
    this.v[0] += ax * dt; this.v[2] += az * dt; sp = Math.hypot(this.v[0], this.v[2]);
    const dp = Math.hypot(this.p[0] - E.pin[0], this.p[2] - E.pin[1]);
    if (dp < CUP_RADIUS) {
      if (sp < CUP_SPEED) return { type: 'holed' };
      if (!this.lipped) { this.lipped = true; const a = (this.v[0] * 7.3 + this.v[2] * 3.1) % 1 > 0.5 ? 0.5 : -0.5; const c = Math.cos(a), sn = Math.sin(a);
        const vx = this.v[0] * c - this.v[2] * sn, vz = this.v[0] * sn + this.v[2] * c; this.v[0] = vx * 0.6; this.v[2] = vz * 0.6; }
    } else if (dp < 0.5 && sp < 0.8) { this.v[0] += (E.pin[0] - this.p[0]) * 0.35 * dt; this.v[2] += (E.pin[1] - this.p[2]) * 0.35 * dt; }
    this.p[0] += this.v[0] * dt; this.p[2] += this.v[2] * dt; this.p[1] = E.hAt(this.p[0], this.p[2]);
    if ((sp < 0.05 && Math.hypot(ax, az) < dec * 0.9) || this.t > 30) { this.v = [0, 0, 0]; return { type: 'rest' }; }
    return null;
  }
  get speed() { return Math.hypot(this.v[0], this.v[1], this.v[2]); }
}

/** Initial speed for a putt that would roll `dist` yards on a flat green. */
export const puttSpeed = (dist, greenDecel) => Math.sqrt(2 * greenDecel * Math.max(0, dist));
