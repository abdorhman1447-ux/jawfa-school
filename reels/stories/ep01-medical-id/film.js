// قصة فيها حيلة — الحلقة ١ «الجوال المقفول». Flat illustrated storyboard, pure function of time.
// Scene times (s) follow vo_lines.json. Characters: نورة (black abaya, beige bag), سالم (white thobe, red shemagh).
import * as M from './lib/motion.js';

const { W, H, FORMAT, E, prog, lerp, clamp, spring, SPRING, wobble, font, fill, rrect, bump, mix, hash01, TAU } = M;

const C = {
  ink: '#0B0D12', card: '#161A23', line: '#2A3040', paper: '#F4F1EA', mute: '#B8BDC9', accent: '#FFB020',
  skinN: '#D9A07A', skinS: '#C28B66', abaya: '#16171D', abayaHi: '#2B2E3A', thobe: '#F3F1EA', thobeSh: '#C9C6BD',
  shemagh: '#C8102E', beige: '#CDB38B', red: '#E5484D',
};
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;
const CX = W / 2;
const SC = [0, 4, 10, 16, 22, 30, 38, 44, 52, 56];   // scene starts (s)

const sp = (t, t0, cfg = SPRING.bouncy) => (t < t0 ? 0 : spring(t - t0, cfg));

// ------------------------------------------------------------ text
function txt(ctx, s, x, y, f, color, align = 'center', alpha = 1, dir = 'rtl') {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha);
  ctx.font = f; ctx.direction = dir; ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(s, x, y); ctx.restore();
}
// caption pill near the bottom of the safe area
function caption(ctx, t, t0, s, y = S.y + S.h - 40, size = 70, bg = 'rgba(11,13,18,0.82)', fg = C.paper) {
  const k = sp(t, t0);
  if (k <= 0.001) return;
  const f = font(size, 900, DISPLAY);
  ctx.save(); ctx.font = f; ctx.direction = 'rtl';
  const w = ctx.measureText(s).width + 80, h = size * 1.55;
  ctx.translate(CX, y); ctx.scale(lerp(0.85, 1, Math.min(k, 1.05)), lerp(0.85, 1, Math.min(k, 1.05)));
  ctx.globalAlpha = clamp(k * 1.5);
  rrect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  ctx.font = f; ctx.textAlign = 'center'; ctx.fillStyle = fg; ctx.fillText(s, 0, size * 0.36);
  ctx.restore();
}

// ------------------------------------------------------------ world
function sky(ctx, top, midc, bot, y1 = H * 0.62) {
  const g = ctx.createLinearGradient(0, 0, 0, y1);
  g.addColorStop(0, top); g.addColorStop(0.6, midc); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, y1 + 2);
}
function sun(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, 'rgba(255,214,150,0.9)'); g.addColorStop(0.25, 'rgba(255,170,110,0.35)'); g.addColorStop(1, 'rgba(255,150,100,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#FFD9A0'; ctx.fill();
}
function buildings(ctx, base, seed, color, winColor, hMin, hMax, wMin = 110, wMax = 220, lit = 0.35) {
  let x = -40, i = 0;
  while (x < W + 40) {
    const w = lerp(wMin, wMax, hash01(i, seed)), h = lerp(hMin, hMax, hash01(i + 50, seed));
    ctx.fillStyle = color; ctx.fillRect(x, base - h, w + 1, h);
    // parapet detail (najdi-style triangles on some roofs)
    if (hash01(i + 90, seed) > 0.55) {
      for (let k = 0; k < w - 20; k += 26) { ctx.beginPath(); ctx.moveTo(x + 6 + k, base - h); ctx.lineTo(x + 19 + k, base - h - 16); ctx.lineTo(x + 32 + k, base - h); ctx.fill(); }
    }
    for (let wy = base - h + 40; wy < base - 40; wy += 70) for (let wx = x + 22; wx < x + w - 40; wx += 52) {
      if (hash01(wx * 3 + wy, seed + 7) < lit) { ctx.fillStyle = winColor; ctx.fillRect(wx, wy, 22, 32); }
    }
    x += w + 8; i++;
  }
}
function lamp(ctx, x, base, h, on = 1) {
  ctx.fillStyle = '#20222C'; ctx.fillRect(x - 6, base - h, 12, h);
  ctx.fillRect(x - 6, base - h, 70, 10);
  rrect(ctx, x + 40, base - h + 6, 44, 16, 8); ctx.fill();
  if (on) {
    const g = ctx.createRadialGradient(x + 62, base - h + 20, 0, x + 62, base - h + 20, 260);
    g.addColorStop(0, 'rgba(255,200,120,0.45)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 200, base - h - 240, 520, 520);
  }
}
function street(ctx, y, t) {
  // sidewalk + road
  ctx.fillStyle = '#3A3346'; ctx.fillRect(0, y, W, 60);
  ctx.fillStyle = '#2A2535'; ctx.fillRect(0, y + 60, W, H - y - 60);
  ctx.fillStyle = '#4A4258'; ctx.fillRect(0, y, W, 8);
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#E8C77A';
  for (let x = -((t * 0) % 200); x < W; x += 200) ctx.fillRect(x, y + 260, 110, 12);
  ctx.globalAlpha = 1;
}
function shadow(ctx, x, y, w, a = 0.35) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.18, 0, 0, TAU); ctx.fill(); ctx.restore();
}

