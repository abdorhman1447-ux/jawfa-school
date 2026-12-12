// مجحود بن غبّاش الزهراني: a hand-drawn (in code) documentary short. Pure function of time:
// window.seek(t) paints frame t. One beat = one second (beats.json is a 60 bpm grid), so u === t.
// Scene timing comes from timeline.json, written by audio/build_audio.py from the narration itself,
// so every picture lands on the words that describe it.
import * as M from './lib/motion.js';

const { W, H, E, clamp, lerp, prog, bump, noise1, hash01, shake } = M;
const TL = await fetch('timeline.json').then((r) => r.json());
const DISPLAY = 'Display', UI = 'UI';

// Palette: sepia documentary, one accent (ember gold).
const C = {
  night: '#120d0a', ink: '#1b130e', earth: '#3a2a1e', sand: '#c79a62', dusk: '#7a3b25',
  paper: '#f3e6cf', gold: '#e2a64a', green: '#3f5b3a', sea: '#26404a', white: '#fbf4e6',
};

// ---------------------------------------------------------------- scene table (from narration)
const L = TL.lines;
const S = {};                           // scene -> [start, end]
S.intro = [0, L[0].start];
L.forEach((l, i) => {
  const next = i + 1 < L.length ? L[i + 1].start : l.end + 0.6;
  S[l.scene] = [l.start, next];
});
S.end = [L[L.length - 1].end + 0.6, TL.duration];
const ORDER = ['intro', ...L.map((l) => l.scene), 'end'];

