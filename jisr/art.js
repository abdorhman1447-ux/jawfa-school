/* جسر الوادي: كل الرسوم مرسومة بالكود على canvas، بلا صور خارجية. */
const Art = (() => {
  'use strict';
  const { WATER, R } = Sim, TAU = Math.PI * 2;
  const THEMES = [
    { sky: ['#1f9fb8', '#7fd0c4', '#ffe6b0'], sun: '#fff6d0', sunAt: [.78, .5], far: ['#f0c79a', '#e39f6d', '#cf7a4c'], rock: ['#e08748', '#a8492a'], band: ['#f0a868', '#c65f34', '#eb9a57', '#b8542f'], cap: '#f7cf7d', cap2: '#d99a45', water: ['#2bb7a9', '#0f6d78'], cloud: '#fffaf0', palm: '#4c7a35' },
    { sky: ['#2a86cf', '#7cc6ea', '#dff3dc'], sun: '#fffbe0', sunAt: [.2, .3], far: ['#b9d3bd', '#d3b27c', '#b98a52'], rock: ['#d79a56', '#94582c'], band: ['#e8b574', '#b97539', '#dfa45f', '#a9662f'], cap: '#8cbf45', cap2: '#5a8a2b', water: ['#2fa6d0', '#125a86'], cloud: '#ffffff', palm: '#3d7a2c' },
    { sky: ['#6a2c4f', '#e2603f', '#ffc56a'], sun: '#ffeeb0', sunAt: [.62, .62], far: ['#e2794a', '#b04a3f', '#7e3040'], rock: ['#a4473c', '#5a2030'], band: ['#bf5b44', '#8a3638', '#b04f3f', '#742b35'], cap: '#e9924c', cap2: '#b65a35', water: ['#c0564b', '#5a2342'], cloud: '#ffb38a', palm: '#4a2a30' },
    { sky: ['#0b1836', '#1d3a68', '#4f7f9f'], sun: '#f4f1dc', sunAt: [.76, .3], far: ['#345f80', '#274a6b', '#1b3654'], rock: ['#4d6388', '#202f50'], band: ['#5c7499', '#3b4f74', '#546b90', '#334567'], cap: '#9fb9cf', cap2: '#6482a3', water: ['#2d6b8c', '#0c2543'], cloud: '#7f9fbd', palm: '#17324a', night: true },
  ];
  const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) });
  const grad = (g, a, b, cs) => { const q = g.createLinearGradient(0, a, 0, b); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
  const poly = (g, p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); };

  // من هنا فصاعدا: وحدات العالم، والمحور y إلى أعلى
  function world(g, cam) { g.setTransform(cam.s, 0, 0, -cam.s, cam.x, cam.y); }

  function palm(g, x, y, h, lean, col, trunk) {
    g.save(); g.translate(x, y); g.strokeStyle = trunk; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7; g.lineWidth = h * (.085 - a * .035); g.beginPath(); g.moveTo(lean * a * a, h * a); g.lineTo(lean * b * b, h * b); g.stroke(); }
    g.translate(lean, h); g.fillStyle = col;
    for (const a of [-.35, .15, .7, 1.25, 1.9, 2.45, 3, 3.5]) {
      const r = h * .5, dx = Math.cos(a) * r, dy = Math.sin(a) * r * .75;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(dx * .55, dy + h * .2, dx, dy - h * .14); g.quadraticCurveTo(dx * .5, dy * .7 + h * .04, 0, -h * .03); g.fill();
    }
    g.fillStyle = '#9a4a1f'; for (const q of [-.05, .05, 0]) { g.beginPath(); g.arc(q * h, -h * .06 - Math.abs(q) * .2, h * .045, 0, TAU); g.fill(); }
    g.restore();
  }

  function backdrop(W, H, dpr, cam, lv, seed) {
    const T = THEMES[lv.theme], c = mk(W, H), g = c.getContext('2d'), r = rng(seed * 977 + 13), hor = cam.y + cam.s * 1.5;
    g.fillStyle = grad(g, 0, hor, T.sky); g.fillRect(0, 0, W, H);
    const sx = W * T.sunAt[0], sy = hor * T.sunAt[1], sr = Math.min(W, H) * .075;
    if (T.night) {
      for (let i = 0; i < 170; i++) { g.globalAlpha = .25 + r() * .75; g.fillStyle = '#fff'; g.beginPath(); g.arc(r() * W, r() * hor * .85, (r() * 1.1 + .35) * dpr, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    const halo = g.createRadialGradient(sx, sy, sr * .6, sx, sy, sr * 5); halo.addColorStop(0, T.sun + '99'); halo.addColorStop(1, T.sun + '00');
    g.fillStyle = halo; g.fillRect(0, 0, W, H); g.fillStyle = T.sun; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    if (T.night) { g.fillStyle = '#d9d6bf'; for (const [a, b, d] of [[-.3, .2, .22], [.35, -.2, .16], [.1, .45, .12]]) { g.beginPath(); g.arc(sx + a * sr, sy + b * sr, d * sr, 0, TAU); g.fill(); } }

    // ثلاث طبقات من الجبال ذات القمم المسطحة
    T.far.forEach((col, k) => {
      const base = cam.y - cam.s * (1.6 - k * 1.15), amp = cam.s * (3.1 - k * .55); let x = -W * .1; const pts = [[x, H]];
      while (x < W * 1.1) {
        const w = cam.s * (1.6 + r() * 2.8), up = base - amp * (.45 + r() * .55), sl = cam.s * (.3 + r() * .4);
        pts.push([x, base], [x + sl, up + amp * .22], [x + sl * 1.25, up], [x + sl * 1.25 + w, up + amp * .04], [x + sl * 1.5 + w, up + amp * .25], [x + sl * 2.2 + w, base]); x += sl * 2.2 + w + cam.s * r() * 1.8;
      }
      pts.push([x, H]); poly(g, pts); g.fillStyle = grad(g, base - amp, base + cam.s * 3, [col, T.far[Math.max(0, k - 1)]]); g.fill();
      g.save(); g.clip(); g.fillStyle = '#0000000f'; for (let y = base - amp; y < base + cam.s; y += cam.s * .55) g.fillRect(0, y, W, cam.s * .2); g.restore();
    });
    // قرية طينية بعيدة ونخيل
    g.save(); world(g, cam);
    const vx = 6.8 + r() * 2.6;
    for (let i = 0; i < 6; i++) {
      const x = vx + i * .85 + r() * .2, h = .7 + r() * 1.1, y = -1.9;
      g.fillStyle = T.night ? '#3a5673' : T.band[i % 2]; g.fillRect(x, y, .95, h + 1);
      g.fillStyle = '#0002'; g.fillRect(x + .68, y, .27, h + 1);
      g.fillStyle = T.night ? '#3a5673' : T.band[i % 2]; for (let k = 0; k < 4; k++) g.fillRect(x + k * .27, y + h + 1, .14, .13);
      g.fillStyle = T.night ? '#ffd76a' : '#5a2a1a'; g.fillRect(x + .2, y + h * .75 + .3, .13, .22); g.fillRect(x + .48, y + h * .75 + .3, .13, .22);
    }
    for (let i = 0; i < 6; i++) palm(g, vx - 1.4 + i * 1.45 + r(), -2.1, 2 + r() * 1.2, (r() - .5) * .8, T.palm, T.night ? '#142a3f' : '#7a4a28');
    // ضفة تحت القرية
    g.fillStyle = T.night ? '#14283f' : T.rock[1]; g.beginPath(); g.moveTo(-40, -14); for (let x = -40; x <= 60; x += .5) g.lineTo(x, -1.75 + Math.sin(x * .7 + seed) * .16 + Math.sin(x * 1.9) * .06); g.lineTo(60, -14); g.fill();
    g.fillStyle = '#ffffff14'; g.beginPath(); g.moveTo(-40, -2.6); for (let x = -40; x <= 60; x += .5) g.lineTo(x, -2.6 + Math.sin(x * .5 + seed) * .14); for (let x = 60; x >= -40; x -= .5) g.lineTo(x, -3.1 + Math.sin(x * .8) * .12); g.fill();
    g.restore();
    return c;
  }

  function terrain(W, H, dpr, cam, lv, seed) {
    const T = THEMES[lv.theme], c = mk(W, H), g = c.getContext('2d'), r = rng(seed * 331 + 7);
    world(g, cam);
    const yTop = cam.y / cam.s, yBot = (cam.y - H) / cam.s, xa = -cam.x / cam.s - 1, xb = (W - cam.x) / cam.s + 1;
    const [gx, gy] = lv.goal;
    if (lv.cave) { // جوف الكهف
      g.fillStyle = '#3b1722'; g.fillRect(10.2, -.5, 7.6, 3.6);
      const h = g.createRadialGradient(14, 1.9, .1, 14, 1.9, 3.6); h.addColorStop(0, '#ffcf6ad0'); h.addColorStop(1, '#ffb04a00'); g.fillStyle = h; g.fillRect(10.2, -.5, 7.6, 3.6);
    }
    lv.land.forEach((p, pi) => {
      const top = Math.max(...p.map(q => q[1]));
      const l = p[0][0] < -5 ? xa : Math.min(...p.map(q => q[0])), e = Math.max(...p.map(q => q[0])) > 30 ? xb : Math.max(...p.map(q => q[0]));
      g.save(); poly(g, p); const f = g.createLinearGradient(0, top, 0, Math.min(yBot, -8)); f.addColorStop(0, T.rock[0]); f.addColorStop(1, T.rock[1]); g.fillStyle = f; g.fill(); g.clip();
      let y = 6.5; const ph = r() * 9;
      for (let k = 0; y > yBot - 1; k++) { // طبقات الحجر الرملي
        const h = .28 + r() * .75; g.globalAlpha = .5; g.fillStyle = T.band[k % 4]; g.beginPath();
        for (let x = l; x <= e + .5; x += .5) g.lineTo(x, y + Math.sin(x * .9 + ph + k) * .09 + Math.sin(x * 2.3 + k * 2) * .04);
        for (let x = e + .5; x >= l; x -= .5) g.lineTo(x, y - h + Math.sin(x * .8 + ph + k * 1.7) * .09);
        g.fill(); y -= h + .25 + r() * .5;
      }
      g.globalAlpha = .28; g.strokeStyle = T.rock[1]; g.lineCap = 'round';
      for (let x = l + r(); x < e; x += .9 + r() * 1.8) { let q = top - r() * 5, z = x; g.lineWidth = .04 + r() * .05; g.beginPath(); g.moveTo(z, q); for (let k = 0; k < 4; k++) g.lineTo(z += (r() - .5) * .3, q -= .3 + r() * .5); g.stroke(); }
      g.globalAlpha = 1;
      g.lineCap = 'butt';
      // حافة مضيئة وأخرى مظللة
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.abs(dy) < Math.abs(dx) * .8) return;
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
        for (const w of [1.5, .8]) { g.lineWidth = w; g.strokeStyle = dy < 0 ? '#0000001c' : '#ffffff18'; g.stroke(); }
      });
      g.restore();
      // غطاء السطح
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1];
        if (dx < .3 || Math.abs(dy) > dx * 1.5 || (lv.cave && pi === 1 && (a[1] === 2.35))) return;
        const x0 = Math.max(a[0], xa), x1 = Math.min(b[0], xb), sl = dy / dx, Y = x => a[1] + (x - a[0]) * sl;
        const cap = (col, d) => { g.fillStyle = col; g.beginPath(); g.moveTo(x0, Y(x0)); g.lineTo(x1, Y(x1)); let x = x1; while (x > x0) { const w = Math.min(.55, x - x0), n = x - w; g.quadraticCurveTo(x - w / 2, Y(x - w / 2) - d * (1.4 + Math.sin(x * 3) * .4), n, Y(n) - d * .75); x = n; } g.fill(); };
        cap(T.cap2, .27); cap(T.cap, .17);
        for (let x = x0 + r(); x < x1 - .1; x += .5 + r() * 1.6) { // عشب وحصى
          if (Math.abs(x - gx) < .4) continue;
          if (r() < .6) { g.strokeStyle = T.palm; g.lineWidth = .045; for (const k of [-.13, -.05, .05, .13]) { g.beginPath(); g.moveTo(x, Y(x) - .03); g.quadraticCurveTo(x + k * .5, Y(x) + .12, x + k * 1.4, Y(x) + .17 + r() * .12); g.stroke(); } }
          else { g.fillStyle = T.band[1]; g.beginPath(); g.ellipse(x, Y(x), .1 + r() * .08, .08, 0, 0, Math.PI); g.fill(); }
        }
      });
    });
    if (lv.cave) lantern(g, 14, 2.65); else {
      palm(g, -1.6, lv.land[0][0][1], 3.4, .5, T.palm, T.night ? '#142a3f' : '#7a4a28');
      if (lv.land[0][0][1] < 3) palm(g, .25, lv.land[0][0][1], 2.7, -.45, T.palm, T.night ? '#142a3f' : '#7a4a28');
      school(g, gx + .75, gy, T.night);
    }
    return c;
  }
  function lantern(g, x, y) {
    g.strokeStyle = '#2a1210'; g.lineWidth = .05; g.beginPath(); g.moveTo(x, y + .1); g.lineTo(x, y - .3); g.stroke();
    g.fillStyle = '#5a2a16'; g.fillRect(x - .17, y - .4, .34, .1); g.fillRect(x - .17, y - .84, .34, .08); g.fillStyle = '#ffe08a'; g.fillRect(x - .13, y - .77, .26, .37);
  }
  function school(g, x, y, night) {
    const wall = night ? '#c8b48c' : '#fbe6bd', sh = night ? '#9c8a6c' : '#e3bf86';
    g.fillStyle = wall; g.fillRect(x, y, 3.6, 1.55); g.fillStyle = sh; g.fillRect(x, y, 3.6, .22); g.fillRect(x, y + 1.42, 3.6, .1);
    g.fillStyle = wall; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(x + i * .4, y + 1.54); g.lineTo(x + i * .4 + .2, y + 1.8); g.lineTo(x + i * .4 + .4, y + 1.54); g.fill(); }
    g.fillStyle = '#1c7f86'; g.beginPath(); g.moveTo(x + .3, y); g.lineTo(x + .3, y + .62); g.arc(x + .6, y + .62, .3, Math.PI, 0, true); g.lineTo(x + .9, y); g.fill();
    g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(x + .8, y + .5, .04, 0, TAU); g.fill();
    for (let i = 0; i < 3; i++) { const k = x + 1.3 + i * .72; g.fillStyle = '#b5532c'; g.fillRect(k - .05, y + .5, .5, .62); g.fillStyle = night ? '#ffdf85' : '#6fc3cf'; g.fillRect(k, y + .55, .4, .52); g.fillStyle = '#b5532c'; g.fillRect(k + .175, y + .55, .05, .52); }
  }

  function flag(g, x, y, t, up) {
    g.fillStyle = '#5a3014'; g.fillRect(x - .22, y, .44, .14); g.fillStyle = '#fff3d9'; g.fillRect(x - .05, y + .1, .1, 2.75); g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(x, y + 2.9, .11, 0, TAU); g.fill();
    const h = y + 1.75 + up * .1, w = 1.25; g.beginPath(); g.moveTo(x + .05, h);
    for (let i = 0; i <= 8; i++) g.lineTo(x + .05 + i / 8 * w, h + Math.sin(t * 5 - i * .75) * .07 * i / 8);
    for (let i = 8; i >= 0; i--) g.lineTo(x + .05 + i / 8 * w, h + .85 + Math.sin(t * 5 - i * .75) * .07 * i / 8);
    g.closePath(); g.fillStyle = '#d6402b'; g.fill();
    const c = h + .43 + Math.sin(t * 5 - 3) * .035; g.strokeStyle = '#fff'; g.lineWidth = .13; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + .46, c); g.lineTo(x + .6, c - .17); g.lineTo(x + .88, c + .2); g.stroke();
  }
  function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }

  function book(g, x, y, t) {
    g.save(); g.translate(x, y + Math.sin(t * 2.4) * .09);
    g.fillStyle = '#fff6c955'; for (const k of [.85, .62]) { g.beginPath(); g.arc(0, 0, k + Math.sin(t * 3) * .04, 0, TAU); g.fill(); }
    g.rotate(Math.sin(t * 1.7) * .12); g.scale(1.05, 1.05);
    g.fillStyle = '#8f2417'; g.beginPath(); g.moveTo(-.52, -.3); g.lineTo(0, -.4); g.lineTo(.52, -.3); g.lineTo(.52, .33); g.lineTo(0, .24); g.lineTo(-.52, .33); g.fill();
    for (const m of [-1, 1]) {
      g.fillStyle = m < 0 ? '#fffdf2' : '#f3e2bd'; g.beginPath(); g.moveTo(0, -.32); g.quadraticCurveTo(m * .2, -.17, m * .46, -.23); g.lineTo(m * .46, .38); g.quadraticCurveTo(m * .2, .44, 0, .3); g.fill();
      g.strokeStyle = '#c08a5a'; g.lineWidth = .035; for (const q of [.22, .09, -.04]) { g.beginPath(); g.moveTo(m * .09, q); g.quadraticCurveTo(m * .22, q + .08, m * .38, q + .06); g.stroke(); }
    }
    g.restore();
  }

  const path = (g, p) => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); if (p.length < 3) p.slice(1).forEach(q => g.lineTo(q[0], q[1])); else { for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); const e = p[p.length - 1]; g.lineTo(e[0], e[1]); } };
  function chalk(g, p) { // أثناء الرسم
    g.lineCap = g.lineJoin = 'round'; path(g, p); g.strokeStyle = '#2a1208'; g.lineWidth = R * 2 + .1; g.stroke(); g.strokeStyle = '#fffaf0'; g.lineWidth = R * 2 - .04; g.stroke();
  }
  function wood(g, strokes) { // بعد الانطلاق
    g.lineCap = g.lineJoin = 'round';
    for (const [c, w] of [['#3a1a0b', R * 2 + .1], ['#a8622c', R * 2], ['#d58d48', R * 1.1]]) for (const p of strokes) { path(g, p); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    g.lineCap = 'butt'; g.strokeStyle = '#4a240f'; g.lineWidth = .05; g.beginPath();
    for (const p of strokes) { let acc = .2; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, n = Math.hypot(dx, dy); if (!n) continue; while (acc < n) { const x = ax + dx * acc / n, y = ay + dy * acc / n; g.moveTo(x - dy / n * R, y + dx / n * R); g.lineTo(x + dy / n * R, y - dx / n * R); acc += .36; } acc -= n; } }
    g.stroke();
  }
  function guide(g, strokes, t) {
    g.lineCap = 'round'; g.setLineDash([.02, .5]); g.lineDashOffset = -t * .8;
    for (const p of strokes) { path(g, p); g.lineWidth = .4; g.strokeStyle = '#2a1208'; g.stroke(); g.lineWidth = .26; g.strokeStyle = '#ffe27a'; g.stroke(); }
    g.setLineDash([]);
  }

  function wheel(g, x, y, a) {
    g.save(); g.translate(x, y); g.rotate(a); const d = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
    d(.44, '#1f1512'); d(.36, '#3a2b26'); d(.25, '#e9e2d3'); d(.19, '#b9ad99'); g.fillStyle = '#6a5a4c'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * TAU / 5) * .13, Math.sin(i * TAU / 5) * .13, .032, 0, TAU); g.fill(); } d(.055, '#6a5a4c'); g.restore();
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // الباص حول مركز جسمه، والعجلتان من الفيزياء أو من الوضع الساكن
  function bus(g, x, y, a, wheels, o) {
    g.save(); g.translate(x, y); g.rotate(a);
    if (o.lamp) { const b = g.createLinearGradient(1.4, 0, 6.6, 0); b.addColorStop(0, '#fff2b0a0'); b.addColorStop(1, '#fff2b000'); g.fillStyle = b; g.beginPath(); g.moveTo(1.4, -.1); g.lineTo(6.6, .75); g.lineTo(6.6, -1.5); g.lineTo(1.4, -.25); g.fill(); }
    g.fillStyle = '#33201a'; rr(g, -1.25, -.52, 2.5, .3, .08); g.fill();
    g.beginPath(); g.moveTo(-1.36, -.42); g.lineTo(-1.36, .72); g.quadraticCurveTo(-1.36, .98, -1.1, .98); g.lineTo(1.0, .98); g.quadraticCurveTo(1.24, .98, 1.29, .7); g.lineTo(1.38, .16); g.lineTo(1.38, -.42); g.closePath();
    g.fillStyle = '#ffc21a'; g.fill(); g.save(); g.clip();
    g.fillStyle = '#fff6e0'; g.fillRect(-1.5, .8, 3, .3); g.fillStyle = '#e59a00'; g.fillRect(-1.5, -.44, 3, .22); g.fillStyle = '#ffd95e'; g.fillRect(-1.5, .7, 3, .07);
    g.fillStyle = '#33201a'; g.fillRect(-1.5, .02, 3, .055); g.fillRect(-1.5, -.2, 3, .035); g.restore();
    g.lineWidth = .06; g.strokeStyle = '#4a2a10'; g.stroke();
    const kids = ['#6b3a1e', '#8a5230', '#5a2f1a'];
    for (let i = 0; i < 3; i++) {
      const wx = -1.2 + i * .56; g.save(); rr(g, wx, .17, .47, .47, .07); g.fillStyle = o.lamp ? '#ffe9a0' : '#8fd8e4'; g.fill(); g.clip();
      const hy = .33 + Math.sin(o.t * 9 + i * 2) * .02 * o.speed + Math.max(-.08, Math.min(.12, -o.vy * .025));
      g.fillStyle = '#f0b98a'; g.beginPath(); g.arc(wx + .235, hy, .155, 0, TAU); g.fill(); g.fillStyle = kids[i]; g.beginPath(); g.arc(wx + .235, hy + .03, .16, .1, Math.PI - .1); g.fill();
      g.fillStyle = '#2a1208'; for (const e of [.02, .12]) { g.beginPath(); g.arc(wx + .235 + e, hy - .005, o.scared ? .032 : .02, 0, TAU); g.fill(); }
      g.beginPath(); if (o.scared) g.arc(wx + .305, hy - .08, .035, 0, TAU); else g.arc(wx + .305, hy - .05, .045, Math.PI, TAU); g.fill();
      g.fillStyle = '#ffffff55'; g.beginPath(); g.moveTo(wx + .05, .64); g.lineTo(wx + .18, .64); g.lineTo(wx + .02, .3); g.fill(); g.restore(); g.lineWidth = .04; rr(g, wx, .17, .47, .47, .07); g.stroke();
    }
    g.beginPath(); g.moveTo(.55, .17); g.lineTo(.55, .64); g.lineTo(1.08, .64); g.quadraticCurveTo(1.2, .64, 1.24, .17); g.closePath(); g.fillStyle = o.lamp ? '#ffe9a0' : '#a5e2ec'; g.fill(); g.stroke();
    g.fillStyle = '#f0b98a'; g.beginPath(); g.arc(.9, .37, .13, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(1.03, .43); g.arc(.89, .43, .14, 0, Math.PI); g.lineTo(.68, .17); g.lineTo(.84, .17); g.lineTo(.86, .43); g.fill(); g.fillStyle = '#33201a'; g.fillRect(.745, .445, .29, .035); g.beginPath(); g.arc(.97, .37, .02, 0, TAU); g.fill();
    g.fillStyle = '#fffbe0'; g.beginPath(); g.ellipse(1.33, -.1, .06, .1, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#d6402b'; g.fillRect(-1.39, -.12, .07, .2); g.fillRect(-1.0, .98, .14, .06); g.fillRect(.8, .98, .14, .06);
    g.fillStyle = '#4a2a10'; for (const k of [-.82, .82]) { g.beginPath(); g.arc(k, -.5, .52, .12, Math.PI - .12); g.fill(); }
    g.restore();
    for (const w of wheels) wheel(g, w[0], w[1], w[2]);
  }
  function rock(g, x, y, r, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); for (let i = 0; i < 11; i++) { const q = r * (1 - (i * 7 % 5) * .018), k = i * TAU / 11; g.lineTo(Math.cos(k) * q, Math.sin(k) * q); } g.closePath();
    g.fillStyle = '#8c8174'; g.fill(); g.lineWidth = .07; g.strokeStyle = '#352a26'; g.stroke();
    g.fillStyle = '#6d6259'; for (const [u, v, w] of [[.35, .3, .2], [-.4, .1, .14], [.05, -.45, .22], [-.25, .55, .1]]) { g.beginPath(); g.ellipse(u * r, v * r, w * r, w * r * .8, u * 5, 0, TAU); g.fill(); }
    g.restore(); g.fillStyle = '#ffffff2a'; g.beginPath(); g.ellipse(x - r * .3, y + r * .5, r * .4, r * .22, .5, 0, TAU); g.fill();
  }
  function plank(g, x, y, a, h, py) {
    g.fillStyle = '#4a240f'; g.beginPath(); g.moveTo(x - .32, py); g.lineTo(x + .32, py); g.lineTo(x, y + .05); g.fill();
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#7a4420'; g.fillRect(-h, -.13, h * 2, .26); g.fillStyle = '#c98645'; g.fillRect(-h, 0, h * 2, .13); g.lineWidth = .05; g.strokeStyle = '#3a1a0b'; g.strokeRect(-h, -.13, h * 2, .26);
    g.beginPath(); for (let k = -h + .6; k < h; k += .6) { g.moveTo(k, -.13); g.lineTo(k, .13); } g.stroke(); g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(0, 0, .13, 0, TAU); g.fill(); g.stroke(); g.restore();
  }
  function water(g, cam, W, H, T, t, front) {
    const y0 = cam.y - WATER * cam.s, s = cam.s; if (y0 > H) return;
    g.globalAlpha = front ? .72 : 1; g.fillStyle = grad(g, y0, Math.max(H, y0 + 1), T.water); g.beginPath(); g.moveTo(0, H);
    const f = front ? 1 : -1; for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, y0 - (front ? 0 : s * .18) + Math.sin(x / s * 1.5 + t * 1.3 * f) * s * .06 + Math.sin(x / s * .6 - t) * s * .05);
    g.lineTo(W, H); g.fill(); g.globalAlpha = 1;
    if (front) { g.strokeStyle = '#ffffff70'; g.lineWidth = s * .05; g.lineCap = 'round'; for (let i = 0; i < 22; i++) { const x = ((i * 2.37 + t * .25 * (1 + i % 3 * .4)) % 40) * s * .9 - s, y = y0 + s * (.3 + (i * 1.7 % 3.6)), w = s * (.3 + i % 4 * .16); g.globalAlpha = .55 - (y - y0) / s * .11; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); } g.globalAlpha = 1; }
  }
  function clouds(g, cam, W, T, t) {
    g.fillStyle = T.cloud;
    for (let i = 0; i < 5; i++) {
      const s = cam.s * (.55 + i % 3 * .22), span = W + s * 9, x = (i * span * .37 + t * cam.s * (.1 + i * .02)) % span - s * 4.5, y = cam.y * (.2 + (i * .17) % .5);
      g.globalAlpha = T.night ? .16 : .62; g.beginPath(); for (const [a, b, r] of [[-1.7, 0, .55], [-.8, -.3, .85], [.35, -.45, 1.05], [1.4, -.1, .7]]) { g.moveTo(x + a * s + r * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, TAU); } g.rect(x - 1.7 * s, y - .1 * s, 3.2 * s, .65 * s); g.fill();
    }
    g.globalAlpha = 1;
    if (!T.night) { g.strokeStyle = '#2a120880'; g.lineWidth = cam.s * .05; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = (t * cam.s * .7 + i * cam.s * 1.1) % (W * 1.4) - W * .1, y = cam.y * .52 + Math.sin(i * 2 + t * .4) * cam.s * .5, f = Math.sin(t * 6 + i) * .16, s = cam.s * .3; g.beginPath(); g.moveTo(x - s, y - s * (.3 + f)); g.quadraticCurveTo(x - s * .4, y - s * .5, x, y); g.quadraticCurveTo(x + s * .4, y - s * .5, x + s, y - s * (.3 + f)); g.stroke(); } }
  }
  return { THEMES, world, backdrop, terrain, flag, star, book, chalk, wood, guide, bus, rock, plank, water, clouds };
})();
