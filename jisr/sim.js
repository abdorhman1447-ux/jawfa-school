/* جسر الوادي: المراحل والفيزياء. لا يعتمد على الصفحة، ولذلك يعمل في المتصفح وفي Node للاختبار. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./planck.min.js'));
  else root.Sim = make(root.planck);
})(this, function (pl) {
  'use strict';
  const V = (x, y) => new pl.Vec2(x, y);
  const DEEP = -24, WATER = -4.6, R = 0.13; // R: نصف سماكة الخط
  const L = -30, E = 48;                    // امتداد الجرفين خارج الشاشة

  // المضلعات تبدأ من السطح يسارا ثم تنزل (عكس محور y في الشاشة)
  const left = (x, y) => [[L, y], [x, y], [x, DEEP], [L, DEEP]];
  const right = (x, y) => [[x, y], [E, y], [E, DEEP], [x, DEEP]];
  const pillar = (a, b, y) => [[a, y], [b, y], [b + .25, DEEP], [a - .25, DEEP]];

  /* sol: حل مجرّب يستخدمه زر التلميح والاختبار. par: حد الحبر لنجمة التوفير. */
  const LEVELS = [
    { name: 'أول جسر', tip: 'ارسم خطًا من حافة إلى حافة ثم اضغط انطلق', theme: 0,
      land: [left(6, 0), right(10.6, 0)], start: [2.4, 0], goal: [15.2, 0], book: [8.3, 1.3],
      ink: 10, par: 7, sol: [[[5, .16], [11.6, .16]]] },
    { name: 'قوس فوق الوادي', tip: 'ارفع وسط الجسر لتصل إلى الكتاب', theme: 0,
      land: [left(5.4, 0), pillar(8.4, 9.8, -2.4), right(12.6, 0)], start: [2.2, 0], goal: [15.6, 0], book: [9, 2.9],
      ink: 13, par: 10, sol: [[[4.3, .16], [6.6, .95], [8.2, 1.35], [9.8, 1.35], [11.4, .95], [13.7, .16]]] },
    { name: 'الطريق الصاعد', tip: 'الجرف المقابل أعلى، فاجعل الميل خفيفًا', theme: 0,
      land: [left(6.4, 0), right(10.6, 2.6)], start: [2, 0], goal: [15.4, 2.6], book: [8.4, 3.05],
      ink: 12, par: 9, sol: [[[4, .16], [5.6, .55], [10.4, 2.8], [11.8, 2.86]]] },
    { name: 'المنحدر', tip: 'انزل بهدوء، فالباص لا يحب القفز', theme: 1,
      land: [left(5.2, 2.4), right(10.6, -.8)], start: [2.2, 2.4], goal: [15.4, -.8], book: [8.2, 2.3],
      ink: 13, par: 10.5, sol: [[[4, 2.56], [5.4, 2.56], [7, 1.85], [10.4, -.1], [11.8, -.55], [13.4, -.64]]] },
    { name: 'الصخرة', tip: 'لا يوجد وادٍ هنا، بل صخرة. اصعد فوقها وانزل', theme: 1,
      land: [[[L, 0], [8.2, 0], [8.5, 1.9], [9.7, 1.9], [10, 0], [E, 0], [E, DEEP], [L, DEEP]]],
      start: [2.2, 0], goal: [15.6, 0], book: [9.1, 3.9],
      ink: 13, par: 10.5, sol: [[[4.6, .16], [8.3, 2.1], [9.9, 2.1], [13.6, .16]]] },
    { name: 'العمودان', tip: 'الحبر قليل، فاستند إلى العمودين', theme: 1,
      land: [left(4.8, 0), pillar(7.2, 8.2, 1), pillar(10.6, 11.6, 1.2), right(13.6, 0)], start: [2, 0], goal: [15.9, 0], book: [9.4, 2.95],
      ink: 12.5, par: 11.3, sol: [[[3.9, .16], [7.2, 1.25], [8.2, 1.4], [10.6, 1.45], [11.6, 1.38], [14.5, .16]]] },
    { name: 'الأرجوحة', tip: 'اللوح يميل من جهة اليسار. أسنده أو مرّ فوقه', theme: 2,
      land: [left(5.2, 0), pillar(8.6, 9.4, -.35), right(12.2, -.1)], start: [2.2, 0], goal: [15.4, -.1], book: [10.8, 1.5],
      plank: { x: 9, y: 0, half: 3.45, pivot: true },
      ink: 7, par: 5.8, sol: [[[4.2, .16], [5.1, .3], [9.7, .32]]] },
    { name: 'الكهف', tip: 'السقف منخفض، فاجعل الجسر مستويًا', theme: 2, cave: true,
      land: [left(5.6, 0), [[7, 2.35], [8, 4.6], [10, 5.6], [14, 6.1], [E, 6.1], [E, DEEP], [11.8, DEEP], [11.8, -.3], [17.4, -.3], [17.4, 2.6], [12, 2.7], [9, 2.3]]],
      start: [2.2, 0], goal: [15.2, -.3], book: [9, .95],
      ink: 10, par: 8.6, sol: [[[4.6, .22], [12.7, -.1]]] },
    { name: 'الوتد', tip: 'اغرس وتدًا في الحفرة ليوقف الصخرة، ثم ابنِ الجسر', theme: 3,
      land: [[[L, 3.6], [.6, 3.6], [2.9, .5], [3.2, 0], [3.25, -1.3], [3.75, -1.3], [3.8, 0], [8.8, 0], [8.8, DEEP], [L, DEEP]], right(12.4, 0)],
      start: [6, 0], goal: [15.8, 0], book: [10.6, 1.35], balls: [{ x: .75, y: 4.6, r: .95 }],
      ink: 12, par: 9.6, sol: [[[3.5, -1.1], [3.5, 1.5]], [[7.8, .16], [13.4, .16]]] },
    { name: 'القمة', tip: 'صخرة على العمود تقطع الطريق المباشر. مرّ من فوقها', theme: 3,
      land: [left(5, 0), [[8, 1], [8.4, .7], [9, .7], [9.4, 1], [9.7, DEEP], [7.7, DEEP]], right(12.6, 3.6)],
      start: [2, 0], goal: [15.8, 3.6], book: [9.2, 4.55], balls: [{ x: 8.7, y: 1.5, r: .8 }],
      ink: 13, par: 11.6, sol: [[[3.7, .16], [5, .8], [8.7, 2.8], [12.4, 3.85], [13.7, 3.85]]] },
  ];

  const inside = (p, x, y) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[i], [bx, by] = p[j];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) r = !r;
    }
    return r;
  };
  const segDist = (x, y, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy;
    const t = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0;
    return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
  };
  const length = s => s.reduce((n, p, i) => i ? n + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0, 0);
  const inkOf = strokes => strokes.reduce((n, s) => n + length(s), 0);

  // هل يمكن أن يمر الخط من هذه النقطة؟ الأرض والباص والأجسام المتحركة ممنوعة
  function free(lv, x, y) {
    const m = R + .01;
    for (const p of lv.land) {
      if (inside(p, x, y)) return false;
      for (let i = 0; i < p.length; i++) if (segDist(x, y, p[i], p[(i + 1) % p.length]) < m) return false;
    }
    const [sx, sy] = lv.start;
    if (x > sx - 1.6 && x < sx + 1.6 && y > sy - .1 && y < sy + 2.1) return false;
    for (const b of lv.balls || []) if (Math.hypot(x - b.x, y - b.y) < b.r + m + .04) return false;
    const k = lv.plank;
    if (k && segDist(x, y, [k.x - k.half, k.y], [k.x + k.half, k.y]) < .13 + m) return false;
    return y > WATER - 3 && y < 14;
  }
  function freeLine(lv, a, b) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .06));
    for (let i = 1; i <= n; i++) if (!free(lv, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false;
    return true;
  }

  function simplify(p, eps) {
    if (p.length < 3) return p;
    let k = 0, d = 0;
    for (let i = 1; i < p.length - 1; i++) { const q = segDist(p[i][0], p[i][1], p[0], p[p.length - 1]); if (q > d) { d = q; k = i; } }
    return d < eps ? [p[0], p[p.length - 1]] : simplify(p.slice(0, k + 1), eps).slice(0, -1).concat(simplify(p.slice(k), eps));
  }
  // الخطوط المتلامسة تصبح قطعة واحدة
  function groups(strokes) {
    const id = strokes.map((_, i) => i), find = i => id[i] === i ? i : find(id[i]);
    const near = (a, b) => a.some(p => b.some((q, i) => i && segDist(p[0], p[1], b[i - 1], q) < R * 2 + .02));
    const cross = (a, b) => a.some((p, i) => i && b.some((q, j) => {
      if (!j) return false;
      const o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
      const c = a[i - 1], d = b[j - 1];
      return o(c, p, d) * o(c, p, q) < 0 && o(d, q, c) * o(d, q, p) < 0;
    }));
    strokes.forEach((a, i) => strokes.forEach((b, j) => { if (j > i && (near(a, b) || near(b, a) || cross(a, b))) id[find(j)] = find(i); }));
    const out = {};
    strokes.forEach((s, i) => (out[find(i)] ||= []).push(s));
    return Object.values(out);
  }

  class Run {
    constructor(lv, strokes) {
      this.lv = lv; this.t = 0; this.state = 'run'; this.why = ''; this.book = false;
      this.best = lv.start[0]; this.bestT = 0; this.flip = 0; this.hits = [];
      const w = this.world = new pl.World({ gravity: V(0, -12) });
      const ground = this.ground = w.createBody();
      for (const p of lv.land) ground.createFixture(new pl.Chain(p.map(q => V(q[0], q[1])), true), { friction: 1 });

      this.bridges = groups(strokes).map(g => {
        const body = w.createBody({ type: 'dynamic', bullet: true, angularDamping: .3 });
        for (const s of g) {
          const p = simplify(s, .035), f = { density: 2.6, friction: 1, restitution: 0 };
          p.forEach((a, i) => {
            body.createFixture(new pl.Circle(V(a[0], a[1]), R), i ? { ...f, density: .4 } : f);
            if (!i) return;
            const b = p[i - 1], h = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
            if (h > .02) body.createFixture(new pl.Box(h, R, V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Math.atan2(a[1] - b[1], a[0] - b[0])), f);
          });
        }
        return { body, strokes: g };
      });

      this.balls = (lv.balls || []).map(b => {
        const body = w.createBody({ type: 'dynamic', position: V(b.x, b.y), bullet: true });
        body.createFixture(new pl.Circle(b.r), { density: 1.8, friction: .8, restitution: .05 });
        return { body, r: b.r };
      });
      if (lv.plank) {
        const k = lv.plank, body = w.createBody({ type: 'dynamic', position: V(k.x, k.y) });
        body.createFixture(new pl.Box(k.half, .13), { density: 1, friction: 1 });
        w.createJoint(new pl.RevoluteJoint({}, ground, body, V(k.x, k.y)));
        this.plank = { body, half: k.half };
      }

      const [x, y] = lv.start, c = this.car = w.createBody({ type: 'dynamic', position: V(x, y + .95), angularDamping: .6 });
      const solid = { friction: .3, restitution: .05, filterGroupIndex: -1 };
      c.createFixture(new pl.Box(1.3, .24, V(0, -.22), 0), { ...solid, density: 2.3 });
      c.createFixture(new pl.Polygon([V(-1.3, 0), V(1.3, 0), V(1.22, .78), V(-1.25, .82)]), { ...solid, density: .3 });
      this.wheels = [-.82, .82].map(dx => {
        const b = w.createBody({ type: 'dynamic', position: V(x + dx, y + .43), bullet: true });
        b.createFixture(new pl.Circle(.42), { density: 1.1, friction: 1.7, restitution: 0, filterGroupIndex: -1 });
        const j = w.createJoint(new pl.WheelJoint({ motorSpeed: 0, maxMotorTorque: 13, enableMotor: true, frequencyHz: 5.5, dampingRatio: .8 }, c, b, b.getPosition(), V(0, 1)));
        return { body: b, joint: j };
      });
      w.on('post-solve', (ct, imp) => { const n = Math.max(...imp.normalImpulses); if (n > 5) this.hits.push(n); });
    }
    end(state, why) { this.state = state; this.why = why || ''; }
    step(dt = 1 / 60) {
      this.t += dt;
      const go = this.t > .9 && this.state !== 'won';
      for (const w of this.wheels) w.joint.setMotorSpeed(go && this.state === 'run' ? -Math.min(8.6, (this.t - .9) * 9) : 0);
      this.world.step(dt, 10, 6);
      if (this.state !== 'run') return;
      const p = this.car.getPosition(), a = Math.abs(this.car.getAngle()), [gx, gy] = this.lv.goal, b = this.lv.book;
      if (!this.book) {
        const q = this.car.getLocalPoint(V(b[0], b[1]));
        if (Math.hypot(Math.max(0, Math.abs(q.x) - 1.3), Math.max(0, Math.abs(q.y - .2) - .7)) < .45) this.book = true;
      }
      if (p.x > gx - .3 && p.y > gy && p.y < gy + 2.2 && a < 1) return this.end('won');
      for (let ce = this.car.getContactList(); ce; ce = ce.next)
        if (ce.contact.isTouching() && this.balls.some(k => k.body === ce.other)) return this.end('lost', 'rock');
      for (const w of this.wheels) for (let ce = w.body.getContactList(); ce; ce = ce.next)
        if (ce.contact.isTouching() && this.balls.some(k => k.body === ce.other)) return this.end('lost', 'rock');
      if (p.y < WATER - .3) return this.end('lost', 'water');
      this.flip = a > 1.75 ? this.flip + dt : 0;
      if (this.flip > 1.1) return this.end('lost', 'flip');
      if (p.x > this.best + .25) { this.best = p.x; this.bestT = this.t; }
      if (this.t - this.bestT > 4.2) this.end('lost', 'stuck');
    }
  }
  return { LEVELS, Run, free, freeLine, length, inkOf, segDist, WATER, R, DEEP };
});
