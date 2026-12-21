// Hekayeto engine — 2D cutout character rig (joints + IK + face library), drawn to a canvas
// and shown in the 3D world on a lit, shadow-casting card (see Actor).
import * as THREE from 'three';
import { TAU, cl, lerp, hash, viseme } from './core.js';

const dirv = (a, L) => [Math.sin(a) * L, Math.cos(a) * L];
function ik(ax, ay, bx, by, l1, l2, sign) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .01, D = Math.min(d, l1 + l2 - .5);
  const a = Math.acos(cl((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), ang = Math.atan2(dy, dx) + sign * a;
  return { k: [ax + Math.cos(ang) * l1, ay + Math.sin(ang) * l1], f: [ax + dx / d * D, ay + dy / d * D] };
}
const mix = (a, b, k) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp(pa >> 16, pb >> 16, k)), g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, k)), bl = Math.round(lerp(pa & 255, pb & 255, k));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
};

// proportions by age (0 child → 1 adult)
function prop(age) {
  return { leg: lerp(54, 84, age), torso: lerp(92, 132, age), neck: lerp(58, 70, age), head: lerp(66, 60, age), sh: lerp(34, 46, age), arm: lerp(46, 66, age), hipW: lerp(15, 20, age), limbW: lerp(24, 27, age), bodyW: lerp(40, 50, age) };
}

// default pose
export function basePose() {
  return {
    x: 0, lift: 0, lean: 0, hipDrop: 0, headTilt: 0, turn: 0, sx: 1, sy: 1,
    aLs: -.18, aLe: -.05, aRs: .18, aRe: .05, handL: 'mitt', handR: 'mitt',
    fLx: -18, fLy: 0, fRx: 18, fRy: 0,
    eye: 1, px: 0, py: 0, blink: 0, brow: 0, browAng: 0, mouth: 'rest', mouthOpen: 0,
    faceless: 0, glow: 0, eyeGlow: 0, tremble: 0, t: 0, scarfWind: 0
  };
}
// procedural walk/run cycle — returns partial pose, blend with amount
export function walkCycle(phase, run = 0) {
  const s = Math.sin(phase), c = Math.cos(phase), A = lerp(30, 62, run), Ly = lerp(22, 50, run);
  return {
    fLx: s * A, fLy: Math.max(0, c) * Ly, fRx: -s * A, fRy: Math.max(0, -c) * Ly,
    lift: Math.abs(Math.cos(phase)) * lerp(3, 12, run), hipDrop: Math.abs(Math.sin(phase)) * lerp(4, 10, run) - 4,
    aLs: -s * lerp(.45, 1.0, run), aLe: -s * lerp(.45, 1.0, run) + lerp(.25, 1.5, run), aRs: s * lerp(.45, 1.0, run), aRe: s * lerp(.45, 1.0, run) + lerp(.25, 1.5, run),
    lean: lerp(.03, .2, run)
  };
}
export function blendPose(P, Q, w) { if (w <= 0) return P; for (const k in Q) if (typeof Q[k] === 'number') P[k] = lerp(P[k], Q[k], w); return P; }

