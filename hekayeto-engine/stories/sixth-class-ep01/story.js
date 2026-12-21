// حكايتو — «الصنف السادس» ح1. Shot plan + direction, timed to Lily's voice (ASR word times).
import * as THREE from 'three';
import { TAU, cl, lerp, seg, ss, ev, win, hash, rng, shake, canvasTex, viseme } from '../../lib/core.js';
import { Actor, DESIGNS, basePose, walkCycle, blendPose, CLASS_COLORS } from '../../lib/rig2d.js';
import { glyphTex as glyphTexFor, CLASSES, buildCity, buildTower, buildClock, buildDais, glyphSprite, glowSprite, stoneTex, shaft, particles, energyLines, drawGlyph, GLOW } from '../../lib/oran.js';
import { makePost, makeComp, textBlock, wrap } from '../../lib/post.js';

const W = 1080, H = 1920, DUR = 74.3; // 71.78 voice + decision question in silence
const LIPS = await (await fetch('lips.json')).json();
const WORDS = await (await fetch('words.json')).json();
const rms = t => LIPS.rms[cl(Math.floor(t * 30), 0, LIPS.rms.length - 1)] || 0;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const post = makePost(renderer, W, H), comp = makeComp(renderer.domElement, W, H);
document.getElementById('w').appendChild(comp.out);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1b1a33, .011);
const skyTex = canvasTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05060f'); gr.addColorStop(.45, '#15183a'); gr.addColorStop(.75, '#3a2f5e'); gr.addColorStop(1, '#6a4a6e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
scene.add(sky);
const stars = particles(500, [-450, 120, -450, 900, 300, 900], 0xdfe8ff, 1.6, 9); stars.material.fog = false; scene.add(stars);
const moonS = glowSprite(0xdfe6ff, 70); moonS.material.fog = false; moonS.position.set(-160, 230, -330); scene.add(moonS);
const camera = new THREE.PerspectiveCamera(40, W / H, .1, 500);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x6a78c8, 0x281c2a, .9); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xa8b8ff, 1.6); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 120 }); moon.shadow.bias = -.0008; scene.add(moon, moon.target);
const warm = new THREE.PointLight(0xffb066, 0, 40, 1.6); scene.add(warm);
const warm2 = new THREE.PointLight(0xffb066, 0, 30, 1.6); scene.add(warm2);
const red = new THREE.PointLight(0xff2a2a, 0, 50, 1.4); scene.add(red);
const cyan = new THREE.SpotLight(0x9ff3ff, 0, 40, .5, .5, 1.2); scene.add(cyan, cyan.target);
function aimShadow(x, y, z, r = 18) { moon.target.position.set(x, y, z); moon.position.set(x - 25, y + 45, z + 30); const c = moon.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); }

// ---------- EXTERIOR: Oran ----------
const EXT = new THREE.Group(); scene.add(EXT);
const TP = new THREE.Vector3(0, 0, -70), SCH = new THREE.Vector3(-80, 0, 60);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: stoneTex('#2c2838', [140, 140]), roughness: .85 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; EXT.add(ground);
const plazaInlay = new THREE.Mesh(new THREE.RingGeometry(16, 17, 96), new THREE.MeshStandardMaterial({ color: 0x6a5c7a, roughness: .5 })); plazaInlay.rotation.x = -Math.PI / 2; plazaInlay.position.y = .02; EXT.add(plazaInlay);
const city = buildCity(EXT, { seed: 21, count: 300, rmin: 30, rmax: 180, clear: (x, z) => Math.hypot(x, z) < 30 || Math.hypot(x - TP.x, z - TP.z) < 24 || Math.hypot(x - SCH.x, z - SCH.z) < 24 || (Math.abs(x) < 9 && z < 0 && z > -70) });
const tower = buildTower(EXT, { h: 120, r: 11 }); tower.grp.position.copy(TP);
const clock = buildClock(EXT, { h: 30 }); clock.grp.position.set(21, 0, -24); clock.grp.rotation.y = -.55;
const dais = buildDais(EXT);
// lantern strings + lamps around plaza
const lampMat = new THREE.MeshStandardMaterial({ color: 0x15121c, roughness: .6, metalness: .4 });
const lamps = [];
for (let i = 0; i < 10; i++) {
  const a = i / 10 * TAU + .3, x = Math.cos(a) * 19, z = Math.sin(a) * 19; if (z < -12 && Math.abs(x) < 8) continue;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 5, 8), lampMat); p.position.set(x, 2.5, z); p.castShadow = true; EXT.add(p);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false })); head.position.set(x, 5.1, z); EXT.add(head);
  const gs = glowSprite(0xffb36b, 3.2); gs.position.copy(head.position); EXT.add(gs); lamps.push({ x, z, head, gs });
}
const lanterns = new THREE.Group(); EXT.add(lanterns);
for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) { const u = i / 25, x = lerp(-16, 16, u), z = k ? 6 : -6 + 0, y = 7.5 - Math.sin(u * Math.PI) * 1.6; const gs = glowSprite([0xffc06a, 0x9fe9ff, 0xffd08a][i % 3], .9); gs.position.set(x * (k ? 1 : .9), y, z + Math.sin(u * 6) * .3); lanterns.add(gs); }
// market stalls (south edge) + mirror stall
const stallCols = [0x8a3b3b, 0x3b6a8a, 0x8a7a3b, 0x5a3b8a, 0x3b8a5f];
const awnTex = canvasTex(128, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f2e6cf' : '#000'; g.globalAlpha = i % 2 ? 1 : .0; g.fillRect(i * 16, 0, 16, h); } g.globalAlpha = 1; });
for (let i = 0; i < 7; i++) {
  const x = -15 + i * 5, z = 16;
  const st = new THREE.Group(); st.position.set(x, 0, z); EXT.add(st);
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1, 1.4), new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: .8 })); tbl.position.y = .5; tbl.castShadow = tbl.receiveShadow = true; st.add(tbl);
  const aw = new THREE.Mesh(new THREE.BoxGeometry(4, .12, 2.2), new THREE.MeshStandardMaterial({ color: stallCols[i % 5], map: awnTex, roughness: .7 })); aw.position.set(0, 2.9, -.2); aw.rotation.x = -.22; aw.castShadow = true; st.add(aw);
  for (const sx of [-1.8, 1.8]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.9, 6), lampMat); po.position.set(sx, 1.45, .6); st.add(po); }
  for (let k = 0; k < 5; k++) { const it = new THREE.Mesh(k % 2 ? new THREE.CylinderGeometry(.13, .16, .34, 10) : new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(hash(i * 9 + k), .45, .32), roughness: .6 })); it.position.set(-1.2 + k * .6, 1.15, 0); st.add(it); }
}
// ---- market dressing (v2): fabrics, rugs, jars, crates, hanging lamps, string lights, steam ----
const MK = new THREE.Group(); EXT.add(MK);
const rugTx = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#6a1f24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a441'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 5; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(w / 2, 50 + k * 70); g.lineTo(w - 40, 85 + k * 70); g.lineTo(w / 2, 120 + k * 70); g.lineTo(40, 85 + k * 70); g.closePath(); g.stroke(); } g.fillStyle = '#1e5a6a'; g.fillRect(28, 28, w - 56, 18); g.fillRect(28, h - 46, w - 56, 18); });
const fabCols = ['#a8323a', '#2d6a8a', '#c9902a', '#6a3a8a', '#2f8a5a', '#b05a2a'];
const mkLampGlows = [];
for (let i = 0; i < 7; i++) {
  const x = -15 + i * 5, z = 16;
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.4), new THREE.MeshStandardMaterial({ map: rugTx, roughness: .95 })); rug.rotation.x = -Math.PI / 2; rug.rotation.z = (hash(i) - .5) * .3; rug.position.set(x + .3, .015, z + 2.2); rug.receiveShadow = true; MK.add(rug);
  for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.5), new THREE.MeshStandardMaterial({ color: fabCols[(i + k) % 6], roughness: .9, side: THREE.DoubleSide })); f.position.set(x - 1.2 + k * 1.2, 2.05, z + .85); f.rotation.x = .08; f.rotation.y = (hash(i * 5 + k) - .5) * .3; f.castShadow = true; MK.add(f); }
  for (let k = 0; k < 4; k++) { const jar = new THREE.Mesh(new THREE.CylinderGeometry(.16 + hash(i + k) * .1, .22, .5 + hash(k + i * 2) * .3, 12), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(.07 + hash(i * 7 + k) * .05, .5, .28), roughness: .5 })); jar.position.set(x + 2.1 + (k % 2) * .45, .3, z + .2 + (k > 1 ? .5 : 0)); jar.castShadow = true; MK.add(jar); }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(.7, .55, .6), new THREE.MeshStandardMaterial({ color: 0x5a3e28, roughness: .9 })); crate.position.set(x - 2.2, .28, z + .5); crate.rotation.y = hash(i) * .6; crate.castShadow = crate.receiveShadow = true; MK.add(crate);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })); lamp.position.set(x, 2.55, z + .9); MK.add(lamp);
  const gl = glowSprite(0xffa850, 1.8); gl.position.copy(lamp.position); MK.add(gl); mkLampGlows.push(gl);
}
for (let k = 0; k < 2; k++) for (let i = 0; i < 40; i++) { const u = i / 39, x = lerp(-17, 17, u); const gs = glowSprite([0xffc06a, 0xff8a5a, 0xffe0a0][i % 3], .5); gs.position.set(x, 4.3 - Math.abs(Math.sin(u * Math.PI * 4)) * .7 - k * .3, 17.2 + k * 2.4); MK.add(gs); }
const steam = particles(140, [-6.5, 1.0, 15.6, 1.4, 3.2, 1.0], 0xe8e0d8, .5, 12); steam.material.opacity = .22; steam.material.blending = THREE.NormalBlending; MK.add(steam);
const mkL1 = new THREE.PointLight(0xffa04a, 0, 9, 1.6), mkL2 = new THREE.PointLight(0xffa04a, 0, 9, 1.6); scene.add(mkL1, mkL2);
// mirror (for the faceless man)
const MIR = new THREE.Vector3(9, 0, 10.5);
const mirFM = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: .6, roughness: .35 });
for (const [w, h, x, y] of [[1.6, .12, 0, 2.7], [1.6, .12, 0, .2], [.12, 2.6, -.75, 1.45], [.12, 2.6, .75, 1.45]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .12), mirFM); b.position.set(MIR.x + x, y, MIR.z); EXT.add(b); }
const mirGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshStandardMaterial({ color: 0x9fb6c8, metalness: .9, roughness: .15, transparent: true, opacity: .32, depthWrite: false })); mirGlass.position.set(MIR.x, 1.45, MIR.z + .07); EXT.add(mirGlass);
// alarm bells on posts
const bells = [];
for (const [bx, bz] of [[-12, 9], [12, -8], [-6, -14]]) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 6, 8), lampMat); p.position.set(bx, 3, bz); EXT.add(p);
  const piv = new THREE.Group(); piv.position.set(bx, 6.2, bz); EXT.add(piv);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(.25, .6, .9, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xc99a3a, metalness: .8, roughness: .3, side: THREE.DoubleSide })); bell.position.y = -.5; piv.add(bell);
  const rl = glowSprite(0xff2a2a, 4); rl.position.set(bx, 6.9, bz); rl.material.opacity = 0; EXT.add(rl);
  bells.push({ piv, rl });
}
// city wave of light (for shot H)
const cityMats = city.buildings.map(b => ({ m: b.mat, d: Math.hypot(b.x - TP.x, b.z - TP.z) }));

