/* جسر الوادي: التحكم والواجهة والصوت والحفظ. */
(() => {
  'use strict';
  const { LEVELS, Run, free, freeLine, length, inkOf, WATER } = Sim, $ = id => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d'), num = n => n.toLocaleString('ar-EG', { maximumFractionDigits: 1 });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const KEY = 'jisr.v1';
  let save = { stars: [], mute: false };
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.stars)) save = { stars: d.stars.slice(0, LEVELS.length), mute: !!d.mute }; } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
  const count = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), unlocked = i => i === 0 || save.stars[i - 1] > 0;

  let mode = 'home', li = 0, lv = LEVELS[1], strokes = [], cur = null, run = null, hint = false, tries = 0;
  let W, H, dpr, cam, bg, fg, time = 0, acc = 0, shake = 0, after = 0, bits = [], T, got = false, splashed = false, tipTimer;

  /* ---------- الصوت ---------- */
  const Snd = (() => {
    let ac, out, eng, engG, engF, pen, penG;
    function init() {
      if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try {
        ac = new A(); out = ac.createGain(); out.gain.value = save.mute ? 0 : .6; out.connect(ac.destination);
        eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 45; engF = ac.createBiquadFilter(); engF.frequency.value = 260; engG = ac.createGain(); engG.gain.value = 0; eng.connect(engF).connect(engG).connect(out); eng.start();
        const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; init.noise = b;
        pen = ac.createBufferSource(); pen.buffer = b; pen.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .8; penG = ac.createGain(); penG.gain.value = 0; pen.connect(f).connect(penG).connect(out); pen.start();
      } catch { ac = null; }
    }
    const tone = (f, at, len, type = 'triangle', v = .3, to) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v, t + .012); q.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(q).connect(out); o.start(t); o.stop(t + len + .02); };
    const puff = (fr, len, v) => { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), q = ac.createGain(); s.buffer = init.noise; f.frequency.setValueAtTime(fr, t); f.frequency.exponentialRampToValueAtTime(90, t + len); q.gain.setValueAtTime(v, t); q.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(q).connect(out); s.start(t, Math.random() * .4); s.stop(t + len); };
    return {
      init, mute: m => { if (ac) out.gain.setTargetAtTime(m ? 0 : .6, ac.currentTime, .02); },
      engine: (on, v) => { if (!ac) return; const t = ac.currentTime; engG.gain.setTargetAtTime(on ? .16 : 0, t, .08); eng.frequency.setTargetAtTime(42 + v * 13, t, .08); engF.frequency.setTargetAtTime(220 + v * 90, t, .1); },
      pen: v => { if (ac) penG.gain.setTargetAtTime(v, ac.currentTime, .03); },
      click: () => tone(520, 0, .07, 'triangle', .2), horn: () => { tone(392, 0, .16, 'square', .09); tone(494, 0, .16, 'square', .07); tone(392, .22, .24, 'square', .09); tone(494, .22, .24, 'square', .07); },
      thud: v => puff(420, .18, Math.min(.5, v)), splash: () => { puff(3200, .9, .7); tone(180, 0, .4, 'sine', .3, 50); }, book: () => [659, 880, 1319].forEach((f, i) => tone(f, i * .07, .28, 'triangle', .25)),
      lose: () => [330, 277, 220].forEach((f, i) => tone(f, i * .15, .28, 'triangle', .25)), win: () => [392, 494, 587, 784, 988].forEach((f, i) => { tone(f, i * .1, .45, 'triangle', .28); tone(f / 2, i * .1, .4, 'sine', .2); }), star: i => tone(784 * Math.pow(1.26, i), 0, .4, 'triangle', .3),
      snap: () => { puff(1400, .1, .4); tone(150, 0, .1, 'square', .12, 70); },
    };
  })();

  /* ---------- الكاميرا ---------- */
  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr);
    const s = Math.min(W / 18, H / 14.6), tall = H / W > 1.15;
    cam = { s, x: W / 2 - 9 * s, y: H * (mode === 'home' ? (tall ? .55 : .6) : (tall ? .58 : .645)) };
    T = Art.THEMES[lv.theme]; bg = Art.backdrop(W, H, dpr, cam, lv, li + 2); fg = Art.terrain(W, H, dpr, cam, lv, li + 2);
  }
  const at = e => [(e.clientX * dpr - cam.x) / cam.s, (cam.y - e.clientY * dpr) / cam.s];

  /* ---------- الرسم ---------- */
  const total = () => inkOf(strokes) + (cur ? length(cur) : 0);
  function extend(p) {
    const n = cur.length ? cur[cur.length - 1] : null;
    if (!n) { if (free(lv, ...p)) cur.push(p); return; }
    const d = Math.hypot(p[0] - n[0], p[1] - n[1]); if (d < .1) return;
    const steps = Math.ceil(d / .22), ux = (p[0] - n[0]) / steps, uy = (p[1] - n[1]) / steps;
    for (let i = 0; i < steps; i++) {
      const a = cur[cur.length - 1]; let b = null;
      const st = Math.hypot(ux, uy) || 1, m = .16;
      // عند ملامسة الصخر ينزلق الخط بمحاذاته
      for (const q of [[a[0] + ux, a[1] + uy], [a[0] + Math.sign(ux) * Math.max(Math.abs(ux), .02), a[1]], [a[0] + ux * .8, a[1] + m * .7], [a[0], a[1] + uy]]) {
        if (Math.hypot(q[0] - a[0], q[1] - a[1]) < .02) continue;
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= Math.hypot(a[0] - p[0], a[1] - p[1]) - .004 * st) continue;
        if (freeLine(lv, a, q)) { b = q; break; }
      }
      if (!b) return;
      const room = lv.ink - total(), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (room < len) { say('انتهى الحبر'); $('ink').classList.add('low'); return; }
      cur.push(b);
    }
  }
  let pid = null, lastXY = null;
  cv.addEventListener('pointerdown', e => {
    Snd.init(); if (mode !== 'draw' || pid !== null || e.button > 0) return;
    pid = e.pointerId; try { cv.setPointerCapture(pid); } catch { } cur = []; lastXY = at(e); extend(lastXY); tip('');
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== pid || !cur) return;
    const list = e.getCoalescedEvents?.() || [], ev = list.length ? list : [e];
    for (const q of ev) extend(at(q)); const p = at(e); Snd.pen(Math.min(.12, Math.hypot(p[0] - lastXY[0], p[1] - lastXY[1]) * .35)); lastXY = p; ui();
  });
  const lift = e => {
    if (e.pointerId !== pid) return; pid = null; Snd.pen(0);
    if (cur && length(cur) > .35) strokes.push(smooth(cur)); cur = null; ui();
  };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  // تنعيم رجفة الإصبع من غير دخول الصخر
  function smooth(p) {
    let o = p; for (let k = 0; k < 2; k++) o = o.map((q, i) => { if (!i || i === o.length - 1) return q; const m = [(o[i - 1][0] + q[0] * 2 + o[i + 1][0]) / 4, (o[i - 1][1] + q[1] * 2 + o[i + 1][1]) / 4]; return free(lv, ...m) ? m : q; });
    return o;
  }

  /* ---------- الواجهة ---------- */
  function tip(s, ms) { clearTimeout(tipTimer); const e = $('tip'); if (s) { e.textContent = s; e.hidden = false; } e.style.opacity = s ? 1 : 0; if (ms) tipTimer = setTimeout(() => e.style.opacity = 0, ms); }
  const say = s => { if ($('tip').textContent !== s || $('tip').style.opacity === '0') tip(s, 1800); };
  function ui() {
    const used = total(), left = Math.max(0, lv.ink - used), draw = mode === 'draw';
    $('ink').firstElementChild.style.transform = `scaleX(${left / lv.ink})`; $('ink').classList.toggle('low', used > lv.par);
    $('ink').lastElementChild.style.insetInlineStart = (1 - lv.par / lv.ink) * 100 + '%';
    $('left').textContent = `حبر ${num(left)} م`;
    $('undo').disabled = $('clear').disabled = !draw || !strokes.length; $('hint').disabled = !draw;
    $('go').textContent = mode === 'run' ? 'أوقف' : 'انطلق'; $('go').disabled = draw && !strokes.length || mode === 'end';
  }
  const starSvg = (on, d = 0) => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" style="animation-delay:${d}s" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.8l-6.3 3.4L7 14.1 1.8 9.200l7.1-.9z" fill="${on ? '#ffc21a' : '#d9bb8b'}" stroke="${on ? '#b97400' : '#b98d4e'}" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
  function map() {
    const next = LEVELS.findIndex((_, i) => unlocked(i) && !save.stars[i]);
    $('map').innerHTML = LEVELS.map((l, i) => {
      const n = count(save.stars[i] || 0), ok = unlocked(i);
      return `<button data-i="${i}" ${ok ? '' : 'disabled'} class="${i === next ? 'now' : ''}" aria-label="المرحلة ${num(i + 1)}: ${l.name}، ${ok ? `${num(n)} من ٣ نجوم` : 'مقفلة'}">${num(i + 1)}${ok ? `<svg viewBox="0 0 36 12" aria-hidden="true">${[0, 1, 2].map(k => `<path transform="translate(${k * 12} 0) scale(.5)" d="M12 1.800l3.1 6.5 7.1.9-5.2 4.9 1.3 7.100L12 17.800l-6.3 3.400L7 14.1 1.8 9.200l7.1-.9z" fill="${k < n ? '#d6402b' : '#c9a873'}"/>`).join('')}</svg>` : `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 5h8v6H2z" fill="currentColor"/><path d="M4 5V3.500a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`}</button>`;
    }).join('');
    $('play').textContent = next < 0 ? 'العب من جديد' : next ? 'أكمل اللعب' : 'العب'; $('play').dataset.i = Math.max(0, next);
  }
  function show() { const h = mode === 'home'; $('home').hidden = !h; $('top').hidden = $('tools').hidden = h; $('tip').hidden = h; $('end').hidden = mode !== 'end'; }
  function home() { mode = 'home'; li = 1; lv = LEVELS[1]; demo(); layout(); map(); show(); Snd.engine(false, 0); }
  function demo() { run = new Run(lv, lv.sol); got = splashed = false; after = 0; bits = []; }
  function open(i) { li = i; lv = LEVELS[i]; strokes = []; hint = false; tries = 0; edit(); layout(); tip(lv.tip); }
  function edit() { mode = 'draw'; run = null; cur = null; pid = null; bits = []; got = splashed = false; after = 0; acc = 0; $('name').textContent = `${num(li + 1)}. ${lv.name}`; show(); ui(); Snd.engine(false, 0); }
  function start() { if (mode !== 'draw' || !strokes.length) return; mode = 'run'; run = new Run(lv, strokes); got = splashed = false; after = 0; acc = 0; tip(''); hint = false; Snd.snap(); Snd.horn(); ui(); }
  function finish() {
    mode = 'end'; Snd.engine(false, 0); const won = run.state === 'won', card = $('card');
    if (won) {
      const ink = inkOf(strokes), goals = [[1, true, 'وصل الباص إلى العلم'], [2, run.book, run.book ? 'التقطت الكتاب' : 'فاتك الكتاب'], [4, ink <= lv.par, `الحبر ${num(Math.ceil(ink * 10) / 10)} م، والمطلوب ${num(lv.par)} أو أقل`]];
      const m = goals.reduce((n, q) => n + (q[1] ? q[0] : 0), 0), n = count(m); if (n >= count(save.stars[li] || 0)) save.stars[li] = m; store();
      const last = li === LEVELS.length - 1, sum = save.stars.reduce((a, b) => a + count(b || 0), 0);
      card.innerHTML = `<div id="stars">${[0, 1, 2].map(k => starSvg(k < n, .15 + k * .22)).join('')}</div><h2 id="endT">${last ? 'وصلت إلى القمة' : ['', 'وصلنا', 'أحسنت', 'جسر متقن'][n]}</h2><ul>${goals.map(q => `<li class="${q[1] ? '' : 'no'}">${starSvg(q[1])}${q[2]}</li>`).join('')}</ul>${last ? `<p>مجموع نجومك ${num(sum)} من ${num(LEVELS.length * 3)}</p>` : ''}<div><button class="btn alt" data-do="again">أعد الرسم</button><button class="btn" data-do="${last ? 'home' : 'next'}">${last ? 'المراحل' : 'التالية'}</button></div>`;
      for (let k = 0; k < n; k++) setTimeout(() => Snd.star(k), 200 + k * 220);
    } else {
      tries++; Snd.lose();
      const s = { water: ['سقط الباص في الوادي', 'عدّل الجسر وحاول مرة أخرى.'], flip: ['انقلب الباص', 'خفّف الميل واجعل الخط أكثر نعومة.'], stuck: ['توقف الباص', 'الطريق مسدود أو شديد الميل.'], rock: ['أصابت الصخرة الباص', 'أبعد الصخرة عن طريقه.'] }[run.why];
      card.innerHTML = `<div style="height:26px"></div><h2 id="endT">${s[0]}</h2><p>${s[1]}</p><div><button class="btn alt" data-do="hint">تلميح</button><button class="btn" data-do="edit">عدّل الرسم</button></div>`;
    }
    show(); ui(); card.querySelector('.btn:not(.alt)').focus({ preventScroll: true });
  }
  $('card').addEventListener('click', e => { const d = e.target.closest('button')?.dataset.do; if (!d) return; Snd.click(); if (d === 'next') open(li + 1); else if (d === 'home') home(); else { if (d === 'again') strokes = []; edit(); if (d === 'hint') showHint(); } });
  function showHint() { hint = !hint; tip(hint ? 'تتبّع النقاط، وهي حل من حلول كثيرة' : '', 3500); }
  const on = (id, f) => $(id).addEventListener('click', () => { Snd.init(); Snd.click(); f(); });
  on('play', () => open(+$('play').dataset.i)); $('map').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { Snd.init(); Snd.click(); open(+b.dataset.i); } });
  on('back', home); on('go', () => mode === 'run' ? edit() : start()); on('undo', () => { strokes.pop(); ui(); }); on('clear', () => { strokes = []; ui(); }); on('hint', showHint);
  const muteUi = () => { $('mute').setAttribute('aria-pressed', save.mute); $('mute').setAttribute('aria-label', save.mute ? 'شغّل الصوت' : 'أوقف الصوت'); $('wave').setAttribute('d', save.mute ? 'M16.5 9.500l5 5M21.5 9.500l-5 5' : 'M16.5 8.500a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12'); };
  on('mute', () => { save.mute = !save.mute; store(); Snd.mute(save.mute); muteUi(); });
  addEventListener('keydown', e => {
    if (e.ctrlKey && e.code === 'KeyZ' || e.code === 'KeyZ') { if (mode === 'draw' && strokes.length) { strokes.pop(); ui(); } }
    else if (e.code === 'Escape' && mode !== 'home') mode === 'draw' ? home() : edit();
    else if (e.code === 'KeyR' && mode === 'run') edit();
    else if (e.code === 'KeyH' && mode === 'draw') showHint();
    else if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); mode === 'run' ? edit() : start(); }
  });

  /* ---------- الجسيمات ---------- */
  const spray = (n, f) => { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) bits.push({ life: 1, ...f(i) }); if (bits.length > 260) bits.splice(0, bits.length - 260); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function effects(dt) {
    const c = run.car, p = c.getPosition(), v = c.getLinearVelocity(), quiet = mode === 'home';
    if (run.state === 'run' && run.t > .9 && Math.random() < .35) { const q = c.getWorldPoint(new planck.Vec2(-1.45, -.35)); spray(1, () => ({ x: q.x, y: q.y, vx: rnd(-1.4, -.5), vy: rnd(.1, .7), r: .1, grow: .35, g: .6, col: '#ffffff', a: .5, fade: 1.5 })); }
    for (const w of run.wheels) { let touch = false; for (let k = w.body.getContactList(); k; k = k.next) touch ||= k.contact.isTouching(); if (touch && Math.abs(v.x) > 1.5 && Math.random() < .3) { const q = w.body.getPosition(); spray(1, () => ({ x: q.x, y: q.y - .4, vx: rnd(-1.2, 0), vy: rnd(.3, 1.2), r: .06, grow: .2, g: -1.5, col: T.cap, a: .75, fade: 2 })); } }
    if (run.book && !got) { got = true; const [x, y] = lv.book; spray(18, i => ({ x, y, vx: Math.cos(i) * rnd(1, 4), vy: Math.sin(i) * rnd(1, 4), r: .15, star: 1, g: -3, col: i % 2 ? '#ffe27a' : '#fff', a: 1, fade: 1.3 })); if (!quiet) Snd.book(); }
    if (p.y < WATER + .4 && !splashed) { splashed = true; shake = .5; spray(46, () => ({ x: p.x + rnd(-1.2, 1.2), y: WATER, vx: rnd(-3, 3), vy: rnd(3, 10), r: rnd(.08, .24), g: -14, col: Math.random() < .5 ? '#ffffff' : T.water[0], a: .95, fade: .8 })); if (!quiet) Snd.splash(); }
    let hit = 0; for (const h of run.hits) hit = Math.max(hit, h); run.hits.length = 0; if (hit > 7 && !quiet) { Snd.thud(hit / 50); shake = Math.max(shake, Math.min(.35, hit / 90)); }
    if (!quiet) Snd.engine(run.state === 'run' && run.t > .5, Math.abs(run.wheels[0].body.getAngularVelocity()));
    if (run.state !== 'run') {
      if (!after && run.state === 'won') { const cs = ['#ffc21a', '#d6402b', '#2bb7a9', '#ffffff', '#1c7f86'], [x, y] = lv.goal; spray(90, i => ({ x: x + rnd(-.6, .6), y: y + 1.5, vx: rnd(-6, 4), vy: rnd(4, 13), r: rnd(.09, .17), rect: 1, spin: rnd(-9, 9), g: -9, drag: 1.2, col: cs[i % 5], a: 1, fade: .42 })); if (!quiet) { Snd.win(); } }
      after += dt; if (after > (run.state === 'won' ? 1.5 : .8)) mode === 'home' ? (after > 2.6 && demo()) : mode === 'run' && finish();
    }
  }
  function tick(dt) {
    acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 5) { acc -= 1 / 60; if (run && mode !== 'draw') run.step(); } if (n > 4) acc = 0;
    if (run && (mode === 'run' || mode === 'home')) effects(dt);
    shake = Math.max(0, shake - dt * 1.4);
    bits = bits.filter(b => (b.life -= dt * b.fade) > 0); for (const b of bits) { b.vy += b.g * dt; if (b.drag) { b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.grow) b.r += b.grow * dt; }
  }

  /* ---------- المشهد ---------- */
  function draw() {
    const t = time; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); Art.clouds(g, cam, W, T, calm ? 0 : t); Art.water(g, cam, W, H, T, t, false);
    const j = calm ? 0 : shake * shake * cam.s * .9, k = { s: cam.s, x: cam.x + rnd(-j, j), y: cam.y + rnd(-j, j) };
    g.drawImage(fg, k.x - cam.x, k.y - cam.y); Art.world(g, k);
    const [gx, gy] = lv.goal, up = run && run.state === 'won' ? 1 : 0; Art.flag(g, gx, gy, t, up);
    if (lv.plank) { const q = run && mode !== 'draw' ? run.plank.body : null; Art.plank(g, lv.plank.x, lv.plank.y, q ? q.getAngle() : 0, lv.plank.half, -.35); }
    if (!run || !run.book) Art.book(g, lv.book[0], lv.book[1], t);
    if (run && mode !== 'draw') {
      for (const b of run.bridges) { const p = b.body.getPosition(); g.save(); g.translate(p.x, p.y); g.rotate(b.body.getAngle()); Art.wood(g, b.strokes); g.restore(); }
      for (const b of run.balls) { const p = b.body.getPosition(); Art.rock(g, p.x, p.y, b.r, b.body.getAngle()); }
      const p = run.car.getPosition(), v = run.car.getLinearVelocity(), a = run.car.getAngle();
      Art.bus(g, p.x, p.y, a, run.wheels.map(w => { const q = w.body.getPosition(); return [q.x, q.y, w.body.getAngle()]; }), { t, speed: Math.min(2, Math.abs(v.x) / 2), vy: v.y, scared: v.y < -4 || Math.abs(a) > .75 || run.state === 'lost', lamp: T.night || lv.cave });
    } else {
      for (const b of lv.balls || []) Art.rock(g, b.x, b.y, b.r, 0);
      const [x, y] = lv.start, bob = Math.sin(t * 14) * .008; Art.bus(g, x, y + .95 + bob, 0, [[x - .82, y + .43, 0], [x + .82, y + .43, 0]], { t, speed: .3, vy: 0, scared: false, lamp: T.night || lv.cave });
      if (hint) Art.guide(g, lv.sol, t);
      for (const s of strokes) Art.chalk(g, s); if (cur && cur.length > 1) Art.chalk(g, cur);
    }
    for (const b of bits) { g.globalAlpha = Math.min(1, b.life * 1.6) * b.a; g.fillStyle = b.col; if (b.star) Art.star(g, b.x, b.y, b.r); else if (b.rect) { g.save(); g.translate(b.x, b.y); g.rotate(b.spin * b.life); g.fillRect(-b.r, -b.r * .5 * Math.abs(Math.cos(b.life * 14)), b.r * 2, b.r * Math.abs(Math.cos(b.life * 14))); g.restore(); } else { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } }
    g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); Art.water(g, k, W, H, T, t, true);
  }
  let last = 0; function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += dt; tick(dt); draw(); requestAnimationFrame(frame); }

  addEventListener('resize', () => { layout(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { Snd.engine(false, 0); Snd.pen(0); } });
  document.addEventListener('gesturestart', e => e.preventDefault());
  // يحفظ مكان اللاعب إذا أعيد تحميل الصفحة عند تحديثها
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ li: mode === 'home' ? -1 : li, strokes }));
  function boot(d) { muteUi(); home(); if (d && d.li >= 0 && LEVELS[d.li]) { open(d.li); if (Array.isArray(d.strokes)) strokes = d.strokes; ui(); } requestAnimationFrame(frame); }
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
})();
