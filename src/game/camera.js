// Camera direction: the clubhouse arrival and flyover, the address view behind the ball, following the flight, and the moment it drops.
import * as THREE from 'three';
import { clamp, lerp, easeInOut } from '../lib/math.js';
import { clubLocal } from '../course/layout.js';

export function introPaths(Y) {
  const gx = Y.green.x, gz = Y.green.z, gy = Y.hAt(gx, gz), L = Y.L, side = (Y.lay.tee || 0) < 0 ? -1 : 1, cl = Y.club, cy = Y.hAt(cl.x, cl.z), T = Y.tee;
  const P = (lx, lz, h) => { const [x, z] = clubLocal(cl, lx, lz); return new THREE.Vector3(x, Math.max(Y.hAt(x, z), cy) + h, z); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  return { A: 13, B: 10,
    pos: new THREE.CatmullRomCurve3([P(-26, -cl.d / 2 - 36, 2.4), P(-8, -cl.d / 2 - 27, 1.9), P(12, -cl.d / 2 - 20, 2.2), V(T[0] - 8 * side, 9, 26), V(gx * 0.5 + 55 * side, Math.max(40, L * 0.09), gz * 0.5), V(gx + 26 * side, gy + 14, gz + 40), V(gx + 6 * side, gy + 5, gz + 16)]),
    look: new THREE.CatmullRomCurve3([P(18, 0, 5.5), P(14, 0, 5), V(T[0], 1.5, -4), V(gx, gy, gz * 0.55), V(gx, gy, gz), V(Y.pin[0], gy + 1, Y.pin[1]), V(Y.pin[0], gy + 0.5, Y.pin[1])]) };
}
/** Where the intro camera is at time t, and which card should show. */
export function introPose(I, t, out) {
  let u; if (t < I.A) u = 0.5 * easeInOut(t / I.A); else u = 0.5 + 0.5 * easeInOut(clamp((t - I.A) / I.B, 0, 1));
  out.pos.copy(I.pos.getPoint(u)); out.look.copy(I.look.getPoint(u)); return t < I.A ? 'arrive' : 'hole';
}
/** Standing behind the ball looking down the line. Lower and closer for chips and putts. */
export function addressPose(Y, ball, heading, mode, dist, out) {
  const putt = mode === 'putt', chip = mode === 'chip';
  const back = putt ? 2.5 : chip ? 4.0 : 5.4, up = putt ? 0.85 : chip ? 1.5 : 2.0, ahead = putt ? Math.max(3, Math.min(dist * 0.7, 10)) : chip ? Math.min(Math.max(dist, 12), 28) : 75;
  const sx = Math.sin(heading), sz = -Math.cos(heading), cx = ball.x - sx * back, cz = ball.z - sz * back;
  out.pos.set(cx, Math.max(Y.hAt(cx, cz) + 0.45, ball.y + up), cz);
  const lx = ball.x + sx * ahead, lz = ball.z + sz * ahead;
  out.look.set(lx, lerp(ball.y, Y.hAt(lx, lz), 0.75) + (putt ? -0.15 : chip ? 0.3 : 1.6), lz);
}
/** Following the ball: behind and above in the air, a little closer once it is running along the ground. */
export function followPose(Y, ball, trail, flying, carry, heading, out) {
  let dx, dz; const n = trail.length;
  if (n > 3) { dx = trail[n - 1][0] - trail[Math.max(0, n - 12)][0]; dz = trail[n - 1][2] - trail[Math.max(0, n - 12)][2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
  else { dx = Math.sin(heading); dz = -Math.cos(heading); }
  const far = flying ? 10 + carry * 0.03 : 7, cx = ball.x - dx * far, cz = ball.z - dz * far;
  out.pos.set(cx, Math.max(Y.hAt(cx, cz) + 1.8, ball.y * 0.55 + Y.hAt(cx, cz) * 0.45 + 3.2), cz); out.look.set(ball.x, ball.y, ball.z);
}
export function holedPose(Y, t, out) { const a = t * 0.3, [px, pz] = Y.pin, py = Y.hAt(px, pz); out.pos.set(px + Math.sin(a) * 6, py + 2.2, pz + Math.cos(a) * 6); out.look.set(px, py + 0.8, pz); }