// ------------------------------------------------------------ characters (origin = feet, scale s, dir = facing ±1)
function noura(ctx, x, y, s, { dir = 1, lean = 0, phone = false, walk = 0, kneel = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.rotate(lean);
  if (kneel) {
    // abaya pooled on the ground + upright torso
    ctx.fillStyle = C.abaya; ctx.beginPath(); ctx.ellipse(0, -40, 150, 55, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-60, -60); ctx.quadraticCurveTo(-70, -260, -45, -320); ctx.lineTo(45, -320); ctx.quadraticCurveTo(75, -200, 90, -60); ctx.closePath(); ctx.fill();
    head(ctx, 0, -370);
    armPhone(ctx, phone, -320);
    ctx.restore(); return;
  }
  const sw = Math.sin(walk) * 0.08;
  // abaya: flared, hem swings while walking
  ctx.fillStyle = C.abaya; ctx.beginPath();
  ctx.moveTo(-55, -420); ctx.quadraticCurveTo(-80, -200, -95 - 20 * sw * 10, 0);
  ctx.lineTo(95 - 20 * sw * 10, 0); ctx.quadraticCurveTo(80, -200, 55, -420); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.abayaHi; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10, -400); ctx.quadraticCurveTo(20, -200, 5 + 30 * sw, -10); ctx.stroke();
  // feet
  ctx.fillStyle = '#0A0A0E';
  ctx.beginPath(); ctx.ellipse(-25 + 40 * sw, -4, 30, 10, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(30 - 40 * sw, -4, 30, 10, 0, 0, TAU); ctx.fill();
  // bag
  ctx.strokeStyle = '#8F7A57'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-30, -400); ctx.lineTo(-62, -230); ctx.stroke();
  rrect(ctx, -110, -250, 80, 70, 14); ctx.fillStyle = C.beige; ctx.fill();
  head(ctx, 0, -470);
  armPhone(ctx, phone, -410, sw);
  ctx.restore();
}
function head(ctx, x, y) {
  ctx.fillStyle = C.abaya; ctx.beginPath(); ctx.arc(x, y, 58, 0, TAU); ctx.fill();          // hijab
  ctx.beginPath(); ctx.moveTo(x - 58, y + 10); ctx.quadraticCurveTo(x - 50, y + 80, x - 20, y + 70); ctx.lineTo(x + 40, y + 70); ctx.quadraticCurveTo(x + 60, y + 40, x + 58, y + 10); ctx.fill();
  ctx.fillStyle = C.skinN; ctx.beginPath(); ctx.ellipse(x + 18, y + 6, 32, 40, 0, 0, TAU); ctx.fill();   // face
  ctx.fillStyle = '#2A1A12'; ctx.beginPath(); ctx.arc(x + 34, y - 2, 4.5, 0, TAU); ctx.fill();          // eye
  ctx.strokeStyle = '#2A1A12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 26, y - 14); ctx.lineTo(x + 42, y - 16); ctx.stroke();
}
function armPhone(ctx, phone, shoulderY, sw = 0) {
  ctx.strokeStyle = C.abaya; ctx.lineCap = 'round'; ctx.lineWidth = 36; ctx.beginPath();
  if (phone) { ctx.moveTo(20, shoulderY + 20); ctx.quadraticCurveTo(95, shoulderY + 10, 62, shoulderY - 30); }
  else { ctx.moveTo(25, shoulderY + 20); ctx.quadraticCurveTo(40 + 60 * sw, shoulderY + 140, 30 + 120 * sw, shoulderY + 220); }
  ctx.stroke();
  ctx.fillStyle = C.skinN; ctx.beginPath();
  if (phone) { rrect(ctx, 40, shoulderY - 100, 24, 74, 6); ctx.fillStyle = '#111'; ctx.fill(); ctx.fillStyle = C.skinN; ctx.beginPath(); ctx.arc(60, shoulderY - 38, 19, 0, TAU); ctx.fill(); }
  else { ctx.arc(30 + 120 * sw, shoulderY + 228, 17, 0, TAU); ctx.fill(); }
}
// سالم standing; rot rotates about the feet (π/2 ≈ fallen)
function salem(ctx, x, y, s, { dir = 1, rot = 0, smile = false, eyesClosed = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot * dir); ctx.scale(s * dir, s);
  // thobe
  ctx.fillStyle = C.thobe; ctx.beginPath();
  ctx.moveTo(-62, -430); ctx.quadraticCurveTo(-82, -200, -80, 0); ctx.lineTo(80, 0); ctx.quadraticCurveTo(82, -200, 62, -430); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.thobeSh; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -420); ctx.lineTo(0, -280); ctx.stroke();
  ctx.fillStyle = '#5A4632'; ctx.beginPath(); ctx.ellipse(-30, -4, 30, 10, 0, 0, TAU); ctx.ellipse(32, -4, 30, 10, 0, 0, TAU); ctx.fill();
  // arm
  ctx.strokeStyle = C.thobe; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(30, -400); ctx.quadraticCurveTo(70, -300, 50, -220); ctx.stroke();
  ctx.fillStyle = C.skinS; ctx.beginPath(); ctx.arc(50, -210, 16, 0, TAU); ctx.fill();
  // head: face, beard, glasses, shemagh + igal
  const hy = -480;
  ctx.fillStyle = C.skinS; ctx.beginPath(); ctx.ellipse(16, hy + 8, 34, 42, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#B9B6B0'; ctx.beginPath(); ctx.moveTo(-10, hy + 20); ctx.quadraticCurveTo(20, hy + 70, 50, hy + 22); ctx.quadraticCurveTo(30, hy + 40, -10, hy + 20); ctx.fill();
  ctx.strokeStyle = '#1C1C1C'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(34, hy + 2, 11, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(23, hy + 2); ctx.lineTo(4, hy - 2); ctx.stroke();
  if (eyesClosed) { ctx.beginPath(); ctx.moveTo(29, hy + 3); ctx.lineTo(39, hy + 3); ctx.stroke(); }
  else { ctx.fillStyle = '#1C1C1C'; ctx.beginPath(); ctx.arc(34, hy + 2, 3.5, 0, TAU); ctx.fill(); }
  if (smile) { ctx.strokeStyle = '#5A2E1E'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(30, hy + 26, 10, 0.2, Math.PI - 0.6); ctx.stroke(); }
  // shemagh (red/white check) draped
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-20, hy - 46); ctx.quadraticCurveTo(30, hy - 60, 56, hy - 30); ctx.lineTo(58, hy - 20);
  ctx.quadraticCurveTo(10, hy - 30, -6, hy + 10); ctx.quadraticCurveTo(-30, hy + 90, -70, hy + 120); ctx.lineTo(-60, hy + 40); ctx.quadraticCurveTo(-56, hy - 20, -20, hy - 46); ctx.closePath();
  ctx.fillStyle = C.paper; ctx.fill(); ctx.clip();
  ctx.strokeStyle = C.shemagh; ctx.lineWidth = 5;
  for (let k = -120; k < 120; k += 14) { ctx.beginPath(); ctx.moveTo(k - 60, hy - 80); ctx.lineTo(k + 60, hy + 140); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k + 60, hy - 80); ctx.lineTo(k - 60, hy + 140); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#121212'; rrect(ctx, -22, hy - 52, 78, 14, 7); ctx.fill();  // igal
  ctx.restore();
}