// ---------------------------------------------------------------- drawing helpers
const rnd = (i, seed) => hash01(i, seed);
function grad(ctx, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function sky(ctx, stops) { ctx.fillStyle = grad(ctx, stops); ctx.fillRect(0, 0, W, H); }
function glow(ctx, x, y, r, color, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
// A mountain ridge: seeded value noise, filled to the bottom.
function ridge(ctx, { seed, base, amp, color, off = 0, freq = 0.0028, rough = 0.35 }) {
  ctx.beginPath(); ctx.moveTo(-10, H + 10);
  for (let x = -10; x <= W + 10; x += 8) {
    const X = (x + off) * freq;
    const y = base - amp * (0.55 * (noise1(X, seed) + 1) + rough * noise1(X * 4.3, seed + 5) + 0.12 * noise1(X * 13, seed + 9));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 10, H + 10); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
const ridgeY = (x, { seed, base, amp, off = 0, freq = 0.0028, rough = 0.35 }) => {
  const X = (x + off) * freq;
  return base - amp * (0.55 * (noise1(X, seed) + 1) + rough * noise1(X * 4.3, seed + 5) + 0.12 * noise1(X * 13, seed + 9));
};
// Zahran stone tower house: tapering stone block, pale quartz bands, small windows, crenellations.
function tower(ctx, x, y, w, h, stone, band, lit = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.44, y - h); ctx.lineTo(x + w * 0.44, y - h); ctx.lineTo(x + w / 2, y);
  ctx.closePath(); ctx.fillStyle = stone; ctx.fill();
  ctx.clip();
  ctx.fillStyle = band;
  for (let k = 1; k < 5; k++) ctx.fillRect(x - w, y - h * (k / 5) - 3, w * 2, Math.max(2, h * 0.025));
  for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c += 2) {
    ctx.fillStyle = lit > 0 && (r + c) % 2 ? `rgba(255,190,90,${lit})` : 'rgba(10,6,4,0.75)';
    ctx.fillRect(x + c * w * 0.18 - w * 0.05, y - h * (0.25 + r * 0.25), w * 0.1, h * 0.08);
  }
  ctx.restore();
  ctx.fillStyle = stone;
  const n = 5, cw = (w * 0.88) / (n * 2 - 1);
  for (let i = 0; i < n; i++) ctx.fillRect(x - w * 0.44 + i * 2 * cw, y - h - cw * 1.2, cw, cw * 1.2);
}
// Terraced fields: curved strokes following the slope.
function terraces(ctx, cx, cy, wid, rows, color, a = 0.55) {
  ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = a; ctx.lineWidth = 3;
  for (let i = 0; i < rows; i++) {
    const y = cy + i * 26, w = wid * (0.4 + i / rows);
    ctx.beginPath(); ctx.moveTo(cx - w / 2, y + 10); ctx.quadraticCurveTo(cx, y - 14, cx + w / 2, y + 10); ctx.stroke();
  }
  ctx.restore();
}
// A man in thobe and shemagh, seen from the front. (x, y) = feet on the ground; s = scale (1 ≈ 190 px).
function man(ctx, x, y, s, o = {}) {
  const col = o.color || C.ink;
  const ph = o.walk ?? null;
  const bob = ph === null ? 0 : Math.abs(Math.sin(ph)) * 4 * s;
  const sway = ph === null ? 0 : Math.sin(ph) * 7 * s;
  const wind = o.wind ?? 0;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(s, s);
  if (o.lean) ctx.rotate(o.lean);
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  // rifle slung across the back
  if (o.rifle) { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-34, -40); ctx.lineTo(30, -176); ctx.stroke(); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-34, -40); ctx.lineTo(-24, -62); ctx.stroke(); }
  // arms
  ctx.lineWidth = 15;
  const swing = ph === null ? 0 : Math.sin(ph) * 0.25;
  const handL = o.held ? [30, -100] : [-24 - 14 - swing * 20, -78];
  const handR = o.crate ? [34, -196] : o.handOut || o.held ? [62, -104] : [24 + 14 + swing * 20, -78];
  for (const [sx, hd] of [[-24, handL], [24, handR]]) {
    ctx.beginPath(); ctx.moveTo(sx, -138); ctx.lineTo(hd[0], hd[1]); ctx.stroke();
  }
  // thobe
  ctx.beginPath();
  ctx.moveTo(-25, -148); ctx.lineTo(25, -148);
  ctx.lineTo(31 + sway * 0.3, -8); ctx.quadraticCurveTo(0, -2, -31 + sway * 0.3, -8);
  ctx.closePath(); ctx.fill();
  // feet
  ctx.beginPath(); ctx.ellipse(-12 + sway * 0.6, -3, 11, 5, 0, 0, 7); ctx.ellipse(12 - sway * 0.6, -3, 11, 5, 0, 0, 7); ctx.fill();
  // head + shemagh drape
  ctx.beginPath(); ctx.arc(0, -166, 14, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -186); ctx.quadraticCurveTo(-22, -180, -27, -150 + wind * 2);
  ctx.lineTo(-30 - wind * 14, -128 + Math.abs(wind) * 6); ctx.lineTo(-14, -140);
  ctx.lineTo(14, -140); ctx.lineTo(30 + wind * 18, -126 - wind * 4); ctx.lineTo(27, -150);
  ctx.quadraticCurveTo(22, -180, 0, -186); ctx.fill();
  if (o.agal !== false) { ctx.lineWidth = 4; ctx.strokeStyle = o.agalColor || 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(0, -178, 16, 4, 0, 0, 7); ctx.stroke(); }
  if (o.beard) { ctx.fillStyle = o.beard; ctx.beginPath(); ctx.moveTo(-10, -162); ctx.quadraticCurveTo(0, -136, 10, -162); ctx.fill(); }
  // ammunition crate carried on the shoulder
  if (o.crate) {
    ctx.fillStyle = o.crateColor || '#6a4a2c'; ctx.fillRect(-6, -228, 64, 42);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(-6, -228, 64, 42);
    ctx.beginPath(); ctx.moveTo(-6, -207); ctx.lineTo(58, -207); ctx.stroke();
  }
  if (o.held) { // crate held out in both hands
    ctx.fillStyle = o.crateColor || '#5b4128'; ctx.fillRect(18, -120, 62, 40);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(18, -120, 62, 40);
  }
  ctx.restore();
}
// Seated elder (majlis): cross-legged, white beard, cane.
function elder(ctx, x, y, s, col, beard, talk) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(0, -18, 78, 22, 0, 0, 7); ctx.fill();                       // crossed legs
  ctx.beginPath(); ctx.moveTo(-30, -20); ctx.lineTo(-24, -118); ctx.lineTo(24, -118); ctx.lineTo(30, -20); ctx.fill(); // torso
  ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(22, -112); ctx.lineTo(52 + talk * 10, -70 - talk * 30); ctx.stroke(); // gesturing arm
  ctx.beginPath(); ctx.moveTo(-22, -112); ctx.lineTo(-48, -60); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-50, -66); ctx.lineTo(-62, 0); ctx.stroke();   // cane
  ctx.beginPath(); ctx.arc(0, -136, 14, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -156); ctx.quadraticCurveTo(-22, -150, -27, -120); ctx.lineTo(-30, -96); ctx.lineTo(-12, -110); ctx.lineTo(12, -110); ctx.lineTo(30, -96); ctx.lineTo(27, -120); ctx.quadraticCurveTo(22, -150, 0, -156); ctx.fill();
  ctx.fillStyle = beard; ctx.beginPath(); ctx.moveTo(-11, -132); ctx.quadraticCurveTo(0, -100, 11, -132); ctx.fill();
  ctx.restore();
}
function child(ctx, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0, -12, 40, 14, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-18, -12); ctx.lineTo(-14, -72); ctx.lineTo(14, -72); ctx.lineTo(18, -12); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -86, 12, 0, 7); ctx.fill();
  ctx.restore();
}
function smoke(ctx, t, x, y, n, seed, color, scale = 1) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const life = (t * 0.18 + rnd(i, seed)) % 1;
    const px = x + (rnd(i, seed + 1) - 0.5) * 120 * scale + life * 160 * scale;
    const py = y - life * 420 * scale;
    const r = (40 + life * 140) * scale * (0.6 + rnd(i, seed + 2) * 0.6);
    ctx.globalAlpha = Math.sin(life * Math.PI) * 0.35;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function dust(ctx, t, n, seed, color, a = 0.5) {
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = ((rnd(i, seed) * W + t * (20 + rnd(i, seed + 1) * 50)) % (W + 40)) - 20;
    const y = (rnd(i, seed + 2) * H + Math.sin(t * 0.7 + i) * 12) % H;
    ctx.globalAlpha = a * (0.3 + 0.7 * rnd(i, seed + 3)) * (0.6 + 0.4 * Math.sin(t * 2 + i));
    ctx.beginPath(); ctx.arc(x, y, 1 + rnd(i, seed + 4) * 2.2, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function birds(ctx, t, n, x0, y0, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const x = x0 - t * 60 - i * 46 + rnd(i, 4) * 30, y = y0 + rnd(i, 5) * 60 + Math.sin(t * 2 + i) * 6;
    const f = Math.sin(t * 9 + i * 1.7) * 7;
    ctx.beginPath(); ctx.moveTo(x - 12, y - f); ctx.quadraticCurveTo(x - 5, y - 4, x, y); ctx.quadraticCurveTo(x + 5, y - 4, x + 12, y - f); ctx.stroke();
  }
  ctx.restore();
}
function palm(ctx, x, y, h, col, t) {
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const tipX = x + h * 0.12, tipY = y - h;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * 0.02, y - h * 0.5, tipX, tipY); ctx.stroke();
  ctx.lineWidth = 6;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI + (i / 8) * Math.PI + Math.sin(t * 1.3 + i) * 0.05;
    const len = h * 0.36;
    ctx.beginPath(); ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(tipX + Math.cos(a) * len * 0.6, tipY + Math.sin(a) * len * 0.6 - 18, tipX + Math.cos(a) * len, tipY + Math.sin(a) * len * 0.5 + len * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}
function crate(ctx, x, y, w, h, c = '#6a4a2c') {
  ctx.fillStyle = c; ctx.fillRect(x, y - h, w, h);
  ctx.strokeStyle = 'rgba(20,10,4,0.6)'; ctx.lineWidth = 4; ctx.strokeRect(x, y - h, w, h);
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w, y); ctx.moveTo(x + w, y - h); ctx.lineTo(x, y); ctx.stroke();
}
function tent(ctx, x, y, w, h, c) {
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.moveTo(x - w * 0.08, y); ctx.lineTo(x, y - h * 0.55); ctx.lineTo(x + w * 0.08, y); ctx.fill();
}
// Arabic text: the browser shapes it; never split into glyphs.
function arabic(ctx, str, x, y, size, family, color, align = 'center', alpha = 1) {
  ctx.save(); ctx.direction = 'rtl'; ctx.font = `700 ${size}px ${family}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillText(str, x, y); ctx.restore();
}
// Reveal text right-to-left (Arabic reading direction) with a soft wipe.
function arabicWipe(ctx, str, x, y, size, family, color, p) {
  if (p <= 0) return;
  ctx.save(); ctx.font = `700 ${size}px ${family}`; ctx.direction = 'rtl';
  const w = ctx.measureText(str).width + 40;
  const right = x + w / 2, left = x - w / 2;
  const edge = lerp(right, left - 120, E.outCubic(p));
  const g = ctx.createLinearGradient(edge, 0, edge + 120, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.restore();
  // draw into an offscreen layer masked by the gradient
  const off = wipeLayer(); const o = off.getContext('2d');
  o.clearRect(0, 0, W, H);
  arabic(o, str, x, y, size, family, color);
  o.globalCompositeOperation = 'destination-in'; o.fillStyle = g; o.fillRect(0, 0, W, H); o.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, 0, 0);
}
let _wipe = null;
const wipeLayer = () => { if (!_wipe) { _wipe = document.createElement('canvas'); _wipe.width = W; _wipe.height = H; } return _wipe; };
// Camera: push in (log-space zoom) about a point.
function push(ctx, lt, dur, a, b, cx = W / 2, cy = H / 2) {
  const p = clamp(lt / dur); const s = a * (b / a) ** E.inOutSine(p);
  ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
}
function caption(ctx, str, lt, x = W - 110, y = 120) {   // small place/date label, top right
  const a = clamp(lt / 0.6) * clamp((5 - lt) / 0.8 + 1);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = C.gold; ctx.fillRect(x - 4, y - 44, 6, 56);
  arabic(ctx, str, x - 22, y, 38, UI, C.paper, 'right');
  ctx.restore();
}

// ---------------------------------------------------------------- scenes   (lt = seconds into the scene, d = its length)
const SCENES = {
  intro(ctx, lt, d) {
    sky(ctx, [[0, '#0d0907'], [1, '#2a1a10']]);
    glow(ctx, W / 2, H * 0.62, 900, 'rgba(226,166,74,0.25)', clamp(lt / 2));
    ridge(ctx, { seed: 3, base: H, amp: 260, color: '#1a110b', off: lt * 8 });
    dust(ctx, lt, 70, 11, C.gold, 0.5);
    arabicWipe(ctx, 'مجحود بن غبّاش الزهراني', W / 2, H * 0.47, 132, DISPLAY, C.paper, prog(lt, 0.4, 2.2));
    const p2 = prog(lt, 1.8, 2.8);
    ctx.save(); ctx.globalAlpha = p2; ctx.fillStyle = C.gold; ctx.fillRect(W / 2 - 160 * E.outCubic(p2), H * 0.535, 320 * E.outCubic(p2), 4); ctx.restore();
    arabic(ctx, 'بطلٌ من زهران · فلسطين 1948م', W / 2, H * 0.62 + (1 - E.outCubic(p2)) * 20, 50, UI, C.gold, 'center', p2);
  },
  village(ctx, lt, d) {
    ctx.save(); push(ctx, lt, d + 1, 1.0, 1.12, W * 0.55, H * 0.55);
    sky(ctx, [[0, '#2b2340'], [0.45, '#b2583a'], [0.75, '#efb46a'], [1, '#f6d79b']]);
    const sunY = lerp(H * 0.62, H * 0.44, E.outCubic(clamp(lt / d)));
    glow(ctx, W * 0.66, sunY, 520, 'rgba(255,214,140,0.85)');
    ctx.fillStyle = '#ffe3a8'; ctx.beginPath(); ctx.arc(W * 0.66, sunY, 70, 0, 7); ctx.fill();
    ridge(ctx, { seed: 21, base: H * 0.6, amp: 230, color: '#8a5a52', off: lt * 4 });
    ridge(ctx, { seed: 22, base: H * 0.72, amp: 220, color: '#5c3b33', off: lt * 8 });
    const R = { seed: 23, base: H * 0.86, amp: 190, off: 0 };
    ridge(ctx, { ...R, color: '#3a2620' });
    terraces(ctx, W * 0.3, H * 0.8, 700, 7, '#7d5a3e', 0.5);
    // the village on the near ridge
    [[0.4, 120, 230], [0.47, 96, 180], [0.53, 132, 260], [0.6, 104, 200], [0.35, 84, 150], [0.66, 90, 160]].forEach(([fx, w, h], i) => {
      const x = W * fx; tower(ctx, x, ridgeY(x, R) + 30, w, h, i % 2 ? '#2e1e18' : '#35231b', 'rgba(240,215,170,0.55)', 0.0);
    });
    birds(ctx, lt, 5, W * 0.9, H * 0.25, 'rgba(40,20,20,0.7)');
    dust(ctx, lt, 40, 5, '#ffe9c0', 0.35);
    ctx.restore();
    caption(ctx, 'الرخيلة · بلخزمر · زهران', lt);
  },
  youth(ctx, lt, d) {
    ctx.save(); push(ctx, lt, d, 1.0, 1.15, W * 0.5, H * 0.6);
    sky(ctx, [[0, '#4a2c3a'], [0.5, '#d0723f'], [1, '#f8cf87']]);
    glow(ctx, W * 0.5, H * 0.52, 700, 'rgba(255,220,150,0.9)');
    ctx.fillStyle = '#fff0c4'; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.52, 110, 0, 7); ctx.fill();
    ridge(ctx, { seed: 31, base: H * 0.8, amp: 160, color: '#6e4234', off: lt * 6 });
    // rooftop of his house, crenellated, in the foreground
    ctx.fillStyle = C.ink; ctx.fillRect(0, H * 0.78, W, H);
    for (let i = 0; i < 20; i++) ctx.fillRect(i * 110 - 10, H * 0.78 - 34, 60, 36);
    const wind = Math.sin(lt * 2.4) * 0.6 + 0.4;
    man(ctx, W * 0.5, H * 0.78, 1.9, { color: '#140d09', wind });
    ctx.restore();
    dust(ctx, lt, 30, 8, '#fff2cf', 0.35);
  },
  call(ctx, lt, d) {
    // Part 1: men around the radio; part 2: the young man rises and steps into the doorway light.
    const split = d * 0.55;
    if (lt < split) {
      ctx.save(); push(ctx, lt, split, 1.0, 1.1, W * 0.5, H * 0.55);
      sky(ctx, [[0, '#1d130d'], [1, '#3a2617']]);
      glow(ctx, W * 0.5, H * 0.42, 640, 'rgba(255,170,80,0.45)');
      // wooden shelf + radio
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(W * 0.3, H * 0.52, W * 0.4, 24);
      const rx = W * 0.5 - 150, ry = H * 0.52 - 190;
      ctx.fillStyle = '#5a3a22'; M.rrect(ctx, rx, ry, 300, 190, 26); ctx.fill();
      ctx.fillStyle = '#3a2416'; M.rrect(ctx, rx + 20, ry + 22, 160, 146, 14); ctx.fill();
      ctx.strokeStyle = '#7d5634'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(rx + 30, ry + 36 + i * 17); ctx.lineTo(rx + 170, ry + 36 + i * 17); ctx.stroke(); }
      ctx.fillStyle = '#e8c27a'; ctx.beginPath(); ctx.arc(rx + 240, ry + 70, 26, 0, 7); ctx.fill();
      ctx.fillStyle = '#c99a50'; ctx.beginPath(); ctx.arc(rx + 240, ry + 140, 20, 0, 7); ctx.fill();
      glow(ctx, rx + 240, ry + 70, 60, 'rgba(255,220,140,0.8)', 0.6 + 0.4 * Math.sin(lt * 6));
      // sound rings
      for (let k = 0; k < 4; k++) {
        const ph = (lt * 0.6 + k / 4) % 1;
        ctx.save(); ctx.globalAlpha = (1 - ph) * 0.5; ctx.strokeStyle = C.gold; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(W * 0.5, ry + 95, 170 + ph * 420, -Math.PI * 0.9, -Math.PI * 0.1); ctx.stroke(); ctx.restore();
      }
      // listeners, seated (backs to us) in the foreground
      [0.2, 0.36, 0.64, 0.8].forEach((fx, i) => elder(ctx, W * fx, H * 1.02, 1.5, '#0e0805', i % 2 ? '#0e0805' : '#0e0805', 0));
      ctx.restore();
      arabic(ctx, 'نداء نصرة فلسطين', W / 2, H * 0.16, 64, UI, C.paper, 'center', prog(lt, 0.6, 1.6));
    } else {
      const k = lt - split, dd = d - split;
      sky(ctx, [[0, '#140c08'], [1, '#22150d']]);
      // doorway of light
      const dw = 360, dh = 700, dx = W * 0.5 - dw / 2, dy = H * 0.86 - dh;
      ctx.fillStyle = grad(ctx, [[0, '#ffe2a0'], [1, '#f0a85a']], 0, dy, 0, dy + dh); ctx.fillRect(dx, dy, dw, dh);
      glow(ctx, W * 0.5, H * 0.55, 800, 'rgba(255,200,120,0.35)');
      ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#ffd690';
      ctx.beginPath(); ctx.moveTo(dx, dy + dh); ctx.lineTo(dx + dw, dy + dh); ctx.lineTo(W * 0.85, H); ctx.lineTo(W * 0.15, H); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#0d0805'; ctx.fillRect(0, H * 0.86, W, H);
      // he rises (scale grows as he walks toward the door)
      const p = E.inOutSine(clamp(k / dd));
      man(ctx, W * 0.5, lerp(H * 1.05, H * 0.86, E.outCubic(clamp(k / 1.2))), lerp(2.6, 1.7, p), { color: '#0b0604', walk: k > 1.2 ? k * 4.5 : null, rifle: true });
      const yp = prog(k, 0.3, 1.3);
      arabic(ctx, '1948م', W / 2, H * 0.22, 150, DISPLAY, C.gold, 'center', yp);
    }
  },
  name(ctx, lt, d) {
    sky(ctx, [[0, '#2a1810'], [0.6, '#8a4a2a'], [1, '#d99a5a']]);
    glow(ctx, W / 2, H * 0.78, 900, 'rgba(255,190,110,0.55)');
    ridge(ctx, { seed: 41, base: H * 0.95, amp: 120, color: '#3a2318', off: lt * 5 });
    // volunteers stepping up one by one into a line
    const n = 9;
    for (let i = 0; i < n; i++) {
      const order = Math.abs(i - 4);
      const k = E.outBack(prog(lt, 0.6 + order * 0.5, 1.4 + order * 0.5), 1.2);
      if (k <= 0) continue;
      const x = W / 2 + (i - 4) * 150;
      man(ctx, x, H * 0.95 + (1 - k) * 80, i === 4 ? 1.55 : 1.25, { color: i === 4 ? '#120a06' : '#24150d', rifle: true, wind: Math.sin(lt * 2 + i) * 0.4 });
    }
    // his name
    const p = prog(lt, 0.2, 1.6);
    ctx.save(); ctx.fillStyle = 'rgba(15,9,6,0.55)'; ctx.fillRect(0, H * 0.1, W, 300 * E.outCubic(p)); ctx.restore();
    arabicWipe(ctx, 'مجحود بن غبّاش الزهراني', W / 2, H * 0.12 + 150, 110, DISPLAY, C.paper, p);
    arabic(ctx, 'من أوائل السعوديين الذين لبّوا النداء', W / 2, H * 0.12 + 262, 44, UI, C.gold, 'center', prog(lt, 2.5, 3.5));
  },
  march(ctx, lt, d) {
    sky(ctx, [[0, '#3a2030'], [0.55, '#c0603a'], [1, '#f0b070']]);
    glow(ctx, W * 0.18, H * 0.55, 600, 'rgba(255,210,140,0.8)');
    ctx.fillStyle = '#ffe1a6'; ctx.beginPath(); ctx.arc(W * 0.18, H * 0.55, 80, 0, 7); ctx.fill();
    ridge(ctx, { seed: 51, base: H * 0.7, amp: 90, color: '#a0603e', off: lt * 30, freq: 0.0016, rough: 0.1 });
    const D = { seed: 52, base: H * 0.86, amp: 70, off: lt * 90, freq: 0.0015, rough: 0.08 };
    ridge(ctx, { ...D, color: '#6a3b26' });
    // column walking right-to-left along the dune crest
    for (let i = 0; i < 11; i++) {
      const x = W * 0.12 + i * 150 + Math.sin(i * 3.1) * 20;
      const y = ridgeY(x, D) + 6;
      man(ctx, x, y, 0.95, { color: '#2a160d', walk: lt * 5.5 + i * 0.9, rifle: i % 3 !== 1, wind: 0.5 });
    }
    // a 1940s truck at the rear
    const tx = W * 0.12 + 11 * 150 + 40, ty = ridgeY(tx, D) + 8;
    ctx.fillStyle = '#24130b'; ctx.fillRect(tx, ty - 110, 220, 80); ctx.fillRect(tx - 70, ty - 80, 80, 50);
    ctx.beginPath(); ctx.arc(tx - 20, ty - 26, 26, 0, 7); ctx.arc(tx + 160, ty - 26, 26, 0, 7); ctx.fill();
    smoke(ctx, lt, W * 0.95, ty, 8, 5, 'rgba(240,200,150,0.6)', 0.6);
    dust(ctx, lt, 60, 15, '#ffe0b0', 0.4);
    caption(ctx, 'إلى ساحات القتال', lt);
  },
  field(ctx, lt, d) {
    ctx.save(); shake(ctx, lt, 1.2, 14, 3, 0.35); shake(ctx, lt, 2.6, 10, 5, 0.3);
    sky(ctx, [[0, '#1b1414'], [0.6, '#4a2c20'], [1, '#7a4426']]);
    [[0.25, 1.2], [0.7, 2.6], [0.45, 3.4]].forEach(([fx, at]) => {
      const f = bump(lt, at, 0.35); glow(ctx, W * fx, H * 0.6, 500, 'rgba(255,170,80,0.9)', f);
    });
    smoke(ctx, lt, W * 0.25, H * 0.62, 14, 21, 'rgba(60,45,40,0.9)', 1.2);
    smoke(ctx, lt, W * 0.72, H * 0.6, 14, 22, 'rgba(70,50,40,0.9)', 1.1);
    ridge(ctx, { seed: 61, base: H * 0.72, amp: 60, color: '#2f2019', freq: 0.002 });
    // trench: sandbag line in the foreground
    ctx.fillStyle = '#4a3322'; ctx.fillRect(0, H * 0.82, W, H);
    for (let i = 0; i < 26; i++) { ctx.fillStyle = i % 2 ? '#5b402a' : '#634630'; ctx.beginPath(); ctx.ellipse(i * 80 + 20, H * 0.82, 52, 24, 0, 0, 7); ctx.fill(); }
    // him, half behind the sandbags, rifle raised
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H * 0.82); ctx.clip();
    man(ctx, W * 0.58, H * 0.98, 2.0, { color: '#140c08', rifle: true, wind: Math.sin(lt * 3) * 0.5 });
    ctx.restore();
    dust(ctx, lt, 80, 31, '#ffb070', 0.5);
    ctx.restore();
    caption(ctx, 'فلسطين 1948م', lt);
  },
  hold(ctx, lt, d) {
    ctx.save(); [1.5, 4.2, 6.8].forEach((at, i) => shake(ctx, lt, at, 12, 7 + i, 0.3));
    sky(ctx, [[0, '#1a1312'], [0.65, '#55301f'], [1, '#86492a']]);
    [[0.2, 1.5], [0.82, 4.2], [0.4, 6.8]].forEach(([fx, at]) => glow(ctx, W * fx, H * 0.62, 520, 'rgba(255,160,70,0.9)', bump(lt, at, 0.4)));
    smoke(ctx, lt, W * 0.3, H * 0.66, 16, 41, 'rgba(55,42,38,0.85)', 1.2);
    smoke(ctx, lt, W * 0.8, H * 0.64, 12, 42, 'rgba(65,48,40,0.85)', 1.0);
    const G = { seed: 71, base: H * 0.88, amp: 40, freq: 0.0018, rough: 0.1 };
    ridge(ctx, { ...G, color: '#2a1c15' });
    // comrades falling back (walking away to the right, smaller with distance)
    for (let i = 0; i < 5; i++) {
      const k = clamp((lt - 0.8 - i * 0.4) / d);
      const x = W * (0.5 + i * 0.05) + k * W * 0.5;
      man(ctx, x, ridgeY(x, G) + 4, 0.9 - k * 0.2, { color: '#2a1810', walk: lt * 5 + i, rifle: true });
    }
    // he stays, planted, facing the front (left)
    man(ctx, W * 0.3, ridgeY(W * 0.3, G) + 6, 1.45, { color: '#0e0805', rifle: true, wind: Math.sin(lt * 3) * 0.6 + 0.3 });
    glow(ctx, W * 0.3, ridgeY(W * 0.3, G) - 150, 220, 'rgba(226,166,74,0.25)');
    dust(ctx, lt, 70, 33, '#ffb070', 0.45);
    ctx.restore();
    caption(ctx, 'رفض الانسحاب من الخطوط الأمامية', lt);
  },
  ammo(ctx, lt, d) {
    ctx.save(); push(ctx, lt, d, 1.12, 1.0, W * 0.5, H * 0.7);
    sky(ctx, [[0, '#3a2516'], [1, '#8a5430']]);
    smoke(ctx, lt, W * 0.8, H * 0.7, 10, 51, 'rgba(70,50,40,0.7)', 1);
    ctx.fillStyle = '#3b281a'; ctx.fillRect(0, H * 0.8, W, H);
    // captured crates stacked
    const cs = [[0.18, 0, 0], [0.27, 0, 1], [0.36, 0, 2], [0.22, 1, 3], [0.31, 1, 4], [0.265, 2, 5]];
    cs.forEach(([fx, row, i]) => {
      const lifted = i === 5 ? E.inOutCubic(prog(lt, 2.0, 3.4)) : 0;
      if (lifted >= 1) return;
      crate(ctx, W * fx - 80, H * 0.8 - row * 120, 160, 120, i % 2 ? '#6e4c2e' : '#5d3f25');
    });
    // markings
    ctx.save(); ctx.fillStyle = 'rgba(230,200,150,0.6)'; ctx.font = '700 22px UI'; ctx.textAlign = 'center';
    ctx.fillText('7.92', W * 0.18, H * 0.8 - 50); ctx.fillText('7.92', W * 0.36, H * 0.8 - 50); ctx.restore();
    // he walks in, lifts the top crate onto his shoulder
    const walkIn = E.outCubic(prog(lt, 0, 2.0));
    const hasCrate = lt > 3.0;
    const x = lerp(W * 0.75, W * 0.5, walkIn) - (lt > 3.6 ? (lt - 3.6) * 60 : 0);
    man(ctx, x, H * 0.8, 1.7, { color: '#120a06', walk: lt < 2.0 || lt > 3.6 ? lt * 5 : null, rifle: true, crate: hasCrate, wind: 0.3 });
    if (!hasCrate && lt > 2.0) { const p = E.inOutCubic(prog(lt, 2.0, 3.0)); crate(ctx, lerp(W * 0.265 - 80, x - 10, p), lerp(H * 0.8 - 240, H * 0.8 - 1.7 * 186, p), lerp(160, 109, p), lerp(120, 71, p), '#5d3f25'); }
    ctx.restore();
    caption(ctx, 'ذخيرة غنمها من العدو', lt);
  },
  deliver(ctx, lt, d) {
    sky(ctx, [[0, '#5a3a2a'], [0.6, '#c98a52'], [1, '#e9c088']]);
    ridge(ctx, { seed: 81, base: H * 0.74, amp: 80, color: '#9a6a44', freq: 0.0018 });
    ctx.fillStyle = '#7a5434'; ctx.fillRect(0, H * 0.8, W, H);
    // army camp: tents and a pole
    tent(ctx, W * 0.16, H * 0.8, 300, 200, '#4d3a26'); tent(ctx, W * 0.33, H * 0.8, 240, 160, '#5a442c');
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(W * 0.44, H * 0.8 - 330, 8, 330);
    ctx.fillStyle = C.green; ctx.beginPath(); ctx.moveTo(W * 0.44 + 8, H * 0.8 - 330);
    for (let i = 0; i <= 10; i++) ctx.lineTo(W * 0.44 + 8 + i * 16, H * 0.8 - 330 + Math.sin(lt * 4 + i * 0.6) * 6 * (i / 10));
    for (let i = 10; i >= 0; i--) ctx.lineTo(W * 0.44 + 8 + i * 16, H * 0.8 - 230 + Math.sin(lt * 4 + i * 0.6) * 6 * (i / 10));
    ctx.fill();
    // soldiers receiving; pile grows
    man(ctx, W * 0.5, H * 0.8, 1.45, { color: '#2a1a10', handOut: lt > 2.2, agalColor: 'rgba(0,0,0,0.6)' });
    man(ctx, W * 0.42, H * 0.8, 1.35, { color: '#33200f' });
    const piles = Math.min(4, 1 + Math.floor(Math.max(0, lt - 2.6) / 0.9));
    for (let i = 0; i < piles; i++) crate(ctx, W * 0.27 + (i % 2) * 120, H * 0.8 - Math.floor(i / 2) * 90, 110, 90, i % 2 ? '#6e4c2e' : '#5d3f25');
    // he arrives from the right carrying the crate, then hands it over
    const arrive = E.outCubic(prog(lt, 0, 2.2));
    const x = lerp(W * 1.05, W * 0.63, arrive);
    man(ctx, x, H * 0.8, 1.55, { color: '#120a06', walk: lt < 2.2 ? lt * 5 : null, rifle: true, crate: lt < 2.4, held: lt >= 2.4 && lt < 3.2 });
    dust(ctx, lt, 30, 41, '#fff0d0', 0.3);
    caption(ctx, 'سلّمها للجيش السعودي', lt);
  },
  honor(ctx, lt, d) {
    sky(ctx, [[0, '#120c08'], [1, '#2a1a10']]);
    glow(ctx, W / 2, H * 0.48, 700, 'rgba(226,166,74,0.35)', clamp(lt / 1.2));
    const k = M.spring(lt - 0.3, M.SPRING.gentle);
    ctx.save(); ctx.translate(W / 2, H * 0.47); ctx.scale(lerp(0.6, 1, k), lerp(0.6, 1, k)); ctx.rotate(Math.sin(lt * 0.8) * 0.04); ctx.globalAlpha = clamp(k * 1.2);
    // ribbon
    ctx.fillStyle = C.green; ctx.beginPath(); ctx.moveTo(-70, -330); ctx.lineTo(70, -330); ctx.lineTo(40, -120); ctx.lineTo(-40, -120); ctx.fill();
    ctx.fillStyle = C.white; ctx.fillRect(-14, -330, 28, 200);
    // eight-pointed star medal
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 110 : 190; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fillStyle = grad(ctx, [[0, '#ffe3a0'], [0.5, '#d29a3c'], [1, '#8a5a1c']], -190, -190, 190, 190); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#6a4210'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 88, 0, 7); ctx.fillStyle = C.green; ctx.fill(); ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 6; ctx.stroke();
    // a sheen sweeping across
    const sx = lerp(-300, 300, (lt * 0.45) % 1);
    ctx.save(); ctx.clip(); ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(sx - 60, -200, sx + 60, 200); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,240,200,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 190, 0, 7); ctx.fill();
    ctx.restore();
    arabic(ctx, 'تقديرًا لبسالته', W / 2, H * 0.86, 76, DISPLAY, C.paper, 'center', prog(lt, 1.2, 2.2));
  },
  return(ctx, lt, d) {
    ctx.save(); push(ctx, lt, d, 1.0, 1.08, W * 0.6, H * 0.5);
    sky(ctx, [[0, '#6f8fa6'], [0.6, '#d9c7a0'], [1, '#efe2bf']]);
    glow(ctx, W * 0.75, H * 0.3, 500, 'rgba(255,240,200,0.7)');
    ridge(ctx, { seed: 91, base: H * 0.55, amp: 220, color: '#7d8a7a' });
    const R = { seed: 92, base: H * 0.74, amp: 200 };
    ridge(ctx, { ...R, color: '#4f6a45' });
    terraces(ctx, W * 0.62, H * 0.6, 800, 8, '#9cb07a', 0.6);
    [[0.58, 110, 210], [0.65, 90, 170], [0.71, 120, 240]].forEach(([fx, w, h], i) => tower(ctx, W * fx, ridgeY(W * fx, R) + 30, w, h, '#3d3027', 'rgba(250,235,200,0.6)'));
    ridge(ctx, { seed: 93, base: H * 1.02, amp: 90, color: '#33452d', freq: 0.002 });
    // path and the returning man walking toward the village
    const p = clamp(lt / d);
    man(ctx, lerp(W * 0.22, W * 0.4, p), lerp(H * 0.97, H * 0.9, p), lerp(1.3, 1.05, p), { color: '#1c140e', walk: lt * 4.5, rifle: true, wind: 0.3 });
    birds(ctx, lt, 6, W * 1.05, H * 0.18, 'rgba(40,40,40,0.65)');
    ctx.restore();
    caption(ctx, 'العودة إلى الوطن', lt);
  },
  elder(ctx, lt, d) {
    ctx.save(); push(ctx, lt, d, 1.0, 1.1, W * 0.45, H * 0.6);
    sky(ctx, [[0, '#2a1a10'], [1, '#4a2e1a']]);
    // majlis wall with carved window + lamp
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, H * 0.2, W, H * 0.6);
    ctx.fillStyle = '#3a2416'; for (let i = 0; i < 4; i++) { M.rrect(ctx, W * (0.12 + i * 0.22), H * 0.3, 160, 220, 80); ctx.fill(); }
    glow(ctx, W * 0.45, H * 0.38, 650, 'rgba(255,180,90,0.5)', 0.9 + 0.1 * Math.sin(lt * 7));
    ctx.fillStyle = '#7a2a1a'; ctx.fillRect(0, H * 0.78, W, H);             // red majlis carpet
    ctx.strokeStyle = 'rgba(230,180,90,0.45)'; ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, H * 0.82 + i * 34); ctx.lineTo(W, H * 0.82 + i * 34); ctx.stroke(); }
    // the elder, telling his story
    elder(ctx, W * 0.36, H * 0.86, 2.0, '#1a100a', '#f2ece0', Math.max(0, Math.sin(lt * 3.2)));
    // dallah + cups
    ctx.fillStyle = '#d7a94a'; ctx.beginPath(); ctx.moveTo(W * 0.55, H * 0.86); ctx.lineTo(W * 0.56, H * 0.76); ctx.lineTo(W * 0.575, H * 0.73); ctx.lineTo(W * 0.59, H * 0.76); ctx.lineTo(W * 0.6, H * 0.86); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#d7a94a'; ctx.beginPath(); ctx.moveTo(W * 0.556, H * 0.79); ctx.quadraticCurveTo(W * 0.53, H * 0.75, W * 0.52, H * 0.72); ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f4ead6'; ctx.fillRect(W * (0.62 + i * 0.025), H * 0.84, 26, 22); }
    // grandchildren listening
    [[0.72, 1.4], [0.8, 1.25], [0.88, 1.35]].forEach(([fx, s], i) => child(ctx, W * fx, H * 0.9 + i * 6, s, '#24160d'));
    ctx.restore();
    caption(ctx, 'يحدّث بما رأى', lt);
  },
  dammam(ctx, lt, d) {
    sky(ctx, [[0, '#1d2433'], [0.55, '#7a4a52'], [0.8, '#d98a5a'], [1, '#f0b878']]);
    const sunY = lerp(H * 0.56, H * 0.66, clamp(lt / d));
    glow(ctx, W * 0.5, sunY, 520, 'rgba(255,190,120,0.8)');
    ctx.fillStyle = '#ffcf90'; ctx.beginPath(); ctx.arc(W * 0.5, sunY, 72, 0, 7); ctx.fill();
    // sea
    ctx.fillStyle = grad(ctx, [[0, '#7a4a48'], [1, '#1c2a33']], 0, H * 0.66, 0, H); ctx.fillRect(0, H * 0.66, W, H);
    ctx.strokeStyle = 'rgba(255,200,140,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) { const y = H * 0.68 + i * 22, w = 220 - i * 10, x = W * 0.5 + Math.sin(lt * 1.5 + i) * 30; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke(); }
    // low coastal skyline and palms
    ctx.fillStyle = '#20171a';
    [[0.05, 60, 70], [0.1, 40, 110], [0.14, 70, 80], [0.8, 50, 120], [0.85, 80, 90], [0.92, 50, 140]].forEach(([fx, w, h]) => ctx.fillRect(W * fx, H * 0.66 - h, w, h));
    ctx.fillRect(0, H * 0.655, W * 0.22, 20); ctx.fillRect(W * 0.76, H * 0.655, W * 0.24, 20);
    palm(ctx, W * 0.24, H * 0.9, 420, '#140e10', lt); palm(ctx, W * 0.31, H * 0.95, 330, '#140e10', lt + 1);
    palm(ctx, W * 0.78, H * 0.94, 380, '#140e10', lt + 2);
    ctx.fillStyle = '#140e10'; ctx.fillRect(0, H * 0.9, W, H);
    caption(ctx, 'الدمام · 2008م', lt);
    arabic(ctx, 'رحمه الله', W / 2, H * 0.3, 96, DISPLAY, C.paper, 'center', prog(lt, 2.4, 3.6) * clamp((d - lt) / 0.8));
  },
  legacy(ctx, lt, d) {
    sky(ctx, [[0, '#2a1830'], [0.5, '#b0503a'], [1, '#f2b26a']]);
    glow(ctx, W / 2, H * 0.7, 900, 'rgba(255,200,130,0.85)');
    ctx.fillStyle = '#ffd99a'; ctx.beginPath(); ctx.arc(W / 2, H * 0.7, 120, 0, 7); ctx.fill();
    ridge(ctx, { seed: 101, base: H * 0.78, amp: 140, color: '#6a3a2e', off: lt * 3 });
    ridge(ctx, { seed: 102, base: H * 0.95, amp: 110, color: '#2a1610', off: lt * 6 });
    // his figure, tall against the sun, slowly becoming part of the light
    const a = 1 - prog(lt, d * 0.55, d);
    ctx.save(); ctx.globalAlpha = a;
    man(ctx, W / 2, H * 0.9, 2.2, { color: '#140a06', rifle: true, wind: Math.sin(lt * 2) * 0.6 + 0.4 });
    ctx.restore();
    birds(ctx, lt, 7, W * 1.1, H * 0.22, 'rgba(30,15,15,0.6)');
    dust(ctx, lt, 50, 61, '#fff0c8', 0.4);
  },
  legacy2(ctx, lt, d) {
    sky(ctx, [[0, '#1c1020'], [0.5, '#7a3428'], [1, '#d88a4e']]);
    glow(ctx, W / 2, H * 0.78, 900, 'rgba(255,170,110,0.7)');
    ridge(ctx, { seed: 101, base: H * 0.82, amp: 140, color: '#4a2620' });
    ridge(ctx, { seed: 102, base: H * 0.98, amp: 110, color: '#1a0e0a' });
    arabicWipe(ctx, 'بالدم قبل الكلمة', W / 2, H * 0.42, 150, DISPLAY, C.paper, prog(lt, 1.6, 3.0));
    dust(ctx, lt, 50, 71, '#fff0c8', 0.4);
  },
  end(ctx, lt, d) {
    sky(ctx, [[0, '#0d0907'], [1, '#1f140d']]);
    glow(ctx, W / 2, H * 0.5, 800, 'rgba(226,166,74,0.22)');
    arabic(ctx, 'مجحود بن غبّاش الزهراني', W / 2, H * 0.42, 120, DISPLAY, C.paper, 'center', prog(lt, 0.2, 1.2));
    const p = prog(lt, 0.8, 1.8);
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = C.gold; ctx.fillRect(W / 2 - 180 * p, H * 0.48, 360 * p, 4); ctx.restore();
    arabic(ctx, 'رحمه الله · من قرية الرخيلة إلى فلسطين 1948م', W / 2, H * 0.57, 46, UI, C.gold, 'center', p);
    arabic(ctx, 'كانوا مع فلسطين بالدم قبل الكلمة', W / 2, H * 0.7, 54, DISPLAY, C.paper, 'center', prog(lt, 1.8, 2.8));
    ctx.save(); ctx.globalAlpha = prog(lt, d - 1.2, d); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
};

// ---------------------------------------------------------------- subtitles (the narration, word for word)
function wrap(ctx, str, maxW) {
  if (ctx.measureText(str).width <= maxW) return [str];
  const words = str.split(' ');
  let best = [str], bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const diff = Math.abs(ctx.measureText(a).width - ctx.measureText(b).width);
    if (diff < bestDiff) { bestDiff = diff; best = [a, b]; }
  }
  return best;
}
function subtitles(ctx, t) {
  for (let i = 0; i < L.length; i++) {
    const l = L[i], next = i + 1 < L.length ? L[i + 1].start : l.end + 0.6;
    if (t < l.start - 0.15 || t > next - 0.05) continue;
    const a = clamp((t - (l.start - 0.15)) / 0.25) * clamp((next - 0.05 - t) / 0.25);
    ctx.save(); ctx.font = `700 46px ${UI}`; ctx.direction = 'rtl';
    const lines = wrap(ctx, l.text, 1500);
    const lh = 78, y0 = H - 60 - lh * lines.length;
    const w = Math.max(...lines.map((s) => ctx.measureText(s).width)) + 80;
    ctx.globalAlpha = a * 0.62; ctx.fillStyle = '#0a0604';
    M.rrect(ctx, W / 2 - w / 2, y0 - 6, w, lh * lines.length + 22, 18); ctx.fill();
    ctx.globalAlpha = a; ctx.fillStyle = '#fbf2de'; ctx.textAlign = 'center';
    lines.forEach((s, k) => ctx.fillText(s, W / 2, y0 + 56 + k * lh));
    ctx.restore();
  }
}

// ---------------------------------------------------------------- composition
const XF = 0.7;   // dissolve length between scenes
function draw(ctx, u, t) {
  let i = ORDER.findIndex((k) => t >= S[k][0] && t < S[k][1]);
  if (i < 0) i = t < S.intro[1] ? 0 : ORDER.length - 1;
  const key = ORDER[i], [a, b] = S[key];
  const lt = t - a;
  if (i > 0 && lt < XF) {
    const pk = ORDER[i - 1], [pa, pb] = S[pk];
    ctx.save(); SCENES[pk](ctx, t - pa, pb - pa); ctx.restore();
    ctx.save(); ctx.globalAlpha = E.inOutSine(lt / XF);
    const off = layer(); const o = off.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, H);
    o.save(); SCENES[key](o, lt, b - a); o.restore();
    ctx.drawImage(off, 0, 0); ctx.restore();
  } else {
    ctx.save(); SCENES[key](ctx, lt, b - a); ctx.restore();
  }
  // vignette
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (t < 0.8) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.8})`; ctx.fillRect(0, 0, W, H); }
  subtitles(ctx, t);
}
let _layer = null;
const layer = () => { if (!_layer) { _layer = document.createElement('canvas'); _layer.width = W; _layer.height = H; } return _layer; };

// film grain after motion-blur accumulation (so it isn't averaged away)
function post(ctx, u, t) {
  const f = Math.floor(t * 24);
  ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = '#fff';
  for (let i = 0; i < 900; i++) {
    const x = hash01(i, f) * W, y = hash01(i + 7777, f) * H;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 0.05; ctx.fillStyle = '#000';
  for (let i = 0; i < 900; i++) ctx.fillRect(hash01(i, f + 99) * W, hash01(i + 3131, f + 99) * H, 2, 2);
  ctx.restore();
}

M.film({
  fonts: [`700 60px ${DISPLAY}`, `700 40px ${UI}`],
  draw, post, hits: [], samples: 3, shutter: 0.5,
});
