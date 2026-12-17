// Renders episode1.html frame by frame (deterministic time) and muxes with audio/mix.wav
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  // usage: node render.js [page.html] [audio.wav] [out.mp4]
  const page = process.argv[2] || 'episode1.html';
  const audio = process.argv[3] || path.join(__dirname, 'audio', 'mix.wav');
  const out = process.argv[4] || path.join(__dirname, 'البئر-المقفلة-الحلقة-1.mp4');
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.join(__dirname, page));
  await p.evaluate(() => window.filmReady);
  const { FPS, DURATION } = await p.evaluate(() => window.FILM);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', audio,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '256k', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(FPS * DURATION);
  for (let i = 0; i < total; i++) {
    const d = await p.evaluate(t => { renderFrame(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, i / FPS);
    if (!ff.stdin.write(Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 240 === 0) console.log(`frame ${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await b.close();
  console.log('done', out);
})();
