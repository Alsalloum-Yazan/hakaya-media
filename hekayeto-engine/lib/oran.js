// Hekayeto engine — world kit «أوران» (city of the five classes). Reusable sets + props.
import * as THREE from 'three';
import { TAU, canvasTex, radialTex, rng, lerp } from './core.js';
import { CLASS_COLORS } from './rig2d.js';

export const CLASSES = [
  { id: 'hafiz', name: 'الحافظون', col: CLASS_COLORS[0] },   // never forget — can't forget pain either
  { id: 'sari', name: 'السريعون', col: CLASS_COLORS[1] },     // see 3 s ahead — never further
  { id: 'nasikh', name: 'الناسخون', col: CLASS_COLORS[2] },   // copy a touched face — lose their own
  { id: 'samit', name: 'الصامتون', col: CLASS_COLORS[3] },    // silence an area — can't hear themselves
  { id: 'aid', name: 'العائدون', col: CLASS_COLORS[4] },      // return to last standing place — never somewhere new
  { id: 'sixth', name: 'السادس', col: '#eafcff' }
];

// glyph symbols (original designs)
export function drawGlyph(g, i, cx, cy, r, col, lw = 10) {
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
  const s = r * .62; g.beginPath();
  if (i === 0) { // الحافظون: open eye
    g.moveTo(cx - s, cy); g.quadraticCurveTo(cx, cy - s * .95, cx + s, cy); g.quadraticCurveTo(cx, cy + s * .95, cx - s, cy); g.stroke(); g.beginPath(); g.arc(cx, cy, s * .32, 0, TAU); g.fill(); }
  else if (i === 1) { // السريعون: lightning
    g.moveTo(cx + s * .3, cy - s); g.lineTo(cx - s * .35, cy + s * .05); g.lineTo(cx + s * .25, cy + s * .05); g.lineTo(cx - s * .3, cy + s); g.stroke(); }
  else if (i === 2) { // الناسخون: two faces
    g.ellipse(cx - s * .32, cy, s * .48, s * .72, -.15, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(cx + s * .32, cy, s * .48, s * .72, .15, 0, TAU); g.stroke(); }
  else if (i === 3) { // الصامتون: cut wave
    g.moveTo(cx - s, cy); for (let x = -s; x <= -s * .15; x += 2) g.lineTo(cx + x, cy + Math.sin(x / s * 9) * s * .3); g.stroke(); g.beginPath(); g.moveTo(cx + s * .15, cy); for (let x = s * .15; x <= s; x += 2) g.lineTo(cx + x, cy + Math.sin(x / s * 9) * s * .3); g.stroke(); g.beginPath(); g.moveTo(cx - s * .12, cy - s * .55); g.lineTo(cx + s * .12, cy + s * .55); g.stroke(); }
  else if (i === 4) { // العائدون: circular arrow
    g.arc(cx, cy, s * .62, -.4, TAU * .82); g.stroke(); const a2 = TAU * .82, ex = cx + Math.cos(a2) * s * .62, ey = cy + Math.sin(a2) * s * .62; g.beginPath(); g.moveTo(ex - s * .32, ey - s * .05); g.lineTo(ex, ey); g.lineTo(ex + s * .06, ey - s * .34); g.stroke(); }
  else { g.beginPath(); g.arc(cx, cy, s * .45, 0, TAU); g.stroke(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 - Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * s * .62, cy + Math.sin(a) * s * .62); g.lineTo(cx + Math.cos(a) * s * 1.05, cy + Math.sin(a) * s * 1.05); g.stroke(); } }
  g.restore();
}
const glyphCache = {};
export function glyphTex(i, col) {
  const k = i + (col || ''); if (glyphCache[k]) return glyphCache[k];
  return glyphCache[k] = canvasTex(256, 256, (g, w, h) => {
    const c = col || CLASSES[i].col; const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, c + '66'); gr.addColorStop(.6, c + '18'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.shadowColor = c; g.shadowBlur = 18; drawGlyph(g, i, 128, 128, 70, c, 11); g.shadowBlur = 0; drawGlyph(g, i, 128, 128, 70, '#ffffff', 4);
  });
}
export function glyphSprite(i, size = 1, col) {
  const m = new THREE.SpriteMaterial({ map: glyphTex(i, col), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: true });
  const s = new THREE.Sprite(m); s.scale.setScalar(size); return s;
}
export const GLOW = radialTex([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);
export function glowSprite(col, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); return s; }

