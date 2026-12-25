/* طريق العقبة: التحكم والواجهة والصوت والحفظ. */
(() => {
  'use strict';
  const { LEVELS, bot, START, clamp } = Drive, Sim = Drive.Drive, $ = i => document.getElementById(i), num = n => n.toLocaleString('ar-EG', { maximumFractionDigits: 0 });
  const clock = t => `${num(Math.floor(t / 60))}:${Math.floor(t % 60).toLocaleString('ar-EG', { minimumIntegerDigits: 2 })}`, KEY = 'aqaba.v1';
  let save = { stars: [], mute: false, view: 0 }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.stars)) save = { stars: s.stars.slice(0, LEVELS.length), mute: !!s.mute, view: [0, 1, 2].includes(s.view) ? s.view : 0 }; } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } }, count = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), unlocked = i => !i || save.stars[i - 1] > 0;
  let W, mode = 'home', li = 0, d, point = null, time = 0, acc = 0, after = 0, msgT, wide = false;
  const q = { steer: 0, gas: 0, brake: 0, horn: false }, keys = {}, touch = { steer: null, gas: false, brake: false };

  /* ---------- الصوت ---------- */
  const Snd = (() => {
    let ac, out, e1, e2, eg, ef, wind, rain, noise, sq;
    const loop = (f, Q, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = Q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return g; };
    function init() {
      if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try {
        ac = new A(); out = ac.createGain(); out.gain.value = save.mute ? 0 : .6; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
        e1 = ac.createOscillator(); e2 = ac.createOscillator(); e1.type = 'sawtooth'; e2.type = 'square'; ef = ac.createBiquadFilter(); ef.frequency.value = 240; eg = ac.createGain(); eg.gain.value = 0; e1.connect(ef); e2.connect(ef); ef.connect(eg).connect(out); e1.start(); e2.start(); wind = loop(500, .5); rain = loop(3800, .3, 'highpass'); sq = loop(1500, 6);
      } catch { ac = null; }
    }
    const tone = (f, at, len, type = 'triangle', v = .25, to) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + len * .7); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); };
    const burst = (f, len, v) => { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(80, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len); };
    return {
      init, mute: m => ac && out.gain.setTargetAtTime(m ? 0 : .6, ac.currentTime, .02),
      run(on, v, gas, wet, squeal) { if (!ac) return; const t = ac.currentTime, gear = v < 5 ? 0 : v < 10 ? 1 : v < 15 ? 2 : 3, r = 34 + (v - [0, 3.4, 7.6, 11.6][gear]) * [9, 6.5, 5.2, 4][gear] + gas * 5; e1.frequency.setTargetAtTime(r, t, .09); e2.frequency.setTargetAtTime(r * .502, t, .09); ef.frequency.setTargetAtTime(190 + gas * 260 + v * 9, t, .1); eg.gain.setTargetAtTime(on ? .13 + gas * .09 : 0, t, .08); wind.gain.setTargetAtTime(on ? Math.min(.09, v * .005) : 0, t, .2); rain.gain.setTargetAtTime(on && wet ? .07 : 0, t, .3); sq.gain.setTargetAtTime(on && squeal ? .08 : 0, t, .05); },
      click: () => tone(560, 0, .07, 'triangle', .2), horn: () => [[466, 0, .13], [587, .14, .13], [698, .28, .13], [587, .42, .13], [932, .56, .34]].forEach(([f, a, l]) => { tone(f, a, l, 'sawtooth', .1); tone(f * 1.5, a, l, 'square', .035); }), hiss: () => burst(5200, .4, .22),
      crash: n => { burst(900, .45, Math.min(.9, .25 + n / 45)); tone(110, 0, .25, 'square', .16, 45); }, drop: () => { tone(420, 0, .16, 'triangle', .3, 160); burst(700, .15, .3); }, half: () => [660, 880].forEach((f, i) => tone(f, i * .1, .2)), win: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, i * .11, .42, 'triangle', .28)), lose: () => [311, 262, 196].forEach((f, i) => tone(f, i * .18, .32, 'triangle', .28)), fall: () => tone(700, 0, 1.6, 'sine', .16, 110),
    };
  })();

  /* ---------- الواجهة ---------- */
  const say = (s, ms = 2200) => { const e = $('msg'); clearTimeout(msgT); if (s) e.textContent = s; e.style.opacity = s ? 1 : 0; if (s) msgT = setTimeout(() => e.style.opacity = 0, ms); };
  const set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  function hud() {
    set($('speed'), `${num(Math.abs(d.v) * 3.6)} كم/س`); set($('time'), `${clock(d.time)} / ${clock(d.lv.par)}`); $('time').classList.toggle('late', d.time > d.lv.par);
    $('way').firstElementChild.style.width = clamp((d.s - START) / (d.t.len - START) * 100, 0, 100) + '%'; set($('cargo').lastElementChild, `الحمولة ${num(d.cargo)} من ١٠`); $('cargo').classList.toggle('warn', d.stress > .12); set($('dmg').lastElementChild, `الأضرار ${num(d.damage)}٪`); $('dmg').classList.toggle('warn', d.damage > 60);
    $('wheel').firstElementChild.style.transform = `rotate(${q.steer * 115}deg)`;
  }
  function map() {
    const next = LEVELS.findIndex((_, i) => unlocked(i) && !save.stars[i]);
    $('map').innerHTML = LEVELS.map((l, i) => { const n = count(save.stars[i] || 0), ok = unlocked(i); return `<button data-i="${i}" ${ok ? '' : 'disabled'} class="${i === next ? 'now' : ''}" aria-label="المرحلة ${num(i + 1)}: ${l.name}، ${ok ? num(n) + ' من ٣ نجوم' : 'مقفلة'}">${num(i + 1)}<i>${[0, 1, 2].map(k => `<b class="${k < n ? 'on' : ''}"></b>`).join('')}</i></button>`; }).join('');
    $('play').dataset.i = Math.max(0, next); $('play').textContent = next > 0 ? 'أكمل الطريق' : 'ابدأ القيادة';
  }
  function show() { $('home').hidden = mode !== 'home'; $('hud').hidden = mode === 'home'; $('pad').hidden = mode !== 'drive'; $('end').hidden = mode === 'home' || mode === 'drive'; }
  function home() { mode = 'home'; d = new Sim(LEVELS[0]); W.load(d); map(); show(); say(''); Snd.run(false, 0, 0); }
  function start(i, from) {
    li = i; const go = () => { point = from || null; if (!from) d = null; d = new Sim(LEVELS[i], from); W.view = save.view; W.load(d); mode = 'drive'; after = acc = 0; clearInput(); set($('name'), `${num(i + 1)}. ${LEVELS[i].name}`); show(); hud(); $('load').classList.add('off'); say(LEVELS[i].tip, 5200); };
    $('load').textContent = LEVELS[i].name; $('load').classList.remove('off'); $('end').hidden = true; setTimeout(go, 60);
  }
  const star = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.100 6.400 7 .9-5.100 4.900 1.300 7L12 17.800 5.700 21.200l1.300-7L1.900 9.300l7-.9z" fill="${on ? '#ffb21c' : 'none'}" stroke="${on ? '#ffb21c' : '#7fae99'}"/></svg>`.replace(/(\d\.\d)00/g, '$1');
  function finish() {
    const won = d.state === 'won', c = $('card'); mode = 'end'; Snd.run(false, 0, 0);
    if (won) {
      const goals = [[1, true, 'وصلت إلى القرية'], [2, d.cargo >= 8, `الحمولة ${num(d.cargo)} من ١٠، والمطلوب ٨`], [4, d.time <= d.lv.par, `الوقت ${clock(d.time)}، والمطلوب ${clock(d.lv.par)}`]], m = goals.reduce((a, g) => a + (g[1] ? g[0] : 0), 0), n = count(m), last = li === LEVELS.length - 1;
      save.stars[li] = (save.stars[li] || 0) | m; store();
      c.innerHTML = `<h2 id="endT">${last ? 'قطعت العقبة كلها' : ['', 'الحمد لله على السلامة', 'قيادة موفقة', 'سائق جبال محترف'][n]}</h2><ul>${goals.map(g => `<li class="${g[1] ? '' : 'no'}">${star(g[1])}${g[2]}</li>`).join('')}</ul><div id="acts" class="two"><button class="btn alt" data-do="again">أعد المرحلة</button><button class="btn" data-do="${last ? 'home' : 'next'}">${last ? 'المراحل' : 'التالية'}</button></div>`;
    } else {
      point = d.saved || point; const s = { cliff: ['سقطت من الحافة', 'خفّف السرعة قبل المنعطف، ولا تقترب من الصخور البيضاء.'], wreck: ['تعطلت الحافلة', 'كثرت الصدمات. اترك مسافة لمن يقابلك.'] }[d.why];
      c.innerHTML = `<h2 id="endT">${s[0]}</h2><p>${s[1]}</p><div id="acts">${point ? '<button class="btn" data-do="half">أكمل من منتصف الطريق</button><button class="btn alt" data-do="again">من البداية</button>' : '<button class="btn" data-do="again">حاول مرة أخرى</button>'}<button class="btn alt" data-do="home">المراحل</button></div>`; Snd.lose();
    }
    show(); c.querySelector('.btn:not(.alt)').focus({ preventScroll: true });
  }
  function pause() { if (mode !== 'drive' || d.state !== 'run') return; mode = 'pause'; clearInput(); Snd.run(false, 0, 0); $('card').innerHTML = `<h2 id="endT">استراحة</h2><p>${d.lv.tip}</p><div id="acts"><button class="btn" data-do="resume">أكمل</button><button class="btn alt" data-do="mute">${save.mute ? 'شغّل الصوت' : 'أوقف الصوت'}</button><button class="btn alt" data-do="again">أعد المرحلة</button><button class="btn alt" data-do="home">المراحل</button></div>`; show(); }
  $('card').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Snd.init(); Snd.click(); const a = b.dataset.do; if (a === 'next') start(li + 1); else if (a === 'again') start(li); else if (a === 'half') start(li, point); else if (a === 'home') home(); else if (a === 'resume') { mode = 'drive'; show(); } else if (a === 'mute') { save.mute = !save.mute; store(); Snd.mute(save.mute); b.textContent = save.mute ? 'شغّل الصوت' : 'أوقف الصوت'; } });
  const on = (i, f) => $(i).addEventListener('click', () => { Snd.init(); Snd.click(); f(); });
  on('play', () => start(+$('play').dataset.i)); $('map').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { Snd.init(); Snd.click(); start(+b.dataset.i); } });
  on('pause', pause); on('view', () => { W.view = save.view = (W.view + 1) % 3; store(); say(['كاميرا خلفية', 'كاميرا علوية', 'منظور السائق'][W.view], 1200); });

  /* ---------- التحكم ---------- */
  const honk = () => { q.horn = true; Snd.init(); Snd.horn(); };
  function clearInput() { q.steer = q.gas = q.brake = 0; q.horn = false; touch.steer = null; touch.gas = touch.brake = false; for (const k in keys) keys[k] = false; for (const i of ['gas', 'brake']) $(i).classList.remove('on'); }
  { const w = $('wheel'); let id = null, x0 = 0, s0 = 0; w.addEventListener('pointerdown', e => { Snd.init(); id = e.pointerId; try { w.setPointerCapture(id); } catch { } x0 = e.clientX; s0 = q.steer; touch.steer = s0; e.preventDefault(); }); w.addEventListener('pointermove', e => { if (e.pointerId === id) touch.steer = clamp(s0 + (e.clientX - x0) / 78, -1, 1); }); const up = e => { if (e.pointerId === id) { id = null; touch.steer = null; } }; w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); }
  for (const i of ['gas', 'brake']) { const b = $(i), s = v => e => { Snd.init(); if (v) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } } if (!v && i === 'brake' && touch.brake && d.v > 1) Snd.hiss(); touch[i] = v; b.classList.toggle('on', v); }; b.addEventListener('pointerdown', s(true)); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, s(false)); b.addEventListener('contextmenu', e => e.preventDefault()); }
  $('horn').addEventListener('pointerdown', e => { e.preventDefault(); honk(); }); $('horn').addEventListener('click', e => { if (!e.detail) honk(); });
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'g', KeyW: 'g', ArrowDown: 'b', KeyS: 'b', Space: 'b' };
  addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'pause') { mode = 'drive'; show(); } else pause(); return; } if (mode !== 'drive') return; if (KEYS[e.code]) { keys[KEYS[e.code]] = true; Snd.init(); e.preventDefault(); } else if (!e.repeat && e.code === 'KeyH') honk(); else if (!e.repeat && e.code === 'KeyC') $('view').click(); });
  addEventListener('keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = false; }); addEventListener('blur', clearInput); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Snd.run(false, 0, 0); } }); document.addEventListener('gesturestart', e => e.preventDefault());
  function input(dt) {
    const k = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); if (touch.steer !== null) q.steer += clamp(touch.steer - q.steer, -dt * 6, dt * 6); else { const to = k * .85, sp = k ? (Math.sign(k) !== Math.sign(q.steer) ? 4.2 : 1.7) : 3.2; q.steer += clamp(to - q.steer, -dt * sp, dt * sp); }
    q.gas = touch.gas || keys.g ? 1 : 0; q.brake = touch.brake || keys.b ? 1 : 0; $('wheel').setAttribute('aria-valuenow', Math.round(q.steer * 100));
  }

  /* ---------- الحلقة ---------- */
  let scrape = 0;
  function events() {
    for (const e of d.ev) {
      if (mode === 'home') continue;
      if (e.type === 'crash') { Snd.crash(e.n); W.shake(Math.min(1.2, e.n / 28)); const b = d.body(); for (let i = 0; i < 6; i++) W.puff(b.x + Math.cos(d.h) * 5, d.y + 1, b.z + Math.sin(d.h) * 5, { c: i % 2 ? '#ffcf6a' : '#d8d2c6', v: [Math.random() * 6 - 3, Math.random() * 4, Math.random() * 6 - 3], a: .8, s: .4 }); }
      else if (e.type === 'drop') { W.throwCargo(e.n); Snd.drop(); say('سقطت قطعة من الحمولة!', 1500); } else if (e.type === 'half') { Snd.half(); say('نقطة تفتيش: حُفظ تقدمك', 1800); } else if (e.type === 'fall') { Snd.fall(); clearInput(); } else if (e.type === 'won') { Snd.win(); Snd.horn(); }
      else if (e.type === 'scrape' && time > scrape && e.n > 2) { scrape = time + .12; Snd.crash(1); const W0 = d.t.wall, c = Math.cos(d.h), s = Math.sin(d.h); W.puff(d.x + c * 5 - s * 1.3 * W0, d.y + 1, d.z + s * 5 + c * 1.3 * W0, { c: '#ffd070', a: .9, s: .3, fade: 3 }); }
    } d.ev.length = 0;
  }
  function tick(dt) {
    if (mode === 'pause') return; if (mode === 'drive') input(dt); acc += dt; let n = 0;
    while (acc >= 1 / 60 && n++ < 6) { acc -= 1 / 60; d.step(1 / 60, mode === 'home' ? bot(d, 2) : mode === 'drive' ? q : {}); q.horn = false; events(); } if (n > 6) acc = 0;
    if (mode === 'drive') { hud(); Snd.run(d.state === 'run', Math.abs(d.v), q.gas, d.lv.look === 'rain', d.stress > .15 || d.skid && d.v > 6); if (d.state === 'won' || d.state === 'lost') { after += dt; if (after > (d.state === 'won' ? 1.9 : .7)) finish(); } }
    if (mode === 'home' && d.state !== 'run') { d = new Sim(LEVELS[0]); W.load(d); }
  }
  let last = 0, slow = 0, seen = 0, lite = false;
  function frame(now) {
    const raw = (now - last) / 1000 || 0, dt = Math.min(.06, raw); last = now; time += dt; tick(dt); W.draw(mode === 'pause' ? 0 : dt, time, mode);
    // تخفيف الجودة تلقائيا على الأجهزة البطيئة
    if (!lite && raw < .5 && ++seen > 60) { slow = slow * .97 + raw * .03; if (seen > 200 && slow > 1 / 32) { lite = true; W.lite(); } } requestAnimationFrame(frame);
  }
  const size = () => W.size(innerWidth, innerHeight, lite ? 1 : Math.min(1.75, devicePixelRatio || 1)); addEventListener('resize', () => size());
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ li: mode === 'home' ? -1 : li }));
  async function boot(s) {
    try { await Promise.race([Promise.all([document.fonts.load('800 40px Changa', 'العقبة'), document.fonts.load('700 20px Changa', 'العقبة')]), new Promise(r => setTimeout(r, 1800))]); } catch { }
    try { W = World.create($('c')); } catch { $('load').textContent = 'تحتاج اللعبة إلى متصفح يدعم الرسوم ثلاثية الأبعاد WebGL'; return; }
    size(); home(); $('load').classList.add('off'); requestAnimationFrame(frame); if (s && s.li >= 0 && LEVELS[s.li]) start(s.li);
    if (location.hash === '#test') window.__t = { get d() { return d; }, set auto(v) { const o = Sim.prototype.step; if (v) Sim.prototype.step = function (dt) { return o.call(this, dt, bot(this, 2.4)); }; }, start, W, skip(s) { while (d.s < s && d.state === 'run') d.step(1 / 60, bot(d, 2.4)); d.ev.length = 0; W.snap(); } };
  }
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
})();
