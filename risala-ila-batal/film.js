// THE FILM — realistic photos (ElevenLabs, Seedream) in slow Ken Burns moves, cross-faded on the
// voice's sentences, with the letter's words written on screen. Pure function of t.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio;
  const { clamp, lerp, ease } = U;
  const W = G.W, H = G.H, SF = G.SAFE, CX = SF.x + SF.w / 2;
  const AR = 'Noto Naskh Arabic';
  const COL = { green: '#1FA34F', gold: '#E9BC4F', white: '#FFFFFF', cream: '#F6EEDC' };
  const imgs = [];
  const txt = (ctx, s, x, y, o = {}) => G.text(ctx, s, x, y, Object.assign({ fam: AR, weight: 700, align: 'center', boil: 0, color: COL.white, lang: 'ar' }, o));
  const fadeIn = (t, t0, d = 0.5) => ease.outCubic(clamp((t - t0) / d));

  function photos(ctx, t) {
    S.shots.forEach((s, i) => {
      const t0 = i === 0 ? 0 : s.t - S.XF / 2, t1 = s.end + S.XF / 2;
      if (t < t0 || t > t1) return;
      const a = i === 0 ? 1 : clamp((t - t0) / S.XF);
      ctx.save(); ctx.globalAlpha = a;
      G.kenBurns(ctx, imgs[i], 0, 0, W, H, t, s.t - S.XF / 2, s.end + S.XF / 2, { from: s.move.from, to: s.move.to, ease: ease.linear });
      ctx.restore();
    });
  }
  function grade(ctx, t) {
    // a bottom gradient for the words, and a soft top shade
    const g = ctx.createLinearGradient(0, H * 0.5, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.5, W, H * 0.5);
    const g2 = ctx.createLinearGradient(0, 0, 0, H * 0.18);
    g2.addColorStop(0, 'rgba(0,0,0,0.45)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H * 0.18);
  }
  const SCHOOL = 'متوسطة وثانوية الجوفاء وبرامج التربية الخاصة';
  function tag(ctx, t) {
    // the school's name stays on screen from the first frame to the last
    const s = fadeIn(t, 0, 0.4);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 14;
    txt(ctx, SCHOOL, CX, SF.y + 28, { size: 42, color: COL.white, alpha: s });
    ctx.restore();
    ctx.save(); ctx.globalAlpha = s; ctx.fillStyle = COL.green; ctx.fillRect(CX - 60, SF.y + 54, 120, 6); ctx.restore();
    const a = fadeIn(t, 0.2) * (1 - clamp((t - S.ev.endCard) / 0.4));
    if (a <= 0) return;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 12;
    txt(ctx, 'رسالة إلى بطل', CX, SF.y + 98, { size: 36, color: COL.cream, alpha: a });
    ctx.restore();
  }
  function title(ctx, t) {
    const a = fadeIn(t, S.ev.title, 0.6) * (1 - clamp((t - (S.VO_AT - 0.3)) / 0.4));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
    txt(ctx, 'إلى بطل الوطن', CX, H * 0.45, { size: 104, alpha: a });
    txt(ctx, 'بقلم طالب من مدارس الوطن', CX, H * 0.45 + 90, { size: 44, color: COL.gold, alpha: a });
  }
  function subs(ctx, t) {
    if (t >= S.ev.endCard) return;
    const line = S.subtitles.find((l) => t >= l.t && t < l.end);
    if (!line) return;
    const a = Math.min(clamp((t - line.t) / 0.15), clamp((line.end - t) / 0.15));
    const y = SF.y + SF.h - 70, rise = (1 - ease.outCubic(clamp((t - line.t) / 0.3))) * 18;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 18;
    txt(ctx, line.text, CX, y + rise, { size: 58, alpha: a });
    ctx.restore();
  }
  function endCard(ctx, t) {
    const t0 = S.ev.endCard;
    if (t < t0) return;
    const a = fadeIn(t, t0, 0.8);
    ctx.save(); ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 20;
    txt(ctx, 'شكرًا يا بطل', CX, SF.y + 200, { size: 112, alpha: a });
    txt(ctx, 'يامال العز', CX, SF.y + 320, { size: 84, color: COL.gold, alpha: fadeIn(t, t0 + 0.6, 0.8) });
    ctx.restore();
    // credits: the activity leader and the principal, on a dark band above the hashtag
    const c = fadeIn(t, t0 + 1.0, 0.7), cy = SF.y + SF.h - 330;
    ctx.save(); ctx.globalAlpha = c * 0.6; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.roundRect(SF.x + 20, cy - 70, SF.w - 40, 170, 24); ctx.fill(); ctx.restore();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 10;
    txt(ctx, 'رائد النشاط', CX + 210, cy - 20, { size: 34, color: COL.gold, alpha: c });
    txt(ctx, 'عبدالرحمن أحمد الزهراني', CX + 210, cy + 40, { size: 40, alpha: c });
    txt(ctx, 'مدير المدرسة', CX - 210, cy - 20, { size: 34, color: COL.gold, alpha: c });
    txt(ctx, 'حسن أحمد صالح الزهراني', CX - 210, cy + 40, { size: 40, alpha: c });
    ctx.restore();
    ctx.save(); ctx.globalAlpha = c * 0.5; ctx.fillStyle = COL.cream; ctx.fillRect(CX - 1, cy - 45, 2, 115); ctx.restore();
    const b = fadeIn(t, t0 + 1.4, 0.6);
    ctx.save(); ctx.globalAlpha = b; ctx.fillStyle = COL.green; ctx.beginPath(); ctx.roundRect(CX - 250, SF.y + SF.h - 170, 500, 100, 20); ctx.fill(); ctx.restore();
    txt(ctx, '#يامال_العز', CX, SF.y + SF.h - 100, { size: 58, alpha: b });
  }

  Studio.film({
    async init() { for (const s of S.shots) imgs.push(await Studio.loadImage(s.img)); },
    draw(ctx, t) {
      photos(ctx, t);
      grade(ctx, t);
      title(ctx, t);
      tag(ctx, t);
      subs(ctx, t);
      endCard(ctx, t);
    },
    post: { paper: 0, vignette: 0.3, grain: 0.04 },
  });
})();
