// نادي الحارة — شخصيات ثابتة (flat 2D). نفس الـpreset = نفس الشكل بكل الحلقات.
const KIDS = {
  muhammad: { skin: '#e3a467', skinD: '#c98a52', hair: '#17121a', hairStyle: 'short', shirt: '#f0882a', shirtD: '#d4701a', patch: '#4f86c6', shorts: '#26324f', shoe: '#a0522d', sock: null, eye: 1.0 },
  kidA: { skin: '#d79a62', skinD: '#bb7f4b', hair: '#2b1a12', hairStyle: 'curly', shirt: '#3fae6a', shirtD: '#2f8d53', patch: null, shorts: '#e8e2d0', shoe: '#ffffff', sock: '#ffffff', eye: 0.9 },
  kidB: { skin: '#eab384', skinD: '#cf9665', hair: '#3a2416', hairStyle: 'cap', cap: '#d8343a', shirt: '#d8343a', shirtD: '#b3262c', patch: null, shorts: '#1f1f26', shoe: '#ffffff', sock: '#ffffff', eye: 0.9 },
  mom: { skin: '#dba06c', skinD: '#c08655', hair: '#3b2418', hairStyle: 'bun', shirt: '#7a4fa0', shirtD: '#653f87', patch: null, shorts: '#7a4fa0', dress: true, shoe: '#3b2a2a', sock: null, eye: 0.85, apron: '#efe6d2' },
  scout: { skin: '#e6b48a', skinD: '#cc9a70', hair: '#8d8d8d', hairStyle: 'short', shirt: '#22252e', shirtD: '#16181f', patch: null, shorts: '#22252e', shoe: '#111', sock: null, eye: 0.85, suit: true, shades: true },
  kidC: { skin: '#c88b57', skinD: '#ab7243', hair: '#120d0d', hairStyle: 'spiky', shirt: '#4a63d8', shirtD: '#3a4fb3', patch: null, shorts: '#6b6b6b', shoe: '#f2c94c', sock: '#ffffff', eye: 0.9 },
};
const INK = '#1b1320';

function limb(ctx, pts, w, col) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}
function circ(ctx, x, y, r, fill, lw = 6) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
}
// two-bone IK-ish: from a to foot b with knee pushed sideways by bend
function knee(a, b, len, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  const h = Math.sqrt(Math.max(0, len * len - (d / 2) * (d / 2)));
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  return [mx + (-dy / d) * h * side, my + (dx / d) * h * side];
}

/* pose: {
  legL:{lift, dx}, legR:{lift, dx}  foot lift(px) & x offset
  armL:[ang1, ang2], armR:[ang1, ang2]  radians, 0 = straight down, + = outward
  tilt (head rad), look [x,y] -1..1, mood: neutral|sad|determined|happy|laugh|shock, blink 0..1,
  bob (px), lean (rad), mouthOpen 0..1 }  */