// ---------- SCHOOL (exterior facade + lit classroom) ----------
const SC = new THREE.Group(); SC.position.copy(SCH); EXT.add(SC);
const facadeTx = stoneTex('#5a4a3e', [3, 2], 7);
const facM = new THREE.MeshStandardMaterial({ map: facadeTx, roughness: .9 });
const wallBox = (w, h, d, x, y, z, m = facM) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; SC.add(b); return b; };
// facade with a big window hole (x -4..4, y 1..4.6) at z=0
wallBox(5, 8, .5, -6.5, 4, 0); wallBox(5, 8, .5, 6.5, 4, 0); wallBox(8, 1, .5, 0, .5, 0); wallBox(8, 3.4, .5, 0, 6.3, 0);
wallBox(18, .6, 1, 0, 8.3, .2, new THREE.MeshStandardMaterial({ color: 0x3a3040 }));
const roomM = new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: .9, side: THREE.BackSide });
const room = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 10), [roomM, roomM, roomM, roomM, new THREE.MeshBasicMaterial({ visible: false }), roomM]); room.position.set(0, 3.5, -5.2); room.receiveShadow = true; SC.add(room);
const boardTx = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#1f3a2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b4a2a'; g.lineWidth = 24; g.strokeRect(0, 0, w, h); for (let i = 0; i < 5; i++) drawGlyph(g, i, 130 + i * 190, 220, 70, CLASSES[i].col, 9); g.font = '64px Big'; g.fillStyle = '#efe9dc'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('درس اليوم: ميزتك هي مكانك', w / 2, 420); });
const board = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshStandardMaterial({ map: boardTx, emissive: 0xffffff, emissiveMap: boardTx, emissiveIntensity: .35 })); board.position.set(0, 3.6, -10.1); SC.add(board);
const glass = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.6), new THREE.MeshStandardMaterial({ color: 0xa8c8e0, metalness: .8, roughness: .08, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(0, 2.8, .05); SC.add(glass);
const mull = new THREE.Mesh(new THREE.BoxGeometry(.14, 3.6, .14), lampMat); mull.position.set(0, 2.8, .05); SC.add(mull);
const signTx = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#1d1a24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a64a'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.font = '86px Big'; g.fillStyle = '#ffd08a'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('مدرسة الأصناف — ممنوع دخول الأصفار', w / 2, 160); });
const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: signTx, toneMapped: false })); sign.position.set(0, 6.3, .3); SC.add(sign);
const classLight = new THREE.PointLight(0xffc27a, 0, 18, 1.2); classLight.position.set(0, 5.5, -4); SC.add(classLight);