// ---------- textures ----------
export function stoneTex(base = '#3a3442', rep = [8, 8], seed = 3) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const o = (y % 2) * 32, v = (r() - .5) * 26; g.fillStyle = `rgba(${128 + v},${120 + v},${140 + v},.16)`; g.fillRect(x * 64 + o + 2, y * 64 + 2, 60, 60); }
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; for (let y = 0; y <= 8; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(w, y * 64); g.stroke(); for (let x = 0; x <= 8; x++) { const o = (y % 2) * 32; g.beginPath(); g.moveTo(x * 64 + o, y * 64); g.lineTo(x * 64 + o, y * 64 + 64); g.stroke(); } }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,255,255,${r() * .04})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, rep);
}
function windowTex(seed, warm = true) {
  return canvasTex(256, 512, (g, w, h) => {
    const r = rng(seed); g.fillStyle = '#1a1622'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(255,255,255,${r() * .03})`; g.fillRect(r() * w, r() * h, 3, 3); }
    for (let y = 0; y < 8; y++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y * 64 + 56, w, 6); for (let x = 0; x < 4; x++) { const lit = r() < .42; const c = lit ? (warm ? ['#ffcf7a', '#ffb45a', '#ffe0a0', '#9fd8ff'][Math.floor(r() * 4)] : '#7fb8ff') : '#0c0a12'; g.fillStyle = c; g.globalAlpha = lit ? .6 + r() * .4 : 1; g.fillRect(x * 64 + 16, y * 64 + 14, 30, 36); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x * 64 + 30, y * 64 + 14, 2, 36); } }
  });
}
function windowEmis(tx) { return tx; }

// ---------- city generator ----------
export function buildCity(scene, o = {}) {
  const grp = new THREE.Group(); scene.add(grp);
  const r = rng(o.seed || 11), mats = [];
  for (let i = 0; i < 6; i++) { const tx = windowTex(40 + i); mats.push(tx); }
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2a2433, roughness: .8 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x5a4a6a, roughness: .5, metalness: .3 });
  const buildings = [];
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
  for (let i = 0; i < (o.count || 260); i++) {
    const a = r() * TAU, d = lerp(o.rmin || 34, o.rmax || 150, Math.pow(r(), .8));
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (o.clear && o.clear(x, z)) continue;
    const w = 6 + r() * 9, dd = 6 + r() * 9, hgt = 8 + r() * 22 + (d < 60 ? 0 : r() * 26);
    const tx = mats[Math.floor(r() * 6)].clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 7)), Math.max(1, Math.round(hgt / 14)));
    const m = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .9, roughness: .9 });
    const b = new THREE.Mesh(box, m); b.position.set(x, 0, z); b.scale.set(w, hgt, dd); b.rotation.y = Math.round(a / (Math.PI / 2)) * Math.PI / 2 + (r() - .5) * .2; b.receiveShadow = true; grp.add(b);
    if (r() < .35) { const dm = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, dd) * .42, 16, 8, 0, TAU, 0, Math.PI / 2), domeMat); dm.position.set(x, hgt, z); grp.add(dm); }
    else if (r() < .3) { const sp = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, dd) * .3, 7 + r() * 9, 6), roofMat); sp.position.set(x, hgt + 4, z); grp.add(sp); }
    buildings.push({ x, z, h: hgt, mat: m });
  }
  return { grp, buildings };
}

// ---------- the classification tower ----------
export function buildTower(scene, o = {}) {
  const grp = new THREE.Group(); scene.add(grp);
  const H = o.h || 120, R0 = o.r || 11;
  const wallTx = canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#2a2638'; g.fillRect(0, 0, w, h); const r = rng(5);
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 3); for (let x = (y / 32 % 2) * 32; x < w; x += 64) g.fillRect(x, y, 3, 32); }
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${r() * .035})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = 'rgba(160,220,255,.5)'; for (let x = 32; x < w; x += 128) g.fillRect(x, 0, 4, h);
  }, [4, 6]);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTx, roughness: .7, metalness: .2, emissive: 0x7090c0, emissiveMap: wallTx, emissiveIntensity: .7 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R0 * .55, R0, H, 8, 1), wallMat); body.position.y = H / 2; body.castShadow = true; body.receiveShadow = true; grp.add(body);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(R0 * .7, 26, 8), new THREE.MeshStandardMaterial({ color: 0x3a3450, metalness: .6, roughness: .3 })); crown.position.y = H + 13; grp.add(crown);
  // six rings (5 lit classes + 1 dark erased)
  const rings = [];
  for (let i = 0; i < 6; i++) {
    const y = H * (.22 + i * .12), rr = lerp(R0, R0 * .55, y / H) + .6;
    const col = i < 5 ? new THREE.Color(CLASSES[i].col) : new THREE.Color(0x101014);
    const m = new THREE.MeshBasicMaterial({ color: col, fog: true, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, .45, 8, 48), m); ring.rotation.x = Math.PI / 2; ring.position.y = y; grp.add(ring);
    const gs = glyphSprite(Math.min(i, 5), 9, i < 5 ? null : '#22252b'); gs.position.set(0, y, rr + 1.2); grp.add(gs);
    rings.push({ ring, m, gs, col: col.clone(), y });
  }
  const braziers = [];
  // ---- detail pass (v2): glowing edge ribs, balconies, stairs, banners, braziers, door light shaft ----
  const ribM = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, toneMapped: false, fog: true });
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + TAU / 16, rr0 = R0 + .05, rr1 = R0 * .55 + .05; const geo = new THREE.CylinderGeometry(.12, .12, H, 4); geo.translate(0, H / 2, 0); const rib = new THREE.Mesh(geo, ribM); rib.position.set(Math.sin(a) * rr0 * .97, 0, Math.cos(a) * rr0 * .97); rib.rotation.set(-Math.cos(a) * Math.atan((rr0 - rr1) / H), 0, Math.sin(a) * Math.atan((rr0 - rr1) / H)); grp.add(rib); }
  const balM = new THREE.MeshStandardMaterial({ color: 0x1a1724, roughness: .6, metalness: .4 });
  for (const y of [18, 44, 70, 96]) { const rr = lerp(R0, R0 * .55, y / H); const b = new THREE.Mesh(new THREE.CylinderGeometry(rr + 1.4, rr + 1.4, .5, 8), balM); b.position.y = y; b.castShadow = true; grp.add(b); const lit = new THREE.Mesh(new THREE.TorusGeometry(rr + 1.42, .07, 4, 8), new THREE.MeshBasicMaterial({ color: 0xffc27a, toneMapped: false })); lit.rotation.x = Math.PI / 2; lit.rotation.z = TAU / 16; lit.position.y = y + .26; grp.add(lit); }
  const stairM = new THREE.MeshStandardMaterial({ color: 0x3a3446, roughness: .8 });
  for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(12 - k * .6, .3, 1.1), stairM); st.position.set(0, .06 + k * .05, R0 + 6 - k * 1.0); st.receiveShadow = st.castShadow = true; grp.add(st); }
  const banTx = i => canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#5a1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a64a'; g.fillRect(0, 0, w, 14); g.beginPath(); g.moveTo(0, h); g.lineTo(w / 2, h - 50); g.lineTo(w, h); g.fill(); drawGlyph(g, i, w / 2, 150, 40, '#e8c870', 6); drawGlyph(g, (i + 2) % 5, w / 2, 300, 30, '#e8c870', 5); });
  for (const sx of [-1, 1]) {
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 9), new THREE.MeshStandardMaterial({ map: banTx(sx > 0 ? 0 : 3), roughness: .9, side: THREE.DoubleSide })); ban.position.set(sx * 6.2, 11, R0 + .4); grp.add(ban);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.7, .35, .6, 12), balM); bowl.position.set(sx * 8.5, 1.6, R0 + 3.5); grp.add(bowl);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.1, .2, 1.3, 8), balM); leg.position.set(sx * 8.5, .65, R0 + 3.5); grp.add(leg);
    const fire = glowSprite(0xff8a3a, 3.2); fire.position.set(sx * 8.5, 2.3, R0 + 3.5); grp.add(fire);
    const fl = new THREE.PointLight(0xff8a3a, 30, 16, 1.6); fl.position.set(sx * 8.5, 2.6, R0 + 3.5); grp.add(fl);
    braziers.push({ fire, fl });
  }
  const doorShaft = shaft(0x9fe9ff, 3.2, 6.5, 22, 0); doorShaft.rotation.x = -Math.PI / 2 + .12; doorShaft.position.set(0, 4.5, R0 + .5); grp.add(doorShaft);
  const beacon = glowSprite(0xbfe8ff, 40); beacon.position.y = H + 28; grp.add(beacon);
  // door
  const doorG = new THREE.Group(); doorG.position.set(0, 0, R0 - .2); grp.add(doorG);
  const doorTx = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#3d3020'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a64a'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); for (let i = 0; i < 6; i++) { drawGlyph(g, i, w / 2, 70 + i * 70, 24, i < 5 ? CLASSES[i].col : '#2a2a30', 5); } });
  const doorMat = new THREE.MeshStandardMaterial({ map: doorTx, roughness: .5, metalness: .5, emissive: 0xffffff, emissiveMap: doorTx, emissiveIntensity: .25 });
  const dW = 3.2, dH = 9;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(dW * 2 + 1.6, dH + 1.2, 1.2), new THREE.MeshStandardMaterial({ color: 0x4a4256, roughness: .6 })); frame.position.set(0, dH / 2 + .3, -.2); doorG.add(frame);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(dW * 2, dH), new THREE.MeshBasicMaterial({ color: 0x1d3442, toneMapped: false })); inner.position.set(0, dH / 2, .41); doorG.add(inner);
  const leaves = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * dW, 0, .45); const leaf = new THREE.Mesh(new THREE.BoxGeometry(dW, dH, .35), doorMat); leaf.position.set(-s * dW / 2, dH / 2, 0); leaf.castShadow = true; p.add(leaf); doorG.add(p); return p; });
  const doorLight = new THREE.SpotLight(0xcff3ff, 0, 60, .7, .6, 1.2); doorLight.position.set(0, 5, R0 + .4); doorLight.target.position.set(0, 0, R0 + 20); grp.add(doorLight, doorLight.target);
  return { grp, rings, beacon, leaves, inner, doorLight, H, R0, door: doorG, braziers, setOpen(k) { leaves[0].rotation.y = -k * 1.6; leaves[1].rotation.y = k * 1.6; inner.visible = k > .01; doorLight.intensity = k * 900; doorShaft.material.opacity = k * .16; }, flicker(t) { braziers.forEach((b, i) => { const f = .8 + .2 * Math.sin(t * 17 + i * 2) + .1 * Math.sin(t * 41 + i); b.fire.scale.setScalar(3.2 * f); b.fl.intensity = 30 * f; }); } };
}

// ---------- city clock ----------
export function buildClock(scene, o = {}) {
  const grp = new THREE.Group(); scene.add(grp);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(5, o.h || 30, 5), new THREE.MeshStandardMaterial({ color: 0x3a3346, roughness: .8 })); shaft.position.y = (o.h || 30) / 2; shaft.castShadow = true; grp.add(shaft);
  const faceTx = canvasTex(512, 512, (g, w, h) => { const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, '#fff4d6'); gr.addColorStop(1, '#e8c98a'); g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 14; g.stroke(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.lineWidth = i % 3 ? 6 : 14; g.beginPath(); g.moveTo(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200); g.lineTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); g.stroke(); } for (let i = 0; i < 5; i++) drawGlyph(g, i, 256 + Math.sin(i * TAU / 5) * 120, 256 - Math.cos(i * TAU / 5) * 120, 26, CLASSES[i].col, 5); }, [1, 1]);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTx, emissive: 0xffffff, emissiveMap: faceTx, emissiveIntensity: .9 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.3, 48), faceMat); face.position.set(0, (o.h || 30) - 3, 2.52); grp.add(face);
  const handMat = new THREE.MeshBasicMaterial({ color: 0x20140c });
  const mk = (len, w) => { const geo = new THREE.BoxGeometry(w, len, .08); geo.translate(0, len / 2 - .2, 0); const m = new THREE.Mesh(geo, handMat); m.position.copy(face.position); m.position.z += .06; grp.add(m); return m; };
  const hh = mk(1.3, .2), mh = mk(1.9, .12);
  const top = new THREE.Mesh(new THREE.ConeGeometry(4, 7, 4), new THREE.MeshStandardMaterial({ color: 0x2c2638 })); top.position.y = (o.h || 30) + 3.5; top.rotation.y = Math.PI / 4; grp.add(top);
  return { grp, face, faceMat, set(min) { mh.rotation.z = -min / 60 * TAU; hh.rotation.z = -min / 720 * TAU; } };
}

// ---------- classification platform (dais) ----------
export function buildDais(scene) {
  const grp = new THREE.Group(); scene.add(grp);
  const mat = new THREE.MeshStandardMaterial({ color: 0x5a5168, roughness: .5, metalness: .25 });
  [[5, .5], [4, 1.0], [3, 1.5]].forEach(([r, y]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .2, .5, 48), mat); m.position.y = y - .25; m.receiveShadow = true; m.castShadow = true; grp.add(m); });
  const inlay = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 64), new THREE.MeshBasicMaterial({ color: 0x9fe9ff, toneMapped: false })); inlay.rotation.x = -Math.PI / 2; inlay.position.y = 1.51; grp.add(inlay);
  const marks = []; for (let i = 0; i < 6; i++) { const s = glyphSprite(Math.min(i, 5), 1.6, i === 5 ? '#eafcff' : null); grp.add(s); marks.push(s); }
  return { grp, marks, inlay };
}

// ---------- light shafts / beams ----------
export function shaft(col, r0, r1, len, op = .18) {
  const tx = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.15, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const g2 = g.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g2; g.fillRect(0, 0, w, h); });
  const geo = new THREE.CylinderGeometry(r0, r1, len, 24, 1, true); geo.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tx, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  return m;
}
// dust / embers / sparks particles
export function particles(n, box, col, size, seed = 1) {
  const r = rng(seed), pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) { base.push([box[0] + r() * box[3], box[1] + r() * box[4], box[2] + r() * box[5], r() * TAU, .3 + r()]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ map: GLOW, color: col, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, m);
  pts.userData.update = (t, drift = [0, .15, 0], swirl = .3) => { for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = b[0] + Math.sin(t * .5 * b[4] + b[3]) * swirl + drift[0] * t * b[4]; pos[i * 3 + 1] = b[1] + ((drift[1] * t * b[4] + Math.cos(t * .4 + b[3]) * swirl * .5) % box[4] + box[4]) % box[4]; pos[i * 3 + 2] = b[2] + Math.cos(t * .45 * b[4] + b[3]) * swirl + drift[2] * t; } geo.attributes.position.needsUpdate = true; };
  return pts;
}
// energy lines: curves from points to a target, revealed by k (0..1)
export function energyLines(starts, target, col, seed = 2) {
  const grp = new THREE.Group(), r = rng(seed), items = [];
  for (const s of starts) {
    const a = new THREE.Vector3(...s), b = new THREE.Vector3(...target), mid = a.clone().lerp(b, .5); mid.y += 18 + r() * 30;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const geo = new THREE.TubeGeometry(curve, 48, .12 + r() * .1, 5, false);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    geo.setDrawRange(0, 0); grp.add(m); items.push({ m, geo, n: geo.index.count, delay: r() * .35 });
  }
  grp.userData.set = k => { for (const it of items) { const kk = Math.max(0, Math.min(1, (k - it.delay) / (1 - .35))); it.geo.setDrawRange(0, Math.floor(kk * it.n / 30) * 30); } };
  return grp;
}
