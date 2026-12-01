// Graphics presets, chosen automatically for the device and adjustable by the player.
export const QUALITY = {
  low:    { label: 'Low',    pixelRatio: 1,    shadow: 1024, msaa: 0, bloom: false, grass: 0,    reflect: 0,    vegetation: 0.6 },
  medium: { label: 'Medium', pixelRatio: 1.25, shadow: 2048, msaa: 4, bloom: true,  grass: 0.45, reflect: 256,  vegetation: 0.85 },
  high:   { label: 'High',   pixelRatio: 1.5,  shadow: 2048, msaa: 4, bloom: true,  grass: 1,    reflect: 512,  vegetation: 1 },
  ultra:  { label: 'Ultra',  pixelRatio: 2,    shadow: 4096, msaa: 4, bloom: true,  grass: 1.6,  reflect: 1024, vegetation: 1.2 },
};
export const LEVELS = ['low', 'medium', 'high', 'ultra'];
const KEY = 'grand-tour-quality';

export function savedQuality() { try { return localStorage.getItem(KEY) || 'auto'; } catch { return 'auto'; } }
export function saveQuality(v) { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } }

/** A sensible starting level for this device. */
export function autoLevel() {
  const coarse = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 820;
  const cores = navigator.hardwareConcurrency || 4;
  if (coarse && small) return cores >= 8 ? 'medium' : 'low';
  if (coarse) return 'medium';
  return cores >= 8 ? 'high' : 'medium';
}
export function resolveQuality(choice = savedQuality()) { const k = choice === 'auto' ? autoLevel() : choice; return { key: k, ...QUALITY[k], auto: choice === 'auto' }; }
export function lowerLevel(k) { const i = LEVELS.indexOf(k); return i > 0 ? LEVELS[i - 1] : k; }