function drawKid(ctx, P, x, y, s, pose = {}) {
  const K = typeof P === 'string' ? KIDS[P] : P;
  const LEG = 270, TORSO = 225, HR = 155;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // shadow
  ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.beginPath(); ctx.ellipse(0, 6, 150, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(pose.lean || 0);
  const bob = pose.bob || 0;
  const hipY = -LEG + bob, shY = hipY - TORSO;
  const legs = [[-48, pose.legL || {}, -1], [48, pose.legR || {}, 1]];
  // legs
  for (const [hx, L, sd] of legs) {
    const hip = [hx * 0.8, hipY + 30];
    const foot = [hx + (L.dx || 0), -(L.lift || 0)];
    const kn = knee(hip, foot, 140, sd * 0.35 + (L.lift ? sd * 0.4 : 0));
    limb(ctx, [hip, kn, foot], 26, INK);
    limb(ctx, [hip, kn, foot], 15, '#2c2230');
    if (K.sock) limb(ctx, [[foot[0], foot[1] - 34], foot], 18, K.sock);
    // shoe
    ctx.save(); ctx.translate(foot[0], foot[1]);
    ctx.fillStyle = K.shoe; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(sd * 14, -4, 40, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (P === 'muhammad' && sd > 0) { circ(ctx, sd * 36, -8, 6, K.skin, 3); } // ثقب بالصندل
    ctx.restore();
  }
  if (K.dress) { ctx.fillStyle = K.shirt; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-90, hipY - 58); ctx.lineTo(90, hipY - 58); ctx.lineTo(130, -40); ctx.lineTo(-130, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); if (K.apron) { ctx.fillStyle = K.apron; ctx.beginPath(); ctx.moveTo(-60, hipY - 50); ctx.lineTo(60, hipY - 50); ctx.lineTo(80, -70); ctx.lineTo(-80, -70); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  // shorts
  if (!K.dress) ctx.fillStyle = K.shorts; else ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  if (!K.dress) { ctx.beginPath(); ctx.moveTo(-88, hipY - 58); ctx.lineTo(88, hipY - 58); ctx.lineTo(96, hipY + 62); ctx.lineTo(8, hipY + 62); ctx.lineTo(0, hipY + 20); ctx.lineTo(-8, hipY + 62); ctx.lineTo(-96, hipY + 62); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // arms (behind torso edges, drawn first)
  const arms = [[-100, pose.armL || [0.18, 0.1], -1], [100, pose.armR || [0.18, 0.1], 1]];
  const handPts = [];
  for (const [sx, A, sd] of arms) {
    const sh = [sx, shY + 30];
    const a1 = A[0] * sd, a2 = (A[0] + A[1]) * sd;
    const el = [sh[0] + Math.sin(a1) * 115, sh[1] + Math.cos(a1) * 115];
    const hd = [el[0] + Math.sin(a2) * 105, el[1] + Math.cos(a2) * 105];
    limb(ctx, [sh, el, hd], 24, INK); limb(ctx, [sh, el, hd], 13, '#2c2230');
    handPts.push(hd);
  }
  // torso / shirt
  ctx.fillStyle = K.shirt; ctx.lineWidth = 7; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(-104, shY); ctx.lineTo(104, shY); ctx.lineTo(92, hipY - 40); ctx.lineTo(-92, hipY - 40); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = K.shirtD; ctx.fillRect(-110, shY, 60, TORSO); ctx.restore();
  ctx.stroke();
  // collar
  ctx.beginPath(); ctx.moveTo(-34, shY + 2); ctx.quadraticCurveTo(0, shY + 34, 34, shY + 2); ctx.stroke();
  if (K.suit) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-36, shY + 2); ctx.lineTo(36, shY + 2); ctx.lineTo(0, shY + 120); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c8202a'; ctx.beginPath(); ctx.moveTo(-10, shY + 10); ctx.lineTo(10, shY + 10); ctx.lineTo(14, shY + 100); ctx.lineTo(0, shY + 118); ctx.lineTo(-14, shY + 100); ctx.closePath(); ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); }
  if (K.patch) { // الرقعة الزرقا + غرز
    ctx.save(); ctx.translate(-42, shY + 118); ctx.rotate(-0.12);
    ctx.fillStyle = K.patch; ctx.fillRect(-34, -30, 68, 60); ctx.lineWidth = 5; ctx.strokeRect(-34, -30, 68, 60);
    ctx.lineWidth = 3; for (let i = -28; i <= 28; i += 11) { ctx.beginPath(); ctx.moveTo(i, -36); ctx.lineTo(i, -24); ctx.moveTo(i, 24); ctx.lineTo(i, 36); ctx.stroke(); }
    ctx.restore();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(58, hipY - 92); ctx.lineTo(70, hipY - 76); ctx.lineTo(58, hipY - 62); ctx.stroke(); // شق صغير
  }
  if (pose.number) { ctx.fillStyle = '#fff'; ctx.font = '900 90px Big'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeText(pose.number, 12, shY + 150); ctx.fillText(pose.number, 12, shY + 150); }
  // hands
  for (const h of handPts) circ(ctx, h[0], h[1], 25, K.skin, 6);
  if (pose.holdBrush) { const h = handPts[1]; ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(pose.holdBrush); ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-7, -90, 14, 80); ctx.strokeRect(-7, -90, 14, 80); ctx.fillStyle = '#f5d04a'; ctx.beginPath(); ctx.ellipse(0, -100, 12, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); circ(ctx, h[0], h[1], 25, K.skin, 6); }
  // head
  const hc = [0, shY - HR + 26];
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(pose.tilt || 0);
  drawHead(ctx, K, pose, HR);
  ctx.restore();
  ctx.restore();
  return { head: [x + hc[0] * s, y + hc[1] * s], hands: handPts.map(h => [x + h[0] * s, y + h[1] * s]), headR: HR * s };
}

function drawHead(ctx, K, pose, R) {
  const mood = pose.mood || 'neutral';
  // ears
  circ(ctx, -R + 4, 10, 32, K.skin, 6); circ(ctx, R - 4, 10, 32, K.skin, 6);
  // hair volume behind
  ctx.fillStyle = K.hair;
  if (K.hairStyle === 'curly') for (let a = Math.PI * 1.05; a < Math.PI * 1.98; a += 0.22) { ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98 - 6, 40, 0, Math.PI * 2); ctx.fill(); }
  if (K.hairStyle === 'spiky') { ctx.beginPath(); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + i * 0.112); const r = i % 2 ? R + 40 : R - 6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); }
  // face
  circ(ctx, 0, 0, R, K.skin, 0);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = K.skinD; ctx.fillRect(-R, -R, R * 0.55, R * 2); // ضو جانبي متل المرجع
  // hair cap inside
  ctx.fillStyle = K.hair;
  if (K.hairStyle === 'short' || K.hairStyle === 'curly' || K.hairStyle === 'spiky') {
    ctx.beginPath(); ctx.moveTo(-R, -R);
    ctx.lineTo(R, -R); ctx.lineTo(R, -10);
    for (let i = 0; i <= 10; i++) { const xx = R - i * (2 * R / 10); const yy = -58 + (i % 2 ? -14 : 6) + Math.abs(xx) * 0.32; ctx.lineTo(xx, yy); }
    ctx.lineTo(-R, -10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
  if (K.hairStyle === 'short') { ctx.fillStyle = K.hair; ctx.beginPath(); ctx.arc(0, -8, R + 10, Math.PI * 1.07, Math.PI * 1.93); ctx.lineTo(R * 0.9, -40); ctx.lineTo(-R * 0.9, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-R + 6, -30); ctx.quadraticCurveTo(-40, -70, 0, -44); ctx.quadraticCurveTo(50, -76, R - 6, -30); ctx.lineTo(R - 2, -70); ctx.lineTo(-R + 2, -70); ctx.fill(); }
  if (K.hairStyle === 'bun') { ctx.fillStyle = K.hair; circ(ctx, 0, -R - 30, 55, K.hair, 7); ctx.beginPath(); ctx.arc(0, -6, R + 8, Math.PI * 1.0, Math.PI * 2.0); ctx.lineTo(R * 0.95, 10); ctx.quadraticCurveTo(40, -90, 0, -70); ctx.quadraticCurveTo(-40, -90, -R * 0.95, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (K.hairStyle === 'cap') {
    ctx.fillStyle = K.cap; ctx.beginPath(); ctx.arc(0, -20, R + 6, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(70, -34, 120, 26, 0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // eyes
  const lk = pose.look || [0, 0];
  const blink = pose.blink || 0;
  const er = 44 * K.eye;
  for (const ex of [-62, 62]) {
    const ey = 8;
    if (mood === 'laugh') { ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(ex, ey + 14, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); continue; }
    ctx.save(); ctx.translate(ex, ey); ctx.scale(1, Math.max(0.08, 1 - blink));
    circ(ctx, 0, 0, er, '#fbf6ee', 7);
    circ(ctx, lk[0] * 14, lk[1] * 12 + (mood === 'sad' ? 8 : 0), mood === 'shock' ? 10 : 16, INK, 0);
    circ(ctx, lk[0] * 14 + 5, lk[1] * 12 - 6 + (mood === 'sad' ? 8 : 0), 5, '#fff', 0);
    ctx.restore();
  }
  if (K.shades) { ctx.fillStyle = '#111'; ctx.strokeStyle = INK; ctx.lineWidth = 6; for (const ex of [-62, 62]) { ctx.beginPath(); ctx.roundRect(ex - 52, -22, 104, 62, 18); ctx.fill(); ctx.stroke(); } ctx.fillRect(-12, -6, 24, 8); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-100, -12, 26, 8); ctx.fillRect(24, -12, 26, 8); }
  // brows
  ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.strokeStyle = INK;
  const B = { neutral: [0.05, -62], sad: [-0.38, -56], determined: [0.42, -50], happy: [0.0, -70], laugh: [-0.1, -66], shock: [-0.05, -78] }[mood];
  for (const sd of [-1, 1]) {
    ctx.beginPath(); const cx = sd * 62, cy = B[1] + 8;
    ctx.moveTo(cx - 30 * sd * -1 + 0, cy + Math.sin(-B[0]) * 30 * 1);
    ctx.moveTo(cx - 30, cy - Math.sin(-B[0]) * 30 * sd); ctx.lineTo(cx + 30, cy + Math.sin(-B[0]) * 30 * sd);
    ctx.stroke();
  }
  // nose
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(8, 34); ctx.quadraticCurveTo(26, 56, 4, 64); ctx.stroke();
  // mouth
  const mo = pose.mouthOpen || 0;
  ctx.lineWidth = 8;
  if (mood === 'laugh' || mo > 0.05) {
    const h = mood === 'laugh' ? 46 : 30 * mo;
    ctx.fillStyle = '#5a1420'; ctx.beginPath(); ctx.moveTo(-44, 92); ctx.quadraticCurveTo(0, 92 + h * 2.2, 44, 92); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (mood === 'laugh') { ctx.fillStyle = '#fff'; ctx.fillRect(-30, 93, 60, 10); }
  } else if (mood === 'sad') { ctx.beginPath(); ctx.moveTo(-34, 108); ctx.quadraticCurveTo(0, 86, 34, 108); ctx.stroke(); }
  else if (mood === 'happy' || mood === 'determined') { ctx.beginPath(); ctx.moveTo(-38, 94); ctx.quadraticCurveTo(0, mood === 'happy' ? 124 : 108, 38, 92); ctx.stroke(); }
  else if (mood === 'shock') { circ(ctx, 0, 104, 18, '#5a1420', 7); }
  else { ctx.beginPath(); ctx.moveTo(-36, 98); ctx.quadraticCurveTo(0, 104, 36, 96); ctx.stroke(); }
  if (pose.tear) { ctx.fillStyle = '#8fd0ff'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); const ty = 50 + pose.tear * 60; ctx.moveTo(-80, ty - 18); ctx.quadraticCurveTo(-92, ty + 6, -80, ty + 8); ctx.quadraticCurveTo(-68, ty + 6, -80, ty - 18); ctx.fill(); ctx.stroke(); }
}

function drawBall(ctx, x, y, r, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  circ(ctx, 0, 0, r, '#e9e3d6', 6);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#2e2838';
  const pent = (cx, cy, rr) => { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
  pent(0, 0, r * 0.32); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; pent(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.3); }
  ctx.fillStyle = 'rgba(60,30,80,.28)'; ctx.beginPath(); ctx.arc(r * 0.35, r * 0.35, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // رقعة شريط لاصق
  ctx.fillStyle = '#c9b48a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.save(); ctx.rotate(0.6); ctx.fillRect(-r * 0.75, r * 0.38, r * 0.6, r * 0.22); ctx.strokeRect(-r * 0.75, r * 0.38, r * 0.6, r * 0.22); ctx.restore();
  ctx.restore();
}
