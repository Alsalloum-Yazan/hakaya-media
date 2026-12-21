// Hekayeto engine — core helpers (time, easing, keyframes, noise, canvas textures)
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => cl((t - a) / (b - a));
export const ss = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const E = {
  lin: k => k, in: k => k * k * k, out: k => 1 - Math.pow(1 - k, 3),
  io: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  sine: k => .5 - .5 * Math.cos(k * Math.PI),
  back: k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  el: k => k <= 0 ? 0 : k >= 1 ? 1 : Math.pow(2, -9 * k) * Math.sin((k * 8 - .75) * TAU / 3) + 1,
  step: k => k < 1 ? 0 : 1
};
// keys: [[t, value(number|array), ease?], ...]
export function ev(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i], k = E[b[2] || 'io']((t - a[0]) / (b[0] - a[0] || 1e-6));
    if (Array.isArray(a[1])) return a[1].map((v, j) => v + (b[1][j] - v) * k);
    return a[1] + (b[1] - a[1]) * k;
  }
  return keys[keys.length - 1][1];
}
// fade-in/out window
export const win = (t, a, b, f = .25) => ss((t - a) / f) * (1 - ss((t - (b - f)) / f));
export const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// smooth 1D value noise
export function noise1(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; }
// handheld camera shake (Camera-Shakify-like: layered noise, deterministic per time)
export function shake(t, amp = 1, freq = 1, seed = 0) {
  const n = (o, f) => noise1(t * f * freq + o + seed * 17.3) * .6 + noise1(t * f * 2.3 * freq + o * 3.1 + seed) * .3 + noise1(t * f * 5.7 * freq + o * 7.7) * .1;
  return { x: n(0, .9) * .03 * amp, y: n(11, .8) * .025 * amp, r: n(23, .6) * .006 * amp };
}
export function canvasTex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); if (srgb) tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); tx.anisotropy = 8;
  return tx;
}
export function radialTex(stops = [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']], size = 128) {
  return canvasTex(size, size, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
// lip-sync: Rhubarb cues [[start,end,shape],...] → shape at t
export function viseme(cues, t) { if (!cues) return 'X'; for (const c of cues) if (t >= c[0] && t < c[1]) return c[2]; return 'X'; }
