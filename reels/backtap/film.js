// ميزة مخفية في الآيفون — Back Tap. Pure function of time; plan in docs/shotlist.md.
import * as M from './lib/motion.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, SPRING, wobble, font, fill, rrect, shake, bump, mix } = M;

const C = { ink: '#0B0D12', ink2: '#161A23', line: '#2A3040', paper: '#F4F1EA', mute: '#8A90A0', accent: '#FFB020' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;
const CX = W / 2;

const SHIFT = 2;
const HITS = [
  [0, 'hook line 1', 'impact'],
  [0.5, 'word', 'pop', { pitch: 'A5' }],
  [1, 'word', 'pop', { pitch: 'C6' }],
  [3, 'ورا ظهره', 'thud'],
  [5.75, 'into phone', 'whoosh', { len: 0.5 }],
  [8, 'tap 1', 'tok', { pitch: 'E5' }],
  [8.5, 'tap 2', 'tok', { pitch: 'E5' }],
  [9.75, 'flip', 'whoosh', { len: 0.35, from: 2400, to: 600 }],
  [10.5, 'shutter', 'click'],
  [11.5, 'thumbnail lands', 'bell', { pitch: 'E6' }],
  [13.75, 'whip to steps', 'whoosh', { len: 0.45, from: 600, to: 2400 }],
  [14, 'steps title', 'thud'],
  [16, 'card 1', 'tick'],
  [18, 'card 2', 'tick'],
  [20, 'card 3', 'tick'],
  [22, 'card 4', 'tick'],
  [24, 'final card lit', 'bell', { pitch: 'A5' }],
  [27.75, 'to options', 'whoosh', { len: 0.45 }],
  [28.5, 'option 1', 'pop', { pitch: 'E5' }],
  [30.5, 'option 2', 'pop', { pitch: 'A5' }],
  [34, 'any shortcut', 'blip', { pitch: 'E6' }],
  [36, 'end card', 'impact'],
  [37, 'follow', 'bell', { pitch: 'A5' }],
];

// ------------------------------------------------------------ Arabic word layout (RTL, shaping kept per word)
function measureWords(ctx, words, f) {
  ctx.font = f; ctx.direction = 'rtl';
  const ws = words.map((w) => ctx.measureText(w).width);
  const sp = ctx.measureText(' ').width * 1.1;
  return { ws, sp, total: ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1) };
}
// Draw a line of words centred on cx, right to left. each(i) -> {k, dy, color, sx}
function wordsLine(ctx, words, cx, y, f, each) {
  const { ws, sp, total } = measureWords(ctx, words, f);
  let xr = cx + total / 2;
  words.forEach((w, i) => {
    const wc = xr - ws[i] / 2;
    xr -= ws[i] + sp;
    const o = each(i);
    if (!o || o.k <= 0.001) return;
    ctx.save();
    ctx.translate(wc, y + (o.dy || 0));
    const s = o.s ?? 1;
    ctx.scale(s * (o.sx ?? 1), s);
    ctx.globalAlpha = clamp(o.a ?? 1);
    ctx.font = f; ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.fillStyle = o.color;
    ctx.fillText(w, 0, 0);
    ctx.restore();
  });
}
function txt(ctx, s, x, y, f, color, align = 'center', alpha = 1) {
  ctx.save(); ctx.globalAlpha = clamp(alpha);
  ctx.font = f; ctx.direction = 'rtl'; ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(s, x, y); ctx.restore();
}

