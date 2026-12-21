// Hekayeto engine — post: world ink lines from depth jumps (outline pass), grade, vignette;
// then a cheap quarter-size bloom + Arabic overlays in a 2D canvas.
import * as THREE from 'three';

export function makePost(renderer, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 0, type: THREE.HalfFloatType });
  rt.depthTexture = new THREE.DepthTexture(W, H); rt.depthTexture.type = THREE.UnsignedIntType;
  const mat = new THREE.ShaderMaterial({
    uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, near: { value: .1 }, far: { value: 500 }, px: { value: new THREE.Vector2(1 / W, 1 / H) },
      ink: { value: 1 }, inkW: { value: 2.6 }, sat: { value: 1.08 }, lift: { value: new THREE.Vector3(.02, .02, .05) }, gain: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: .55 }, expo: { value: 1 }, tint: { value: new THREE.Vector4(0, 0, 0, 0) }, fade: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      uniform sampler2D tC; uniform sampler2D tD; uniform float near, far, ink, inkW, sat, vig, expo, fade; uniform vec2 px; uniform vec3 lift, gain; uniform vec4 tint; varying vec2 vUv;
      float lin(float d){ float z = d*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec3 c = texture2D(tC, vUv).rgb * expo;
        float d0 = texture2D(tD, vUv).r; float z0 = lin(d0);
        float e = 0.;
        if (ink > 0.) {
          vec2 o = px * inkW;
          float z1 = lin(texture2D(tD, vUv + vec2(o.x,0.)).r), z2 = lin(texture2D(tD, vUv - vec2(o.x,0.)).r);
          float z3 = lin(texture2D(tD, vUv + vec2(0.,o.y)).r), z4 = lin(texture2D(tD, vUv - vec2(0.,o.y)).r);
          float zm = min(min(z1,z2),min(z3,z4));
          float rel = (z0 - zm) / max(zm, .001);
          e = smoothstep(.018, .05, rel) * (1. - smoothstep(60., 220., zm)) * ink;
        }
        c = aces(c);
        c = mix(c, vec3(.012,.01,.016), e * .92);
        float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
        c = c * gain + lift * (1. - c);
        c = mix(c, tint.rgb, tint.a);
        vec2 q = vUv - .5; q.x *= .62; c *= 1. - vig * smoothstep(.22, .75, length(q));
        c = mix(c, vec3(0.), fade);
        gl_FragColor = vec4(pow(c, vec3(1./2.2)), 1.);
      }`,
    depthTest: false, depthWrite: false
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); const sc = new THREE.Scene(); sc.add(quad); const oc = new THREE.Camera();
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // post does the transfer
  return {
    U: mat.uniforms,
    render(scene, cam) {
      mat.uniforms.near.value = cam.near; mat.uniforms.far.value = cam.far;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(null); renderer.render(sc, oc);
    }
  };
}

// 2D compositor: webgl canvas → out canvas with bloom + overlays
export function makeComp(glCanvas, W, H) {
  const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
  const sm = document.createElement('canvas'); sm.width = W / 4; sm.height = H / 4; const sg = sm.getContext('2d');
  return {
    out, g,
    frame(bloom = .55, thr = .62) {
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none';
      g.drawImage(glCanvas, 0, 0, W, H);
      if (bloom > 0) {
        sg.filter = 'none'; sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, sm.width, sm.height);
        sg.filter = `brightness(${(.55 / thr).toFixed(2)}) contrast(3.2) saturate(1.3)`; sg.drawImage(glCanvas, 0, 0, sm.width, sm.height);
        sg.filter = 'blur(9px)'; sg.globalCompositeOperation = 'copy'; sg.drawImage(sm, 0, 0); sg.filter = 'none'; sg.globalCompositeOperation = 'source-over';
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = bloom; g.drawImage(sm, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
    }
  };
}

// ----- Arabic text overlays (shaped by Chrome; RTL) -----
export function textBlock(g, W, lines, o) {
  // lines: [[{w, col}],...] words already ordered logically; draw right-to-left
  g.save(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const fs = o.size; g.font = `${fs}px ${o.font || 'Big'}`;
  lines.forEach((ln, li) => {
    const y = o.y + li * fs * (o.lh || 1.22), sp = g.measureText(' ').width;
    const ws = ln.map(x => g.measureText(x.w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1);
    let x = W / 2 + tot / 2; // start at right edge
    ln.forEach((x0, i) => {
      const cx = x - ws[i] / 2, sc = x0.sc || 1;
      g.save(); g.translate(cx, y + (x0.dy || 0)); g.scale(sc, sc); g.globalAlpha = (o.alpha ?? 1) * (x0.a ?? 1);
      g.lineWidth = fs * .2; g.strokeStyle = o.stroke || '#0a0610'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = fs * .25; g.shadowOffsetY = fs * .06;
      g.strokeText(x0.w, 0, 0); g.shadowColor = 'transparent';
      if (x0.glow) { g.shadowColor = x0.glow; g.shadowBlur = fs * .5; }
      g.fillStyle = x0.col || '#fff'; g.fillText(x0.w, 0, 0); g.restore();
      x -= ws[i] + sp;
    });
  });
  g.restore();
}
// wrap words into lines that fit maxW
export function wrap(g, words, size, maxW, font = 'Big') {
  g.save(); g.font = `${size}px ${font}`; const sp = g.measureText(' ').width; const lines = []; let cur = [], w = 0;
  for (const x of words) { const ww = g.measureText(x.w).width; if (cur.length && w + sp + ww > maxW) { lines.push(cur); cur = []; w = 0; } cur.push(x); w += (cur.length > 1 ? sp : 0) + ww; }
  if (cur.length) lines.push(cur); g.restore(); return lines;
}