// ---------- TOWER HALL (interior) ----------
const HALL = new THREE.Group(); HALL.position.set(0, 0, 420); scene.add(HALL); HALL.visible = false;
const HR = 14;
const hallWallTx = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#2a2436'; g.fillRect(0, 0, w, h); const r = rng(8); for (let y = 0; y < h; y += 48) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y, w, 4); for (let x = (y / 48 % 2) * 48; x < w; x += 96) g.fillRect(x, y, 4, 48); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,240,220,${r() * .04})`; g.fillRect(r() * w, r() * h, 2, 2); } }, [6, 2]);
const hallWall = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 24, 48, 1, true), new THREE.MeshStandardMaterial({ map: hallWallTx, side: THREE.BackSide, roughness: .85 })); hallWall.position.y = 12; hallWall.receiveShadow = true; HALL.add(hallWall);
const hallFloor = new THREE.Mesh(new THREE.CircleGeometry(HR, 64), new THREE.MeshStandardMaterial({ map: stoneTex('#3a3242', [6, 6], 4), roughness: .6, metalness: .1 })); hallFloor.rotation.x = -Math.PI / 2; hallFloor.receiveShadow = true; HALL.add(hallFloor);
const floorRing = new THREE.Mesh(new THREE.RingGeometry(4, 4.3, 64), new THREE.MeshBasicMaterial({ color: 0x9fe9ff, toneMapped: false, transparent: true, opacity: .5 })); floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = .02; HALL.add(floorRing);
const oculus = shaft(0xcfe8ff, 2.2, 5.5, 24, .09); oculus.position.set(0, 24, -2); HALL.add(oculus);
const hallDust = particles(260, [-10, 0, -12, 20, 20, 22], 0xffe9c8, .09, 5); HALL.add(hallDust);
const hallKey = new THREE.SpotLight(0xdfeaff, 0, 50, .5, .6, 1); hallKey.position.set(0, 23, -2); hallKey.target.position.set(0, 0, -4); hallKey.castShadow = true; hallKey.shadow.mapSize.set(1024, 1024); HALL.add(hallKey, hallKey.target);
const hallFill = new THREE.PointLight(0x8a7ac8, 0, 30, 1.2); hallFill.position.set(0, 6, 6); HALL.add(hallFill);
// panels
const PANEL_A = [-75, -45, -15, 15, 45, 75].map(d => Math.PI + d * Math.PI / 180);
function panelTex(i) {
  return canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#d8c7a2'; g.fillRect(0, 0, w, h); const r = rng(30 + i); for (let k = 0; k < 6000; k++) { g.fillStyle = `rgba(80,50,30,${r() * .06})`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.strokeStyle = '#6b4a2a'; g.lineWidth = 18; g.beginPath(); g.moveTo(30, h - 30); g.lineTo(30, 240); g.arc(w / 2, 240, w / 2 - 30, Math.PI, 0); g.lineTo(w - 30, h - 30); g.closePath(); g.stroke();
    if (i < 5) {
      const c = CLASSES[i].col; drawGlyph(g, i, w / 2, 260, 120, c, 16);
      // painted figure with class aura
      g.fillStyle = c + '55'; g.beginPath(); g.arc(w / 2, 640, 150, 0, TAU); g.fill();
      g.fillStyle = '#3a2a2a'; g.beginPath(); g.arc(w / 2, 560, 52, 0, TAU); g.fill(); g.beginPath(); g.moveTo(w / 2 - 70, 860); g.quadraticCurveTo(w / 2, 560, w / 2 + 70, 860); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(w / 2, 540, 12, 0, TAU); g.fill();
      g.font = '74px Big'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = '#3a2412'; g.fillText(CLASSES[i].name, w / 2, 950);
    } else {
      g.save(); g.globalAlpha = .35; drawGlyph(g, 5, w / 2, 300, 120, '#6a6a7a', 16); g.restore();
      g.strokeStyle = '#4a3020'; g.lineCap = 'round';
      for (let k = 0; k < 46; k++) { g.lineWidth = 6 + r() * 14; g.globalAlpha = .55 + r() * .4; const x = 60 + r() * (w - 120), y = 120 + r() * 800; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 260, y + (r() - .5) * 90 + 40); g.stroke(); }
      g.globalAlpha = .7; g.fillStyle = '#7a5a40'; for (let k = 0; k < 600; k++) g.fillRect(r() * w, r() * h, 4, 4);
    }
  });
}
const panels = PANEL_A.map((a, i) => {
  const tx = panelTex(i), m = new THREE.MeshStandardMaterial({ map: tx, emissive: 0x8a7a6a, emissiveMap: tx, emissiveIntensity: 0, roughness: .9 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.8), m); p.position.set(Math.sin(a) * (HR - .4), 6.0, Math.cos(a) * (HR - .4)); p.lookAt(0, 6.0, 0); HALL.add(p);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.2, .3), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: .7 })); fr.position.copy(p.position); fr.position.x *= 1.012; fr.position.z *= 1.012; fr.lookAt(0, 6.0, 0); HALL.add(fr);
  const lamp = glowSprite(i < 5 ? new THREE.Color(CLASSES[i].col) : 0x555566, 4); lamp.position.copy(p.position).multiplyScalar(.93); lamp.position.y = 10.0; lamp.material.opacity = 0; HALL.add(lamp);
  return { p, m, lamp, a };
});
// ---- hall detail pass (v2): colonnade, braziers, floor glyph ring, chandelier, coloured shafts per mural ----
const colM = new THREE.MeshStandardMaterial({ color: 0x3a3246, roughness: .7, metalness: .1 });
for (let k = 0; k < 14; k++) { const a = k * TAU / 14 + .11; if (Math.cos(a) > .8) continue; const r = HR - 1.6; const c = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, 13, 12), colM); c.position.set(Math.sin(a) * r, 6.5, Math.cos(a) * r); c.castShadow = c.receiveShadow = true; HALL.add(c); const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, .5, 1.3), colM); cap.position.set(c.position.x, 13.2, c.position.z); HALL.add(cap); const base = cap.clone(); base.position.y = .25; HALL.add(base); }
const beam = new THREE.Mesh(new THREE.TorusGeometry(HR - 1.6, .45, 6, 48), colM); beam.rotation.x = Math.PI / 2; beam.position.y = 13.6; HALL.add(beam);
const hallFires = [];
panels.forEach((p, i) => {
  const base = p.p.position.clone(); base.x *= .86; base.z *= .86; base.y = 0; if (i === 5) { const tx = -base.z, tz = base.x, L = Math.hypot(tx, tz); base.x += tx / L * 2.6; base.z += tz / L * 2.6; }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.45, .22, .4, 12), new THREE.MeshStandardMaterial({ color: 0x1a1724, metalness: .5, roughness: .5 })); bowl.position.set(base.x, 1.1, base.z); HALL.add(bowl);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .14, 1, 8), bowl.material); leg.position.set(base.x, .5, base.z); HALL.add(leg);
  const fire = glowSprite(0xff8a3a, 1.6); fire.position.set(base.x, 1.55, base.z); HALL.add(fire); hallFires.push(fire);
  const sh = shaft(i < 5 ? new THREE.Color(CLASSES[i].col) : 0x8890a0, .6, 1.9, 16, 0); sh.position.set(p.p.position.x * .92, 22, p.p.position.z * .92); HALL.add(sh); p.shaft = sh;
});
const floorGlyphs = []; for (let k = 0; k < 6; k++) { const a = k * TAU / 6; const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: glyphTexFor(k), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); pl.rotation.x = -Math.PI / 2; pl.position.set(Math.sin(a) * 6.2, .03, Math.cos(a) * 6.2 - 2); HALL.add(pl); floorGlyphs.push(pl); }
const chand = new THREE.Group(); chand.position.set(0, 16.5, -2); HALL.add(chand);
const chRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, .09, 6, 40), new THREE.MeshStandardMaterial({ color: 0xc9a64a, metalness: .8, roughness: .3 })); chRing.rotation.x = Math.PI / 2; chand.add(chRing);
for (let k = 0; k < 12; k++) { const a = k * TAU / 12; const cg = glowSprite(0xffc07a, .9); cg.position.set(Math.sin(a) * 3.2, -.1, Math.cos(a) * 3.2); chand.add(cg); }
for (let k = 0; k < 3; k++) { const a = k * TAU / 3; const ch = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 8, 4), chRing.material); ch.position.set(Math.sin(a) * 1.6, 4, Math.cos(a) * 1.6); ch.rotation.z = Math.sin(a) * .2; ch.rotation.x = -Math.cos(a) * .2; chand.add(ch); }
const hallWarm = new THREE.PointLight(0xff9a4a, 0, 22, 1.5); hallWarm.position.set(-6, 2.5, -6); HALL.add(hallWarm);
const hallWarm2 = new THREE.PointLight(0xff9a4a, 0, 22, 1.5); hallWarm2.position.set(6, 2.5, -6); HALL.add(hallWarm2);
function hallDetail(t, red) { hallFires.forEach((f, i) => f.scale.setScalar(1.6 * (.8 + .2 * Math.sin(t * 15 + i * 2) + .1 * Math.sin(t * 37 + i)))); const fl = .85 + .15 * Math.sin(t * 13); hallWarm.intensity = (red ? 25 : 60) * fl; hallWarm2.intensity = (red ? 25 : 60) * (1.7 - fl); chand.rotation.y = t * .05; }
// carved sentence on a stone lintel under the 6th panel + handprint slot
const P6 = panels[5];
const CARVE = ['الأصناف', 'الخمسة', 'مو', 'هبات..', 'هي', 'قيود'];
const carveC = document.createElement('canvas'); carveC.width = 768; carveC.height = 768; const carveG = carveC.getContext('2d');
const carveTx = new THREE.CanvasTexture(carveC); carveTx.colorSpace = THREE.SRGBColorSpace;
function drawCarve(k, red) {
  const g = carveG, w = 768, h = 768; g.clearRect(0, 0, w, h); g.fillStyle = '#5a4c42'; g.fillRect(0, 0, w, h); const r = rng(77); for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${r() > .5 ? 255 : 0},${r() > .5 ? 230 : 0},200,${r() * .05})`; g.fillRect(r() * w, r() * h, 3, 3); }
  g.strokeStyle = '#2e241e'; g.lineWidth = 16; g.strokeRect(12, 12, w - 24, h - 24);
  g.font = '118px Big'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  const lines = ['الأصناف الخمسة', 'مو هبات..', 'هي قيود'], Y = [170, 390, 600];
  lines.forEach((ln, i) => { const y = Y[i]; g.fillStyle = '#1e1612'; g.fillText(ln, w / 2 + 3, y + 5); g.fillStyle = '#8a786a'; g.fillText(ln, w / 2 - 2, y - 2); g.fillStyle = '#3a2e26'; g.fillText(ln, w / 2, y); });
  if (k > 0) {
    const m = document.createElement('canvas'); m.width = w; m.height = h; const mg = m.getContext('2d'); mg.font = g.font; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.direction = 'rtl';
    mg.shadowColor = red ? '#ff5040' : '#ffb84a'; mg.shadowBlur = 30; mg.fillStyle = red ? '#ffb0a0' : '#ffe6a0';
    lines.forEach((ln, i) => { const y = Y[i], tw = mg.measureText(ln).width, kk = cl(k * 3 - i); if (kk <= 0) return; mg.save(); mg.beginPath(); mg.rect(w / 2 + tw / 2 - tw * kk - 10, y - 90, tw * kk + 20, 180); mg.clip(); mg.fillText(ln, w / 2, y); mg.restore(); });
    g.drawImage(m, 0, 0);
  }
  carveTx.needsUpdate = true;
}
drawCarve(0);
const carve = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshStandardMaterial({ map: carveTx, emissive: 0xffffff, emissiveMap: carveTx, emissiveIntensity: .25, roughness: .9 }));
carve.position.copy(P6.p.position); carve.position.x *= .985; carve.position.z *= .985; carve.position.y = 1.3; carve.lookAt(0, 1.3, 0); HALL.add(carve);
const slot = glyphSprite(5, .9, '#eafcff'); slot.position.copy(P6.p.position).multiplyScalar(.95); slot.position.y = 5.0; slot.material.opacity = .0; HALL.add(slot);
const warnTx = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = 'rgba(120,0,0,.55)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff5a4a'; g.lineWidth = 12; g.strokeRect(16, 16, w - 32, h - 32); g.font = '150px Big'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = '#ffd0c8'; g.fillText('⚠ تحذير', w / 2, 200); g.font = '62px Big'; g.fillText('إعادة الميزات لمصدرها', w / 2, 320); g.fillText('= انهيار المدينة', w / 2, 410); });
const warn = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: warnTx, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
warn.position.copy(P6.p.position).multiplyScalar(.78); warn.position.y = 7.2; warn.lookAt(0, 7.2, 0); HALL.add(warn);
const hallRed = new THREE.PointLight(0xff2020, 0, 40, 1.2); hallRed.position.set(0, 10, 0); HALL.add(hallRed);
const obsLight = new THREE.SpotLight(0xbfd8ff, 0, 30, .35, .7, 1); HALL.add(obsLight, obsLight.target);
// hall door (entrance) glow
const hallDoor = new THREE.Mesh(new THREE.PlaneGeometry(6, 9), new THREE.MeshBasicMaterial({ color: 0xcff3ff, toneMapped: false })); hallDoor.position.set(0, 4.5, HR - .3); hallDoor.rotation.y = Math.PI; HALL.add(hallDoor);

// ---------- actors ----------
const A = {};
const add = (k, d, o = {}) => { const a = new Actor(d, o); a.mesh.visible = false; scene.add(a.mesh); A[k] = a; return a; };
add('hero', 'hero'); add('obs', 'observer');
add('hafiz', 'hafiz', { res: .8 }); add('sari', 'sari', { res: .8 }); add('nasikh', 'nasikh', { res: .8 }); add('nasikhR', 'nasikh', { res: .6, shadow: false });
add('bully', 'bully', { res: .7 }); add('kidA', 'kidA', { res: .7 }); add('kidB', 'kidB', { res: .7 }); add('kidC', 'kidC', { res: .7 });
const crowd = [];
const HAIRS = ['short', 'long', 'curly', 'bun', 'short', 'swept'], OUTF = ['tunic', 'dress', 'tunic', 'coat', 'robe'];
for (let i = 0; i < 14; i++) {
  const r = rng(100 + i), base = DESIGNS.citizen, hue = r();
  const col = new THREE.Color().setHSL(hue, .35, .3), colD = col.clone().multiplyScalar(.75);
  const skin = new THREE.Color().setHSL(.07, .45, .45 + r() * .3);
  const d = { age: r() < .25 ? .3 : 1, pal: { ...base.pal, coat: '#' + col.getHexString(), coatD: '#' + colD.getHexString(), skin: '#' + skin.getHexString(), skinD: '#' + skin.clone().multiplyScalar(.82).getHexString(), hair: ['#1c1418', '#3a2418', '#6a3a20', '#2a2a30'][i % 4] }, hair: HAIRS[i % 6], outfit: OUTF[i % 5] === 'coat' ? 'tunic' : OUTF[i % 5], mark: i % 5 };
  crowd.push(add('c' + i, d, { res: .5 }));
}
const runners = [0, 1, 2, 3].map(i => crowd[i]);
const P = (o = {}) => Object.assign(basePose(), o);
const blinkAt = (t, s) => { const p = 1.6 + hash(s) * 1.6, ph = (t + hash(s + 3) * 3) % p; return ph < .13 ? 1 : 0; };
const breathe = (t, s = 0) => 1 + Math.sin(t * 2.1 + s) * .006;
// staff of the observer
const staff = new THREE.Group(); scene.add(staff); staff.visible = false;
const staffRod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, 2.1, 8), new THREE.MeshStandardMaterial({ color: 0xc9a64a, metalness: .8, roughness: .3 })); staffRod.position.y = -.35; staff.add(staffRod);
const staffTip = glyphSprite(5, .55, '#eafcff'); staffTip.position.y = .75; staff.add(staffTip); staffTip.material.opacity = .25;
// floating glyphs above the child at the ceremony
const sixthPull = glyphSprite(5, .6, '#eafcff'); EXT.add(sixthPull);
// question marks / face-swap flash
const qTex = canvasTex(128, 128, (g, w, h) => { g.font = '110px Big'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#9fe9ff'; g.shadowColor = '#4fc3ff'; g.shadowBlur = 20; g.fillText('؟', 64, 70); });
const qs = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.6); s.visible = false; scene.add(s); qs.push(s); }
const orbit = []; for (let i = 0; i < 6; i++) { const s = glyphSprite(i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2, .45); s.visible = false; scene.add(s); orbit.push(s); }
const nameCardTx = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4fc3ff'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); drawGlyph(g, 0, 50, 80, 30, '#4fc3ff', 5); g.fillStyle = '#3a2a1a'; g.fillRect(100, 50, 120, 14); g.fillRect(100, 90, 90, 12); });
const nameCard = new THREE.Mesh(new THREE.PlaneGeometry(.36, .22), new THREE.MeshStandardMaterial({ map: nameCardTx, emissive: 0xffffff, emissiveMap: nameCardTx, emissiveIntensity: .4, side: THREE.DoubleSide })); scene.add(nameCard); nameCard.visible = false;
const embers = particles(400, [-40, 0, -40, 80, 30, 80], 0xffd2a0, .12, 3); EXT.add(embers);
const dustBurst = particles(500, [-25, 0, -90, 50, 25, 110], 0xc8b8a8, .35, 4); dustBurst.material.opacity = 0; EXT.add(dustBurst);
const scan = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .05), new THREE.MeshBasicMaterial({ color: 0x9ff3ff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); scene.add(scan); scan.visible = false;
const scanGlow = glowSprite(0x7fe9ff, 1); scene.add(scanGlow); scanGlow.visible = false;
const lineStarts = []; { const r = rng(55); for (let i = 0; i < 60; i++) { const a = r() * TAU, d = 8 + r() * 120; lineStarts.push([Math.cos(a) * d, 1.4 + r() * 18, Math.sin(a) * d]); } }
const elines = energyLines(lineStarts, [TP.x, 104, TP.z], 0xdff8ff, 7); EXT.add(elines);

// ---------- camera helpers ----------
const V = (a) => new THREE.Vector3(...a);
function cam(keys, t, o = {}) {
  const k = ev(keys, t); // [px,py,pz, lx,ly,lz, fov, roll]
  camera.position.set(k[0], k[1], k[2]); const look = V([k[3], k[4], k[5]]);
  const s = shake(t, o.shake ?? .6, 1, o.seed || 0);
  camera.lookAt(look); camera.fov = k[6] || 40; camera.updateProjectionMatrix();
  camera.rotateZ((k[7] || 0) * Math.PI / 180 + s.r); camera.translateX(s.x); camera.translateY(s.y);
  if (o.kick) { const kk = o.kick; camera.translateX(kk[0]); camera.translateY(kk[1]); camera.rotateZ(kk[2] || 0); }
}
// flip-sign impact kick decaying over ~7 frames
const kick = (t, times, amp) => { for (const t0 of times) { const f = Math.floor((t - t0) * 30); if (f >= 0 && f < 8) { const s = (f % 2 ? -1 : 1) * amp * (1 - f / 8); return [s * .12, -s * .08, s * .012]; } } return [0, 0, 0]; };

function setLook(o) {
  scene.fog.color.set(o.fog ?? 0x1b1a33); scene.fog.density = o.fogD ?? .011;
  hemi.intensity = o.hemi ?? .9; hemi.color.set(o.hemiC ?? 0x6a78c8); moon.intensity = o.moon ?? 1.6;
  post.U.sat.value = o.sat ?? 1.08; post.U.expo.value = o.expo ?? 1.05; post.U.vig.value = o.vig ?? .55; post.U.tint.value.set(...(o.tint || [0, 0, 0, 0])); post.U.fade.value = o.fade ?? 0; post.U.ink.value = o.ink ?? 1;
  post.U.lift.value.set(...(o.lift || [.015, .015, .05]));
}
function only(list) { for (const k in A) A[k].mesh.visible = list.includes(k); }
function hideFx() { mkL1.intensity = 0; mkL2.intensity = 0; staff.visible = false; sixthPull.visible = false; qs.forEach(s => s.visible = false); orbit.forEach(s => s.visible = false); nameCard.visible = false; scan.visible = false; scanGlow.visible = false; elines.visible = false; dustBurst.material.opacity = 0; red.intensity = 0; warm.intensity = 0; warm2.intensity = 0; cyan.intensity = 0; classLight.intensity = 0; bells.forEach(b => { b.piv.rotation.z = 0; b.rl.material.opacity = 0; }); }
function cityLit(k, waveR = 1e9) { for (const c of cityMats) c.m.emissiveIntensity = (c.d < waveR ? .12 : .95) * k; }
function towerRings(on) { tower.rings.forEach((r, i) => { const v = typeof on === 'function' ? on(i) : on; r.m.color.copy(r.col).multiplyScalar(i < 5 ? .25 + 3.0 * v : 1); r.gs.material.opacity = i < 5 ? v : .4; }); }
function setClock(t) { clock.set(t < 1.12 ? 600 + (t + 30) * 4 : 600 + 31.12 * 4); clock.faceMat.emissiveIntensity = t < 1.12 ? .9 : .35; }

// ---------- subtitles ----------
// [t0, t1, text, style]  n narrator | q quote | m machine | w warning | x none
const LINES = [
  [0.00, 1.22, 'أوقفوا الاختبار!', 'x'], [1.22, 3.74, 'هالطفل ما بينتمي لأي صنف', 'x'],
  [3.74, 7.68, 'بمدينة أوران، كل إنسان بينولد بميزة واحدة', 'n'],
  [7.68, 9.40, 'ناس ما بتنسى', 'n'], [9.40, 10.96, 'ناس بتشوف المستقبل', 'n'], [10.96, 12.76, 'وناس بتغيّر وجوهها', 'n'],
  [12.76, 15.64, 'إلا هو.. انولد بلا شي', 'n'], [15.64, 17.90, 'وعاش حياته يسمع جملة واحدة', 'n'], [17.90, 19.66, '«إنت بلا فايدة»', 'q'],
  [19.66, 23.32, 'لحد ما إجا اليوم يلي وقفت فيه كل الميزات', 'n'],
  [23.32, 25.04, 'الحافظ نسي اسمه', 'n'], [25.04, 27.36, 'والسريع ما عاد شاف المستقبل', 'n'], [27.36, 29.34, 'والناسخ خسر وجهه', 'n'],
  [29.34, 33.52, 'وبوسط الفوضى، فتح باب برج التصنيف لحاله', 'n'], [33.52, 35.04, 'وسمع صوت بيقلّه:', 'n'], [35.04, 38.80, '«تم التعرّف على مستخدم غير مصنّف»', 'm'],
  [38.80, 44.86, 'جوّا البرج شاف رسم الأصناف الخمسة.. وخانة سادسة ممسوحة عمداً', 'n'],
  [44.86, 46.98, 'وتحتها جملة محفورة:', 'n'], [46.98, 50.50, '«الأصناف الخمسة مو هبات.. هي قيود»', 'q'],
  [50.50, 52.60, 'حط إيده على الخانة', 'n'], [52.60, 54.48, 'والمدينة كلها اهتزّت', 'n'],
  [54.48, 55.92, 'وطلعلو تحذير:', 'n'], [55.92, 59.66, '«إعادة الميزات لمصدرها رح تنهار المدينة»', 'w'],
  [59.66, 61.50, 'ومن وراه سمع صوت المراقب:', 'n'], [61.50, 63.26, '«لا تلمسها!»', 'q'],
  [63.26, 65.48, '«إنت ما انولدت بلا ميزة..»', 'q'], [65.48, 67.08, '«نحنا أخدناها منك»', 'q'],
  [67.08, 69.04, 'وبعدين.. صوت أخير', 'n'], [69.04, 71.78, 'تم إيقاظ الصنف السادس', 'x']
];
const SUBS = LINES.map(([a, b, txt, st]) => {
  const ws = txt.split(' '), asr = WORDS.filter(w => w[0] >= a - .05 && w[0] < b - .05);
  const st0 = ws.map((_, i) => asr.length === ws.length ? asr[i][0] : a + (b - a) * i / ws.length);
  return { a, b, ws, st0, st };
});
const STY = { n: { col: '#ffffff', hi: '#ffd23a' }, q: { col: '#ffe6a8', hi: '#ffb02e' }, m: { col: '#bff7ff', hi: '#5fe9ff', glow: '#3fd8ff' }, w: { col: '#ffc4bc', hi: '#ff4b3a', glow: '#ff2a2a' } };
function drawSubs(g, t) {
  const s = SUBS.find(x => t >= x.a && t < x.b); if (!s || s.st === 'x') return;
  const S = STY[s.st], k = ss((t - s.a) / .12), out = 1 - ss((t - (s.b - .08)) / .08);
  const words = s.ws.map((w, i) => { const on = t >= s.st0[i] - .03, cur = on && (i === s.ws.length - 1 || t < s.st0[i + 1] - .03); const pop = cur ? 1 + .1 * (1 - ss((t - s.st0[i]) / .18)) : 1; return { w, col: cur ? S.hi : S.col, a: on ? 1 : .55, sc: pop, glow: S.glow }; });
  const lines = wrap(g, words, 86, 930);
  if (s.st === 'm' || s.st === 'w') { // HUD box behind machine/warning lines
    g.save(); g.globalAlpha = .78 * k * out; g.fillStyle = s.st === 'm' ? 'rgba(0,30,40,.75)' : 'rgba(60,0,0,.75)'; const hh = lines.length * 105 + 50, y0 = 1440 - 60; g.beginPath(); g.roundRect(70, y0, W - 140, hh, 22); g.fill(); g.strokeStyle = s.st === 'm' ? '#5fe9ff' : '#ff4b3a'; g.lineWidth = 4; g.stroke(); g.restore();
  }
  textBlock(g, W, lines, { y: 1470 - (lines.length > 2 ? 50 : 0), size: 86, alpha: k * out, lh: 1.22 });
}
function drawTitle(g, t) {
  if (t < 3.74) { // hook titles
    const a1 = win(t, 0, 1.26, .08), a2 = ss((t - 1.22) / .12) * (1 - ss((t - 3.6) / .14));
    if (a1 > 0) textBlock(g, W, [[{ w: 'أوقفوا', col: '#ff5a4a' }, { w: 'الاختبار!', col: '#ff5a4a' }]], { y: 300, size: 132, alpha: a1 });
    if (a2 > 0) { const pop = 1 + .12 * (1 - ss((t - 1.22) / .2)); textBlock(g, W, [[{ w: 'هالطفل', col: '#fff', sc: pop }, { w: 'ما', col: '#fff', sc: pop }, { w: 'بينتمي', col: '#fff', sc: pop }], [{ w: 'لأي', col: '#ffd23a', sc: pop }, { w: 'صنف', col: '#ffd23a', sc: pop }]], { y: 270, size: 124, alpha: a2 }); }
  }
}

// ---------- shots ----------
const SH = [];
const shot = (a, b, fn) => SH.push({ a, b, fn });

// A — plaza hook: glyphs die, clock stops (wide)
shot(0, 2.0, (t) => {
  only(['hero', 'obs', ...crowd.slice(4).map((_, i) => 'c' + (i + 4))]);
  setLook({}); aimShadow(0, 0, 0, 16); cityLit(1); towerRings(1); setClock(t); tower.setOpen(0);
  warm.intensity = 60; warm.position.set(0, 7, 3);
  cam([[0, [-.3, 1.9, 6.9, .25, 2.9, -4, 46, -3]], [2.0, [-.1, 2.1, 5.9, .25, 3.0, -4, 44, -2]]], t, { shake: .3 });
  const hero = A.hero; hero.place(0, 1.5, .4, 1, camera);
  hero.draw(P({ age: .12, t, eye: t < .5 ? 1 : 1.25, px: 0, py: -.8, brow: t < .5 ? .2 : 1.4, mouth: t < .6 ? 'rest' : 'fear', aLs: -.25, aRs: .25, tremble: t > .7 ? .5 : 0, blink: blinkAt(t, 1) }));
  const obs = A.obs; obs.place(2.1, 1.5, -.6, -1, camera);
  obs.draw(P({ t, aRs: 1.0, aRe: -.6, aLs: -.2, eye: .8, brow: -.2, browAng: .2, mouth: 'grim', turn: -.4, px: -.6, py: .5, sy: breathe(t) }));
  staff.visible = true; const hp = obs.toWorld(obs.sk.armR[2]); staff.position.copy(hp); staffTip.material.opacity = .25 + .6 * win(t, .5, 1.25, .2);
  // five glyphs over the child go out one by one
  dais.marks.forEach((m, i) => { if (i === 5) { m.visible = false; return; } const a = Math.PI * (.15 + i * .175); m.position.set(Math.cos(a) * 1.4, 3.15 + Math.sin(a) * .55, .4); const off = seg(t, .42 + i * .16, .55 + i * .16); m.material.opacity = (1 - off) * (.85 + .15 * Math.sin(t * 40 + i)); m.scale.setScalar(.85 * (1 - off * .6)); m.visible = true; });
  // the sixth, white, is pulled from the child into the staff (planted secret)
  sixthPull.visible = true; const kp = seg(t, .45, 1.15); sixthPull.position.lerpVectors(V([0, 2.6, .5]), staffTip.getWorldPosition(new THREE.Vector3()), E_io(kp)); sixthPull.material.opacity = .55 * win(t, .45, 1.2, .15); sixthPull.scale.setScalar(.5 * (1 - kp * .6));
  crowd.slice(4).forEach((c, i) => { const a = Math.PI * (.08 + i / 9 * .84), r = 8.5 + (i % 3) * 1.3; const x = -Math.cos(a) * r, z = Math.sin(a) * 2.5 - 1; c.place(x, 0, z, x < 0 ? 1 : -1, camera); c.draw(crowdPose(c, i, t, x < 0 ? 1 : -1)); });
});
// living crowd at the ceremony: breathing, head tilts, glances at neighbours, gasps, hands to mouth, whispering
function crowdPose(c, i, t, side) {
  const ph = hash(i * 3.7) * 6, shock = ss(seg(t, .75 + hash(i) * .5, 1.15 + hash(i) * .5));
  const glance = Math.sin(t * (1.1 + hash(i + 9) * .8) + ph); // look at the dais ↔ at a neighbour
  const whisper = shock * (i % 3 === 0 ? 1 : 0), hand = shock * (i % 3 === 1 ? 1 : 0);
  const look = lerp(.5 * side, -.45 * side, shock * (glance > .2 ? 1 : 0));
  return P({ age: c.D.age, t, turn: look + Math.sin(t * .9 + ph) * .08, glow: 1 - seg(t, .5, 1.3) * .7,
    headTilt: Math.sin(t * 1.6 + ph) * .05 + whisper * .12 * side + shock * (i % 2 ? .06 : -.06), lean: whisper * .08 * side + Math.sin(t * .7 + ph) * .015,
    eye: 1 + shock * .3, brow: shock * 1.2, browAng: shock * .4, mouth: whisper ? (Math.sin(t * 14 + ph) > 0 ? 'b' : 'rest') : shock > .3 ? 'o' : 'rest', mouthOpen: shock * .5,
    px: look > 0 ? .5 : -.5, py: lerp(-.5, 0, shock), sy: breathe(t, ph), blink: blinkAt(t, 20 + i),
    aLs: lerp(-.2, -2.35, hand), aLe: lerp(-.1, -2.6, hand), aRs: .2 + Math.sin(t * 1.3 + ph) * .04, tremble: shock * .25 });
}
const E_io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
// B — close on the child's face, the observer above him
shot(2.0, 3.74, (t, lt) => {
  only(['hero', 'obs', 'c5', 'c7', 'c9']);
  setLook({ vig: .7 }); aimShadow(0, 1.5, 0, 8); setClock(t); towerRings(.15);
  warm.intensity = 40; warm.position.set(-2, 5, 4);
  cam([[2.0, [.75, 3.0, 3.6, .1, 2.65, 0, 34, 2]], [3.74, [.62, 2.92, 3.15, .1, 2.65, 0, 34, 3]]], t, { shake: .25 });
  A.hero.place(0, 1.5, .4, 1, camera);
  A.hero.draw(P({ age: .12, t, eye: 1.3, py: -.9, px: .3 + .3 * Math.sin(t * 3), brow: 1.6, browAng: .5, mouth: 'fear', mouthOpen: .2, tremble: .7, aLs: -.15, aLe: -1.6, handL: 'mitt', blink: blinkAt(t, 2) }));
  A.obs.place(1.5, 1.5, -1.6, -1, camera);
  A.obs.draw(P({ t, eye: .75, py: .8, px: -.5, brow: -.3, browAng: .35, mouth: 'grim', turn: -.4, aRs: 1.0, aRe: -.6, sy: breathe(t) }));
  staff.visible = true; staff.position.copy(A.obs.toWorld(A.obs.sk.armR[2])); staffTip.material.opacity = .6;
  dais.marks.forEach((m, i) => { m.visible = i < 5; m.material.opacity = .06; });
  ['c5', 'c7', 'c9'].forEach((k, i) => { const c = A[k], side = i ? -1 : 1; c.place(-3 + i * 3.2, 0, -5, side, camera); c.draw(crowdPose(c, i + 1, t, side)); });
});
// C — Oran from the air
shot(3.74, 7.68, (t) => {
  only([]); setLook({ fogD: .005, vig: .45 }); aimShadow(0, 0, -30, 60); cityLit(1); towerRings(1); setClock(30); tower.setOpen(0);
  cam([[3.74, [78, 62, 88, 0, 48, -70, 50, -4]], [7.68, [40, 50, 34, 0, 58, -70, 48, -2]]], t, { shake: .4 });
  embers.userData.update(t, [0, .3, 0], .8);
});
// D — the gifted: one continuous dolly along the market
shot(7.68, 12.76, (t) => {
  const x = ev([[7.68, -5.6], [9.4, -2.6], [10.96, 1.4], [12.76, 4.6]], t);
  only(['hafiz', 'sari', 'nasikh', 'c1', 'c3']);
  setLook({ vig: .68, hemi: .42, moon: 1.1, sat: 1.12, lift: [.01, .008, .04] }); aimShadow(x, 0, 17, 10); cityLit(1); towerRings(1);
  warm.intensity = 55; warm.position.set(x - 3, 2.7, 17.4); warm2.intensity = 45; warm2.position.set(x + 3.5, 2.7, 17.4);
  mkL1.intensity = 25; mkL1.position.set(x - .5, 2.3, 20); mkL2.intensity = 0;
  steam.userData.update(t, [0, .5, 0], .25); mkLampGlows.forEach((g, i) => g.material.opacity = .8 + .2 * Math.sin(t * 11 + i * 3));
  cam([[7.68, [x, 1.6, 24.6, x + .3, 1.85, 18.6, 40, 0]], [12.76, [x, 1.6, 24.6, x + .3, 1.85, 18.6, 40, 0]]], t, { shake: .35 });
  const hz = 18.6;
  // Hafiz — never forgets: memory glyphs orbit his head
  A.hafiz.place(-5.2, 0, hz, 1, camera);
  A.hafiz.draw(P({ t, glow: 1, turn: .35, eye: .9, px: .4, mouth: t < 9.4 ? 'smile' : 'rest', brow: .3, aRs: .5, aRe: -1.4, sy: breathe(t, 1), blink: blinkAt(t, 3) }));
  orbit.forEach((s, i) => { if (i > 2) { s.visible = false; return; } s.visible = true; const a = t * 2.4 + i * TAU / 3, hp = A.hafiz.toWorld(A.hafiz.sk.head); s.position.set(hp.x + Math.cos(a) * .55, hp.y + .25 + Math.sin(a * 2) * .1, hp.z + Math.sin(a) * .3); s.material.opacity = win(t, 7.6, 9.6, .2); s.material.map = s.material.map; });
  // Sari — sees 3 s ahead: golden eyes, a ghost of the cup before it falls
  A.sari.place(-1.4, 0, hz, 1, camera);
  const seeing = win(t, 9.35, 11.2, .2);
  A.sari.draw(P({ t, glow: .6 + seeing * .4, eyeGlow: seeing, turn: .2, eye: 1 + seeing * .15, px: .7, py: .3, mouth: seeing > .5 ? 'smirk' : 'rest', aRs: ev([[9.4, .2], [10.3, 1.25], [12, 1.25]], t), aRe: ev([[9.4, .1], [10.3, -.25], [12, -.25]], t), handR: 'open', sy: breathe(t, 2) }));
  // Nasikh — changes faces (palette swaps with violet flashes)
  const swaps = [11.15, 11.55, 11.95, 12.35], si = swaps.filter(x => t > x).length;
  const FACES = [DESIGNS.nasikh.pal, { ...DESIGNS.nasikh.pal, skin: '#9a6a48', skinD: '#7a5034', hair: '#ddd8cc' }, { ...DESIGNS.nasikh.pal, skin: '#f1d2b8', skinD: '#cfa889', hair: '#c0602a' }, { ...DESIGNS.nasikh.pal, skin: '#c88a64', skinD: '#a06a48', hair: '#111' }, DESIGNS.nasikh.pal];
  A.nasikh.D = { ...DESIGNS.nasikh, pal: FACES[si % 5], hair: ['curly', 'swept', 'long', 'short', 'curly'][si % 5], beard: si === 1 }; A.nasikh.sig = null;
  A.nasikh.place(2.6, 0, hz, -1, camera);
  A.nasikh.draw(P({ t, glow: .7 + .3 * (si > 0 ? 1 : 0), turn: -.25, mouth: si ? 'smile' : 'rest', aLs: .9, aLe: -2.1, sy: breathe(t, 3), blink: blinkAt(t, 4) }));
  const fl = swaps.reduce((m, s) => Math.max(m, 1 - ss((t - s) / .18) * (t > s ? 1 : 0) * 1 - (t < s ? 1 : 0)), 0);
  qs[0].visible = true; qs[0].material.map = GLOW; qs[0].material.color.set(0xc77dff); const np = A.nasikh.toWorld(A.nasikh.sk.head); qs[0].position.copy(np); qs[0].scale.setScalar(1.4); qs[0].material.opacity = cl(fl) * .9;
  A.c1.place(-3.4, 0, 14.2, 1, camera); A.c1.draw(P({ age: A.c1.D.age, t: 0, glow: 1, turn: .4 }));
  A.c3.place(5.8, 0, 14.4, -1, camera); A.c3.draw(P({ age: A.c3.D.age, t: 0, glow: 1, turn: -.4 }));
});
// E — but him: born with nothing
shot(12.76, 15.64, (t, lt) => {
  only(['hero', 'kidA', 'kidB', 'kidC']);
  setLook({ vig: .65, sat: .95 }); aimShadow(-10, 0, 8, 10); cityLit(1); towerRings(1);
  warm.intensity = 50; warm.position.set(-11, 5, 11);
  cam([[12.76, [-7.4, 1.0, 13.4, -10.4, 1.0, 8.6, 36, 0]], [15.64, [-8.0, 1.0, 12.3, -10.4, 1.05, 8.6, 34, 1]]], t, { shake: .25 });
  A.hero.place(-10.4, 0, 8.45, 1, camera);
  const touch = seg(t, 13.6, 14.3) * (1 - seg(t, 15.0, 15.5));
  A.hero.draw(P({ age: .14, t, hipDrop: 26, fLx: -30, fLy: 0, fRx: 34, fRy: 0, turn: .25, lean: .1, headTilt: .1 - touch * .1, eye: .85, py: .6 - touch * 1.2, brow: .3, browAng: .6, mouth: 'sad', aLs: lerp(-.2, -2.3, touch), aLe: lerp(-.1, -.9, touch), aRs: .5, aRe: 1.2, blink: blinkAt(t, 5) }));
  // a bench under him
  bench.visible = true; bench.position.set(-10.4, -.12, 8.1);
  // marked kids pass in front, glowing
  ['kidA', 'kidB', 'kidC'].forEach((k, i) => { const c = A[k], ph = t * 7 + i * 2, x = -12.8 + (t - 12.76) * 1.25 + i * 1.1; c.place(x, 0, 5.4 - i * .35, 1, camera); c.draw(blendPose(P({ age: c.D.age, t, glow: 1, turn: .5, mouth: 'smile', px: .5 }), walkCycle(ph, 0), 1)); });
});
const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, .45, .5), new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: .8 })); bench.position.y = .22; bench.geometry.translate(0, .22, 0); bench.castShadow = true; scene.add(bench); bench.visible = false;
// F — grows up fast; stands behind the school glass
shot(15.64, 17.90, (t) => {
  only(['hero', 'kidA', 'kidB', 'kidC', 'bully', 'c2']);
  setLook({ vig: .6 }); aimShadow(SCH.x, 0, SCH.z, 12); classLight.intensity = 22; warm2.intensity = 30; warm2.position.set(SCH.x + 3, 4, SCH.z + 4);
  const k = ss(seg(t, 15.7, 17.0));
  cam([[15.64, [SCH.x + 6.5, 1.7, SCH.z + 7.4, SCH.x + 3.2, 2.0, SCH.z, 38, 0]], [17.9, [SCH.x + 3.4, 1.75, SCH.z + 5.6, SCH.x + .3, 2.2, SCH.z, 38, -1]]], t, { shake: .3 });
  const hx = SCH.x + lerp(5.5, 1.2, ss(seg(t, 15.64, 17.2))), walking = 1 - seg(t, 17.0, 17.25);
  A.hero.place(hx, 0, SCH.z + 1.3, -1, camera);
  const pz = blendPose(P({ age: lerp(.14, .78, k), t, eye: .9, px: -.6, brow: .2, browAng: .5, mouth: 'sad', blink: blinkAt(t, 6), scarfWind: .4 * walking }), walkCycle(t * 7.5, 0), walking);
  if (t > 17.1) { const h = seg(t, 17.1, 17.45); pz.aLs = lerp(pz.aLs, -2.0, h); pz.aLe = lerp(pz.aLe, -2.6, h); pz.handL = 'open'; }
  A.hero.draw(pz);
  // a passer-by wipes past the lens while he grows (masks the age jump)
  const wx = lerp(SCH.x + 9, SCH.x - 1, seg(t, 15.95, 16.75)); A.c2.place(wx, 0, SCH.z + 4.6, -1, camera); A.c2.draw(blendPose(P({ age: 1, t, glow: 1, turn: -.5 }), walkCycle(t * 8, .2), 1)); A.c2.mesh.visible = t > 15.95 && t < 16.8;
  kidsInClass(t, false);
});
function kidsInClass(t, react) {
  const xs = { kidA: 3.0, kidB: 4.0, kidC: -3.2, bully: -1.3 };
  for (const k in xs) {
    const c = A[k]; c.place(SCH.x + xs[k], 0, SCH.z - (react ? (k === 'bully' ? 3.0 : 2.2) : 2.4), 1, camera);
    const prac = Math.sin(t * 3 + xs[k]) * .5 + .5;
    if (k === 'bully' && react) {
      const v = viseme(LIPS.bully, t), turn = seg(t, 17.85, 18.1);
      c.draw(P({ age: c.D.age, t, back: 1, aLs: lerp(-.3, -2.15, turn), aLe: lerp(-.2, -2.3, turn), handL: 'point', aRs: .3, lean: -.04 + Math.abs(Math.sin(t * 9)) * .02 * (t > 18.6 ? 1 : 0) }));
    } else c.draw(P({ age: c.D.age, t, glow: .5 + prac * .5, turn: react ? .5 : .1, px: react ? .9 : 0, py: react ? 0 : -.6, mouth: react ? (t > 18.6 ? 'd' : 'smile') : 'rest', aRs: .6 + prac * .9, aRe: -1.2, aLs: -.3, sy: react && t > 18.6 ? 1 + Math.abs(Math.sin(t * 14)) * .02 : 1 }));
  }
}
// G — reverse from inside the class: «إنت بلا فايدة»
shot(17.90, 19.66, (t) => {
  only(['hero', 'kidA', 'kidB', 'kidC', 'bully']);
  setLook({ vig: .55, tint: [.12, .06, 0, .06] }); aimShadow(SCH.x, 0, SCH.z - 2, 8); classLight.intensity = 26; warm2.intensity = 45; warm2.position.set(SCH.x + 2.5, 3.5, SCH.z + 3.5);
  cam([[17.9, [SCH.x - 2.2, 1.45, SCH.z - 5.6, SCH.x + 1.0, 1.55, SCH.z + 1.3, 40, 2]], [19.66, [SCH.x - 1.9, 1.47, SCH.z - 5.0, SCH.x + 1.05, 1.55, SCH.z + 1.3, 38, 2.5]]], t, { shake: .3 });
  A.hero.place(SCH.x + 1.2, 0, SCH.z + 1.3, 1, camera);
  A.hero.draw(P({ age: .78, t, eye: ev([[17.9, .9], [18.7, .7]], t), px: -.4, py: .2, brow: .4, browAng: .8, mouth: 'sad', aLs: -2.0, aLe: -2.6, handL: 'open', headTilt: -.06, blink: blinkAt(t, 7) }));
  kidsInClass(t, true);
});
// H — the day every gift stopped (wide, wave of dark from the tower)
shot(19.66, 23.32, (t) => {
  only([]); setLook({ fogD: .008, vig: .5 }); aimShadow(0, 0, -30, 60); tower.setOpen(0);
  const R = ev([[21.4, 0], [23.1, 200, 'in']], t); cityLit(1, R);
  towerRings(i => 1 - seg(t, 21.3 + i * .14, 21.5 + i * .14) * .95);
  cam([[19.66, [-62, 40, 48, 0, 55, -70, 46, 3]], [23.32, [-46, 46, 30, 0, 62, -70, 44, 5]]], t, { shake: .4, kick: kick(t, [21.35], .5) });
  setClock(40); embers.userData.update(t, [0, .3, 0], .8);
  tower.beacon.material.opacity = 1 - seg(t, 21.3, 22);
});
// I — Hafiz forgot his name
shot(23.32, 25.04, (t) => {
  only(['hafiz', 'c6', 'c8']); chaosLook(t); aimShadow(-3, 0, 4, 8);
  cam([[23.32, [-1.9, 1.62, 7.9, -3.2, 1.55, 4, 32, -3]], [25.04, [-2.2, 1.62, 7.2, -3.2, 1.6, 4, 32, -4]]], t, { shake: .7 });
  A.hafiz.place(-3.2, 0, 4, 1, camera);
  A.hafiz.draw(P({ t, glow: 0, turn: .3, eye: 1.2, px: Math.sin(t * 9) * .9, py: -.3, brow: 1.2, browAng: .7, mouth: 'o', aRs: .9, aRe: -1.7, aLs: -.4, aLe: -1.6, handL: 'open', tremble: .3 }));
  nameCard.visible = true; const hp = A.hafiz.toWorld(A.hafiz.sk.armR[2]); nameCard.position.copy(hp).add(V([.05, .12, .05])); nameCard.lookAt(camera.position);
  qs.forEach((s, i) => { s.visible = i < 4; s.material.map = qTex; s.material.color.set(0xffffff); const hh = A.hafiz.toWorld(A.hafiz.sk.head); const ph = (t - 23.32) * .8 + i * .25; s.position.set(hh.x + Math.sin(i * 2.1 + t) * .45, hh.y + .5 + (ph % 1) * .5, hh.z); s.material.opacity = Math.sin((ph % 1) * Math.PI) * cl((t - 23.4 - i * .15) / .2); s.scale.setScalar(.45); });
  bgPanic(t, ['c6', 'c8'], -1);
});
// J — Sari no longer sees the future
shot(25.04, 27.36, (t) => {
  only(['sari', 'c10', 'c11']); chaosLook(t); aimShadow(3, 0, 2, 8);
  cam([[25.04, [5.2, 1.6, 6.6, 3.0, 1.5, 2.2, 34, 4]], [27.36, [4.6, 1.6, 6.0, 3.0, 1.55, 2.2, 34, 3]]], t, { shake: .8 });
  const dim = seg(t, 25.3, 26.2);
  A.sari.place(3, 0, 2.2, -1, camera);
  A.sari.draw(P({ t, glow: 0, eyeGlow: 1 - dim, eye: lerp(1, 1.35, dim), px: Math.sin(t * 7) * .8, brow: dim * 1.5, browAng: .8, mouth: dim > .5 ? 'fear' : 'o', mouthOpen: .4, aRs: lerp(.3, 1.35, dim), aRe: lerp(.1, -.1, dim), aLs: lerp(-.3, 1.2, dim), aLe: lerp(-.1, .1, dim), handR: 'open', handL: 'open', tremble: dim * .8, lean: .05 }));
  bgPanic(t, ['c10', 'c11'], 1);
});
// K — Nasikh lost his face; the mirror shows nothing. Alarm bells
shot(27.36, 29.34, (t) => {
  only(['nasikh', 'nasikhR', 'c12']); chaosLook(t, 1); aimShadow(MIR.x, 0, MIR.z, 6);
  cam([[27.36, [MIR.x + .9, 1.6, MIR.z + 4.8, MIR.x - .35, 1.4, MIR.z + .4, 36, -4]], [29.34, [MIR.x + .75, 1.6, MIR.z + 4.2, MIR.x - .35, 1.4, MIR.z + .4, 35, -5]]], t, { shake: .8 });
  const fl = ss(seg(t, 27.45, 28.3));
  A.nasikh.D = DESIGNS.nasikh; A.nasikh.sig = null;
  const pz = P({ t, glow: 0, faceless: fl, eye: 1.3, brow: 1.4, mouth: 'fear', aRs: -2.6 + .05 * Math.sin(t * 8), aRe: -2.9, aLs: 2.6, aLe: 2.9, handR: 'open', handL: 'open', turn: 0, tremble: .5 });
  A.nasikh.place(MIR.x - .75, 0, MIR.z + 1.1, 1, camera); A.nasikh.draw(pz);
  A.nasikhR.place(MIR.x + .02, .05, MIR.z - .6, -1, camera); A.nasikhR.mesh.scale.multiplyScalar(.9); A.nasikhR.mat.color.setRGB(.55, .65, .8); A.nasikhR.draw({ ...pz, faceless: 1 });
  A.c12.place(MIR.x - 3.5, 0, MIR.z - 2, 1, camera); A.c12.draw(blendPose(P({ age: A.c12.D.age, t, glow: 0, mouth: 'shout', brow: 1.5, eye: 1.3 }), walkCycle(t * 11, 1), 1));
});
function chaosLook(t, bellsOn) {
  setLook({ vig: .7, sat: 1.1, tint: [.5, 0, 0, .05 + .05 * Math.max(0, Math.sin(t * 7))] }); cityLit(.12); towerRings(.05); tower.beacon.material.opacity = 0;
  red.intensity = bellsOn ? 120 * (.5 + .5 * Math.sin(t * 8)) : 40 * (.5 + .5 * Math.sin(t * 6)); red.position.set(0, 6, 6);
  bells.forEach((b, i) => { b.piv.rotation.z = bellsOn ? Math.sin(t * 9 + i) * .45 : 0; b.rl.material.opacity = bellsOn ? .5 + .5 * Math.sin(t * 8 + i) : 0; });
  warm.intensity = 25; warm.position.set(0, 5, 8);
}
function bgPanic(t, keys, dir) { keys.forEach((k, i) => { const c = A[k], x = dir * (-6 + ((t * 3 + i * 4) % 12)); c.place(x, 0, -3 - i * 2.5, dir, camera); c.draw(blendPose(P({ age: c.D.age, t, glow: 0, mouth: 'shout', brow: 1.4, eye: 1.3, aRs: -2.4, aLs: 2.4 }), walkCycle(t * 11 + i, 1), 1)); }); }
// L — the tower door opens by itself
shot(29.34, 33.52, (t) => {
  only(['hero', ...runners.map((_, i) => 'c' + i)]); chaosLook(t, 1); aimShadow(0, 0, -50, 14);
  const open = ss(seg(t, 31.0, 32.9)); tower.setOpen(open);
  cam([[29.34, [2.2, 1.2, -37, 0, 5.2, -59, 46, 3]], [33.52, [1.4, 1.2, -39.5, 0, 5.0, -59, 44, 1]]], t, { shake: .6, kick: kick(t, [31.0], .4) });
  const turnK = seg(t, 30.2, 30.8);
  A.hero.place(.9, 0, -44.5, 1, camera);
  A.hero.draw(P({ age: .8, t, back: turnK > .5 ? 1 : 0, turn: lerp(.6, 0, turnK), eye: 1.15 + open * .15, brow: .8, mouth: open > .3 ? 'o' : 'rest', px: 0, py: -.5, aLs: -.25, aRs: .25, scarfWind: .6, blink: blinkAt(t, 8) }));
  runners.forEach((c, i) => { const x = (i % 2 ? 1 : -1) * (-7 + ((t * 4.5 + i * 3.1) % 14)); c.place(x, 0, -48 - i * 1.6, i % 2 ? 1 : -1, camera); c.draw(blendPose(P({ age: c.D.age, t, glow: 0, mouth: 'shout', brow: 1.4, eye: 1.3 }), walkCycle(t * 12 + i, 1), 1)); });
  dustBurst.material.opacity = .25 * open; dustBurst.userData.update(t, [0, .1, .8], .6);
});
// M — «تم التعرّف على مستخدم غير مصنّف» — scan
shot(33.52, 38.80, (t) => {
  only(['hero']); setLook({ vig: .6, tint: [0, .3, .4, .06] }); cityLit(.1); towerRings(.05); tower.setOpen(1); aimShadow(0, 0, -57, 8);
  cam([[33.52, [3.6, 1.55, -53.6, 0, 1.7, -57.3, 36, -2]], [38.8, [2.6, 1.6, -54.6, 0, 1.75, -57.3, 34, -3]]], t, { shake: .35 });
  const shield = seg(t, 33.8, 34.3) * (1 - seg(t, 37.9, 38.4));
  A.hero.place(0, 0, -57.3, 1, camera);
  A.hero.draw(P({ age: .8, t, turn: .35, eye: lerp(1.2, .55, shield), px: .5, brow: .8, browAng: .3, mouth: t > 37.4 ? 'o' : 'grim', aRs: lerp(.25, -2.4, shield), aRe: lerp(.1, -2.0, shield), aLs: -.3, scarfWind: .3, blink: blinkAt(t, 9) }));
  const sk = seg(t, 35.0, 37.6); scan.visible = scanGlow.visible = sk > 0 && sk < 1; scan.position.set(0, lerp(2.0, .05, sk), -57.25); scan.lookAt(camera.position.x, scan.position.y, camera.position.z); scanGlow.position.copy(scan.position); scanGlow.scale.set(3.2, .5, 1);
  cyan.intensity = 60 * win(t, 34.9, 37.8, .2); cyan.position.set(0, 7, -60); cyan.target.position.set(0, 0, -57);
  tower.doorLight.intensity = 250;
});
// N — inside: the five classes and an erased sixth
shot(38.80, 44.86, (t) => {
  hallOn(); only(['hero']);
  const lit = i => seg(t, 41.1 + i * .22, 41.4 + i * .22);
  panels.forEach((p, i) => { p.m.emissiveIntensity = i < 5 ? .1 + lit(i) * .75 : .06 + .2 * seg(t, 43.0, 44.0); p.lamp.material.opacity = i < 5 ? lit(i) : .3 * seg(t, 43, 44); p.shaft.material.opacity = i < 5 ? lit(i) * .12 : .05 * seg(t, 43, 44); });
  // camera orbit from the entrance toward the sixth panel
  const a = ev([[38.8, Math.PI * .02], [44.86, Math.PI * .45]], t), r = ev([[38.8, 11.5], [44.86, 8.0]], t);
  const look = V([0, 4.6, -6]).lerp(V([Math.sin(P6.a) * 11, 5, Math.cos(P6.a) * 11]), ss(seg(t, 41.6, 44.6)));
  cam([[0, [Math.sin(a) * r, ev([[38.8, 1.4], [44.86, 2.6]], t), 420 + Math.cos(a) * r, look.x, look.y, 420 + look.z, 46, 0]]], 0, { shake: .3 });
  const hz = ev([[38.8, 6.0], [44.86, 1.2]], t), hx = ev([[38.8, .3], [44.86, 2.6]], t), walking = 1 - seg(t, 43.6, 44.2);
  A.hero.place(hx, 0, 420 + hz, 1, camera);
  A.hero.draw(blendPose(P({ age: .8, t, turn: .3, eye: 1.1, py: -.7, px: .4, brow: .6, mouth: 'o', blink: blinkAt(t, 10) }), walkCycle(t * 6, 0), walking * .9));
  hallDust.userData.update(t, [0, .05, 0], .4);
});
function hallOn() { EXT.visible = false; HALL.visible = true; hallKey.intensity = 420; hallFill.intensity = 18; setLook({ fog: 0x120f1a, fogD: .028, hemi: .2, moon: 0, vig: .7, sat: 1.1, lift: [.008, .006, .03] }); hallDetail(T_NOW, false); }
// O — the carved sentence
shot(44.86, 50.50, (t) => {
  hallOn(); only([]);
  panels.forEach((p, i) => { p.m.emissiveIntensity = i < 5 ? .7 : .35; p.lamp.material.opacity = i < 5 ? 1 : .35; p.shaft.material.opacity = i < 5 ? .1 : .05; });
  const c = carve.position, n = V([-c.x, 0, -c.z]).normalize(), sideV = V([n.z, 0, -n.x]);
  const d = ev([[44.86, 8.5], [50.5, 4.6]], t), y = ev([[44.86, 6.0], [47.0, 2.2], [50.5, 1.45]], t), side = ev([[44.86, .8], [50.5, .15]], t);
  const ly = ev([[44.86, 5.6], [47.0, 1.6], [50.5, 1.3]], t);
  cam([[0, [c.x + n.x * d + sideV.x * side, y, 420 + c.z + n.z * d + sideV.z * side, c.x, ly, 420 + c.z, 50, 0]]], 0, { shake: .2 });
  drawCarve(seg(t, 47.0, 50.4)); carve.material.emissiveIntensity = .25 + .5 * seg(t, 47, 50.4);
  hallDust.userData.update(t, [0, .05, 0], .4);
});
// P — hand on the sixth slot
shot(50.50, 52.60, (t) => {
  hallOn(); only(['hero']);
  panels.forEach((p, i) => { p.m.emissiveIntensity = i < 5 ? .7 : .35 + .8 * seg(t, 51.5, 52.4); p.lamp.material.opacity = 1; });
  const pp = P6.p.position, n = V([-pp.x, 0, -pp.z]).normalize(), sideV = V([n.z, 0, -n.x]);
  const hp = pp.clone().add(n.clone().multiplyScalar(1.05)); // hero stands 1.05 m in front of the panel
  const reach = ss(seg(t, 50.6, 51.6));
  // camera at the hero's side, 3/4
  const cpos = hp.clone().add(n.clone().multiplyScalar(2.4)).add(sideV.clone().multiplyScalar(-2.2)); cpos.y = 1.7;
  cam([[0, [cpos.x, cpos.y, 420 + cpos.z, hp.x + (pp.x - hp.x) * .45, 1.6, 420 + hp.z + (pp.z - hp.z) * .45, 46, -2]]], 0, { shake: .3, kick: kick(t, [51.62], .5) });
  A.hero.place(hp.x, 0, 420 + hp.z, 1, camera);
  A.hero.draw(P({ age: .8, t, turn: .55, eye: 1.05, px: .8, py: -.2, brow: .3, browAng: -.3, mouth: 'grim', aRs: lerp(.3, 2.1, reach), aRe: lerp(.1, -.35, reach), handR: 'open', lean: .06 * reach, scarfWind: .2 + .5 * seg(t, 51.6, 52.6) }));
  slot.material.opacity = .2 + .8 * seg(t, 51.55, 51.9); const hw = A.hero.toWorld(A.hero.sk.armR[2]); slot.position.copy(hw).sub(HALL.position); slot.scale.setScalar(.6 + 1.4 * seg(t, 51.6, 52.5));
  hallKey.intensity = 450 + 900 * seg(t, 51.6, 52.4);
});
// P2 — the whole city shakes; lines of light bind everyone to the tower
shot(52.60, 54.48, (t) => {
  EXT.visible = true; HALL.visible = false; only([]);
  setLook({ fogD: .007, vig: .5, tint: [.6, .8, 1, .05 * win(t, 52.6, 54.4, .1)] }); cityLit(.12); tower.setOpen(1);
  towerRings(i => i < 5 ? .3 + .7 * Math.abs(Math.sin(t * 12 + i)) : 0); tower.beacon.material.opacity = .7;
  elines.visible = true; elines.userData.set(seg(t, 52.65, 53.9));
  cam([[52.6, [52, 22, 34, 0, 50, -70, 50, -6]], [54.48, [46, 24, 28, 0, 54, -70, 48, -8]]], t, { shake: 3.2 * (1 - seg(t, 53.8, 54.48) * .6), kick: kick(t, [52.62, 53.2], 1.2) });
  dustBurst.material.opacity = .5; dustBurst.userData.update(t * 2, [0, .8, 0], 1.5);
  embers.userData.update(t, [0, .5, 0], 1.2);
});
// Q — red warning
shot(54.48, 59.66, (t) => {
  hallOn(); only(['hero']); setLook({ fog: 0x1e0c10, fogD: .03, hemi: .3, moon: 0, vig: .75, tint: [.5, 0, 0, .1] });
  panels.forEach((p, i) => { p.m.emissiveIntensity = i < 5 ? .3 : 1.0; p.lamp.material.opacity = .5; });
  hallRed.intensity = 300 * (.6 + .4 * Math.sin(t * 7)); hallDetail(t, true); hallKey.intensity = 500; warn.material.opacity = ss(seg(t, 54.7, 55.2)) * (.75 + .25 * Math.sin(t * 13));
  const pp = P6.p.position, n = V([-pp.x, 0, -pp.z]).normalize(), sideV = V([n.z, 0, -n.x]);
  const hp = pp.clone().add(n.clone().multiplyScalar(ev([[54.48, 1.2], [56.2, 2.6]], t)));
  const cpos = hp.clone().add(n.clone().multiplyScalar(ev([[54.48, 4.4], [59.66, 3.8]], t))).add(sideV.clone().multiplyScalar(1.1)); cpos.y = ev([[54.48, 1.25], [59.66, 1.35]], t);
  cam([[0, [cpos.x, cpos.y, 420 + cpos.z, pp.x * .8, 2.7, 420 + pp.z * .8, 52, 6]]], 0, { shake: .7, kick: kick(t, [54.5], .6) });
  const back = seg(t, 54.6, 56.2);
  A.hero.place(hp.x, 0, 420 + hp.z, -1, camera);
  A.hero.draw(blendPose(P({ age: .8, t, turn: -.2, eye: 1.3, py: -1, px: -.3, brow: 1.5, browAng: .6, mouth: 'fear', mouthOpen: .5, aRs: -.6, aRe: -.8, aLs: .6, aLe: .8, tremble: .6, lean: -.08 }), walkCycle(-t * 6, 0), back * (1 - back) * 3));
  slot.material.opacity = .6;
});
// R — the Observer behind him: «لا تلمسها!»
shot(59.66, 63.26, (t) => {
  hallOn(); only(['hero', 'obs']); setLook({ fog: 0x1e0c10, fogD: .03, hemi: .3, moon: 0, vig: .75, tint: [.4, 0, 0, .06] });
  hallRed.intensity = 160 * (.6 + .4 * Math.sin(t * 7)); warn.material.opacity = .5; hallKey.intensity = 500;
  const pp = P6.p.position, n = V([-pp.x, 0, -pp.z]).normalize(), sideV = V([n.z, 0, -n.x]);
  const hp = pp.clone().add(n.clone().multiplyScalar(2.6)), op = hp.clone().add(n.clone().multiplyScalar(4.2)).add(sideV.clone().multiplyScalar(-1.2));
  // camera between panel and hero, looking back past the hero to the observer emerging
  const cpos = hp.clone().add(n.clone().multiplyScalar(-2.2)).add(sideV.clone().multiplyScalar(1.2)); cpos.y = 1.55;
  const lk = hp.clone().lerp(op, ev([[59.66, .35], [61.5, .7]], t));
  cam([[0, [cpos.x, cpos.y, 420 + cpos.z, lk.x, 1.5, 420 + lk.z, 44, -3]]], 0, { shake: .45 });
  const tr = seg(t, 60.9, 61.4);
  A.hero.place(hp.x, 0, 420 + hp.z, -1, camera);
  A.hero.draw(P({ age: .8, t, turn: lerp(.0, -.7, tr), eye: 1.3, px: lerp(0, -.9, tr), brow: 1.4, browAng: .5, mouth: 'o', tremble: .4, blink: blinkAt(t, 11) }));
  const reveal = ss(seg(t, 59.8, 61.2)); obsLight.position.set(op.x - n.x * 1.5, 7, 420 + op.z - n.z * 1.5); obsLight.target.position.set(op.x, 1.2, 420 + op.z); obsLight.angle = .22; obsLight.intensity = 500 * reveal;
  A.obs.place(op.x, 0, 420 + op.z, 1, camera); A.obs.mat.emissiveIntensity = .05 + .25 * reveal;
  const v = viseme(LIPS.observer, t);
  A.obs.draw(P({ t, eye: 1.2, brow: 1.0, browAng: .7, mouth: t > 61.5 && t < 63.3 ? v : 'grim', aLs: lerp(-.2, .9, seg(t, 61.4, 61.9)), aLe: lerp(-.1, -.4, seg(t, 61.4, 61.9)), handL: 'open', turn: .3, px: .6, lean: .05 * seg(t, 61.4, 61.9), sy: breathe(t) }));
});
// S — the truth (close on the Observer, guilt) + flash back to the ceremony
shot(63.26, 67.08, (t) => {
  const fb = t > 65.55 && t < 66.45;
  if (fb) { // flashback: the white sixth glyph pulled out of the child
    EXT.visible = true; HALL.visible = false; only(['hero', 'obs']); setLook({ sat: .2, vig: .85, tint: [.8, .85, .95, .08], expo: .95 }); aimShadow(0, 1, 0, 8); towerRings(1); cityLit(1);
    const k = seg(t, 65.55, 66.45);
    cam([[0, [.4, 2.75, 3.5 - k * .4, .4, 2.6, 0, 34, 4]]], 0, { shake: .3 });
    A.hero.place(0, 1.5, .4, 1, camera); A.hero.draw(P({ age: .12, t: 0, eye: 1.3, py: -.9, brow: 1.6, mouth: 'fear', aLs: -.2, aRs: .2, tremble: .6 }));
    A.obs.place(1.5, 1.5, -1.6, -1, camera); A.obs.draw(P({ t: 0, eye: .75, py: .8, px: -.5, brow: -.3, mouth: 'grim', turn: -.4, aRs: 1.0, aRe: -.6 }));
    staff.visible = true; staff.position.copy(A.obs.toWorld(A.obs.sk.armR[2])); staffTip.material.opacity = 1;
    sixthPull.visible = true; sixthPull.position.lerpVectors(V([0, 2.45, .5]), staffTip.getWorldPosition(new THREE.Vector3()), E_io(k)); sixthPull.material.opacity = 1; sixthPull.scale.setScalar(.9 - k * .4);
    return;
  }
  hallOn(); only(t < 65.55 ? ['obs'] : ['hero']); setLook({ fog: 0x1e0c10, fogD: .03, hemi: .3, moon: 0, vig: .8, tint: [.3, 0, 0, .05] });
  hallRed.intensity = 120 * (.6 + .4 * Math.sin(t * 7)); warn.material.opacity = .35; hallKey.intensity = 400;
  const pp = P6.p.position, n = V([-pp.x, 0, -pp.z]).normalize(), sideV = V([n.z, 0, -n.x]);
  const hp = pp.clone().add(n.clone().multiplyScalar(2.6)), op = hp.clone().add(n.clone().multiplyScalar(4.2)).add(sideV.clone().multiplyScalar(-1.2));
  if (t < 65.55) {
    const toO = op.clone().sub(hp).normalize(); const cpos = op.clone().sub(toO.clone().multiplyScalar(ev([[63.26, 2.3], [65.55, 1.85]], t))).add(sideV.clone().multiplyScalar(.35)); cpos.y = 2.05;
    cam([[0, [cpos.x, cpos.y, 420 + cpos.z, op.x, 1.98, 420 + op.z, 34, 2]]], 0, { shake: .3 });
    obsLight.position.set(op.x + n.x * 3, 8, 420 + op.z + n.z * 3); obsLight.target.position.set(op.x, 1.5, 420 + op.z); obsLight.intensity = 900;
    A.obs.place(op.x, 0, 420 + op.z, 1, camera); A.obs.mat.emissiveIntensity = .3;
    const v = viseme(LIPS.observer, t);
    A.obs.draw(P({ t, eye: .8, py: .5, px: -.2, brow: .6, browAng: .9, mouth: v, aLs: .4, aLe: -1.2, handL: 'open', turn: .2, headTilt: -.05, sy: breathe(t) }));
  } else {
    const cpos = hp.clone().add(n.clone().multiplyScalar(1.9)).add(sideV.clone().multiplyScalar(.3)); cpos.y = 1.5;
    cam([[0, [cpos.x, cpos.y, 420 + cpos.z, hp.x, 1.42, 420 + hp.z, 32, -2]]], 0, { shake: .25 });
    A.hero.place(hp.x, 0, 420 + hp.z, 1, camera);
    A.hero.draw(P({ age: .8, t, turn: .1, eye: ev([[66.45, 1.0], [66.8, 1.35]], t), brow: 1.2, browAng: .8, mouth: 'o', tremble: .3, py: 0 }));
  }
});
// T — black + silence, then the last voice
shot(67.08, 71.78, () => { only([]); hideFx(); setLook({ fade: 1 }); });

function drawFinal(g, t) {
  if (t < 67.08) return;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (t < 69.04) { const s = SUBS.find(x => t >= x.a && t < x.b); if (s) drawSubs(g, t); return; }
  const k = ss(seg(t, 69.04, 69.5)), ig = ss(seg(t, 70.2, 71.0)), q = ss(seg(t, 71.8, 72.15)), up = ss(seg(t, 71.6, 72.0));
  // the sixth glyph ignites, then lifts to make room for the decision question
  const gy = lerp(760, 430, up), gs = lerp(1, .62, up);
  g.save(); g.globalAlpha = .2 + .8 * ig; g.shadowColor = '#bff7ff'; g.shadowBlur = 60 * ig; drawGlyph(g, 5, W / 2, gy, (150 + 20 * ig) * gs, '#eafcff', 14 * gs); g.restore();
  const gl = t < 70.2 && Math.floor(t * 30) % 5 === 0 ? 8 : 0;
  g.save(); g.translate(gl, 0);
  textBlock(g, W, [[{ w: 'تم', col: '#bff7ff', glow: '#3fd8ff' }, { w: 'إيقاظ', col: '#bff7ff', glow: '#3fd8ff' }], [{ w: 'الصنف', col: '#ffffff', glow: '#3fd8ff' }, { w: 'السادس', col: '#ffffff', glow: '#3fd8ff' }]], { y: lerp(1130, 700, up), size: lerp(132, 96, up), alpha: k, lh: 1.15 });
  g.restore();
  if (q > 0) { // decision question (world rule: every episode ends on a 1/2 choice)
    const pop = 1 + .08 * (1 - q);
    textBlock(g, W, [[{ w: 'يلمس', col: '#ffd23a', sc: pop }, { w: 'الخانة', col: '#ffffff', sc: pop }], [{ w: 'ولا', col: '#ffffff', sc: pop }, { w: 'يتركها؟', col: '#ffd23a', sc: pop }]], { y: 1040, size: 120, alpha: q, lh: 1.18 });
    const box = (x, col, n, w) => { g.save(); g.globalAlpha = q; g.fillStyle = col + '33'; g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 230, 1390, 460, 170, 28); g.fill(); g.stroke(); g.restore();
      textBlock(g, W + (x - W / 2) * 2, [[{ w: n, col }, { w, col: '#ffffff' }]], { y: 1478, size: 96, alpha: q }); };
    box(W / 2 + 250, '#5fe9ff', '1', 'يلمس'); box(W / 2 - 250, '#ff6a5a', '2', 'يترك');
    textBlock(g, W, [[{ w: 'اكتب', col: '#cfd6e6' }, { w: '1', col: '#5fe9ff' }, { w: 'أو', col: '#cfd6e6' }, { w: '2', col: '#ff6a5a' }, { w: 'بالتعليقات', col: '#cfd6e6' }]], { y: 1660, size: 66, alpha: q * .95 });
  }
}

let T_NOW = 0;
window.render = function (t) {
  T_NOW = t; tower.flicker(t); for (const p of panels) if (p.shaft) p.shaft.material.opacity = 0;
  hideFx(); EXT.visible = true; HALL.visible = false; bench.visible = false; for (const p of panels) p.m.emissiveIntensity = 0;
  tower.beacon.material.opacity = 1; warn.material.opacity = 0; hallRed.intensity = 0; obsLight.intensity = 0; A.obs.mat.emissiveIntensity = .28; A.nasikhR.mat.color.setRGB(1, 1, 1); hallKey.intensity = 0; hallFill.intensity = 0;
  const s = SH.find(x => t >= x.a && t < x.b) || SH[SH.length - 1];
  s.fn(t, t - s.a);
  stars.visible = EXT.visible; moonS.visible = EXT.visible; sky.visible = EXT.visible;
  post.render(scene, camera);
  const bl = EXT.visible ? .5 : .62; comp.frame(post.U.fade.value > .99 ? 0 : bl);
  const g = comp.g;
  // flash on shot changes that need a beat (white 4-frame flash after the hook / impact)
  for (const [ft, a] of [[2.0, .5], [52.6, .9], [65.55, .8], [66.45, .6]]) { const f = (t - ft) * 30; if (f >= 0 && f < 4) { g.fillStyle = `rgba(255,255,255,${a * (1 - f / 4)})`; g.fillRect(0, 0, W, H); } }
  if (t < 67.08) { drawTitle(g, t); drawSubs(g, t); }
  drawFinal(g, t);
};
window.grab = (t, q = .9) => { window.render(t); return comp.out.toDataURL('image/jpeg', q); };
window.DUR = DUR;
await document.fonts.load('80px Big');
window.ready = true;
