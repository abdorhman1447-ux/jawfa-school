// Render contact-sheet stills at given times: node stills.js out_dir t1 t2 ...
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [out, ...rest] = process.argv.slice(2);
  const page = rest[0].endsWith('.html') ? rest.shift() : 'episode1.html'; const ts = rest;
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => console.log('page:', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.join(__dirname, page));
  await p.evaluate(() => window.filmReady);
  for (const t of ts) {
    const d = await p.evaluate(t => { renderFrame(+t); return document.getElementById('c').toDataURL('image/jpeg', 0.8); }, t);
    fs.writeFileSync(path.join(out, `t${t}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})();
