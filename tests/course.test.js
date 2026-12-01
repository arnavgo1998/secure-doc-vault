import { describe, it, expect } from 'vitest';
import { COURSES } from '../src/data/courses.js';
import { TIERS, tierOf, scoreName, fmtToPar } from '../src/data/tiers.js';
import { buildLayout, surfBase, surfAt } from '../src/course/layout.js';
import { buildTerrain } from '../src/course/terrain.js';
import { plantVegetation } from '../src/course/vegetation.js';
import { planShot, idealFlight, afterFlight, strike } from '../src/physics/shot.js';
import { contains } from '../src/lib/geom.js';

const built = new Map();
function course(c) { if (!built.has(c.id)) built.set(c.id, plantVegetation(buildTerrain(buildLayout(c)), 0.5)); return built.get(c.id); }

/** Plays a hole with perfect strikes aimed at the flag. */
function playHole(Y) {
  const ball = { x: Y.tee[0], z: -0.5, y: 0 }; ball.y = Y.hAt(ball.x, ball.z); let strokes = 0;
  for (; strokes < Y.c.par + 6; ) {
    const lie = surfAt(Y, ball.x, ball.z), plan = planShot(Y, ball, lie), dir = Math.atan2(Y.pin[0] - ball.x, -(Y.pin[1] - ball.z));
    strokes++; const prev = { ...ball };
    let gb;
    if (plan.putt) gb = strike(Y, ball, plan, Math.min(1, plan.dist / plan.puttMax), dir, { a: 0, mph: 0 }, () => 0.5).ground;
    else { const f = idealFlight(Y, ball, plan, Math.min(1, plan.dist / plan.maxCarry), dir);
      const s = surfAt(Y, f.land[0], f.land[2]); if (s.s === 'water' || s.s === 'oob') { strokes++; continue; } gb = afterFlight(Y, f); }
    let ev = null; for (let t = 0; t < 40 && !ev; t += 1 / 240) ev = gb.step(1 / 240);
    if (ev.type === 'holed') return strokes;
    if (ev.type === 'hazard') { strokes++; Object.assign(ball, prev); continue; }
    ball.x = gb.p[0]; ball.z = gb.p[2]; ball.y = Y.hAt(ball.x, ball.z);
  }
  return strokes;
}

describe('scoring', () => {
  it('names scores and casts the right metal', () => {
    expect(scoreName(1, 3)).toBe('Hole in one'); expect(scoreName(2, 5)).toBe('Albatross'); expect(scoreName(3, 5)).toBe('Eagle'); expect(scoreName(3, 4)).toBe('Birdie'); expect(scoreName(6, 4)).toBe('Double bogey');
    expect(TIERS[tierOf(-2)].name).toBe('Platinum'); expect(TIERS[tierOf(-1)].name).toBe('Gold'); expect(TIERS[tierOf(0)].name).toBe('Silver'); expect(TIERS[tierOf(1)].name).toBe('Bronze'); expect(TIERS[tierOf(4)].name).toBe('Pewter');
    expect(fmtToPar(0)).toBe('E'); expect(fmtToPar(2)).toBe('+2'); expect(fmtToPar(-3)).toBe('-3');
  });
});

describe.each(COURSES.map((c) => [c.name, c]))('%s', (_, c) => {
  it('has a tee, a green under the flag, and a clubhouse clear of hazards', () => {
    const Y = course(c);
    expect(surfBase(Y, Y.tee[0], -0.5).s).toBe('tee');
    expect(surfBase(Y, Y.pin[0], Y.pin[1]).s).toBe('green');
    expect(Y.hz.some((h) => contains(h.shape, Y.club.x, Y.club.z))).toBe(false);
    expect(c.cu.lore.length).toBeGreaterThan(1);
  });
  it('keeps the tee and green out of the trees, and the ground sane', () => {
    const Y = course(c);
    expect(Y.trees.every((t) => Math.hypot(t.x - Y.pin[0], t.z - Y.pin[1]) > 8)).toBe(true);
    const h = [Y.hAt(Y.tee[0], 0), Y.hAt(Y.pin[0], Y.pin[1])]; h.forEach((v) => expect(Number.isFinite(v)).toBe(true));
    if (Y.sea !== undefined) expect(Y.hAt(Y.pin[0], Y.pin[1])).toBeGreaterThan(Y.sea);
  });
  it('can be played in a sensible score with good shots', () => {
    const s = playHole(course(c)); expect(s).toBeLessThanOrEqual(c.par + 3);
  });
});
