// Turning a swing into a shot: club choice, the ideal (previewed) flight, and the real one with wind and human error.
import { clubFor, maxCarryFor, lieKey, LIES } from './clubs.js';
import { simulateFlight, launchFor, MPH_TO_YDS } from './flight.js';
import { GroundBall, puttSpeed } from './ground.js';
import { surfAt } from '../course/layout.js';

export function groundEnv(Y) { return { surf: (x, z) => surfAt(Y, x, z), hAt: Y.hAt, grad: Y.grad, pin: Y.pin, greenDecel: Y.c.gs }; }
export const windVector = (wind) => [Math.sin(wind.a) * wind.mph * MPH_TO_YDS, -Math.cos(wind.a) * wind.mph * MPH_TO_YDS];

/** What the player has in hand for the next shot. */
export function planShot(Y, ball, lie) {
  const dist = Math.hypot(Y.pin[0] - ball.x, Y.pin[1] - ball.z);
  if (lie.s === 'green') return { putt: true, club: { name: 'Putter' }, puttMax: Math.min(40, Math.max(3, dist * 1.6)), dist };
  const maxCarry = maxCarryFor(dist, lie, Y.c.par);
  return { putt: false, club: clubFor(maxCarry, lie), maxCarry, lieKey: lieKey(lie), dist, disp: (LIES[lieKey(lie)] || LIES.rough).disp };
}

/** The flight the player is asking for: no wind, a perfect strike. Used for the aim preview. */
export function idealFlight(Y, ball, plan, power, dir) {
  const L = launchFor({ club: plan.club, lieKey: plan.lieKey, carry: Math.max(2, power * plan.maxCarry), dir, power });
  return simulateFlight({ pos: [ball.x, ball.y, ball.z], ...L, groundAt: Y.hAt, dt: 1 / 120 });
}

/** Hit it for real. Returns the flight (or a putt's ground ball) for the game to play back. */
export function strike(Y, ball, plan, power, dir, wind, rand = Math.random) {
  if (plan.putt) {
    const sp = puttSpeed(power * plan.puttMax * (1 + (rand() - 0.5) * 0.03), Y.c.gs), d = dir + (rand() - 0.5) * 0.012;
    return { putt: true, ground: new GroundBall(groundEnv(Y), [ball.x, ball.y, ball.z], [Math.sin(d) * sp, 0, -Math.cos(d) * sp], 0, { rolling: true }) };
  }
  const L = launchFor({ club: plan.club, lieKey: plan.lieKey, carry: Math.max(2, power * plan.maxCarry), dir, power, rand });
  const flight = simulateFlight({ pos: [ball.x, ball.y, ball.z], ...L, wind: windVector(wind), groundAt: Y.hAt, blocked: Y.treeAt });
  return { putt: false, flight, launch: L };
}
/** Once the flight lands (or clips a tree), the ball continues on the ground. */
export function afterFlight(Y, flight) {
  const v = flight.hit ? [flight.vel[0] * 0.05, Math.min(0, flight.vel[1] * 0.1), flight.vel[2] * 0.05] : flight.vel;
  const p = flight.hit ? [flight.land[0], Y.hAt(flight.land[0], flight.land[2]), flight.land[2]] : flight.land;
  return new GroundBall(groundEnv(Y), p, v, flight.hit ? 0 : flight.spinRpm);
}
