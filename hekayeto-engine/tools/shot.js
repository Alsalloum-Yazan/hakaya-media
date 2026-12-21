// node shot.js <times "a,b,c" | from:to:step> <outdir>  — grabs frames via canvas.toDataURL
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const spec = process.argv[2], out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  let ts = [];
  if (spec.split(':').length === 3) { const [a, b, fps] = spec.split(':').map(Number); for (let f = Math.round(a * fps); f < Math.round(b * fps); f++) ts.push([String(f).padStart(5, '0'), f / fps]); }
  else ts = spec.split(',').map(x => ['t' + (+x).toFixed(2), +x]);
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('PAGE', m.text().slice(0, 300)); });
  await pg.goto('http://127.0.0.1:8777/index.html');
  await pg.waitForFunction('window.ready===true', null, { timeout: 180000 });
  const t0 = Date.now();
  for (const [name, t] of ts) {
    const f = `${out}/${name}.jpg`; if (fs.existsSync(f)) continue;
    const d = await pg.evaluate(t => window.grab(t), t);
    fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
  }
  console.log('done', ts.length, ((Date.now() - t0) / ts.length / 1000).toFixed(2) + 's/frame');
  await br.close();
})();
