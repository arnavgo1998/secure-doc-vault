// Club set and lie behaviour. Carries are a good amateur's stock full swing, in yards.
export const CLUBS = [
  { name: 'Driver', carry: 255, launch: 11, spin: 2700 },
  { name: '3-wood', carry: 230, launch: 12, spin: 3500 },
  { name: 'Hybrid', carry: 210, launch: 13.5, spin: 4200 },
  { name: '4-iron', carry: 195, launch: 14.5, spin: 4700 },
  { name: '5-iron', carry: 182, launch: 15.5, spin: 5300 },
  { name: '6-iron', carry: 170, launch: 17, spin: 6100 },
  { name: '7-iron', carry: 158, launch: 19, spin: 7000 },
  { name: '8-iron', carry: 146, launch: 21, spin: 7800 },
  { name: '9-iron', carry: 134, launch: 23.5, spin: 8500 },
  { name: 'Pitching wedge', carry: 120, launch: 26, spin: 9200 },
  { name: 'Gap wedge', carry: 104, launch: 29, spin: 9700 },
  { name: 'Sand wedge', carry: 88, launch: 33, spin: 10000 },
  { name: 'Lob wedge', carry: 70, launch: 38, spin: 10200 },
];

/** How each lie changes the strike: the longest carry possible, speed, spin, launch and how wild it can be (degrees). */
export const LIES = {
  tee:     { max: 280, speed: 1.0, spin: 1.0, launch: 0, disp: 1.4, label: 'Tee' },
  fairway: { max: 255, speed: 1.0, spin: 1.0, launch: 0, disp: 2.0, label: 'Fairway' },
  rough:   { max: 205, speed: 0.95, spin: 0.55, launch: 1.5, disp: 3.6, label: 'Rough' },
  sand:    { max: 160, speed: 0.9, spin: 0.75, launch: 2, disp: 4.5, label: 'Bunker' },
  deep:    { max: 60, speed: 0.8, spin: 1.0, launch: 10, disp: 6, label: 'Deep bunker' },
  road:    { max: 190, speed: 0.93, spin: 0.7, launch: -1, disp: 4.5, label: 'The road' },
  trees:   { max: 120, speed: 0.75, spin: 0.6, launch: -4, disp: 6.5, label: 'Under the trees' },
};
export const lieKey = (lie) => (lie.s === 'sand' && lie.deep ? 'deep' : LIES[lie.s] ? lie.s : 'rough');

/** The club for a swing whose full-power carry should be about `maxCarry`. */
export function clubFor(maxCarry, lie) {
  if (lie && lie.s === 'sand' && (lie.deep || maxCarry < 95)) return CLUBS.find((c) => c.name === 'Sand wedge');
  for (let i = CLUBS.length - 1; i >= 0; i--) if (CLUBS[i].carry >= maxCarry * 0.97) return CLUBS[i];
  return CLUBS[0];
}
/** Full-power carry for this shot: enough to reach the flag with room to spare, capped by the lie. */
export function maxCarryFor(dist, lie, par) {
  const L = LIES[lieKey(lie)];
  if (lie.s === 'tee' && par > 3) return L.max;
  return Math.min(L.max, Math.max(30, dist * 1.15));
}
