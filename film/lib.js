// Shared drawing library for «البئر المقفلة» films: textures, characters, props.
'use strict';
const W = 1080, H = 1920, FPS = 24;
let DURATION = 72;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* ---------- math & noise ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const ease = (t, a, b) => smooth((t - a) / (b - a));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(i, s) { let h = Math.imul(i ^ (s * 374761393), 668265263); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise1(x, s = 1) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u); }
function fbm(x, s = 1, o = 4) { let v = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { v += a * noise1(x * f, s + k * 17); f *= 2; a *= 0.5; } return v; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* ---------- pre-rendered textures ---------- */
const TEX = {};
function buildTextures() {
  // fog: soft cloud blobs
  for (const [name, col, seed] of [['fog', '150,168,195', 3], ['fog2', '120,140,170', 9], ['fogDay', '200,205,210', 5]]) {
    const c = mk(1400, 1400), g = c.getContext('2d'), r = rng(seed);
    for (let i = 0; i < 260; i++) {
      const x = r() * 1400, y = r() * 1400, rad = 60 + r() * 260, a = 0.025 + r() * 0.05;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    TEX[name] = c;
  }
  // grain
  TEX.grain = [];
  for (let k = 0; k < 8; k++) {
    const c = mk(540, 960), g = c.getContext('2d'), d = g.createImageData(540, 960), r = rng(100 + k);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); TEX.grain.push(c);
  }
  // rust / iron texture
  {
    const c = mk(1200, 1200), g = c.getContext('2d'), r = rng(42);
    g.fillStyle = '#2b2420'; g.fillRect(0, 0, 1200, 1200);
    for (let i = 0; i < 2600; i++) {
      const x = r() * 1200, y = r() * 1200, rad = 4 + r() * (r() < 0.1 ? 90 : 26);
      const hue = r(); const col = hue < 0.45 ? `rgba(${110 + r() * 60},${50 + r() * 30},${20 + r() * 15},` : hue < 0.8 ? `rgba(${55 + r() * 25},${45 + r() * 20},${40 + r() * 15},` : `rgba(${150 + r() * 50},${80 + r() * 30},${30},`;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, col + (0.15 + r() * 0.35) + ')'); gr.addColorStop(1, col + '0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // pits
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(15,10,8,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * 1200, r() * 1200, 0.6 + r() * 2.4, 0, 7); g.fill(); }
    // scratches
    g.strokeStyle = 'rgba(190,150,110,0.08)';
    for (let i = 0; i < 120; i++) { g.lineWidth = 0.5 + r() * 1.5; g.beginPath(); const x = r() * 1200, y = r() * 1200, a = r() * 6.3, l = 20 + r() * 120; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    TEX.rust = c;
  }
  // stone wall texture (Baha dry-stone)
  {
    const c = mk(1200, 1200), g = c.getContext('2d'), r = rng(7);
    g.fillStyle = '#1d1b1a'; g.fillRect(0, 0, 1200, 1200);
    let y = 0;
    while (y < 1200) {
      const rh = 26 + r() * 30; let x = -r() * 60;
      while (x < 1200) {
        const sw = 50 + r() * 110, sh = rh - 3 - r() * 5, v = 70 + r() * 55;
        g.fillStyle = `rgb(${v + 12},${v + 4},${v - 6})`;
        g.beginPath(); g.moveTo(x + 3, y + 2 + r() * 3); g.lineTo(x + sw - 3, y + 2 + r() * 3); g.lineTo(x + sw - 2 - r() * 4, y + sh); g.lineTo(x + 2 + r() * 4, y + sh); g.closePath(); g.fill();
        g.fillStyle = `rgba(255,240,220,${0.04 + r() * 0.06})`; g.fillRect(x + 4, y + 3, sw - 8, 3);
        x += sw;
      }
      y += rh;
    }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.25})`; g.fillRect(r() * 1200, r() * 1200, 2, 2); }
    TEX.stone = c;
  }
  // wood planks
  {
    const c = mk(600, 1000), g = c.getContext('2d'), r = rng(11);
    const pw = 100;
    for (let i = 0; i < 6; i++) {
      const v = 70 + r() * 25; g.fillStyle = `rgb(${v + 30},${v},${v - 30})`; g.fillRect(i * pw, 0, pw, 1000);
      for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(40,22,10,${0.1 + r() * 0.25})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const x0 = i * pw + r() * pw; g.moveTo(x0, 0); for (let yy = 0; yy <= 1000; yy += 50) g.lineTo(x0 + Math.sin(yy * 0.01 + k) * 4, yy); g.stroke(); }
      g.fillStyle = 'rgba(15,8,4,0.8)'; g.fillRect(i * pw, 0, 4, 1000);
    }
    TEX.wood = c;
  }
  // aged paper
  {
    const c = mk(1000, 1400), g = c.getContext('2d'), r = rng(21);
    const gr = g.createRadialGradient(500, 700, 100, 500, 700, 900);
    gr.addColorStop(0, '#e9dcbc'); gr.addColorStop(1, '#b89a68');
    g.fillStyle = gr; g.fillRect(0, 0, 1000, 1400);
    for (let i = 0; i < 300; i++) { const x = r() * 1000, y = r() * 1400, rad = 10 + r() * 80; const s = g.createRadialGradient(x, y, 0, x, y, rad); s.addColorStop(0, `rgba(120,85,40,${r() * 0.12})`); s.addColorStop(1, 'rgba(120,85,40,0)'); g.fillStyle = s; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    // folds
    g.strokeStyle = 'rgba(90,60,25,0.35)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 470); g.lineTo(1000, 462); g.moveTo(0, 935); g.lineTo(1000, 940); g.stroke();
    g.strokeStyle = 'rgba(255,250,235,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 474); g.lineTo(1000, 466); g.moveTo(0, 939); g.lineTo(1000, 944); g.stroke();
    TEX.paper = c;
  }
  // shemagh pattern
  {
    const c = mk(28, 28), g = c.getContext('2d');
    g.fillStyle = '#b3242a'; g.fillRect(0, 0, 28, 28);
    g.fillStyle = '#efe7df'; g.fillRect(0, 12, 28, 4); g.fillRect(12, 0, 4, 28);
    g.fillStyle = '#efe7df'; g.fillRect(3, 3, 5, 5); g.fillRect(20, 20, 5, 5);
    TEX.shemagh = ctx.createPattern(c, 'repeat');
  }
  // juniper trees
  TEX.juniper = [];
  for (let k = 0; k < 4; k++) {
    const c = mk(500, 700), g = c.getContext('2d'), r = rng(300 + k);
    g.fillStyle = '#0b0f12';
    g.beginPath(); g.moveTo(240, 700); g.lineTo(262, 700); g.lineTo(256, 420); g.lineTo(246, 420); g.fill();
    for (let i = 0; i < 230; i++) {
      const yy = 80 + r() * 470, spread = (1 - Math.abs(yy - 360) / 330) * 190 + 30, xx = 250 + (r() - 0.5) * 2 * spread;
      g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(xx, yy, 10 + r() * 26, 0, 7); g.fill();
    }
    g.globalAlpha = 1; TEX.juniper.push(c);
  }
}

/* ---------- shared drawing primitives ---------- */
function vignette(g, strength = 0.85, inner = 0.35) {
  const gr = g.createRadialGradient(W / 2, H / 2, H * inner * 0.6, W / 2, H / 2, H * 0.75);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${strength})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function glow(g, x, y, r, col, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.35, `rgba(${col},${a * 0.35})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function fogLayer(g, tex, t, speed, alpha, y0 = 0, scale = 1.6, h = H) {
  g.save(); g.globalAlpha = alpha;
  const tw = tex.width * scale, th = tex.height * scale;
  let ox = ((t * speed) % tw + tw) % tw;
  for (let x = -ox; x < W; x += tw) for (let y = y0 - th * 0.2; y < y0 + h; y += th) g.drawImage(tex, x, y, tw, th);
  g.restore();
}
function flicker(t, amt = 0.08, s = 1) { return 1 - amt + amt * 2 * fbm(t * 9, s, 3); }
function texFill(g, tex, path, ox = 0, oy = 0, sc = 1) {
  g.save(); g.clip(path); g.drawImage(tex, ox, oy, tex.width * sc, tex.height * sc); g.restore();
}

function drawLantern(g, x, y, s, t, lit = 1, seed = 1) {
  const f = flicker(t, 0.12, seed) * lit;
  g.save(); g.translate(x, y); g.scale(s, s);
  glow(g, 0, 10, 420, '255,170,80', 0.45 * f);
  // handle
  g.strokeStyle = '#1b130c'; g.lineWidth = 5; g.beginPath(); g.arc(0, -78, 34, Math.PI, 0); g.stroke();
  // cap
  g.fillStyle = '#2a1d12'; g.beginPath(); g.moveTo(-40, -50); g.lineTo(40, -50); g.lineTo(24, -76); g.lineTo(-24, -76); g.fill();
  // glass
  const gg = g.createRadialGradient(0, 8, 2, 0, 8, 48);
  gg.addColorStop(0, `rgba(255,236,170,${0.95 * f})`); gg.addColorStop(0.5, `rgba(255,160,60,${0.55 * f})`); gg.addColorStop(1, `rgba(120,60,20,${0.35 * f})`);
  g.fillStyle = gg; g.beginPath(); g.ellipse(0, 6, 34, 52, 0, 0, 7); g.fill();
  // flame
  const fl = 1 + 0.15 * Math.sin(t * 23 + seed) + 0.1 * Math.sin(t * 37);
  g.fillStyle = `rgba(255,250,220,${f})`; g.beginPath(); g.ellipse(0, 14 - 6 * fl, 6, 14 * fl, 0, 0, 7); g.fill();
  // frame bars
  g.strokeStyle = '#21170e'; g.lineWidth = 4;
  for (const bx of [-30, 0, 30]) { g.beginPath(); g.moveTo(bx, -50); g.lineTo(bx * 1.1, 60); g.stroke(); }
  g.fillStyle = '#2a1d12'; g.fillRect(-40, 56, 80, 14);
  g.restore();
}

// person from behind. baseline at (x,y). light: side light 0..1 from lantern side.
function drawManBack(g, x, y, s, t, opt = {}) {
  const { lantern = true, light = 1, lanternLit = 1, sway = 0 } = opt;
  g.save(); g.translate(x, y); g.scale(s, s);
  const breathe = Math.sin(t * 1.6) * 2;
  // shadow on ground
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(-20, 0, 120, 20, 0, 0, 7); g.fill();
  // thobe
  const th = g.createLinearGradient(-100, 0, 100, 0);
  th.addColorStop(0, '#7f8794'); th.addColorStop(0.6, '#c3c8cf'); th.addColorStop(1, `rgb(${200 + 40 * light},${190 + 20 * light},${170})`);
  g.fillStyle = th;
  g.beginPath(); g.moveTo(-74, 0); g.lineTo(74, 0); g.lineTo(88, -180); g.lineTo(-88, -180); g.closePath(); g.fill();
  // fold lines
  g.strokeStyle = 'rgba(60,65,75,0.35)'; g.lineWidth = 3;
  for (const fx of [-35, 8, 40]) { g.beginPath(); g.moveTo(fx * 0.9, -175); g.quadraticCurveTo(fx + 5, -90, fx * 1.05, -4); g.stroke(); }
  // jacket
  const jk = g.createLinearGradient(-100, 0, 100, 0);
  jk.addColorStop(0, '#1e140d'); jk.addColorStop(0.65, '#3d2a1b'); jk.addColorStop(1, `rgb(${90 + 60 * light},${58 + 30 * light},${32})`);
  g.fillStyle = jk;
  g.beginPath(); g.moveTo(-90, -170); g.lineTo(90, -170); g.lineTo(100, -318 + breathe); g.quadraticCurveTo(0, -342 + breathe, -100, -318 + breathe); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -330); g.lineTo(0, -172); g.stroke();
  // left arm (screen left) hanging
  g.fillStyle = '#24180f';
  g.beginPath(); g.moveTo(-100, -315 + breathe); g.quadraticCurveTo(-122, -250, -112, -175); g.lineTo(-90, -178); g.lineTo(-84, -300); g.fill();
  // right arm holding lantern out
  const ax = 150 + sway * 10, ay = -190;
  g.fillStyle = jk;
  g.beginPath(); g.moveTo(84, -318 + breathe); g.quadraticCurveTo(130, -300, ax + 8, ay); g.lineTo(ax - 14, ay + 6); g.quadraticCurveTo(110, -270, 80, -280); g.fill();
  g.fillStyle = '#8a5a3c'; g.beginPath(); g.ellipse(ax, ay + 6, 13, 16, 0, 0, 7); g.fill();
  // shemagh drape
  g.fillStyle = TEX.shemagh;
  g.beginPath();
  g.moveTo(-50, -432 + breathe); g.quadraticCurveTo(0, -458 + breathe, 50, -432 + breathe);
  g.quadraticCurveTo(80, -380, 104, -322 + breathe); g.quadraticCurveTo(40, -300, 0, -240 + breathe); g.quadraticCurveTo(-40, -300, -104, -322 + breathe);
  g.quadraticCurveTo(-80, -380, -50, -432 + breathe); g.fill();
  // shade on shemagh
  const sh = g.createLinearGradient(-100, 0, 110, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0.65)'); sh.addColorStop(0.6, 'rgba(0,0,0,0.25)'); sh.addColorStop(1, `rgba(255,170,90,${0.2 * light})`);
  g.fillStyle = sh; g.fill();
  // agal
  g.strokeStyle = '#0c0c0c'; g.lineWidth = 9;
  g.beginPath(); g.ellipse(0, -430 + breathe, 50, 11, 0, 0, 7); g.stroke();
  g.beginPath(); g.ellipse(0, -416 + breathe, 52, 11, 0, 0.1, Math.PI - 0.1); g.stroke();
  g.restore();
  if (lantern) drawLantern(g, x + (ax + 2) * s, y + (ay + 70) * s, s * 0.95, t, lanternLit, 3);
}

// man in side profile, facing right; backlit
function drawManSide(g, x, y, s, t, back = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#07080b';
  // body silhouette (thobe + jacket)
  g.beginPath();
  g.moveTo(-60, 0); g.lineTo(70, 0); g.lineTo(60, -180); g.lineTo(55, -300); g.quadraticCurveTo(40, -345, 0, -350);
  g.quadraticCurveTo(-55, -345, -62, -300); g.lineTo(-70, -180); g.closePath(); g.fill();
  // head with shemagh
  g.beginPath(); g.moveTo(-50, -330); g.quadraticCurveTo(-70, -400, -30, -450); g.quadraticCurveTo(20, -475, 48, -440);
  g.lineTo(58, -405); g.lineTo(66, -392); g.lineTo(56, -386); g.lineTo(60, -370); g.quadraticCurveTo(45, -350, 20, -345); g.quadraticCurveTo(-10, -330, -50, -330); g.fill();
  // shemagh tail down the back
  g.beginPath(); g.moveTo(-40, -440); g.quadraticCurveTo(-85, -380, -75, -280); g.lineTo(-50, -300); g.fill();
  // agal
  g.strokeStyle = '#000'; g.lineWidth = 10; g.beginPath(); g.ellipse(-4, -445, 42, 9, -0.12, 0, 7); g.stroke();
  // arm forward holding lantern (trembling)
  g.beginPath(); g.moveTo(30, -300); g.quadraticCurveTo(110, -250, 150, -210); g.lineTo(140, -195); g.quadraticCurveTo(90, -230, 20, -260); g.fill();
  // rim light on edges facing the lantern
  g.strokeStyle = 'rgba(255,170,90,0.55)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(60, -40); g.lineTo(57, -175); g.lineTo(53, -290); g.stroke();
  g.beginPath(); g.moveTo(48, -440); g.lineTo(58, -405); g.lineTo(66, -392); g.lineTo(56, -386); g.lineTo(60, -370); g.stroke();
  g.restore();
}

function drawHand(g, x, y, ang, s, skin = '#9a6848', sleeve = '#3d2a1b') {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  // sleeve comes from +x direction (right), fingers point to -x
  g.fillStyle = sleeve; g.beginPath(); g.moveTo(60, -60); g.lineTo(420, -80); g.lineTo(420, 80); g.lineTo(60, 62); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(60, -60, 18, 122);
  const sk = g.createLinearGradient(0, -60, 0, 60); sk.addColorStop(0, '#c08a64'); sk.addColorStop(1, '#5a3824');
  g.fillStyle = sk;
  g.beginPath(); g.moveTo(66, -50); g.quadraticCurveTo(-10, -58, -40, -40); g.lineTo(-40, 42); g.quadraticCurveTo(0, 56, 66, 50); g.fill();
  const fing = [[-36, -32, 70], [-40, -10, 82], [-40, 12, 78], [-36, 32, 62]];
  for (const [fx, fy, len] of fing) { g.beginPath(); g.ellipse(fx - len / 2 + 6, fy, len / 2, 10.5, 0, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(10, -56, 36, 12, -0.6, 0, 7); g.fill(); // thumb
  g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = 1.5;
  for (const [fx, fy, len] of fing) { g.beginPath(); g.moveTo(fx - len * 0.55, fy - 6); g.lineTo(fx - len * 0.55, fy + 6); g.stroke(); }
  g.restore();
}

// Baha stone tower house
function drawHouse(g, x, yb, w, h, lit, r) {
  const taper = w * 0.06;
  const p = new Path2D(); p.moveTo(x, yb); p.lineTo(x + w, yb); p.lineTo(x + w - taper, yb - h); p.lineTo(x + taper, yb - h); p.closePath();
  g.save(); g.clip(p);
  g.drawImage(TEX.stone, x - 100, yb - h - 50, 1200 * 0.7, 1200 * 0.7);
  g.fillStyle = lit ? 'rgba(255,190,120,0.05)' : 'rgba(10,20,40,0.72)'; g.fillRect(x - 10, yb - h - 10, w + 20, h + 20);
  g.restore();
  // white quartz triangles band near top
  g.fillStyle = lit ? 'rgba(240,230,210,0.9)' : 'rgba(120,135,160,0.55)';
  const n = Math.max(3, Math.floor(w / 34)), tw = (w - 2 * taper) / n;
  for (let i = 0; i < n; i++) { const tx = x + taper + i * tw; g.beginPath(); g.moveTo(tx, yb - h + 34); g.lineTo(tx + tw / 2, yb - h + 12); g.lineTo(tx + tw, yb - h + 34); g.fill(); }
  // windows
  const rows = Math.floor(h / 120);
  for (let k = 0; k < rows; k++) for (let j = 0; j < 2; j++) {
    const wx = x + w * (0.27 + j * 0.36), wy = yb - h + 80 + k * 115;
    g.fillStyle = '#050608'; g.fillRect(wx, wy, 18, 34);
    if (r && r() < 0.12) { glow(g, wx + 9, wy + 17, 50, '255,160,70', 0.4); g.fillStyle = 'rgba(255,170,80,0.85)'; g.fillRect(wx, wy, 18, 34); }
  }
}

/* ---------- reusable scenes ---------- */
// Close-up: rusty iron well cover with hasp, chain and big padlock
function sceneLock(g, t, o = {}) {
  const { zoom = 1, cx = W / 2, cy = H * 0.5, lightX = 120, lightY = 1100, lightA = 1 } = o;
  g.save();
  g.translate(cx, cy); g.scale(zoom, zoom); g.translate(-W / 2, -H * 0.5);
  g.drawImage(TEX.rust, -200, -100, 1500, 2150);
  // rivets & plate seam
  g.fillStyle = 'rgba(10,6,4,0.7)'; g.fillRect(-200, 1500, 1500, 18);
  for (let i = 0; i < 8; i++) { const rx = 40 + i * 150; g.fillStyle = '#1a120d'; g.beginPath(); g.arc(rx, 1480, 16, 0, 7); g.fill(); g.fillStyle = 'rgba(200,140,90,0.25)'; g.beginPath(); g.arc(rx - 4, 1475, 6, 0, 7); g.fill(); }
  // hasp plate
  g.fillStyle = '#1f1712'; g.fillRect(440, 520, 200, 380);
  g.strokeStyle = 'rgba(180,120,70,0.25)'; g.lineWidth = 3; g.strokeRect(440, 520, 200, 380);
  g.fillStyle = '#0e0a07'; g.beginPath(); g.ellipse(540, 600, 46, 56, 0, 0, 7); g.fill(); // staple hole
  // chain links draped across
  for (let i = 0; i < 12; i++) {
    const k = i / 11, chx = lerp(-60, 1140, k), chy = 640 + Math.sin(k * Math.PI) * 220 - (k > 0.35 && k < 0.65 ? 40 : 0);
    g.save(); g.translate(chx, chy); g.rotate(i % 2 ? 0.25 : -0.25 + (i % 2) * 1.57);
    g.strokeStyle = '#140e0a'; g.lineWidth = 22; g.beginPath(); g.ellipse(0, 0, i % 2 ? 46 : 18, i % 2 ? 22 : 40, 0, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(170,100,55,0.45)'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -3, i % 2 ? 44 : 16, i % 2 ? 20 : 38, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.restore();
  }
  // padlock shackle
  g.strokeStyle = '#120d09'; g.lineWidth = 52; g.lineCap = 'butt';
  g.beginPath(); g.moveTo(420, 1000); g.lineTo(420, 820); g.arc(540, 820, 120, Math.PI, 0); g.lineTo(660, 1000); g.stroke();
  g.strokeStyle = 'rgba(200,130,80,0.35)'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(404, 980); g.lineTo(404, 820); g.arc(540, 820, 136, Math.PI, Math.PI * 1.45); g.stroke();
  // padlock body
  const bx = 330, by = 960, bw = 420, bh = 400;
  const body = new Path2D(); body.roundRect(bx, by, bw, bh, 46);
  g.save(); g.clip(body); g.drawImage(TEX.rust, -300, 300, 1600, 1600);
  const bg = g.createLinearGradient(bx, 0, bx + bw, 0); bg.addColorStop(0, 'rgba(255,150,80,0.25)'); bg.addColorStop(0.5, 'rgba(0,0,0,0.2)'); bg.addColorStop(1, 'rgba(0,0,0,0.65)');
  g.fillStyle = bg; g.fillRect(bx, by, bw, bh); g.restore();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 6; g.stroke(body);
  g.strokeStyle = 'rgba(220,150,90,0.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx + 30, by + 8); g.lineTo(bx + bw - 30, by + 8); g.stroke();
  // keyhole
  g.fillStyle = '#060403'; g.beginPath(); g.arc(540, 1130, 30, 0, 7); g.fill(); g.beginPath(); g.moveTo(524, 1140); g.lineTo(556, 1140); g.lineTo(566, 1230); g.lineTo(514, 1230); g.fill();
  g.strokeStyle = 'rgba(200,140,90,0.35)'; g.lineWidth = 6; g.beginPath(); g.arc(540, 1150, 70, 0, 7); g.stroke();
  g.restore();
  // lantern side light + darkness
  const f = flicker(t, 0.1, 5) * lightA;
  const lg = g.createRadialGradient(lightX, lightY, 50, lightX, lightY, 1300);
  lg.addColorStop(0, `rgba(255,160,70,${0.32 * f})`); lg.addColorStop(0.5, `rgba(120,60,20,${0.1 * f})`); lg.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  const dk = g.createRadialGradient(lightX + 250, lightY - 200, 200, lightX + 250, lightY - 200, 1500);
  dk.addColorStop(0, 'rgba(0,0,0,0)'); dk.addColorStop(1, `rgba(2,4,10,${0.92 - 0.2 * f})`);
  g.fillStyle = dk; g.fillRect(0, 0, W, H);
}

// Round well (stone rim + iron cover), seen from slightly above
function drawWell(g, x, y, s, t, o = {}) {
  const { lit = 0.6 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  // stone rim cylinder
  const rim = new Path2D(); rim.ellipse(0, 0, 300, 110, 0, 0, Math.PI); rim.lineTo(-300, -10); rim.ellipse(0, -10, 300, 110, 0, Math.PI, 0, true); rim.closePath();
  const body = new Path2D(); body.moveTo(-300, -10); body.lineTo(-300, 150); body.ellipse(0, 150, 300, 110, 0, Math.PI, 0, true); body.lineTo(300, -10); body.ellipse(0, -10, 300, 110, 0, 0, Math.PI); body.closePath();
  g.save(); g.clip(body); g.drawImage(TEX.stone, -320, -150, 700, 700);
  const sg = g.createLinearGradient(-300, 0, 300, 0); sg.addColorStop(0, `rgba(255,170,90,${0.25 * lit})`); sg.addColorStop(0.5, 'rgba(0,0,0,0.2)'); sg.addColorStop(1, 'rgba(0,5,15,0.75)');
  g.fillStyle = sg; g.fillRect(-310, -130, 620, 420); g.restore();
  // top stone ring
  g.fillStyle = '#3a3532'; g.beginPath(); g.ellipse(0, -10, 312, 116, 0, 0, 7); g.fill();
  // iron cover
  const cov = new Path2D(); cov.ellipse(0, -18, 262, 94, 0, 0, 7);
  g.save(); g.clip(cov); g.drawImage(TEX.rust, -300, -140, 600, 600);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-300, -140, 600, 300); g.restore();
  g.strokeStyle = '#120c08'; g.lineWidth = 8; g.stroke(cov);
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(-250, -18); g.lineTo(250, -18); g.stroke();
  // lock blob
  g.fillStyle = '#16100b'; g.beginPath(); g.roundRect(-26, 20, 52, 50, 8); g.fill();
  g.strokeStyle = '#16100b'; g.lineWidth = 9; g.beginPath(); g.arc(0, 20, 16, Math.PI, 0); g.stroke();
  g.restore();
}


function shakeAt(t, list, amp) {
  let dx = 0, dy = 0;
  for (const k of list) { const d = t - k; if (d >= 0 && d < 0.45) { const e = Math.exp(-d * 10) * amp; dx += Math.sin(d * 90) * e; dy += Math.cos(d * 70) * e * 0.8; } }
  return [dx, dy];
}