// subtle dotted field so the dark ground isn't flat
function ground(ctx, u, color = C.ink) {
  fill(ctx, color);
  ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#ffffff';
  const off = (u * 6) % 60;
  for (let y = -60; y < H + 60; y += 60) for (let x = 30; x < W; x += 60) {
    ctx.beginPath(); ctx.arc(x, y + off, 2.2, 0, M.TAU); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------ S1 hook (u 0..6)
function sHook(ctx, u) {
  ground(ctx, u);
  const exit = E.inBack(prog(u, 5.4, 6), 1.3);          // everything leaves upward
  ctx.save(); ctx.translate(0, -exit * H * 0.8);
  shake(ctx, u, 3, 14);
  const f1 = font(175, 900, DISPLAY);
  const L1 = ['جوالك', 'فيه', 'زر', 'مخفي'];
  const y1 = S.y + S.h * 0.25;
  const starts = [-0.15, 0.5, 1, 1.5];
  wordsLine(ctx, L1.slice(0, 2), CX, y1, f1, (i) => {
    const k = springU(u, starts[i], SPRING.bouncy);
    return { k, s: lerp(0.8, 1, k), a: k * 1.6, dy: (1 - k) * 140, color: C.paper };
  });
  wordsLine(ctx, L1.slice(2), CX, y1 + 200, f1, (i) => {
    const k = springU(u, starts[i + 2], SPRING.bouncy);
    return { k, s: lerp(0.8, 1, k), a: k * 1.6, dy: (1 - k) * 140, color: C.paper };
  });
  // line 2 falls with weight, amber
  const k = springU(u, 2.75, SPRING.bouncy);
  const q = 0.08 * wobble(u - 3, 2.5, 6);
  if (u > 2.6) {
    const f2 = font(196, 900, DISPLAY);
    const yb = y1 + 480;
    const y = lerp(-200, yb, clamp(k));
    ctx.save(); ctx.translate(CX, y); ctx.scale(1 + q, 1 - q);
    txt(ctx, 'ورا ظهره!', 0, 0, f2, C.accent);
    ctx.restore();
  }
  // small kicker
  const kp = E.outQuint(prog(u, 3.5, 4.2));
  txt(ctx, 'ميزة في الآيفون أغلب الناس ما يعرفونها', CX, y1 + 640 + (1 - kp) * 30, font(54, 700, UI), '#B8BDC9', 'center', kp);
  ctx.restore();
}

// ------------------------------------------------------------ phone drawing (stylized, generic)
const PW = 470, PH = 960, PR = 78;
function phoneBack(ctx) {
  rrect(ctx, -PW / 2, -PH / 2, PW, PH, PR);
  const g = ctx.createLinearGradient(-PW / 2, -PH / 2, PW / 2, PH / 2);
  g.addColorStop(0, '#2B3242'); g.addColorStop(1, '#141820');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#4A5368'; ctx.stroke();
  // camera module (top-left as seen from the back)
  const mx = -PW / 2 + 40, my = -PH / 2 + 40, ms = 190;
  rrect(ctx, mx, my, ms, ms, 52); ctx.fillStyle = '#1D2230'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3B4356'; ctx.stroke();
  [[mx + 55, my + 55], [mx + 55, my + 135], [mx + 135, my + 95]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(x, y, 34, 0, M.TAU); ctx.fillStyle = '#0A0C11'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#323A4C'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 8, y - 8, 7, 0, M.TAU); ctx.fillStyle = '#3E4A66'; ctx.fill();
  });
}
function phoneFront(ctx, u) {
  rrect(ctx, -PW / 2, -PH / 2, PW, PH, PR); ctx.fillStyle = '#05060A'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#4A5368'; ctx.stroke();
  const ix = -PW / 2 + 16, iy = -PH / 2 + 16, iw = PW - 32, ih = PH - 32;
  ctx.save(); rrect(ctx, ix, iy, iw, ih, PR - 14); ctx.clip();
  const g = ctx.createLinearGradient(0, iy, 0, iy + ih);
  g.addColorStop(0, '#22324F'); g.addColorStop(1, '#3A2440');
  ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
  // abstract content blocks
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rrect(ctx, ix + 30, iy + 120, iw - 60, 200, 36); ctx.fill();
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    rrect(ctx, ix + 34 + c * ((iw - 68) / 4) + 8, iy + 380 + r * 120, (iw - 68) / 4 - 16, (iw - 68) / 4 - 16, 22); ctx.fill();
  }
  // shutter flash, inside the screen only
  const fl = bump(u, 10.55, 0.35);
  if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${0.95 * fl})`; ctx.fillRect(ix, iy, iw, ih); }
  ctx.restore();
  // dynamic island
  rrect(ctx, -70, -PH / 2 + 34, 140, 40, 20); ctx.fillStyle = '#000'; ctx.fill();
}

// ------------------------------------------------------------ S2+S3 tap + screenshot (u 6..14)
function sTap(ctx, u) {
  ground(ctx, u);
  const rise = springU(u, 5.75, SPRING.gentle);
  const exit = E.inCubic(prog(u, 13.5, 14.05));
  const px = CX + exit * W * 1.1, py = lerp(H + PH, S.y + S.h * 0.56, clamp(rise));
  // caption
  const cap = u < 10 ? 'دق مرتين على ظهر الآيفون' : 'لقطة شاشة فورية!';
  const cu0 = u < 10 ? 6.5 : 11.5;
  const ck = springU(u, cu0, SPRING.bouncy);
  ctx.save(); ctx.translate(exit * W * 1.1, 0);
  wordsLine(ctx, cap.split(' '), CX, S.y + 70, font(u < 10 ? 84 : 104, 900, DISPLAY), (i) => {
    const k = springU(u, cu0 + i * 0.12, SPRING.bouncy);
    return { k, s: lerp(0.8, 1, Math.min(k, 1.03)), a: k * 1.6, dy: (1 - k) * 50, color: u >= 10 && i === 0 ? C.accent : C.paper };
  });
  ctx.restore();
  void ck;

  // flip: back -> front between 9.75 and 10.25
  const fp = prog(u, 9.7, 10.3);
  const sx = Math.cos(Math.PI * E.inOutCubic(fp));
  const showFront = fp >= 0.5;
  ctx.save();
  ctx.translate(px, py);
  // tap shakes
  const tq = 0.025 * (wobble(u - 8, 5, 9) + wobble(u - 8.5, 5, 9));
  ctx.rotate(-0.06 + 0.06 * E.inOutCubic(fp) + tq * 0.5);
  ctx.scale(Math.max(0.002, Math.abs(sx)) * (1 + tq), 1 - tq);
  if (showFront) phoneFront(ctx, u); else phoneBack(ctx);
  ctx.restore();

  // taps: finger point + ripples on the back
  if (!showFront) {
    const tx = px + 20, ty = py + 40;
    [8, 8.5].forEach((t0) => {
      const p = prog(u, t0, t0 + 1.2);
      if (p <= 0 || p >= 1) return;
      for (let r = 0; r < 2; r++) {
        const pr = clamp(p * 1.4 - r * 0.25);
        if (pr <= 0) continue;
        ctx.beginPath(); ctx.arc(tx, ty, 30 + 190 * E.outCubic(pr), 0, M.TAU);
        ctx.lineWidth = 10 * (1 - pr); ctx.strokeStyle = C.accent; ctx.globalAlpha = 1 - pr; ctx.stroke(); ctx.globalAlpha = 1;
      }
    });
    // fingertip dot hovering, pressing on beats
    const ap = E.outCubic(prog(u, 6.8, 7.6)) * (1 - prog(u, 9.2, 9.6));
    if (ap > 0) {
      const press = bump(u, 8, 0.18) + bump(u, 8.5, 0.18);
      ctx.beginPath(); ctx.arc(tx, ty - 8 * (1 - press), 46 - 8 * press, 0, M.TAU);
      ctx.fillStyle = `rgba(255,255,255,${0.9 * ap})`; ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = `rgba(255,176,32,${ap})`; ctx.stroke();
      // "طق طق" labels
      [[8, 'طق'], [8.5, 'طق']].forEach(([t0, s], i) => {
        const k = springU(u, t0, SPRING.bouncy) * (1 - prog(u, 9.3, 9.7));
        if (k > 0) txt(ctx, s, tx + (i ? -150 : 150), ty - 170 - i * 60, font(70 * k, 900, DISPLAY), C.accent);
      });
    }
  }
  // screenshot thumbnail flying to the corner
  if (u > 10.6) {
    const p = E.outCubic(prog(u, 10.6, 11.5));
    const w0 = PW - 32, h0 = PH - 32, w1 = 230, h1 = 470;
    const w = lerp(w0, w1, p), h = lerp(h0, h1, p);
    const x = lerp(px - w0 / 2, S.x + 30, p) + exit * W * 1.1;
    const y = lerp(py - h0 / 2, S.y + S.h - h1 - 20, p);
    const land = 0.05 * wobble(u - 11.5, 3, 7);
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-0.08 * p); ctx.scale(1 + land, 1 + land);
    rrect(ctx, -w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 34); ctx.fillStyle = C.paper; ctx.fill();
    ctx.save(); rrect(ctx, -w / 2, -h / 2, w, h, 28); ctx.clip();
    ctx.scale(w / w0, h / h0);
    const g = ctx.createLinearGradient(0, -h0 / 2, 0, h0 / 2);
    g.addColorStop(0, '#22324F'); g.addColorStop(1, '#3A2440');
    ctx.fillStyle = g; ctx.fillRect(-w0 / 2, -h0 / 2, w0, h0);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; rrect(ctx, -w0 / 2 + 30, -h0 / 2 + 120, w0 - 60, 200, 36); ctx.fill();
    ctx.restore(); ctx.restore();
  }
}

// ------------------------------------------------------------ S4 steps (u 14..26)
const STEPS = ['الإعدادات', 'تسهيلات الاستخدام', 'اللمس', 'النقر على الخلف'];
function chevron(ctx, x, y, s, color) {   // points left (RTL "next")
  ctx.beginPath(); ctx.moveTo(x + s * 0.5, y - s); ctx.lineTo(x - s * 0.5, y); ctx.lineTo(x + s * 0.5, y + s);
  ctx.lineWidth = s * 0.45; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.stroke();
}
function sSteps(ctx, u) {
  ground(ctx, u);
  const enter = 1 - E.outQuint(prog(u, 13.75, 14.5));          // whip in from the left
  const exit = E.inBack(prog(u, 27.5, 28.05), 1.2);            // cards slide up and out
  ctx.save(); ctx.translate(-enter * W, -exit * H);
  const tk = springU(u, 14, SPRING.bouncy);
  wordsLine(ctx, ['كيف', 'تفعّلها؟'], CX, S.y + 110, font(140, 900, DISPLAY), (i) => ({ k: 1, s: lerp(0.6, 1, tk), color: i ? C.accent : C.paper }));
  const cw = S.w + 60, ch = 190, gap = 72, x0 = CX - cw / 2, y0 = S.y + 270;
  STEPS.forEach((s, i) => {
    const t0 = 16 + i * 2;
    const k = springU(u, t0 - 0.2, SPRING.bouncy);
    if (k <= 0.001) return;
    const y = y0 + i * (ch + gap) + (1 - k) * -90;
    const lit = i === 3 ? E.outCubic(prog(u, 24, 24.4)) : 0;
    ctx.save(); ctx.globalAlpha = clamp(k * 1.5);
    ctx.translate(CX, y + ch / 2); ctx.scale(lerp(0.9, 1, clamp(k)) + 0.04 * lit, lerp(0.9, 1, clamp(k)) + 0.04 * lit); ctx.translate(-CX, -(y + ch / 2));
    rrect(ctx, x0, y, cw, ch, 40); ctx.fillStyle = mix(C.ink2, C.accent, lit); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = mix(C.line, C.accent, lit); ctx.stroke();
    // number badge on the right (RTL start)
    const bx = x0 + cw - 90, by = y + ch / 2;
    ctx.beginPath(); ctx.arc(bx, by, 58, 0, M.TAU); ctx.fillStyle = lit > 0.5 ? C.ink : C.accent; ctx.fill();
    txt(ctx, String(i + 1), bx, by + 22, font(72, 900, DISPLAY), lit > 0.5 ? C.accent : C.ink);
    txt(ctx, s, bx - 100, by + 26, font(68, 700, UI), lit > 0.5 ? C.ink : C.paper, 'right');
    chevron(ctx, x0 + 70, by, 20, lit > 0.5 ? C.ink : C.mute);
    ctx.restore();
  });
  ctx.restore();
}

// ------------------------------------------------------------ S5 options (u 26..34)
function iconCamera(ctx, x, y, s, c) {
  rrect(ctx, x - s, y - s * 0.7, s * 2, s * 1.4, s * 0.3); ctx.lineWidth = s * 0.18; ctx.strokeStyle = c; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, s * 0.42, 0, M.TAU); ctx.stroke();
}
function iconTorch(ctx, x, y, s, c) {
  ctx.beginPath();
  ctx.moveTo(x - s * 0.7, y - s); ctx.lineTo(x + s * 0.7, y - s); ctx.lineTo(x + s * 0.4, y - s * 0.2);
  ctx.lineTo(x + s * 0.4, y + s); ctx.lineTo(x - s * 0.4, y + s); ctx.lineTo(x - s * 0.4, y - s * 0.2); ctx.closePath();
  ctx.lineWidth = s * 0.18; ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + s * 0.3, s * 0.14, 0, M.TAU); ctx.fillStyle = c; ctx.fill();
}
function sOptions(ctx, u) {
  ground(ctx, u);
  const exit = E.inBack(prog(u, 33.5, 34.02), 1.2);
  ctx.save(); ctx.translate(exit * W, 0);
  const enter = 1 - E.outQuint(prog(u, 25.75, 26.5));
  ctx.translate(0, enter * H * 0.6);
  txt(ctx, 'واختار وش تسوي:', CX, S.y + 100, font(110, 900, DISPLAY), C.paper);
  const rows = [
    { t0: 26.5, a: 'نقرتين', b: 'لقطة شاشة', icon: iconCamera },
    { t0: 28.5, a: 'ثلاث نقرات', b: 'الكشاف', icon: iconTorch },
  ];
  const cw = S.w + 60, ch = 400, x0 = CX - cw / 2;
  rows.forEach((r, i) => {
    const k = springU(u, r.t0 - 0.15, SPRING.bouncy);
    if (k <= 0.001) return;
    const y = S.y + 210 + i * (ch + 56);
    const dx = (1 - k) * (i ? -W : W) * 0.6;
    ctx.save(); ctx.translate(dx, 0);
    rrect(ctx, x0, y, cw, ch, 48); ctx.fillStyle = C.ink2; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke();
    // tap dots
    const n = i ? 3 : 2;
    for (let d = 0; d < n; d++) {
      const pk = bump(u, r.t0 + 0.6 + d * 0.25, 0.15);
      ctx.beginPath(); ctx.arc(x0 + cw - 80 - d * 60, y + 80, 20 + 7 * pk, 0, M.TAU); ctx.fillStyle = C.accent; ctx.fill();
    }
    txt(ctx, r.a, x0 + cw - 60, y + 190, font(62, 700, UI), '#B8BDC9', 'right');
    txt(ctx, r.b, x0 + cw - 60, y + 320, font(110, 900, DISPLAY), C.paper, 'right');
    r.icon(ctx, x0 + 150, y + ch / 2, 72, C.accent);
    ctx.restore();
  });
  const ck = springU(u, 32, SPRING.bouncy);
  if (ck > 0.001) {
    const f = font(62, 700, UI);
    ctx.font = f; const tw = ctx.measureText('+ أو أي اختصار تبيه').width + 90;
    const y = S.y + 210 + 2 * (ch + 56);
    ctx.save(); ctx.translate(CX, y + 55); ctx.scale(ck, ck);
    rrect(ctx, -tw / 2, -55, tw, 110, 55); ctx.fillStyle = C.accent; ctx.fill();
    txt(ctx, '+ أو أي اختصار تبيه', 0, 20, f, C.ink);
    ctx.restore();
  }
  ctx.restore();
}

// ------------------------------------------------------------ S6 end card (u 34..40)
function sEnd(ctx, u) {
  fill(ctx, C.accent);
  const enter = 1 - E.outQuint(prog(u, 33.75, 34.3));
  ctx.save(); ctx.translate(-enter * W, 0);
  shake(ctx, u, 34, 12);
  const k = springU(u, 34, SPRING.bouncy);
  const y = S.y + S.h * 0.45;
  wordsLine(ctx, ['جوالك', 'أذكى'], CX, y, font(170, 900, DISPLAY), (i) => {
    const kk = springU(u, 34 + i * 0.25, SPRING.bouncy);
    return { k: kk, s: lerp(0.8, 1, kk), a: kk * 1.6, dy: (1 - kk) * 90, color: C.ink };
  });
  void k;
  const lp = E.outCubic(prog(u, 34.6, 35.4));
  ctx.fillStyle = C.ink; rrect(ctx, CX + 280 - 560 * lp, y + 95, 560 * lp, 16, 8); ctx.fill();
  const fp = E.outQuint(prog(u, 35, 35.6));
  txt(ctx, 'تابعنا لحيل أكثر', CX, y + 230 + (1 - fp) * 40, font(76, 700, UI), C.ink, 'center', fp);
  ctx.restore();
}

M.film({
  fonts: [font(100, 900, DISPLAY), font(40, 700, UI)],
  hits: HITS,
  draw(ctx, u) {
    ctx.direction = 'rtl';
    if (u < 6) sHook(ctx, u);
    else if (u < 14) sTap(ctx, u);
    else if (u < 28) sSteps(ctx, u);
    else if (u < 36) sOptions(ctx, u - SHIFT);   // later scenes run SHIFT beats later
    else sEnd(ctx, u - SHIFT);
  },
});