// ------------------------------------------------------------ phone close-ups
const PW = 640, PH = 1300;
function phoneFrame(ctx, x, y, s, rot, screen) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rrect(ctx, -PW / 2 - 14, -PH / 2 - 14, PW + 28, PH + 28, 104); ctx.fillStyle = '#3B4152'; ctx.fill();
  rrect(ctx, -PW / 2, -PH / 2, PW, PH, 92); ctx.fillStyle = '#05060A'; ctx.fill();
  const ix = -PW / 2 + 18, iy = -PH / 2 + 18, iw = PW - 36, ih = PH - 36;
  ctx.save(); rrect(ctx, ix, iy, iw, ih, 76); ctx.clip();
  screen(ctx, ix, iy, iw, ih);
  ctx.restore();
  rrect(ctx, -90, -PH / 2 + 40, 180, 50, 25); ctx.fillStyle = '#000'; ctx.fill();
  ctx.restore();
}
function lockIcon(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.arc(x, y - 14 * s, 18 * s, Math.PI, 0); ctx.stroke();
  rrect(ctx, x - 28 * s, y - 14 * s, 56 * s, 44 * s, 8 * s); ctx.fillStyle = color; ctx.fill();
}
function wallpaper(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#203A5C'); g.addColorStop(1, '#5A2F4F');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function scrLock(ctx, x, y, w, h) {
  wallpaper(ctx, x, y, w, h);
  lockIcon(ctx, x + w / 2, y + 150, 0.9, 'rgba(255,255,255,0.9)');
  txt(ctx, '٧:٤٢', x + w / 2, y + 400, font(200, 900, DISPLAY), '#fff', 'center', 1, 'ltr');
  txt(ctx, 'الخميس ١٤ ديسمبر', x + w / 2, y + 470, font(40, 700, UI), 'rgba(255,255,255,0.85)');
}
function scrPasscode(ctx, x, y, w, h, t, { filled = 0, shakeAt = -9, emergHi = 0 } = {}) {
  wallpaper(ctx, x, y, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y, w, h);
  txt(ctx, 'أدخل رمز الدخول', x + w / 2, y + 230, font(46, 700, UI), '#fff');
  const sh = 30 * Math.sin((t - shakeAt) * 40) * Math.exp(-(t - shakeAt) * 6) * (t > shakeAt ? 1 : 0);
  for (let i = 0; i < 6; i++) {
    const cx = x + w / 2 + (i - 2.5) * 56 + sh;
    ctx.beginPath(); ctx.arc(cx, y + 310, 15, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (i < filled) { ctx.fillStyle = '#fff'; ctx.fill(); }
  }
  const keys = ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '', '٠', ''];
  keys.forEach((k, i) => {
    if (!k) return;
    const c = i % 3, r = Math.floor(i / 3);
    const kx = x + w / 2 + (1 - c) * 175, ky = y + 500 + r * 175;   // RTL keypad order mirrored? keep standard: ١ on the left
    const kxL = x + w / 2 + (c - 1) * 175;
    ctx.beginPath(); ctx.arc(kxL, ky, 72, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    txt(ctx, k, kxL, ky + 24, font(68, 700, UI), '#fff');
    void kx;
  });
  // bottom: طوارئ (left) · إلغاء (right)
  const ey = y + h - 110;
  if (emergHi > 0) { rrect(ctx, x + 40, ey - 60, 200, 86, 43); ctx.fillStyle = `rgba(255,176,32,${0.9 * emergHi})`; ctx.fill(); }
  txt(ctx, 'طوارئ', x + 140, ey, font(44, 700, UI), emergHi > 0.5 ? C.ink : '#fff');
  txt(ctx, 'إلغاء', x + w - 130, ey, font(44, 700, UI), '#fff');
}
function scrEmergency(ctx, x, y, w, h, hi = 0) {
  ctx.fillStyle = '#0E0F13'; ctx.fillRect(x, y, w, h);
  txt(ctx, 'اتصال طوارئ', x + w / 2, y + 230, font(48, 700, UI), '#fff');
  txt(ctx, '٩٩٧', x + w / 2, y + 420, font(150, 900, DISPLAY), '#fff');
  // medical id button (top-left area like the real flow, but generic)
  rrect(ctx, x + 40, y + 560, w - 80, 120, 60); ctx.fillStyle = mix('#22252E', C.accent, hi); ctx.fill();
  ctx.save(); ctx.translate(x + w - 110, y + 620); star(ctx, 0, 0, 26, hi > 0.5 ? C.ink : C.red); ctx.restore();
  txt(ctx, 'الهوية الطبية', x + w - 160, y + 637, font(52, 900, DISPLAY), hi > 0.5 ? C.ink : C.red, 'right');
  ctx.beginPath(); ctx.arc(x + w / 2, y + h - 300, 80, 0, TAU); ctx.fillStyle = '#2EBD59'; ctx.fill();
  ctx.save(); ctx.translate(x + w / 2, y + h - 300); ctx.rotate(-0.6); rrect(ctx, -12, -36, 24, 72, 10); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
}
function star(ctx, x, y, r, color) {   // six-arm medical asterisk
  ctx.fillStyle = color;
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(x, y); ctx.rotate((k * Math.PI) / 3); rrect(ctx, -r * 0.28, -r, r * 0.56, r * 2, r * 0.12); ctx.fill(); ctx.restore(); }
}
function scrMedical(ctx, x, y, w, h, t) {
  ctx.fillStyle = '#F2F2F5'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.red; ctx.fillRect(x, y, w, 260);
  star(ctx, x + w - 90, y + 170, 34, '#fff');
  txt(ctx, 'الهوية الطبية', x + w - 150, y + 190, font(60, 900, DISPLAY), '#fff', 'right');
  // avatar + name
  ctx.beginPath(); ctx.arc(x + w - 110, y + 360, 62, 0, TAU); ctx.fillStyle = '#D9D6CF'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x + w - 110, y + 360, 62, 0, TAU); ctx.clip(); salem(ctx, x + w - 118, y + 580, 0.42); ctx.restore();
  txt(ctx, 'سالم', x + w - 200, y + 382, font(64, 900, DISPLAY), '#111', 'right');
  const rows = [
    [31.0, 'الحالات الطبية', 'السكري'],
    [32.6, 'الحساسية', 'البنسلين'],
    [34.2, 'الأدوية', 'إنسولين'],
    [35.8, 'جهة اتصال الطوارئ', 'فهد (ولده)'],
  ];
  rows.forEach(([t0, k, v], i) => {
    const p = sp(t, t0);
    if (p <= 0.001) return;
    const ry = y + 480 + i * 175;
    ctx.save(); ctx.globalAlpha = clamp(p * 1.5); ctx.translate((1 - Math.min(p, 1)) * 60, 0);
    const lit = bump(t, t0 + 0.5, 0.9);
    rrect(ctx, x + 30, ry, w - 60, 150, 28); ctx.fillStyle = mix('#FFFFFF', '#FFE7B8', lit); ctx.fill();
    txt(ctx, k, x + w - 60, ry + 55, font(34, 700, UI), '#7A7F8C', 'right');
    txt(ctx, v, x + w - 60, ry + 118, font(52, 900, DISPLAY), i === 3 ? '#1F6FEB' : '#111', 'right');
    ctx.restore();
  });
}
function finger(ctx, x, y, press, s = 1) {
  ctx.save(); ctx.translate(x, y + 30 * (1 - press)); ctx.scale(s, s);
  ctx.fillStyle = C.skinN;
  rrect(ctx, -46, 0, 92, 420, 46); ctx.fill();
  ctx.fillStyle = '#EBC3A6'; rrect(ctx, -30, 14, 60, 70, 26); ctx.fill();   // nail
  ctx.restore();
}
function ripple(ctx, x, y, t, t0) {
  const p = prog(t, t0, t0 + 0.7);
  if (p <= 0 || p >= 1) return;
  ctx.beginPath(); ctx.arc(x, y, 30 + 120 * E.outCubic(p), 0, TAU);
  ctx.lineWidth = 10 * (1 - p); ctx.strokeStyle = C.accent; ctx.globalAlpha = 1 - p; ctx.stroke(); ctx.globalAlpha = 1;
}
// screen-space position of a point given in phone-local coords
function onPhone(px, py, x, y, s, rot) {
  const c = Math.cos(rot), sn = Math.sin(rot);
  return [x + s * (px * c - py * sn), y + s * (px * sn + py * c)];
}

