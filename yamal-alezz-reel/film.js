// THE FILM — «يامال العز» in the education sector, a 60s vertical reel.
// Every visual is a pure function of t, and every hit reads its time from score.js.
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch, S = globalThis.SCORE, Studio = globalThis.Studio;
  const { ev } = S;
  const { clamp, lerp, ease, pulse } = U;
  const W = G.W, H = G.H, SF = G.SAFE;
  const CX = SF.x + SF.w / 2; // centre of the safe area (the right edge is kept clear for the app buttons)
  const AR = 'Noto Naskh Arabic';
  const COL = { dark: '#0C3B30', dark2: '#145A49', green: '#1FA34F', light: '#EEF3F1', gold: '#E9BC4F', ink: '#123A31', mute: '#5C6F68', white: '#FFFFFF' };

  const fadeIn = (t, t0, d = 0.45) => ease.outCubic(clamp((t - t0) / d));
  const pop = (t, t0, d = 0.35) => ease.outBack(clamp((t - t0) / d), 2.2);
  const txt = (ctx, s, x, y, o = {}) => G.text(ctx, s, x, y, Object.assign({ fam: AR, weight: 700, align: 'center', boil: 0, color: COL.ink, lang: 'ar' }, o));
  const scene = (t) => Object.keys(S.S).find((k) => t >= S.S[k][0] && t < S.S[k][1]) || 'thanks';

  // ---------- backgrounds ----------
  function bgDark(ctx, t, t0) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, COL.dark); g.addColorStop(1, COL.dark2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // the campaign's chevrons, sliding in from the right
    const k = ease.outCubic(clamp((t - t0) / 0.8));
    ctx.save();
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 3; i++) {
      const x = W * (0.95 - i * 0.32) + (1 - k) * 300 - ((t - t0) * 12) % 40, y = H * 0.48, s = 520;
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x - s * 0.55, y); ctx.lineTo(x, y + s); ctx.lineTo(x + 120, y + s); ctx.lineTo(x - s * 0.55 + 120, y); ctx.lineTo(x + 120, y - s); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.9 * k; ctx.fillStyle = COL.green;
    const x = SF.x - 10 + (1 - k) * -200, y = H * 0.83, s = 90;
    ctx.beginPath(); ctx.moveTo(x + s * 0.6, y - s); ctx.lineTo(x, y); ctx.lineTo(x + s * 0.6, y + s); ctx.lineTo(x + s * 0.6 + 40, y + s); ctx.lineTo(x + 40, y); ctx.lineTo(x + s * 0.6 + 40, y - s); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function bgLight(ctx) {
    ctx.fillStyle = COL.light; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = COL.dark;
    ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W * 0.55, H * 0.5); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // a green awareness ribbon (the campaign's symbol), drawn as two crossed loops
  function ribbon(ctx, x, y, s, a = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a; ctx.lineCap = 'round';
    const loop = (col, lw) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      ctx.moveTo(-34, 80); ctx.bezierCurveTo(-10, 20, 40, -30, 18, -66); ctx.bezierCurveTo(4, -92, -26, -80, -22, -52); ctx.bezierCurveTo(-16, -20, 20, 30, 40, 80); ctx.stroke();
    };
    loop('rgba(0,0,0,0.25)', 30); loop(COL.green, 24); loop('rgba(255,255,255,0.35)', 6);
    ctx.restore();
  }

  function header(ctx, t, t0, kicker, title, y, dark, size = 78) {
    const a = fadeIn(t, t0 + 0.1);
    if (kicker) txt(ctx, kicker, CX, y - 72, { size: 40, color: COL.green, alpha: a });
    txt(ctx, title, CX, y + (1 - a) * 30, { size, weight: 700, color: dark ? COL.white : COL.ink, alpha: a });
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = COL.green; const w = 110 * a; ctx.fillRect(CX - w / 2, y + 34, w, 8); ctx.restore();
  }

  // ---------- characters ----------
  const SOLDIER = { outfit: 'shirt', shirt: '#A88E5E', pants: '#8C7449', sleeves: 'long', headwear: 'cap', headwearColor: '#7A6541', hairStyle: 'short', skin: '#C98A62', facialHair: 'beard', shoes: '#4A3A28' };
  const BOY = { outfit: 'thobe', skin: '#E6B48C', hairStyle: 'short' };
  const GIRL = { outfit: 'dress', shirt: '#2D6A5A', skin: '#E6B48C', hairStyle: 'hijab', hairColor: '#F4F1EA' };
  const TEACHER = { outfit: 'abaya', hairStyle: 'hijab', skin: '#C98A62' };
  const FATHER = { outfit: 'thobe', headwear: 'ghutra', skin: '#C98A62', facialHair: 'beard' };
  const salute = [34, -436];
  function soldier(ctx, x, y, s, t, o = {}) {
    Ch.person(ctx, Object.assign({ x, y, s, pose: 'stand', style: SOLDIER, eyes: 'normal', mouth: 'smile', handR: salute, brows: 'determined' }, o));
  }

  // ---------- scene 1: title ----------
  function sTitle(ctx, t) {
    bgDark(ctx, t, 0);
    const a0 = fadeIn(t, 0.3, 0.6);
    txt(ctx, 'دليل تفعيل الحملة الوطنية', CX, 470, { size: 46, color: '#DCE9E4', alpha: a0 });
    // the title stamps in
    const k = clamp((t - ev.title) / 0.32);
    if (k > 0) {
      const sc = lerp(1.9, 1, ease.outCubic(k));
      ctx.save(); ctx.translate(CX, 690); ctx.scale(sc, sc); ctx.globalAlpha = k;
      txt(ctx, 'يامال العز', 0, 0, { size: 170, color: COL.white });
      ctx.restore();
      const fl = 0.5 * Math.exp(-(t - ev.title) * 9);
      if (fl > 0.01) { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, W, H); }
    }
    ribbon(ctx, CX, 930, 1.3 * pop(t, ev.title + 0.25), 1);
    const tEdu = S.words[7].t; // «بالتعاون»
    txt(ctx, 'في قطاع التعليم', CX, 1140, { size: 72, color: COL.green, alpha: fadeIn(t, ev.title + 0.9) });
    txt(ctx, 'المدارس · المعاهد والكليات التقنية · الجامعات', CX, 1220, { size: 36, color: '#BFD3CC', alpha: fadeIn(t, ev.title + 1.3) });
    const ap = pop(t, tEdu);
    if (ap > 0) {
      ctx.save(); ctx.translate(CX, 1335); ctx.scale(ap, ap);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-300, -50, 600, 86, 14); ctx.stroke();
      txt(ctx, 'بالتعاون مع وزارة التعليم', 0, 8, { size: 42, color: COL.white });
      ctx.restore();
    }
  }

  // a simple school building
  function school(ctx, x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
    G.rrect(ctx, -230, -260, 460, 260, 10, { fill: '#F7F3EA', lw: 5 });
    G.poly(ctx, [[-260, -255], [0, -380], [260, -255]], { fill: COL.dark2, lw: 5 });
    G.rrect(ctx, -45, -120, 90, 120, 8, { fill: '#7A5A3A', lw: 4 });
    for (const wx of [-175, -105, 105, 175]) for (const wy of [-220, -140]) G.rrect(ctx, wx - 28, wy, 56, 50, 6, { fill: '#9FD3E6', lw: 3.5 });
    // flagpole with a green flag
    ctx.strokeStyle = '#555'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -380); ctx.lineTo(0, -480); ctx.stroke();
    const wv = Math.sin(G.t * 5) * 6;
    ctx.fillStyle = COL.green; ctx.beginPath(); ctx.moveTo(0, -480); ctx.quadraticCurveTo(45, -480 + wv, 90, -476); ctx.lineTo(90, -430); ctx.quadraticCurveTo(45, -434 + wv, 0, -434); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---------- scene 2: the goal ----------
  function sGoal(ctx, t) {
    const t0 = ev.goal;
    bgLight(ctx);
    header(ctx, t, t0, 'هدف الحملة', 'شريكٌ في الوفاء', 360, false);
    school(ctx, CX, 1140, 0.95, fadeIn(t, t0 + 0.2));
    const hop = Math.abs(Math.sin((t - t0) * 3)) * 6;
    Ch.person(ctx, { x: CX - 300, y: 1250 - hop, s: 0.62, pose: 'stand', style: BOY, gesture: 'wave', eyes: 'happy', mouth: 'grin' });
    Ch.person(ctx, { x: CX - 140, y: 1250, s: 0.58, pose: 'stand', style: GIRL, eyes: 'happy', mouth: 'smile', gesture: 'clap' });
    const sIn = fadeIn(t, S.words[find('لأبطال')].t, 0.5);
    soldier(ctx, CX + 270 + (1 - sIn) * 400, 1250, 0.66, t);
    // the goal line appears with «شريكًا»
    const k = fadeIn(t, S.words[find('شريك')].t);
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = COL.dark; ctx.beginPath(); ctx.roundRect(SF.x + 20, 460, SF.w - 40, 170, 22); ctx.fill();
    txt(ctx, 'لأبطال الوطن من منسوبي وزارة الدفاع', CX, 532, { size: 44, color: COL.white });
    txt(ctx, 'وأسرهم', CX, 600, { size: 42, color: COL.gold });
    ctx.restore();
    const hk = pop(t, S.words[find('وأسر')].t);
    if (hk > 0) G.heart(ctx, CX + 270, 900, 1.4 * hk, { fill: '#E0506A' });
  }
  function find(w, from = 0) { for (let i = from; i < S.words.length; i++) if (S.words[i].w.startsWith(w)) return i; return 0; }

  // ---------- scene 3: why education (the letter) ----------
  function sWhy(ctx, t) {
    const t0 = ev.why;
    bgLight(ctx);
    header(ctx, t, t0, 'لماذا قطاع التعليم؟', 'المدرسة تصنع القيم', 360, false);
    // student at a desk, writing
    const writing = t < ev.letterSend;
    const sx = CX - 220, sy = 1180;
    G.rrect(ctx, sx - 150, sy - 40, 300, 30, 8, { fill: '#B88A55', lw: 4 });
    G.rrect(ctx, sx - 130, sy - 12, 18, 150, 4, { fill: '#8C6638', lw: 3 }); G.rrect(ctx, sx + 112, sy - 12, 18, 150, 4, { fill: '#8C6638', lw: 3 });
    Ch.person(ctx, { x: sx, y: sy - 20, s: 0.62, pose: 'sit', style: BOY, eyes: writing ? 'normal' : 'happy', lookY: writing ? 1 : -1, look: writing ? 0 : 1, mouth: 'smile',
      handR: writing ? [30 + Math.sin(t * 14) * 10, -48] : [90, -330], handL: [-40, -40] });
    // the letter: sits on the desk, then flies in an arc to the soldier
    const lx0 = sx + 40, ly0 = sy - 60, lx1 = CX + 260, ly1 = 1036;
    const u = clamp((t - ev.letterSend) / (ev.letterArrive - ev.letterSend));
    const ue = ease.inOutCubic(u);
    const lx = lerp(lx0, lx1, ue), ly = lerp(ly0, ly1, ue) - Math.sin(Math.PI * ue) * 380;
    if (t < ev.letterArrive) envelope(ctx, lx, ly, 1 + 0.4 * Math.sin(Math.PI * ue), Math.sin(ue * 6) * 0.3 * (u > 0 ? 1 : 0));
    // the soldier on watch, far away (a dune and the evening sky behind)
    const arrived = t >= ev.letterArrive;
    ctx.save(); ctx.fillStyle = '#E8D2A4'; ctx.beginPath(); ctx.moveTo(CX + 30, 1260); ctx.quadraticCurveTo(CX + 260, 1060, W + 40, 1150); ctx.lineTo(W + 40, 1300); ctx.lineTo(CX + 30, 1300); ctx.fill(); ctx.restore();
    soldier(ctx, CX + 260, 1180, 0.6, t, arrived ? { handR: [40, -250], handL: [-40, -250], eyes: 'happy', mouth: 'grin', blush: 0.6 } : { handR: [92, -180], eyes: 'normal' });
    if (arrived) {
      envelope(ctx, CX + 260, 1180 - 250 * 0.6 + 6, 0.9, 0, true);
      const hk = pop(t, ev.letterArrive);
      for (let i = 0; i < 3; i++) G.heart(ctx, CX + 200 + i * 60, 760 - i * 40 - (t - ev.letterArrive) * 40, 0.8 * hk, { fill: '#E0506A', seed: i });
      const g = 0.6 * Math.exp(-(t - ev.letterArrive) * 6); if (g > 0.01) { ctx.fillStyle = `rgba(255,240,200,${g})`; ctx.fillRect(0, 0, W, H); }
    }
    const k = fadeIn(t, S.words[find('رسالة')].t);
    txt(ctx, 'رسالة صادقة من طالب..', CX, 520, { size: 52, color: COL.ink, alpha: k });
    txt(ctx, 'قد تكون أجمل ما يصل إلى جندي في موقعه', CX, 590, { size: 40, color: COL.mute, alpha: fadeIn(t, S.words[find('أجمل')].t) });
  }
  function envelope(ctx, x, y, s, rot, open) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    G.rrect(ctx, -55, -36, 110, 72, 6, { fill: '#FFFFFF', lw: 4 });
    ctx.strokeStyle = '#123A31'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-55, -36); ctx.lineTo(0, open ? -70 : 6); ctx.lineTo(55, -36); ctx.stroke();
    G.heart(ctx, 0, 14, 0.35, { fill: COL.green });
    ctx.restore();
  }

  // ---------- scene 4: from kindergarten to university ----------
  function sStages(ctx, t) {
    const t0 = ev.stages;
    bgDark(ctx, t, t0);
    header(ctx, t, t0, 'الفئات المستهدفة', 'من رياض الأطفال حتى الجامعة', 360, true, 62);
    const n = 5, stepW = (SF.w - 40) / n, base = 1330;
    for (let i = 0; i < n; i++) {
      const k = pop(t, S.stageTimes[i]);
      if (k <= 0) continue;
      const x = SF.x + SF.w - 20 - (i + 1) * stepW; // right to left, as Arabic reads
      const h = 110 + i * 85;
      ctx.save(); ctx.translate(x + stepW / 2, base); ctx.scale(1, k);
      G.rrect(ctx, -stepW / 2 + 6, -h, stepW - 12, h, 10, { fill: i === n - 1 ? COL.gold : i % 2 ? COL.green : '#2BB866', lw: 4 });
      ctx.restore();
      txt(ctx, S.stageNames[i], x + stepW / 2, base - 30, { size: 28, color: i === n - 1 ? COL.ink : COL.white, alpha: clamp(k) });
    }
    // a student climbs the steps as they appear
    const cur = S.stageTimes.filter((s) => t >= s).length - 1;
    if (cur >= 0) {
      const i = cur, x = SF.x + SF.w - 20 - (i + 1) * stepW + stepW / 2, h = 110 + i * 85;
      const jump = Math.max(0, 1 - (t - S.stageTimes[i]) / 0.3);
      Ch.person(ctx, { x, y: base - h - Math.sin(Math.PI * jump) * 60, s: 0.34, pose: 'stand', style: BOY, eyes: 'happy', mouth: 'grin', gesture: i === 4 ? 'cheer' : null, shadow: false });
    }
    const k = fadeIn(t, S.words[find('لكل')].t);
    txt(ctx, 'لكل فئة دور.. ولكل مرحلة مسار', CX, 520, { size: 52, color: COL.gold, alpha: k });
  }

  // ---------- scene 5: the five initiatives ----------
  function icon(ctx, kind, x, y, r) {
    G.ellipse(ctx, x, y, r, r, { fill: COL.green, lw: 0.01 });
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const q = r * 0.5;
    ctx.beginPath();
    if (kind === 'flag') { ctx.moveTo(-q * 0.6, q); ctx.lineTo(-q * 0.6, -q); ctx.lineTo(q, -q * 0.6); ctx.lineTo(-q * 0.6, -q * 0.1); ctx.stroke(); }
    else if (kind === 'mail') { ctx.strokeRect(-q, -q * 0.65, q * 2, q * 1.3); ctx.moveTo(-q, -q * 0.65); ctx.lineTo(0, q * 0.1); ctx.lineTo(q, -q * 0.65); ctx.stroke(); }
    else if (kind === 'brush') { ctx.moveTo(q, -q); ctx.lineTo(-q * 0.2, q * 0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(-q * 0.45, q * 0.5, q * 0.4, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'mic') { ctx.roundRect(-q * 0.35, -q, q * 0.7, q * 1.2, q * 0.35); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, q * 0.7, 0.1 * Math.PI, 0.9 * Math.PI); ctx.moveTo(0, q * 0.7); ctx.lineTo(0, q); ctx.stroke(); }
    else { ctx.moveTo(-q, -q * 0.2); ctx.lineTo(0, -q * 0.7); ctx.lineTo(q, -q * 0.2); ctx.lineTo(0, q * 0.3); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-q * 0.55, 0); ctx.lineTo(-q * 0.55, q * 0.6); ctx.lineTo(q * 0.55, q * 0.6); ctx.lineTo(q * 0.55, 0); ctx.stroke(); }
    ctx.restore();
  }
  function sInits(ctx, t) {
    const t0 = ev.inits;
    bgLight(ctx);
    header(ctx, t, t0, 'المبادرات التعليمية', 'خمس مبادرات مرنة', 360, false);
    const top = 470, ch = 158, gap = 20;
    S.inits.forEach((c, i) => {
      const k = pop(t, c.t, 0.4);
      if (k <= 0) return;
      const y = top + i * (ch + gap);
      ctx.save(); ctx.translate((1 - Math.min(1, k)) * 500, 0); ctx.globalAlpha = clamp(k);
      ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.beginPath(); ctx.roundRect(SF.x + 26, y + 8, SF.w - 40, ch, 20); ctx.fill();
      ctx.fillStyle = i === S.inits.filter((q) => t >= q.t).length - 1 ? COL.dark : '#FFFFFF'; ctx.beginPath(); ctx.roundRect(SF.x + 20, y, SF.w - 40, ch, 20); ctx.fill();
      const active = ctx.fillStyle !== '#ffffff';
      const right = SF.x + SF.w - 40;
      txt(ctx, '0' + (i + 1), right - 40, y + 96, { size: 58, color: COL.green, align: 'center' });
      txt(ctx, c.title, right - 100, y + 72, { size: 46, color: active ? COL.white : COL.ink, align: 'right' });
      txt(ctx, c.sub, right - 100, y + 124, { size: 32, color: active ? '#BFD3CC' : COL.mute, align: 'right' });
      icon(ctx, c.icon, SF.x + 100, y + ch / 2, 46);
      ctx.restore();
    });
  }

  // ---------- scene 6: one voice ----------
  function sTogether(ctx, t) {
    const t0 = ev.together;
    bgDark(ctx, t, t0);
    header(ctx, t, t0, 'المحصلة', 'مجتمع تعليمي كامل', 360, true);
    const cast = [
      { st: GIRL, s: 0.5, dx: -330, w: find('طلاب') }, { st: BOY, s: 0.52, dx: -170, w: find('طلاب') },
      { st: TEACHER, s: 0.6, dx: 0, w: find('ومعلم') }, { st: FATHER, s: 0.62, dx: 175, w: find('وأسر') }, { st: BOY, s: 0.46, dx: 320, w: find('وأسر') },
    ];
    const cheer = t >= ev.hashtag;
    cast.forEach((c, i) => {
      const k = fadeIn(t, S.words[c.w].t - 0.1 + i * 0.08, 0.4);
      if (k <= 0) return;
      const b = cheer ? Math.abs(Math.sin((t - ev.hashtag) * 6 + i)) * 26 : 0;
      ctx.save(); ctx.globalAlpha = k;
      Ch.person(ctx, { x: CX + c.dx, y: 1180 + (1 - k) * 80 - b, s: c.s, pose: 'stand', style: c.st, eyes: 'happy', mouth: cheer ? 'open' : 'smile', gesture: cheer ? 'cheer' : null });
      ctx.restore();
    });
    const k = clamp((t - ev.hashtag) / 0.28);
    if (k > 0) {
      const sc = lerp(1.8, 1, ease.outCubic(k));
      ctx.save(); ctx.translate(CX, 640); ctx.scale(sc, sc); ctx.rotate(-0.04); ctx.globalAlpha = k;
      ctx.fillStyle = COL.green; ctx.beginPath(); ctx.roundRect(-330, -95, 660, 150, 24); ctx.fill();
      txt(ctx, '#يامال_العز', 0, 22, { size: 96, color: COL.white });
      ctx.restore();
      const fl = 0.45 * Math.exp(-(t - ev.hashtag) * 9); if (fl > 0.01) { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, W, H); }
      if (t - ev.hashtag < 3) G.confetti(ctx, t, ev.hashtag, { n: 90, seed: 4, spawn: 0.6 });
    } else txt(ctx, 'يقول بصوت واحد', CX, 640, { size: 56, color: COL.gold, alpha: fadeIn(t, S.words[find('يقول')].t) });
  }

  // ---------- scene 7: thank you ----------
  function sThanks(ctx, t) {
    const t0 = ev.thanks;
    bgDark(ctx, t, t0);
    ctx.save(); ctx.globalAlpha = 0.18 * fadeIn(t, t0, 0.8);
    G.rays(ctx, CX, 900, { n: 28, r0: 140, r1: 1300, color: COL.gold, lw: 10, spin: (t - t0) * 0.08 });
    ctx.restore();
    const k = fadeIn(t, t0, 0.6);
    soldier(ctx, CX, 1240 + (1 - k) * 60, 0.78, t, { eyes: 'normal' });
    txt(ctx, 'شكرًا', CX, 430, { size: 120, color: COL.white, alpha: fadeIn(t, t0 + 0.05) });
    txt(ctx, 'يا أبطال الوطن', CX, 540, { size: 84, color: COL.gold, alpha: fadeIn(t, S.words[find('أبطال', 80)].t) });
    ribbon(ctx, CX - 260, 760, 0.8, fadeIn(t, t0 + 1.2));
    txt(ctx, '#يامال_العز', CX, 1340, { size: 56, color: COL.white, alpha: fadeIn(t, t0 + 1.6) });
    txt(ctx, 'اعتزاز · بالتعاون مع وزارة التعليم', CX, 1405, { size: 34, color: '#BFD3CC', alpha: fadeIn(t, t0 + 2) });
    const out = clamp((t - (S.DURATION - 1.2)) / 1.2); if (out > 0) { ctx.fillStyle = `rgba(0,0,0,${out})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- subtitles (Arabic, right-to-left, a whole line at a time) ----------
  function subs(ctx, t) {
    if (t < ev.goal || t > ev.thanks) return; // the title and the end card already show the words
    const line = S.subtitles.find((l) => t >= l.t && t < l.end);
    if (!line) return;
    const a = Math.min(clamp((t - line.t) / 0.12), clamp((line.end - t) / 0.12));
    const y = SF.y + SF.h - 50, size = 46;
    const w = G.measure(ctx, line.text, size, AR, 700, 'ar') + 60;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(8,30,24,0.78)'; ctx.beginPath(); ctx.roundRect(CX - w / 2, y - 62, w, 88, 18); ctx.fill(); ctx.restore();
    txt(ctx, line.text, CX, y, { size, color: COL.white, alpha: a });
  }

  const DRAW = { title: sTitle, goal: sGoal, why: sWhy, stages: sStages, inits: sInits, together: sTogether, thanks: sThanks };
  Studio.film({
    draw(ctx, t) {
      DRAW[scene(t)](ctx, t);
      // a green wipe across every cut
      for (const c of S.cuts) {
        const u = (t - c + 0.22) / 0.44;
        if (u > 0 && u < 1) { ctx.save(); ctx.fillStyle = COL.green; const x = lerp(W * 1.6, -W * 0.8, ease.inOutCubic(u)); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + W * 0.7, 0); ctx.lineTo(x + W * 0.3, H); ctx.lineTo(x - W * 0.4, H); ctx.closePath(); ctx.fill(); ctx.restore(); }
      }
      subs(ctx, t);
    },
    post: { paper: 0.1, vignette: 0.25, grain: 0.03 },
  });
})();