// ----- character designs (library) -----
export const DESIGNS = {
  hero: { age: 1, pal: { skin: '#e8c4a0', skinD: '#c9976e', hair: '#1c1822', coat: '#4a4f5e', coatD: '#353948', pants: '#25283a', shoe: '#5b3a28', scarf: '#2fd3c8', scarfD: '#1a9c95', ink: '#241726', iris: '#2a2030' }, hair: 'hero', outfit: 'coat', blankMark: true },
  observer: { age: 1, tall: 1.12, pal: { skin: '#d9b896', skinD: '#b08866', hair: '#d8d6e0', coat: '#1d1a2b', coatD: '#120f1d', pants: '#120f1d', shoe: '#0b0a12', scarf: '#c9a64a', scarfD: '#8d7330', ink: '#0b0910', iris: '#7fe9ff' }, hair: 'swept', outfit: 'robe', lens: true, beard: true },
  hafiz: { age: 1, pal: { skin: '#c99268', skinD: '#a36f48', hair: '#3a2a20', coat: '#2e5a7a', coatD: '#22445c', pants: '#2a2a35', shoe: '#2a1d16', scarf: '#4fc3ff', scarfD: '#2e7fae', ink: '#17121a', iris: '#2a1a12' }, hair: 'short', outfit: 'tunic', mark: 0, beard: true },
  sari: { age: 1, pal: { skin: '#e2b48c', skinD: '#bd8b62', hair: '#5a2e1e', coat: '#7a3b4f', coatD: '#5c2a3b', pants: '#3a2030', shoe: '#2a1a16', scarf: '#ffc23a', scarfD: '#c18b1a', ink: '#1a1016', iris: '#3a2018' }, hair: 'long', outfit: 'dress', mark: 1 },
  nasikh: { age: 1, pal: { skin: '#d7a982', skinD: '#b0815c', hair: '#2b2130', coat: '#4b3a6e', coatD: '#372a52', pants: '#252036', shoe: '#1d1620', scarf: '#c77dff', scarfD: '#8a4fbf', ink: '#14101c', iris: '#251a2a' }, hair: 'curly', outfit: 'tunic', mark: 2 },
  bully: { age: .25, pal: { skin: '#dcae86', skinD: '#b98a63', hair: '#3b2416', coat: '#8a2f2f', coatD: '#672222', pants: '#2b2b3a', shoe: '#221a14', scarf: '#ff6a3d', scarfD: '#b8441f', ink: '#16101a', iris: '#2a1a12' }, hair: 'short', outfit: 'uniform', mark: 4 },
  kidA: { age: .2, pal: { skin: '#e9c09a', skinD: '#c49570', hair: '#6b3a1e', coat: '#2c6e5a', coatD: '#1f5244', pants: '#2b2b3a', shoe: '#221a14', scarf: '#5dff9a', scarfD: '#2fb866', ink: '#16101a', iris: '#2a1a12' }, hair: 'bun', outfit: 'uniform', mark: 3 },
  kidB: { age: .22, pal: { skin: '#b9835d', skinD: '#956240', hair: '#191317', coat: '#2e4a7a', coatD: '#22385c', pants: '#2b2b3a', shoe: '#221a14', scarf: '#4fc3ff', scarfD: '#2e7fae', ink: '#16101a', iris: '#2a1a12' }, hair: 'curly', outfit: 'uniform', mark: 0 },
  kidC: { age: .18, pal: { skin: '#efcfae', skinD: '#c9a07a', hair: '#a0522d', coat: '#6a3b7a', coatD: '#4e2b5c', pants: '#2b2b3a', shoe: '#221a14', scarf: '#c77dff', scarfD: '#8a4fbf', ink: '#16101a', iris: '#2a1a12' }, hair: 'long', outfit: 'uniform', mark: 2 },
  citizen: { age: 1, pal: { skin: '#cfa07a', skinD: '#a97c58', hair: '#2a2024', coat: '#3d4a3a', coatD: '#2d382b', pants: '#262630', shoe: '#1d1814', scarf: '#ffc23a', scarfD: '#c18b1a', ink: '#15121a', iris: '#2a1a12' }, hair: 'short', outfit: 'tunic', mark: 1 }
};
export const CLASS_COLORS = ['#4fc3ff', '#ffc23a', '#c77dff', '#5dff9a', '#ff6a3d'];