// ------------------------------------------------------------ scenes
function push(ctx, t, a, b, z0 = 1, z1 = 1.06, fx = CX, fy = H / 2) {
  const s = z0 * (z1 / z0) ** E.inOutSine(prog(t, a, b));
  ctx.translate(fx, fy); ctx.scale(s, s); ctx.translate(-fx, -fy);
}

function s1(ctx, t) {   // phone on asphalt, a shadow leans over
  fill(ctx, '#2B2A31');
  for (let i = 0; i < 900; i++) {   // asphalt speckle
    const x = hash01(i, 3) * W, y = hash01(i, 9) * H, r = 1 + 3 * hash01(i, 5);
    ctx.fillStyle = hash01(i, 7) > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, y, r, r);
  }
  ctx.save(); push(ctx, t, 0, 4, 1.0, 1.12);
  const glow = ctx.createRadialGradient(CX, H * 0.47, 0, CX, H * 0.47, 700);
  glow.addColorStop(0, 'rgba(120,160,255,0.25)'); glow.addColorStop(1, 'rgba(120,160,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  phoneFrame(ctx, CX, H * 0.47, 0.72, -0.22, (c, x, y, w, h) => scrLock(c, x, y, w, h));
  ctx.restore();
  // shadow of a person leaning in from the top
  const p = E.outCubic(prog(t, 0.6, 3.2));
  ctx.save(); ctx.globalAlpha = 0.75 * p; ctx.filter = 'blur(40px)'; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(CX + 160, lerp(-400, 120, p), 330, 380, 0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(CX + 90, lerp(-200, 470, p), 120, 0, TAU); ctx.fill();
  ctx.restore();
  caption(ctx, t, 2.6, 'وش بتسوي؟', S.y + S.h - 60, 96, C.accent, C.ink);
}

function duskStreet(ctx, t, groundY) {
  sky(ctx, '#1E2244', '#B5566B', '#F2A061', groundY);
  sun(ctx, W * 0.72, groundY - 160, 70);
  buildings(ctx, groundY, 11, '#4A3556', 'rgba(255,210,140,0.55)', 300, 620, 140, 260, 0.25);
  buildings(ctx, groundY, 4, '#2C2240', 'rgba(255,200,120,0.8)', 180, 420, 120, 220, 0.3);
  street(ctx, groundY, t);
  lamp(ctx, 120, groundY, 560); lamp(ctx, 840, groundY, 560);
}
function s2(ctx, t) {   // street at dusk: سالم falls, نورة runs to him
  const gy = H * 0.66;
  ctx.save(); push(ctx, t, 4, 10, 1.0, 1.08, W * 0.55, gy);
  duskStreet(ctx, t, gy);
  // Salem wobbles then falls (rotate about feet)
  const fall = E.outBounce(prog(t, 6.2, 7.0));
  const wob = t < 6.2 ? 0.04 * Math.sin((t - 4) * 5) * prog(t, 5, 6.2) : 0;
  shadow(ctx, 760, gy + 40, 150 + 170 * fall);
  salem(ctx, 760, gy + 40, 0.9, { dir: -1, rot: wob + fall * Math.PI / 2 * 0.97, eyesClosed: fall > 0.5 });
  // Noura: walks, stops, runs
  const run = prog(t, 7.0, 10);
  const nx = lerp(150, 190, prog(t, 4, 6.6)) + 190 * E.inOutCubic(run);
  shadow(ctx, nx, gy + 70, 120);
  noura(ctx, nx, gy + 70, 0.95, { dir: 1, walk: t * (run > 0 ? 14 : 7), lean: run > 0 && run < 1 ? 0.12 : 0 });
  ctx.restore();
  if (t > 6.9) {   // "!" pop above her
    const k = sp(t, 7.0);
    txt(ctx, '!', nx + 10, gy - 470 * 0.95 - 40, font(150 * Math.min(k, 1.1), 900, DISPLAY), C.accent);
  }
}
function s3(ctx, t) {   // kneeling, calling the ambulance
  const gy = H * 0.7;
  ctx.save(); push(ctx, t, 10, 16, 1.05, 1.12, CX, gy);
  sky(ctx, '#151A33', '#5B3A62', '#A35A64', gy);
  buildings(ctx, gy, 21, '#2C2240', 'rgba(255,200,120,0.7)', 250, 600, 140, 240, 0.3);
  ctx.fillStyle = '#3A3346'; ctx.fillRect(0, gy, W, H - gy);
  lamp(ctx, 900, gy, 700);
  shadow(ctx, 600, gy + 140, 330, 0.4);
  salem(ctx, 860, gy + 120, 0.85, { dir: -1, rot: Math.PI / 2 * 0.97, eyesClosed: true });
  noura(ctx, 300, gy + 150, 0.95, { dir: 1, kneel: true, phone: true });
  ctx.restore();
  // speech bubble from the phone
  const k = sp(t, 11.2);
  if (k > 0.001) {
    ctx.save(); ctx.translate(CX + 60, S.y + 210); ctx.scale(Math.min(k, 1.05), Math.min(k, 1.05)); ctx.globalAlpha = clamp(k * 1.5);
    rrect(ctx, -400, -110, 800, 220, 50); ctx.fillStyle = C.paper; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-160, 100); ctx.lineTo(-240, 190); ctx.lineTo(-90, 105); ctx.fill();
    txt(ctx, 'عنده أمراض؟', 0, -10, font(72, 900, DISPLAY), C.ink);
    txt(ctx, 'ياخذ أدوية؟', 0, 70, font(56, 700, UI), '#555A66', 'center', prog(t, 12.6, 13.2));
    ctx.restore();
    txt(ctx, 'الإسعاف', CX - 230, S.y + 80, font(40, 700, UI), C.mute, 'center', k);
  }
}
function handPhone(ctx, t, screen, { rot = -0.04, y = H * 0.46, s = 0.92 } = {}) {
  fill(ctx, '#1A1726');
  const g = ctx.createRadialGradient(CX, H * 0.4, 0, CX, H * 0.4, 1100);
  g.addColorStop(0, '#3A2D4A'); g.addColorStop(1, '#120F1A'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // hand behind phone (palm + fingers wrapping the sides)
  ctx.save(); ctx.translate(CX, y); ctx.rotate(rot);
  ctx.fillStyle = C.skinN; rrect(ctx, -380, 260 * s, 760, 900, 300); ctx.fill();
  ctx.restore();
  phoneFrame(ctx, CX, y, s, rot, screen);
  ctx.save(); ctx.translate(CX, y); ctx.rotate(rot);
  ctx.fillStyle = C.skinN;
  for (let i = 0; i < 3; i++) { rrect(ctx, PW / 2 * s - 30, (120 + i * 120) * s, 110, 96, 48); ctx.fill(); }
  ctx.restore();
}
function s4(ctx, t) {   // locked with a passcode, wrong tries
  ctx.save(); push(ctx, t, 16, 22, 1.0, 1.05);
  const filled = t < 17.5 ? Math.floor(prog(t, 16.4, 17.5) * 6) : (t < 18.2 ? 6 : Math.floor(prog(t, 19.2, 20.4) * 6));
  handPhone(ctx, t, (c, x, y, w, h) => scrPasscode(c, x, y, w, h, t, { filled, shakeAt: t < 19 ? 18.2 : 20.6 }));
  ctx.restore();
  caption(ctx, t, 16.6, 'مقفول برمز 🔒', S.y + 30, 62);
  caption(ctx, t, 19.6, 'ولا تعرف أحد من أهله…', S.y + S.h + 40, 62);
}
function s5(ctx, t) {   // طوارئ -> الهوية الطبية
  const rot = -0.04, y = H * 0.46, s = 0.92;
  const onEmerg = t >= 26.2;
  ctx.save(); push(ctx, t, 22, 30, 1.0, 1.06);
  handPhone(ctx, t, (c, x, yy, w, h) => onEmerg
    ? scrEmergency(c, x, yy, w, h, E.outCubic(prog(t, 28.6, 29.0)))
    : scrPasscode(c, x, yy, w, h, t, { emergHi: E.outCubic(prog(t, 25.0, 25.3)) }), { rot, y, s });
  // finger taps
  const [ex, ey] = onPhone(-PW / 2 + 18 + 140, PH / 2 - 18 - 110 - 14, CX, y, s, rot);
  const [mx, my] = onPhone(PW / 2 - 18 - 200, -PH / 2 + 18 + 620, CX, y, s, rot);
  ripple(ctx, ex, ey, t, 25.0); ripple(ctx, mx, my, t, 28.6);
  const fp1 = E.inOutCubic(prog(t, 23.6, 24.8)) * (1 - prog(t, 25.6, 26.2));
  const fp2 = E.inOutCubic(prog(t, 27.2, 28.4)) * (1 - prog(t, 29.2, 29.9));
  if (fp1 > 0) finger(ctx, ex, lerp(H + 100, ey - 20, fp1), bump(t, 25.0, 0.25));
  if (fp2 > 0) finger(ctx, mx, lerp(H + 100, my - 20, fp2), bump(t, 28.6, 0.25));
  ctx.restore();
  caption(ctx, t, 22.4, 'تذكّرت شي شافته مرة…', S.y + 30, 62);
}
function s6(ctx, t) {   // the medical ID card
  ctx.save(); push(ctx, t, 30, 38, 1.0, 1.06, CX, H * 0.45);
  handPhone(ctx, t, (c, x, y, w, h) => scrMedical(c, x, y, w, h, t));
  ctx.restore();
  caption(ctx, t, 30.3, 'طلع كل شي!', S.y + 30, 80, C.accent, C.ink);
}
function ambulance(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -360, -300, 520, 300, 30); ctx.fillStyle = '#F5F5F2'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(160, -300); ctx.lineTo(300, -300); ctx.lineTo(380, -160); ctx.lineTo(380, 0); ctx.lineTo(160, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9FC3E6'; ctx.beginPath(); ctx.moveTo(190, -270); ctx.lineTo(290, -270); ctx.lineTo(345, -170); ctx.lineTo(190, -170); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.red; ctx.fillRect(-360, -130, 740, 40);
  star(ctx, -100, -210, 50, C.red);
  ctx.fillStyle = '#16171D'; [-230, 260].forEach((wx) => { ctx.beginPath(); ctx.arc(wx, 0, 62, 0, TAU); ctx.fill(); });
  const on = Math.sin(t * 14) > 0;
  ctx.fillStyle = on ? '#FF3B3B' : '#7A1D1D'; rrect(ctx, -60, -340, 60, 40, 10); ctx.fill();
  ctx.fillStyle = on ? '#3B6BFF' : '#1D2A7A'; rrect(ctx, 10, -340, 60, 40, 10); ctx.fill();
  ctx.restore();
}
function s7(ctx, t) {   // ambulance arrives -> Salem fine in hospital
  if (t < 41) {
    const gy = H * 0.68;
    ctx.save(); push(ctx, t, 38, 41, 1.0, 1.05, CX, gy);
    sky(ctx, '#0C1024', '#1C2142', '#2B2E55', gy);
    buildings(ctx, gy, 31, '#161A33', 'rgba(255,200,120,0.75)', 300, 700, 140, 260, 0.35);
    ctx.fillStyle = '#26232F'; ctx.fillRect(0, gy, W, H - gy);
    const flash = Math.sin(t * 14) > 0;
    const g = ctx.createRadialGradient(CX, gy - 200, 0, CX, gy - 200, 900);
    g.addColorStop(0, flash ? 'rgba(255,60,60,0.35)' : 'rgba(60,100,255,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const ax = lerp(W + 500, CX + 60, E.outCubic(prog(t, 38, 39.4)));
    ambulance(ctx, ax, gy + 60, 1.0, t);
    ctx.restore();
    caption(ctx, t, 38.6, 'وصلوا وهم عارفين كل شي', S.y + S.h - 40, 60);
    return;
  }
  // hospital room
  fill(ctx, '#DCE6EA');
  ctx.fillStyle = '#C9D6DC'; ctx.fillRect(0, H * 0.62, W, H);
  rrect(ctx, 120, 360, 420, 520, 20); ctx.fillStyle = '#8FB4D8'; ctx.fill();          // window
  ctx.fillStyle = '#F7E9C8'; ctx.beginPath(); ctx.arc(420, 520, 70, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#E8EEF0'; ctx.lineWidth = 16; ctx.strokeRect(120, 360, 420, 520); ctx.beginPath(); ctx.moveTo(330, 360); ctx.lineTo(330, 880); ctx.stroke();
  ctx.save(); push(ctx, t, 41, 44, 1.0, 1.05, CX, H * 0.6);
  // bed
  rrect(ctx, 60, 820, 60, 560, 20); ctx.fillStyle = '#A9B8C0'; ctx.fill();            // headboard
  rrect(ctx, 820, 1000, 50, 380, 20); ctx.fill();
  ctx.save(); ctx.translate(300, 930); ctx.rotate(-0.08); rrect(ctx, -150, -170, 300, 260, 70); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.restore();  // pillow
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 1100); ctx.clip(); salem(ctx, 300, 1290, 0.8, { dir: 1, smile: true }); ctx.restore();
  rrect(ctx, 80, 1060, 760, 200, 30); ctx.fillStyle = '#FFFFFF'; ctx.fill();         // mattress
  ctx.save(); ctx.beginPath(); ctx.moveTo(100, 1030); ctx.quadraticCurveTo(320, 960, 820, 1010); ctx.lineTo(830, 1200); ctx.lineTo(100, 1200); ctx.closePath();
  ctx.fillStyle = '#9EC5E8'; ctx.fill(); ctx.restore();                                  // blanket over his lap
  // son (فهد): white thobe, no head cover
  ctx.save(); ctx.translate(820, 1560); ctx.scale(-0.95, 0.95);
  ctx.fillStyle = C.thobe; ctx.beginPath(); ctx.moveTo(-60, -430); ctx.quadraticCurveTo(-80, -200, -78, 0); ctx.lineTo(78, 0); ctx.quadraticCurveTo(80, -200, 60, -430); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.skinS; ctx.beginPath(); ctx.ellipse(14, -478, 34, 42, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1B1B1B'; ctx.beginPath(); ctx.ellipse(6, -508, 38, 22, -0.1, Math.PI, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, -460); ctx.quadraticCurveTo(16, -420, 46, -460); ctx.quadraticCurveTo(18, -440, -14, -460); ctx.fill();
  ctx.beginPath(); ctx.arc(32, -484, 4, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5A2E1E'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(28, -460, 9, 0.2, Math.PI - 0.6); ctx.stroke();
  ctx.restore();
  ctx.restore();
  caption(ctx, t, 41.4, 'وسالم اليوم بخير ❤', S.y + 40, 70, C.accent, C.ink);
}
function ground(ctx, t, color = C.ink) {
  fill(ctx, color);
  ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#fff';
  const off = (t * 9) % 60;
  for (let y = -60; y < H + 60; y += 60) for (let x = 30; x < W; x += 60) { ctx.beginPath(); ctx.arc(x, y + off, 2.2, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function chevron(ctx, x, y, s, color) {
  ctx.beginPath(); ctx.moveTo(x + s * 0.5, y - s); ctx.lineTo(x - s * 0.5, y); ctx.lineTo(x + s * 0.5, y + s);
  ctx.lineWidth = s * 0.45; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.stroke();
}
function s8(ctx, t) {   // the tip, in channel style
  ground(ctx, t);
  const tk = sp(t, 44.2);
  ctx.save(); ctx.translate(CX, S.y + 100); ctx.scale(lerp(0.7, 1, Math.min(tk, 1.05)), lerp(0.7, 1, Math.min(tk, 1.05)));
  txt(ctx, 'فعّلها الحين', 0, 0, font(130, 900, DISPLAY), C.accent);
  ctx.restore();
  txt(ctx, 'آيفون', CX, S.y + 190, font(48, 700, UI), C.mute, 'center', prog(t, 44.6, 45));
  const steps = ['تطبيق الصحة', 'صورتك فوق', 'الهوية الطبية', 'تعديل', 'إظهار عند القفل'];
  const cw = S.w + 60, ch = 150, gap = 34, x0 = CX - cw / 2, y0 = S.y + 250;
  steps.forEach((s, i) => {
    const t0 = 45.0 + i * 0.9;
    const k = sp(t, t0);
    if (k <= 0.001) return;
    const y = y0 + i * (ch + gap) - (1 - Math.min(k, 1)) * 70;
    const lit = i === 4 ? E.outCubic(prog(t, 49.6, 50.0)) : 0;
    ctx.save(); ctx.globalAlpha = clamp(k * 1.5);
    rrect(ctx, x0, y, cw, ch, 36); ctx.fillStyle = mix(C.card, C.accent, lit); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = mix(C.line, C.accent, lit); ctx.stroke();
    const bx = x0 + cw - 80, by = y + ch / 2;
    ctx.beginPath(); ctx.arc(bx, by, 46, 0, TAU); ctx.fillStyle = lit > 0.5 ? C.ink : C.accent; ctx.fill();
    txt(ctx, '١٢٣٤٥'[i], bx, by + 20, font(58, 900, DISPLAY), lit > 0.5 ? C.accent : C.ink);
    txt(ctx, s, bx - 80, by + 22, font(64, 700, UI), lit > 0.5 ? C.ink : C.paper, 'right');
    if (i === 4) {   // toggle switching on
      const on = E.outCubic(prog(t, 49.6, 50.0));
      rrect(ctx, x0 + 40, by - 34, 120, 68, 34); ctx.fillStyle = mix('#3A4050', '#2EBD59', on); ctx.fill();
      ctx.beginPath(); ctx.arc(x0 + 74 + 52 * on, by, 28, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
    } else chevron(ctx, x0 + 64, by, 18, C.mute);
    ctx.restore();
  });
  txt(ctx, 'أندرويد: الإعدادات ← السلامة والطوارئ ← المعلومات الطبية', CX, y0 + 5 * (ch + gap) + 60, font(40, 700, UI), C.mute, 'center', prog(t, 50.4, 51));
}
function s9(ctx, t) {   // end card
  fill(ctx, C.accent);
  const k1 = sp(t, 52.1), k2 = sp(t, 52.35);
  const y = S.y + S.h * 0.42;
  ctx.save(); ctx.globalAlpha = clamp(k1 * 1.6);
  ctx.font = font(170, 900, DISPLAY);
  const w1 = ctx.measureText('جوالك').width, w2 = ctx.measureText('أذكى').width, gp = 50, tot = w1 + w2 + gp;
  txt(ctx, 'جوالك', CX + tot / 2 - w1 / 2, y + (1 - Math.min(k1, 1)) * 90, font(170, 900, DISPLAY), C.ink);
  ctx.globalAlpha = clamp(k2 * 1.6);
  txt(ctx, 'أذكى', CX - tot / 2 + w2 / 2, y + (1 - Math.min(k2, 1)) * 90, font(170, 900, DISPLAY), C.ink);
  ctx.restore();
  const lp = E.outCubic(prog(t, 52.7, 53.4));
  rrect(ctx, CX + 280 - 560 * lp, y + 95, 560 * lp, 16, 8); ctx.fillStyle = C.ink; ctx.fill();
  txt(ctx, 'يمكن حيلة وحدة تنقذ حياة', CX, y + 230, font(64, 900, DISPLAY), C.ink, 'center', prog(t, 53.0, 53.5));
  txt(ctx, 'تابعنا لحيل أكثر', CX, y + 330, font(56, 700, UI), '#3A2A00', 'center', prog(t, 53.6, 54.1));
}

const SCENES = [s1, s2, s3, s4, s5, s6, s7, s8, s9];
// short cross-dissolve between story scenes (the tip and end card cut hard)
M.film({
  fonts: [font(100, 900, DISPLAY), font(40, 700, UI)],
  hits: [],
  samples: 8,
  draw(ctx, u, t) {
    ctx.direction = 'rtl';
    let i = SC.findIndex((s, k) => t >= s && t < (SC[k + 1] ?? 1e9));
    if (i < 0) i = 0;
    i = Math.min(i, SCENES.length - 1);
    SCENES[i](ctx, t);
    // dissolve from the previous scene over 0.35 s
    const a = 1 - prog(t, SC[i], SC[i] + 0.35);
    if (i > 0 && i < 7 && a > 0) {
      ctx.save(); ctx.globalAlpha = a; SCENES[i - 1](ctx, SC[i] - 0.001); ctx.restore();
    }
  },
});
