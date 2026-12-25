/* طريق العقبة: المراحل والطريق والقيادة. لا يعتمد على الصفحة، ولذلك يعمل في المتصفح وفي Node للاختبار.
   الاتجاه h: الأمام (cos h, sin h) في المستوى (x, z)، واليمين (-sin h, cos h). lat موجب = يمين الطريق. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.Drive = make();
})(this, function () {
  'use strict';
  const G = 9.8, BASE = 6, START = 34, TAIL = 70, SHOULDER = .9;
  const BUS = { len: 11.4, wid: 2.5, off: 2.9 }; // off: بعد مركز الجسم عن المحور الخلفي
  const KINDS = { truck: { len: 9.2, wid: 2.5 }, coach: { len: 11, wid: 2.5 }, pickup: { len: 5.2, wid: 1.9 }, tractor: { len: 6.6, wid: 2.1 } };

  /* wall: جهة الجبل (-1 يسار، 1 يمين). turn: مدى الانعطاف بالدرجات. rad: نصف قطر المنعطف. par: وقت النجمة. */
  const LEVELS = [
    { name: 'طريق القرية', tip: 'امسك المقود واضغط الوقود. خفّف قبل المنعطف كي لا تسقط الحمولة', seed: 11, bends: 5, turn: [28, 45], rad: [48, 60], str: [35, 55], width: 11, grade: 3, wall: -1, look: 'morning', par: 65 },
    { name: 'منعطف الجبل', tip: 'التزم يمينك، فالطريق فيه سيارات قادمة', seed: 23, bends: 7, turn: [40, 62], rad: [32, 42], str: [25, 45], width: 10, grade: 5, wall: -1, look: 'morning', cars: 75, kinds: ['pickup', 'pickup', 'truck'], par: 90 },
    { name: 'الطريق الضيق', tip: 'لا تقترب من الحافة، فلا يوجد حاجز', seed: 35, bends: 8, turn: [50, 75], rad: [25, 33], str: [18, 36], width: 8.8, grade: 6, wall: -1, look: 'noon', cars: 105, kinds: ['pickup', 'truck'], par: 95 },
    { name: 'قافلة الشاحنات', tip: 'أمامك جرار بطيء. تجاوزه حين يخلو الطريق', seed: 41, bends: 8, turn: [40, 62], rad: [30, 42], str: [35, 60], width: 10, grade: 4, wall: 1, look: 'noon', cars: 95, kinds: ['truck', 'coach', 'truck'], slow: [150, 420], par: 158 },
    { name: 'بعد السيل', tip: 'السيل أسقط صخورًا على الطريق. دُر حولها بهدوء', seed: 57, bends: 8, turn: [45, 70], rad: [27, 36], str: [28, 45], width: 9.6, grade: 5, wall: -1, look: 'after', cars: 150, kinds: ['pickup'], rocks: [120, 205, 290, 375, 460], par: 118 },
    { name: 'قطيع الإبل', tip: 'الإبل على الطريق! تمهّل واضغط البوق لتبتعد', seed: 62, bends: 8, turn: [40, 65], rad: [28, 40], str: [30, 50], width: 9.6, grade: 4, wall: -1, look: 'gold', cars: 130, kinds: ['pickup', 'truck'], camels: [130, 260, 390, 500], par: 108 },
    { name: 'النزول الطويل', tip: 'الطريق ينحدر بشدة. ابقَ قريبًا من الفرامل', seed: 78, bends: 10, turn: [48, 74], rad: [24, 32], str: [25, 45], width: 9.2, grade: -11, wall: 1, look: 'gold', cars: 110, kinds: ['truck', 'coach', 'pickup'], par: 114 },
    { name: 'ضباب السودة', tip: 'الرؤية ضعيفة. راقب الصخور البيضاء على الحافة', seed: 84, bends: 9, turn: [45, 72], rad: [25, 34], str: [22, 40], width: 9.4, grade: 5, wall: -1, look: 'fog', cars: 115, kinds: ['truck', 'pickup'], rocks: [250], camels: [400], par: 115 },
    { name: 'يوم ماطر', tip: 'الأسفلت زلق، والفرامل أضعف. اترك مسافة', seed: 93, bends: 10, turn: [48, 75], rad: [25, 34], str: [22, 42], width: 9.4, grade: -6, wall: -1, look: 'rain', grip: .55, cars: 110, kinds: ['coach', 'truck', 'pickup'], rocks: [180, 420], par: 138 },
    { name: 'عقبة الليل', tip: 'كل ما تعلمته، في الظلام', seed: 107, bends: 12, turn: [50, 78], rad: [23, 31], str: [22, 42], width: 9.2, grade: 7, wall: -1, look: 'night', cars: 100, kinds: ['truck', 'coach', 'pickup'], rocks: [200, 520], camels: [340], slow: [600], par: 190 },
  ];
  const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // الطريق: عينة كل متر
  function track(lv) {
    const r = rng(lv.seed * 7919), k = [], put = (n, v) => { for (let i = 0; i < n; i++) k.push(v); };
    for (let i = 0; i < 40; i++) r();
    const pick = q => q[0] + r() * (q[1] - q[0]);
    put(START + 30, 0); let head = 0, sg = r() < .5 ? -1 : 1;
    for (let i = 0; i < lv.bends; i++) {
      const to = sg * pick(lv.turn) * Math.PI / 180, d = to - head, R = pick(lv.rad), n = Math.max(6, Math.round(Math.abs(d) * R));
      put(n, d / n); head = to; put(Math.round(pick(lv.str)), 0); sg = -sg;
    }
    { const n = Math.max(8, Math.round(Math.abs(head) * 40)); put(n, -head / n); } put(TAIL + 40, 0);
    const N = k.length, K = k.map((_, i) => { let a = 0, c = 0; for (let j = -7; j <= 7; j++) { const w = 8 - Math.abs(j); a += (k[i + j] || 0) * w; c += w; } return a / c; });
    const x = [0], y = [0], z = [0], h = [0]; let p1 = r() * 6;
    for (let i = 1; i < N; i++) {
      h[i] = h[i - 1] + K[i - 1]; x[i] = x[i - 1] + Math.cos(h[i]); z[i] = z[i - 1] + Math.sin(h[i]);
      const ease = clamp((i - 30) / 50, 0, 1) * clamp((N - 60 - i) / 50, 0, 1);
      y[i] = y[i - 1] + ease * (lv.grade / 100) * (1 + .45 * Math.sin(i * .021 + p1));
    }
    const t = { N, x, y, z, h, k: K, hw: lv.width / 2, len: N - TAIL, wall: lv.wall };
    t.at = s => { s = clamp(s, 0, N - 1.001); const i = s | 0, f = s - i, m = q => q[i] + (q[i + 1] - q[i]) * f; return { x: m(x), y: m(y), z: m(z), h: m(h), k: m(K) }; };
    t.pos = (s, lat) => { const p = t.at(s); return { x: p.x - Math.sin(p.h) * lat, y: p.y, z: p.z + Math.cos(p.h) * lat, h: p.h, k: p.k }; };
    t.near = (px, pz, hint) => {
      let b = 0, bd = 1e9; const a = Math.max(0, (hint | 0) - 25), e = Math.min(N - 1, (hint | 0) + 25);
      for (let i = a; i <= e; i++) { const d = (px - x[i]) ** 2 + (pz - z[i]) ** 2; if (d < bd) { bd = d; b = i; } }
      const dx = px - x[b], dz = pz - z[b], c = Math.cos(h[b]), q = Math.sin(h[b]);
      return { s: clamp(b + dx * c + dz * q, 0, N - 1), lat: -dx * q + dz * c };
    };
    return t;
  }

  // تقاطع مستطيلين؛ يعيد أقصر إزاحة تفصل a عن b
  const axes = b => { const c = Math.cos(b.h), s = Math.sin(b.h); return [[c, s, b.len / 2], [-s, c, b.wid / 2]]; };
  function hit(a, b) {
    const A = axes(a), B = axes(b), dx = a.x - b.x, dz = a.z - b.z; let best = null;
    for (const [ux, uz] of [...A, ...B]) {
      const ext = M => M.reduce((n, [x, z, e]) => n + Math.abs(x * ux + z * uz) * e, 0), d = dx * ux + dz * uz, o = ext(A) + ext(B) - Math.abs(d);
      if (o <= 0) return null; if (!best || o < best.o) best = { o, x: ux * Math.sign(d || 1), z: uz * Math.sign(d || 1) };
    }
    return best;
  }

  class Drive {
    constructor(lv, from) {
      this.lv = lv; const t = this.t = lv.track ||= track(lv); this.grip = lv.grip || .8;
      const c = from || { s: START, cargo: 10, damage: 0, time: 0 };
      this.lane = t.hw / 2; const p = t.pos(c.s - BUS.off, this.lane); this.x = p.x; this.z = p.z; this.y = p.y; this.h = p.h;
      Object.assign(this, { v: 0, steer: 0, s: c.s, lat: this.lane, cargo: c.cargo, damage: c.damage, time: c.time, state: 'run', why: '', roll: 0, pitch: 0, acc: 0, stress: 0, safe: 0, ev: [], half: from ? from.s > START + 5 : false, vy: 0, edge: 0, moved: from ? 0 : 0, hornT: 0, spin: 0 });
      const r = rng(lv.seed * 31 + 5); this.cars = []; this.rocks = []; this.camels = [];
      if (lv.cars) for (let s = 130, i = 0; s < t.len - 20; s += lv.cars * (.75 + r() * .5), i++) this.cars.push(this.car(lv.kinds[i % lv.kinds.length], s, -1, r));
      for (const s of lv.slow || []) this.cars.push(this.car('tractor', s, 1, r));
      for (const [i, s] of (lv.rocks || []).entries()) for (const j of [0, 1, 2]) this.rocks.push({ s: s + j * 1.7, lat: (i % 3 === 2 ? -1 : 1) * t.hw * (.42 + j * .2), r: .95 - j * .16 });
      for (const s of lv.camels || []) for (const j of [0, 1, 2]) this.camels.push({ s: s + j * 3.4, lat: (j - 1) * t.hw * .5, v: 0, go: false, r: .85 });
      for (const o of [...this.rocks, ...this.camels]) Object.assign(o, t.pos(o.s, o.lat));
      this.rocks = this.rocks.filter(o => o.s > c.s + 25); this.camels = this.camels.filter(o => o.s > c.s + 25);
      this.cars = this.cars.filter(o => o.s > c.s + 45);
      // لا توضع سيارة فوق صخرة أو جمل
      for (const o of this.cars) this.place(o);
    }
    car(kind, s, dir, r) { return { kind, ...KINDS[kind], s, dir, lat: dir * this.lane, v: 0, max: dir > 0 ? 5.5 : 8 + r() * 3, tint: r(), on: false, spin: 0 }; }
    place(o) { const p = this.t.pos(o.s, o.lat); o.x = p.x; o.y = p.y; o.z = p.z; o.h = p.h + (o.dir < 0 ? Math.PI : 0); o.pitch = Math.atan2(this.t.at(o.s + 2).y - this.t.at(o.s - 2).y, 4) * o.dir; }
    body() { return { x: this.x + Math.cos(this.h) * BUS.off, z: this.z + Math.sin(this.h) * BUS.off, h: this.h, len: BUS.len, wid: BUS.wid }; }
    emit(type, n) { this.ev.push({ type, n }); }
    hurt(n) { if (this.time < this.safe) return; this.safe = this.time + .7; n = Math.round(n); if (n < 2) return; this.damage = Math.min(100, this.damage + n); this.emit('crash', n); if (n > 12) this.drop(n > 30 ? 2 : 1); if (this.damage >= 100) this.lose('wreck'); }
    drop(n) { for (; n > 0 && this.cargo > 0; n--) { this.cargo--; this.emit('drop', this.cargo); } }
    lose(why) { if (this.state !== 'run') return; this.state = why === 'cliff' ? 'fall' : 'lost'; this.why = why; this.emit(this.state); }

    step(dt, q) {
      this.time += this.state === 'run' && (this.v || this.time) ? dt : 0;
      if (this.state === 'fall') return this.falling(dt);
      const run = this.state === 'run', t = this.t, mu = this.grip * G;
      const gas = run ? q.gas || 0 : 0, brake = run ? q.brake || 0 : 1;
      const here = t.near(this.x + Math.cos(this.h) * BUS.off, this.z + Math.sin(this.h) * BUS.off, this.s);
      this.s = here.s; this.lat = here.lat; const p = t.at(this.s);

      // المقود، مع مساعدة خفيفة تتبع انحناء الطريق
      const v = Math.abs(this.v), max = Math.min(.62, Math.atan(BASE * mu * 1.05 / Math.max(1, v * v)));
      const aid = this.v > 2 && run ? Math.atan(BASE * p.k) * .4 : 0, want = clamp((q.steer || 0) * max + aid, -max, max);
      this.steer += clamp(want - this.steer, -dt * 1.15, dt * 1.15);

      const grade = (t.at(this.s + 3).y - t.at(this.s - 3).y) / 6;
      let a = gas * 3.3 * (1 - (this.v / 23) ** 2) - G * grade * .55 - this.v * .035;
      if (brake) { if (this.v > .25) a -= Math.min(6.2, mu * .8) * brake; else if (run && !gas) a = this.v > -3 ? -1.8 * brake : 0; }
      else if (!gas && v < .6) { a = 0; this.v *= 1 - dt * 4; } // فرامل التوقف
      const old = this.v; this.v += a * dt; if (old > 0 && this.v < 0 && (!run || gas)) this.v = 0; if (!run && this.v < .3) this.v = 0;
      let kap = Math.tan(this.steer) / BASE; const lim = mu / Math.max(.5, this.v * this.v); this.skid = Math.abs(kap) > lim; kap = clamp(kap, -lim, lim);
      this.h += this.v * kap * dt; this.x += Math.cos(this.h) * this.v * dt; this.z += Math.sin(this.h) * this.v * dt; this.spin += this.v * dt / .5;
      this.acc += (this.v * this.v * kap - this.acc) * Math.min(1, dt * 5);
      if (run) {
        const over = Math.abs(this.acc) - 3.5; this.stress = clamp(this.stress + (over > 0 ? over * .75 + .25 : -.9) * dt, 0, 1);
        if (this.stress >= 1) { this.stress = .25; this.drop(1); }
      }

      // الجبل والحافة
      const b = this.body(), W = t.wall; let edge = 0;
      for (const f of [-1, 1]) for (const g of [-1, 1]) {
        const c = Math.cos(b.h), s = Math.sin(b.h), px = b.x + c * f * (b.len / 2 - .6) - s * g * b.wid / 2, pz = b.z + s * f * (b.len / 2 - .6) + c * g * b.wid / 2, n = t.near(px, pz, this.s + f * 5), d = n.lat * W - t.hw - .55;
        if (d > 0) { const e = t.at(n.s); this.x += Math.sin(e.h) * W * d; this.z -= Math.cos(e.h) * W * d; const turn = wrap(e.h - this.h) ; this.h += clamp(turn, -1, 1) * Math.min(1, dt * 3.5) * (this.v >= 0 ? 1 : 0); const imp = Math.abs(Math.sin(turn)) * v; if (imp > 1) this.hurt(imp * 4.5); this.v *= 1 - Math.min(.9, dt * (.7 + imp * .8)); this.emit('scrape', v); }
        edge = Math.max(edge, -n.lat * W - t.hw - SHOULDER);
      }
      this.edge = edge; if (run && -this.lat * W > t.hw + SHOULDER + .15) return this.lose('cliff');

      // المركبات
      for (const o of this.cars) {
        if (!o.on) { if (Math.abs(o.s - this.s) < 170) o.on = true; else continue; }
        const e = t.at(o.s); let to = Math.min(o.max, Math.sqrt(2.4 / Math.max(.004, Math.abs(e.k)))), gap = (this.s - o.s) * o.dir - (o.len + BUS.len) / 2;
        if (gap > -2 && gap < 5 + o.v * 1.6 && Math.abs(this.lat - o.lat) < 2.9) to = 0;
        for (const u of this.cars) if (u !== o && u.dir === o.dir) { const g = (u.s - o.s) * o.dir - (u.len + o.len) / 2; if (g > -1 && g < 8) to = Math.min(to, u.v * .8); }
        for (const u of this.camels) { const g = (u.s - o.s) * o.dir - o.len / 2; if (g > 0 && g < 14 && Math.abs(u.lat - o.lat) < 2.5) to = 0; }
        // تنحرف قليلا عن الصخور
        let lane = o.dir * this.lane; for (const u of this.rocks) if (Math.abs(u.s - o.s) < 20 && u.lat * o.dir > 0) lane = o.dir * .2;
        const side = lane - o.lat; o.lat += clamp(side, -1.1 * dt, 1.1 * dt);
        if (lane !== o.dir * this.lane && Math.abs(this.s - o.s) < 32 && gap > 0) to = 0;
        o.v += clamp(to - o.v, -7 * dt, 2 * dt); o.s += o.v * o.dir * dt; o.spin += o.v * dt / .5; this.place(o);
        if (Math.abs(o.s - this.s) < 22) { const m = hit(this.body(), o); if (m) this.bump(m, Math.cos(o.h) * o.v, Math.sin(o.h) * o.v, 4.2, o); }
      }
      this.cars = this.cars.filter(o => o.s > 6 && o.s < t.N - 6 && (o.dir > 0 || o.s > this.s - 70));

      this.hornT -= dt; if (q.horn) this.hornT = .5;
      for (const o of this.camels) {
        const d = o.s - this.s; if (d < 34 && d > -14) o.go = true; const end = W * (t.hw + .15);
        const to = o.go && Math.abs(end - o.lat) > .1 ? (this.hornT > 0 && d < 45 ? 2.6 : .55) : 0; o.v += clamp(to - o.v, -3 * dt, 3 * dt);
        o.lat += Math.sign(end - o.lat) * o.v * dt; Object.assign(o, t.pos(o.s, o.lat)); o.walk = (o.walk || 0) + o.v * dt;
        this.touch(o, 5);
      }
      for (const o of this.rocks) this.touch(o, 4);

      if (!run) return;
      if (!this.half && this.s > t.len / 2) { this.half = true; this.saved = { s: this.s, cargo: this.cargo, damage: this.damage, time: this.time }; this.emit('half'); }
      if (this.s > t.len - 8) { this.state = 'won'; this.emit('won'); }
      const f = t.at(this.s + 3).y, r = t.at(this.s - 3).y; this.y = (f + r) / 2; this.pitch = Math.atan2(f - r, 6);
      const tilt = -W * clamp(edge, 0, 1.6) * .16; this.roll += (clamp(-this.acc * .013, -.09, .09) + tilt - this.roll) * Math.min(1, dt * 6);
    }
    touch(o, k) { if (Math.abs(o.s - this.s) > 12) return; const m = hit(this.body(), { x: o.x, z: o.z, h: o.h, len: o.r * 1.7, wid: o.r * 1.7 }); if (m) this.bump(m, 0, 0, k, o); }
    bump(m, vx, vz, k, o) {
      const rx = Math.cos(this.h) * this.v - vx, rz = Math.sin(this.h) * this.v - vz, into = -(rx * m.x + rz * m.z);
      this.x += m.x * m.o; this.z += m.z * m.o; if (into > 1.2) this.hurt(into * k);
      const along = Math.abs(Math.cos(this.h) * m.x + Math.sin(this.h) * m.z); if (into > 0) { this.v *= 1 - along * .95; if (along > .6 && into > 2) this.v = -Math.sign(this.v || 1) * 1; if (o.v) o.v = 0; }
      if (along < .5) this.v *= .985;
    }
    falling(dt) {
      this.fallT = (this.fallT || 0) + dt; const W = this.t.wall, e = this.t.at(this.s); this.vy -= G * dt * Math.min(1, this.fallT * 1.6);
      this.y += this.vy * dt; const push = Math.min(4.5, 1.5 + this.fallT * 2); this.x += (Math.cos(this.h) * this.v + Math.sin(e.h) * W * push) * dt; this.z += (Math.sin(this.h) * this.v - Math.cos(e.h) * W * push) * dt;
      this.v *= 1 - dt * .5; this.roll -= W * dt * Math.min(1.5, this.fallT * 1.6); this.pitch -= dt * .12; if (this.fallT > 2.6) { this.state = 'lost'; this.emit('lost'); }
    }
  }

  // سائق آلي للاختبار ولعرض الشاشة الرئيسية
  function bot(d, g = 2.9) {
    const t = d.t; let lat = d.lane, lim = 15;
    for (let q = 0; q < 45; q += 3) lim = Math.min(lim, Math.sqrt(g / Math.max(.008, Math.abs(t.at(d.s + q).k)) + 2 * 3 * Math.max(0, q - 8)));
    const free = (a, b, L) => !d.cars.some(o => o.on && o.s > d.s + a && o.s < d.s + b && Math.abs(o.lat - L) < 2.6);
    for (const o of d.rocks) if (o.s > d.s - 9 && o.s < d.s + 26 && o.lat > 0) { lat = -t.hw + 1.9; if (!free(-5, 60, -d.lane) && o.s > d.s + 8 && d.lat > 0) { lat = d.lane; lim = Math.min(lim, Math.sqrt(Math.max(0, 5 * (o.s - d.s - 11)))); } else lim = Math.min(lim, 5); }
    for (const o of d.cars) if (o.dir > 0 && o.s > d.s - 13 && o.s < d.s + 24) { const g = o.s - d.s - 10; if (d.lat < 0 || (free(6, 85, -d.lane) && t.len - d.s > 60 && [0, 15, 30, 45].every(q => Math.abs(t.at(d.s + q).k) < .02))) lat = -d.lane; else lim = Math.min(lim, Math.max(0, 4 + g * .4)); }
    let horn = false; for (const o of d.camels) if (o.s > d.s && o.s < d.s + 38 && Math.abs(o.lat - lat) < 2.6) { horn = true; lim = Math.min(lim, Math.sqrt(Math.max(0, 5 * (o.s - d.s - 10)))); }
    const look = 5 + Math.max(0, d.v) * .55, p = t.pos(d.s + look, lat), al = wrap(Math.atan2(p.z - d.z, p.x - d.x) - d.h), L = Math.hypot(p.x - d.x, p.z - d.z), st = Math.atan(2 * BASE * Math.sin(al) / L);
    const v = Math.abs(d.v), max = Math.min(.62, Math.atan(BASE * d.grip * G * 1.05 / Math.max(1, v * v))), aid = d.v > 2 ? Math.atan(BASE * t.at(d.s).k) * .4 : 0;
    const stop = lim < .5; return { steer: clamp((st - aid) / max, -1, 1), gas: !stop && d.v < lim ? 1 : 0, brake: d.v > lim + .8 || stop && d.v > .3 ? 1 : 0, horn };
  }
  return { LEVELS, KINDS, BUS, START, SHOULDER, Drive, track, bot, rng, clamp };
});