// ----- drawing -----
function pen(g, ink, lw) {
  return {
    shape(path, fill, o = {}) {
      g.beginPath(); path(g); g.fillStyle = fill; g.fill();
      if (!o.flat) { // inner shade (light from upper-left)
        g.save(); g.beginPath(); path(g); g.clip(); g.beginPath(); g.rect(-3000, -3000, 6000, 6000);
        g.save(); g.translate(-(o.sh || 9), -(o.sh || 11)); path(g); g.restore(); g.fillStyle = 'rgba(30,10,40,.24)'; g.fill('evenodd'); g.restore();
      }
      if (!o.noline) { g.beginPath(); path(g); g.strokeStyle = ink; g.lineWidth = o.lw || lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
    },
    limb(a, k, b, w, col, dark) {
      const cx = 2 * k[0] - (a[0] + b[0]) / 2, cy = 2 * k[1] - (a[1] + b[1]) / 2;
      const p = () => { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(cx, cy, b[0], b[1]); };
      g.lineCap = 'round'; p(); g.strokeStyle = ink; g.lineWidth = w + lw * 2; g.stroke(); p(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
      g.save(); g.translate(w * .18, w * .14); p(); g.strokeStyle = dark || 'rgba(30,10,40,.25)'; g.lineWidth = w * .45; g.stroke(); g.restore();
    },
    stroke(path, w, col) { g.beginPath(); path(g); g.strokeStyle = col || ink; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
    dot(x, y, r, col) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); }
  };
}

function skeleton(D, P) {
  const pr = prop(P.age ?? D.age), T = D.tall || 1, legL = pr.leg * T, hipH = legL * 2 - 6 - P.hipDrop;
  const hip = [0, -hipH], tl = pr.torso * T;
  const neck = [hip[0] + Math.sin(P.lean) * tl, hip[1] - Math.cos(P.lean) * tl];
  const ha = P.lean + P.headTilt, head = [neck[0] + Math.sin(ha) * pr.neck, neck[1] - Math.cos(ha) * pr.neck];
  const hw = pr.hipW, sw = pr.sh * (1 - .35 * Math.abs(P.turn));
  const leg = (o, fx, fy, sg) => { const r = ik(o, hip[1], fx, -fy, legL, legL, sg); return [[o, hip[1]], r.k, r.f]; };
  const arm = (o, s, e) => { const L = pr.arm * T, sh = [neck[0] + o, neck[1] + 20], el = [sh[0] + dirv(s, L)[0], sh[1] + dirv(s, L)[1]]; return [sh, el, [el[0] + dirv(e, L * .95)[0], el[1] + dirv(e, L * .95)[1]]]; };
  return { pr, hip, neck, head, ha, legL: leg(-hw, P.fLx, P.fLy, 1), legR: leg(hw, P.fRx, P.fRy, 1), armL: arm(-sw, P.aLs, P.aLe), armR: arm(sw, P.aRs, P.aRe) };
}

const MOUTHS = { A: 'line', B: 'b', C: 'c', D: 'd', E: 'e', F: 'f', G: 'g', H: 'c', X: 'rest' };

export function drawCharacter(g, D, P) {
  const C = D.pal, pn = pen(g, C.ink, 6), sk = skeleton(D, P), pr = sk.pr;
  const trem = P.tremble ? [Math.sin(P.t * 61) * P.tremble * 2.5, Math.cos(P.t * 53) * P.tremble * 1.5] : [0, 0];
  g.save(); g.translate(P.x + trem[0], -P.lift + trem[1]); g.scale(P.sx, P.sy);
  const shoe = (f, far) => { g.save(); g.translate(f[0], f[1]); g.rotate(f[1] < -6 ? .35 : 0); pn.shape(c => c.ellipse(9, -3, 24, 14, 0, 0, TAU), far ? mix(C.shoe, '#000000', .3) : C.shoe, { sh: 4 }); g.restore(); };
  const leg = (L, far) => { pn.limb(L[0], L[1], L[2], pr.limbW + 3, far ? mix(C.pants, '#000000', .25) : C.pants); shoe(L[2], far); };
  const hand = (p, a, kind, far) => {
    const col = far ? C.skinD : C.skin;
    if (kind === 'open') { g.save(); g.translate(p[0], p[1]); g.rotate(-a); pn.shape(c => { c.ellipse(0, 6, 15, 19, 0, 0, TAU); }, col, { sh: 4 }); for (let i = -1; i <= 2; i++) pn.stroke(c => { c.moveTo(i * 7 - 2, 16); c.lineTo(i * 8 - 3, 33); }, 9, C.ink), pn.stroke(c => { c.moveTo(i * 7 - 2, 16); c.lineTo(i * 8 - 3, 32); }, 5, col); g.restore(); return; }
    if (kind === 'point') { g.save(); g.translate(p[0], p[1]); g.rotate(-a); pn.stroke(c => { c.moveTo(0, 4); c.lineTo(0, 36); }, 13, C.ink); pn.stroke(c => { c.moveTo(0, 4); c.lineTo(0, 35); }, 7, col); pn.shape(c => c.arc(0, 0, 15, 0, TAU), col, { sh: 4 }); g.restore(); return; }
    pn.shape(c => c.arc(p[0], p[1], 15, 0, TAU), col, { sh: 4 });
  };
  const sleeveW = D.outfit === 'robe' ? pr.limbW + 10 : pr.limbW;
  const arm = (A, s, e, kind, far) => { pn.limb(A[0], A[1], A[2], sleeveW, far ? C.coatD : C.coat); hand(A[2], s + e, kind, far); };
  arm(sk.armL, P.aLs, P.aLe, P.handL, true);
  if (D.outfit !== 'robe' && D.outfit !== 'dress') { leg(sk.legL, true); leg(sk.legR, false); }
  else { shoe(sk.legL[2], true); shoe(sk.legR[2], false); }
  // torso
  const n = sk.neck, h = sk.hip, bw = pr.bodyW * (1 - .12 * Math.abs(P.turn)), px = Math.cos(P.lean), py = Math.sin(P.lean);
  const long = D.outfit === 'coat' ? 70 : D.outfit === 'robe' || D.outfit === 'dress' ? (h[1] * -1 - 8) : 14;
  const flare = D.outfit === 'robe' ? 40 : D.outfit === 'dress' ? 30 : D.outfit === 'coat' ? 14 : 0;
  const T = c => {
    c.moveTo(n[0] - px * bw * .85, n[1] - py * bw * .85 + 6);
    c.bezierCurveTo(n[0] - px * bw * 1.25, n[1] + 50, h[0] - bw * 1.15, h[1] - 30, h[0] - bw - flare, h[1] + long);
    c.quadraticCurveTo(h[0], h[1] + long + 10, h[0] + bw + flare, h[1] + long);
    c.bezierCurveTo(h[0] + bw * 1.15, h[1] - 30, n[0] + px * bw * 1.25, n[1] + 50, n[0] + px * bw * .85, n[1] + py * bw * .85 + 6); c.closePath();
  };
  pn.shape(T, C.coat, { sh: 12 });
  if (D.outfit === 'coat') { // coat split + buttons
    pn.stroke(c => { c.moveTo(n[0] + 4, n[1] + 30); c.quadraticCurveTo((n[0] + h[0]) / 2 + 6, (n[1] + h[1]) / 2, h[0] + 8, h[1] + long); }, 4, C.coatD);
    for (let i = 0; i < 3; i++) pn.dot(lerp(n[0], h[0], .3 + i * .22) - 6, lerp(n[1], h[1], .3 + i * .22), 4, C.coatD);
    pn.stroke(c => { c.moveTo(h[0] - bw - 6, h[1] - 4); c.lineTo(h[0] + bw + 6, h[1] - 4); }, 7, C.coatD);
  }
  if (D.outfit === 'robe') { // five class emblems on the robe + gold trim
    pn.stroke(c => { c.moveTo(n[0], n[1] + 26); c.lineTo(h[0], h[1] + long); }, 8, C.scarf);
    for (let i = 0; i < 5; i++) { const yy = lerp(n[1] + 50, h[1] + 20, i / 4); pn.dot(n[0] + lerp(-.02, 0, i / 4) * 0 - 24, yy, 7.5, CLASS_COLORS[i]); }
  }
  if (D.outfit === 'uniform') { pn.stroke(c => { c.moveTo(n[0] - 16, n[1] + 24); c.lineTo(n[0], n[1] + 52); c.lineTo(n[0] + 16, n[1] + 24); }, 6, '#efe9dc'); }
  if (D.outfit === 'tunic') pn.stroke(c => { c.moveTo(h[0] - bw - 4, h[1] - 8); c.lineTo(h[0] + bw + 4, h[1] - 8); }, 7, C.coatD);
  // scarf / collar
  if (D.outfit === 'coat') {
    pn.shape(c => c.ellipse(n[0], n[1] + 10, bw * 1.05, 20, P.lean, 0, TAU), C.scarf, { sh: 6 });
    const w = P.scarfWind, tail = c => { c.moveTo(n[0] - bw * .5, n[1] + 14); c.quadraticCurveTo(n[0] - bw * .9 - w * 40, n[1] + 40 - w * 20, n[0] - bw * .7 - w * 80, n[1] + 78 - w * 50 + Math.sin(P.t * 9) * 6 * w); c.lineTo(n[0] - bw * .2 - w * 70, n[1] + 74 - w * 44); c.quadraticCurveTo(n[0] - bw * .4, n[1] + 40, n[0] - bw * .1, n[1] + 16); c.closePath(); };
    pn.shape(tail, C.scarfD, { sh: 5 });
  } else if (D.outfit === 'robe') pn.shape(c => c.ellipse(n[0], n[1] + 10, bw * 1.15, 22, P.lean, 0, TAU), C.coatD, { sh: 6 });
  else pn.shape(c => c.ellipse(n[0], n[1] + 10, bw * .62, 13, P.lean, 0, TAU), mix(C.coat, '#000000', .2), { sh: 4 });
  // ---- head ----
  const R = pr.head;
  g.save(); g.translate(sk.head[0], sk.head[1]); g.rotate(sk.ha);
  const fx = P.turn * R * .34, fa = 1 - cl(P.faceless);
  // back hair
  if (D.hair === 'long') pn.shape(c => { c.moveTo(-R * 1.05, -R * .2); c.quadraticCurveTo(-R * 1.25, R * 1.2, -R * .7, R * 1.65); c.lineTo(R * .7, R * 1.65); c.quadraticCurveTo(R * 1.25, R * 1.2, R * 1.05, -R * .2); c.closePath(); }, C.hair, { sh: 8 });
  if (D.hair === 'bun') pn.shape(c => c.arc(-R * .1, -R * 1.1, R * .42, 0, TAU), C.hair, { sh: 6 });
  // ears
  if (Math.abs(P.turn) < .6) { pn.shape(c => c.ellipse(-R * 1.0 + fx * .2, R * .12, R * .17, R * .24, 0, 0, TAU), C.skinD, { sh: 3 }); pn.shape(c => c.ellipse(R * 1.0 + fx * .2, R * .12, R * .17, R * .24, 0, 0, TAU), C.skinD, { sh: 3 }); }
  // face shape (slightly long jaw for adults)
  const jaw = lerp(1.0, 1.12, P.age ?? D.age);
  pn.shape(c => { c.moveTo(0, -R); c.bezierCurveTo(R * 1.1, -R, R * 1.06, R * .5 * jaw, R * .52, R * .88 * jaw); c.quadraticCurveTo(0, R * 1.12 * jaw, -R * .52, R * .88 * jaw); c.bezierCurveTo(-R * 1.06, R * .5 * jaw, -R * 1.1, -R, 0, -R); c.closePath(); }, C.skin, { sh: 14 });
  if (D.beard) pn.shape(c => { c.moveTo(-R * .78, R * .35); c.quadraticCurveTo(-R * .6, R * 1.25 * jaw, 0, R * 1.3 * jaw); c.quadraticCurveTo(R * .6, R * 1.25 * jaw, R * .78, R * .35); c.quadraticCurveTo(R * .5, R * .95, 0, R * .98); c.quadraticCurveTo(-R * .5, R * .95, -R * .78, R * .35); c.closePath(); }, C.hair, { sh: 5 });
  // hair front
  const hb = Math.sin(P.t * 3) * 1.5;
  const HAIR = {
    hero: c => { c.moveTo(-R * 1.06, R * .05); c.bezierCurveTo(-R * 1.3, -R * .6, -R * .9, -R * 1.35, -R * .2, -R * 1.22); c.lineTo(-R * .05, -R * 1.7 - hb); c.lineTo(R * .18, -R * 1.2); c.bezierCurveTo(R * .9, -R * 1.35, R * 1.32, -R * .7, R * 1.06, R * .02); c.lineTo(R * .92, -R * .18); c.lineTo(R * .7, -R * .42); c.lineTo(R * .5, -R * .25); c.lineTo(R * .3, -R * .55); c.lineTo(R * .02, -R * .32); c.lineTo(-R * .28, -R * .6); c.lineTo(-R * .5, -R * .3); c.lineTo(-R * .78, -R * .5); c.lineTo(-R * .9, -R * .1); c.closePath(); },
    short: c => { c.moveTo(-R * 1.02, -R * .05); c.bezierCurveTo(-R * 1.15, -R * 1.1, R * 1.15, -R * 1.25, R * 1.02, -R * .05); c.quadraticCurveTo(R * .7, -R * .62, 0, -R * .6); c.quadraticCurveTo(-R * .7, -R * .55, -R * 1.02, -R * .05); c.closePath(); },
    long: c => { c.moveTo(-R * 1.05, R * .3); c.bezierCurveTo(-R * 1.25, -R * 1.2, R * 1.25, -R * 1.25, R * 1.05, R * .3); c.quadraticCurveTo(R * .8, -R * .5, R * .1, -R * .62); c.quadraticCurveTo(-R * .7, -R * .45, -R * 1.05, R * .3); c.closePath(); },
    bun: c => { c.moveTo(-R * 1.02, -R * .05); c.bezierCurveTo(-R * 1.12, -R * 1.15, R * 1.12, -R * 1.2, R * 1.02, -R * .05); c.quadraticCurveTo(R * .6, -R * .6, 0, -R * .62); c.quadraticCurveTo(-R * .6, -R * .6, -R * 1.02, -R * .05); c.closePath(); },
    curly: c => { c.moveTo(-R * 1.05, R * .05); for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8, a2 = Math.PI + (i + .5) * Math.PI / 8; c.quadraticCurveTo(Math.cos(a2) * R * 1.42, Math.sin(a2) * R * 1.42 - R * .1, Math.cos(a + Math.PI / 8) * R * 1.08, Math.sin(a + Math.PI / 8) * R * 1.08 - R * .1); } c.quadraticCurveTo(R * .5, -R * .55, 0, -R * .5); c.quadraticCurveTo(-R * .6, -R * .5, -R * 1.05, R * .05); c.closePath(); },
    swept: c => { c.moveTo(-R * 1.02, R * .1); c.bezierCurveTo(-R * 1.2, -R * 1.0, -R * .2, -R * 1.45, R * .9, -R * 1.05); c.bezierCurveTo(R * 1.25, -R * .8, R * 1.15, -R * .3, R * 1.04, R * .05); c.quadraticCurveTo(R * .6, -R * .7, -R * .3, -R * .55); c.quadraticCurveTo(-R * .8, -R * .4, -R * 1.02, R * .1); c.closePath(); }
  };
  if (P.back) { pn.shape(c => c.ellipse(0, -R * .05, R * 1.04, R * 1.02, 0, 0, TAU), C.hair, { sh: 9 }); }
  pn.shape(HAIR[D.hair] || HAIR.short, C.hair, { sh: 9 });
  pn.stroke(c => { c.moveTo(-R * .5, -R * .95); c.quadraticCurveTo(-R * .1, -R * 1.12, R * .3, -R * 1.02); }, 4, 'rgba(255,255,255,.18)');
  // forehead mark
  const mk = [fx * .9, -R * .38];
  if (P.back) {} else if (D.mark !== undefined) {
    const col = CLASS_COLORS[D.mark], gl = cl(P.glow);
    g.save(); g.globalAlpha = .25 + .75 * gl; pn.dot(mk[0], mk[1], 9, col);
    if (gl > .02) { const gr = g.createRadialGradient(mk[0], mk[1], 0, mk[0], mk[1], 46); gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00'); g.globalAlpha = gl; g.fillStyle = gr; g.fillRect(mk[0] - 50, mk[1] - 50, 100, 100); }
    g.restore();
  } else if (D.blankMark) { g.save(); g.globalAlpha = .55; pn.stroke(c => c.arc(mk[0], mk[1], 8, 0, TAU), 3, C.skinD); g.restore(); }
  // features fade with faceless
  if (fa > .01 && !P.back) {
    g.save(); g.globalAlpha = fa;
    const eyes = [[-R * .4 + fx, R * .02, 1 - .25 * Math.max(0, P.turn)], [R * .4 + fx, R * .02, 1 - .25 * Math.max(0, -P.turn)]];
    const open = P.eye * (1 - cl(P.blink));
    eyes.forEach(([ex, ey, sc], i) => {
      if (open < .18) { pn.stroke(c => { c.moveTo(ex - R * .22 * sc, ey + 2); c.quadraticCurveTo(ex, ey + 8, ex + R * .22 * sc, ey + 2); }, 5, C.ink); return; }
      const rx = R * .22 * sc, ry = R * .27 * open;
      pn.shape(c => c.ellipse(ex, ey, rx, ry, 0, 0, TAU), '#fffdf6', { sh: 3, lw: 4.5 });
      const ix = ex + P.px * rx * .45, iy = ey + P.py * ry * .4, ir = Math.min(rx, ry) * .62;
      const ec = P.eyeGlow > .01 ? mix(C.iris, '#ffd76a', cl(P.eyeGlow)) : C.iris;
      pn.dot(ix, iy, ir, ec); pn.dot(ix, iy, ir * .5, P.eyeGlow > .5 ? '#fff3c0' : '#0a0810'); 
      if (P.eyeGlow > .01) { g.save(); g.globalAlpha = fa * cl(P.eyeGlow); const gr = g.createRadialGradient(ix, iy, 0, ix, iy, 40); gr.addColorStop(0, 'rgba(255,215,106,.9)'); gr.addColorStop(1, 'rgba(255,215,106,0)'); g.fillStyle = gr; g.fillRect(ix - 40, iy - 40, 80, 80); g.restore(); }
    });
    if (D.lens) { pn.stroke(c => c.arc(eyes[1][0], eyes[1][1], R * .32, 0, TAU), 5, '#c9a64a'); g.save(); g.globalAlpha = fa * .35; pn.dot(eyes[1][0], eyes[1][1], R * .3, '#7fe9ff'); g.restore(); }
    // brows
    eyes.forEach(([ex, ey, sc], i) => { const s = i ? 1 : -1, by = ey - R * .42 - P.brow * 9, tl = P.browAng * s; pn.stroke(c => { c.moveTo(ex - R * .24 * sc, by + tl * 10); c.quadraticCurveTo(ex, by - 6, ex + R * .24 * sc, by - tl * 10); }, 7.5, D.hair === 'swept' ? '#9a98a6' : C.hair); });
    // nose
    pn.stroke(c => { c.moveTo(fx * 1.25 - 2, R * .18); c.quadraticCurveTo(fx * 1.25 + 9, R * .34, fx * 1.25 - 1, R * .42); }, 4.5, C.skinD);
    // mouth
    const mx = fx * 1.1, my = R * .66, m = MOUTHS[P.mouth] || P.mouth, mo = P.mouthOpen;
    const openM = (w, hgt, teeth) => { pn.shape(c => { c.moveTo(mx - w, my - 4); c.quadraticCurveTo(mx, my - 8, mx + w, my - 4); c.quadraticCurveTo(mx + w * .8, my + hgt, mx, my + hgt); c.quadraticCurveTo(mx - w * .8, my + hgt, mx - w, my - 4); c.closePath(); }, '#5a1520', { flat: 1, lw: 4.5 }); if (teeth) pn.stroke(c => { c.moveTo(mx - w * .75, my - 1); c.lineTo(mx + w * .75, my - 1); }, 5, '#fffdf6'); };
    if (m === 'rest' || m === 'line') pn.stroke(c => { c.moveTo(mx - 13, my); c.quadraticCurveTo(mx, my + 3, mx + 13, my); }, 5, C.ink);
    else if (m === 'smile') pn.stroke(c => { c.moveTo(mx - 16, my - 3); c.quadraticCurveTo(mx, my + 11, mx + 16, my - 3); }, 5, C.ink);
    else if (m === 'smirk') pn.stroke(c => { c.moveTo(mx - 14, my + 2); c.quadraticCurveTo(mx + 4, my + 5, mx + 16, my - 6); }, 5, C.ink);
    else if (m === 'sad') pn.stroke(c => { c.moveTo(mx - 14, my + 6); c.quadraticCurveTo(mx, my - 4, mx + 14, my + 6); }, 5, C.ink);
    else if (m === 'grim') { pn.shape(c => c.roundRect(mx - 18, my - 6, 36, 13, 5), '#fffdf6', { flat: 1, lw: 4 }); pn.stroke(c => { c.moveTo(mx - 17, my); c.lineTo(mx + 17, my); }, 2.5, C.ink); }
    else if (m === 'o' || m === 'e') pn.shape(c => c.ellipse(mx, my + 4, 9 + mo * 3, 12 + mo * 5, 0, 0, TAU), '#5a1520', { flat: 1, lw: 4.5 });
    else if (m === 'f') pn.shape(c => c.ellipse(mx, my + 2, 6, 7, 0, 0, TAU), '#5a1520', { flat: 1, lw: 4 });
    else if (m === 'b') openM(13, 8, true);
    else if (m === 'c') openM(15, 14, true);
    else if (m === 'd') openM(17, 22, true);
    else if (m === 'g') { pn.stroke(c => { c.moveTo(mx - 13, my); c.lineTo(mx + 13, my); }, 5, C.ink); pn.stroke(c => { c.moveTo(mx - 8, my - 3); c.lineTo(mx + 8, my - 3); }, 4, '#fffdf6'); }
    else if (m === 'fear') { // tense open mouth: vertical, corners pulled down, top teeth — never reads as a laugh
      const h2 = 16 + mo * 8; pn.shape(c => { c.moveTo(mx - 11, my + 2); c.quadraticCurveTo(mx, my - 7, mx + 11, my + 2); c.quadraticCurveTo(mx + 13, my + h2, mx, my + h2 + 2); c.quadraticCurveTo(mx - 13, my + h2, mx - 11, my + 2); c.closePath(); }, '#3a0c14', { flat: 1, lw: 4.5 });
      pn.stroke(c => { c.moveTo(mx - 8, my + 1); c.lineTo(mx + 8, my + 1); }, 4, '#fffdf6');
      pn.stroke(c => { c.moveTo(mx - 15, my + 9); c.lineTo(mx - 19, my + 15); c.moveTo(mx + 15, my + 9); c.lineTo(mx + 19, my + 15); }, 3, C.ink); }
    else if (m === 'shout') openM(20, 30, true);
    g.restore();
  }
  // blank face sheen (faceless)
  if (P.faceless > .3) { g.save(); g.globalAlpha = (P.faceless - .3) * .5; pn.stroke(c => { c.moveTo(-R * .5, -R * .1); c.quadraticCurveTo(0, -R * .3, R * .5, -R * .1); }, 6, 'rgba(255,255,255,.5)'); g.restore(); }
  g.restore();
  arm(sk.armR, P.aRs, P.aRe, P.handR, false);
  g.restore();
  return sk;
}

// ----- Actor: canvas → texture → lit card in the 3D world -----
const PXM = 470; // canvas px per meter
export class Actor {
  constructor(design, opts = {}) {
    this.D = typeof design === 'string' ? DESIGNS[design] : design;
    const res = opts.res || 1; this.res = res; this.cw = Math.round(768 * res); this.ch = Math.round(1152 * res); this.foot = Math.round(1110 * res);
    const c = document.createElement('canvas'); c.width = this.cw; c.height = this.ch; this.c = c; this.g = c.getContext('2d');
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const w = this.cw / (PXM * res), h = this.ch / (PXM * res); this.wm = w; this.hm = h;
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - (this.ch - this.foot) / (PXM * res), 0);
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, alphaTest: .5, side: THREE.DoubleSide, roughness: .95, metalness: 0, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: opts.emissive ?? .16 });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = opts.shadow !== false; this.mesh.receiveShadow = false;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: .5 });
    this.scale = opts.scale || 1; this.mesh.scale.setScalar(this.scale); this.face = 1; this.billboard = opts.billboard !== false;
  }
  draw(P) {
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cw, this.ch);
    const sig = JSON.stringify(P, (k, v) => typeof v === 'number' ? Math.round(v * 200) / 200 : v);
    if (sig === this.sig) return; this.sig = sig;
    const k = PXM / 400 * 1.6 * this.res; // design units → px  (adult ≈ 1.75 m)
    g.setTransform(k, 0, 0, k, this.cw / 2, this.foot);
    this.sk = drawCharacter(g, this.D, P); this.tex.needsUpdate = true; this.k = k;
  }
  // world position of a skeleton point (design units, local), using current mesh transform
  toWorld(pt) { const v = new THREE.Vector3(pt[0] * this.k / (PXM * this.res), -pt[1] * this.k / (PXM * this.res), 0); return this.mesh.localToWorld(v); }
  place(x, y, z, face = 1, cam) {
    this.mesh.position.set(x, y, z); this.mesh.scale.set(this.scale * face, this.scale, this.scale);
    if (this.billboard && cam) this.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
  }
}
export { viseme };
