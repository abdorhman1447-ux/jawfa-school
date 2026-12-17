// usage: node stills.mjs <compId> <outDir> <scale> frame1 frame2 ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'node:path';
const [id, out, scale, ...frames] = process.argv.slice(2);
const root = '/home/user/jawfa-school/bob_dino';
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), enableCaching: false});
const browser = await openBrowser('chrome', {browserExecutable: '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'});
const composition = await selectComposition({serveUrl, id, puppeteerInstance: browser});
for (const f of frames) {
  await renderStill({composition, serveUrl, output: `${out}/f${String(f).padStart(4, '0')}.png`, frame: Number(f), scale: Number(scale), puppeteerInstance: browser});
}
await browser.close({silent: true});
console.log('done', frames.length);
