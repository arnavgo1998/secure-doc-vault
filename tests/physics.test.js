import { describe, it, expect } from 'vitest';
import { CLUBS } from '../src/physics/clubs.js';
import { simulateFlight, speedForCarry, spinFor, MPH_TO_YDS } from '../src/physics/flight.js';
import { GroundBall, puttSpeed } from '../src/physics/ground.js';

const flat = (s = 'fairway', decel = 0.6) => ({ surf: () => ({ s }), hAt: () => 0, grad: () => [0, 0], pin: [999, 999], greenDecel: decel });
const fly = (club, extra = {}) => { const sp = speedForCarry(club, club.carry); return simulateFlight({ pos: [0, 0, 0], speed: sp, launch: club.launch, dir: 0, spin: spinFor(club, sp), ...extra }); };
const carry = (r) => Math.hypot(r.land[0], r.land[2]);
function settle(ball, maxT = 40) { for (let t = 0; t < maxT; t += 1 / 240) { const e = ball.step(1 / 240); if (e) return e; } return null; }

describe('ball flight', () => {
  it('every club carries its stock distance in still air', () => {
    for (const c of CLUBS) expect(Math.abs(carry(fly(c)) - c.carry)).toBeLessThan(1.5);
  });
  it('drives peak and land like real ones', () => {
    const r = fly(CLUBS[0]); const descent = (Math.atan2(-r.vel[1], Math.hypot(r.vel[0], r.vel[2])) * 180) / Math.PI;
    expect(r.apex).toBeGreaterThan(18); expect(r.apex).toBeLessThan(40);
    expect(descent).toBeGreaterThan(25); expect(descent).toBeLessThan(50);
    expect(r.time).toBeGreaterThan(4.5); expect(r.time).toBeLessThan(7.5);
  });
  it('wedges come down steeper than drivers', () => {
    const d = fly(CLUBS[0]), w = fly(CLUBS[CLUBS.length - 2]);
    const ang = (r) => Math.atan2(-r.vel[1], Math.hypot(r.vel[0], r.vel[2]));
    expect(ang(w)).toBeGreaterThan(ang(d) + 0.15);
  });
  it('a headwind costs distance and a tailwind adds it', () => {
    const still = carry(fly(CLUBS[0])), w = 15 * MPH_TO_YDS;
    expect(carry(fly(CLUBS[0], { wind: [0, w] }))).toBeLessThan(still - 8);   // wind towards the tee
    expect(carry(fly(CLUBS[0], { wind: [0, -w] }))).toBeGreaterThan(still + 6);
  });
  it('a left-to-right wind and a tilted spin axis both move the ball right', () => {
    expect(fly(CLUBS[6], { wind: [10 * MPH_TO_YDS, 0] }).land[0]).toBeGreaterThan(3);
    expect(fly(CLUBS[6], { tilt: 0.15 }).land[0]).toBeGreaterThan(3);
    expect(fly(CLUBS[6], { tilt: -0.15 }).land[0]).toBeLessThan(-3);
  });
  it('clips a tree that is in the way', () => {
    const r = fly(CLUBS[6], { blocked: (x, y, z) => (z < -60 && z > -64 && y < 30 ? { tree: 1 } : null) });
    expect(r.hit).toBeTruthy(); expect(carry(r)).toBeLessThan(70);
  });
});

describe('on the ground', () => {
  it('a driver runs out on firm fairway', () => {
    const r = fly(CLUBS[0]); const b = new GroundBall(flat('fairway'), r.land, r.vel, r.spinRpm);
    expect(settle(b).type).toBe('rest'); const run = Math.hypot(b.p[0], b.p[2]) - carry(r);
    expect(run).toBeGreaterThan(8); expect(run).toBeLessThan(45);
  });
  it('a wedge checks up on the green', () => {
    const c = CLUBS[CLUBS.length - 3], r = fly(c); const b = new GroundBall(flat('green'), r.land, r.vel, r.spinRpm);
    settle(b); expect(Math.hypot(b.p[0], b.p[2]) - carry(r)).toBeLessThan(6);
  });
  it('a mid-iron stops on the green within a few yards', () => {
    const r = fly(CLUBS[6]); const b = new GroundBall(flat('green'), r.land, r.vel, r.spinRpm);
    settle(b); const run = Math.hypot(b.p[0], b.p[2]) - carry(r); expect(run).toBeGreaterThan(0); expect(run).toBeLessThan(10);
  });
  it('a putt struck for 5 yards on a flat green rolls 5 yards', () => {
    const env = flat('green', 0.6), sp = puttSpeed(5, 0.6); const b = new GroundBall(env, [0, 0, 0], [0, 0, -sp], 0, { rolling: true });
    expect(settle(b).type).toBe('rest'); expect(Math.abs(-b.p[2] - 5)).toBeLessThan(0.15);
  });
  it('a putt breaks down a slope', () => {
    const env = { ...flat('green', 0.6), grad: () => [0.02, 0] }; // ground falls to the left (-x)
    const b = new GroundBall(env, [0, 0, 0], [0, 0, -puttSpeed(8, 0.6)], 0, { rolling: true }); settle(b);
    expect(b.p[0]).toBeLessThan(-0.4);
  });
  it('drops into the cup at good pace and lips out when far too firm', () => {
    const env = { ...flat('green', 0.6), pin: [0, -3] };
    expect(settle(new GroundBall(env, [0, 0, 0], [0, 0, -puttSpeed(3.4, 0.6)], 0, { rolling: true })).type).toBe('holed');
    expect(settle(new GroundBall(env, [0, 0, 0], [0, 0, -puttSpeed(30, 0.6)], 0, { rolling: true })).type).toBe('rest');
  });
  it('reports a hazard when the ball runs into water', () => {
    const env = { ...flat('fairway'), surf: (x, z) => ({ s: z < -10 ? 'water' : 'fairway' }) };
    const e = settle(new GroundBall(env, [0, 0, 0], [0, 0, -12], 0, { rolling: true }));
    expect(e.type).toBe('hazard'); expect(e.lastDry[1]).toBeGreaterThan(-10.5);
  });
});
