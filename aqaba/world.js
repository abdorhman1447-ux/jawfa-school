/* طريق العقبة: العالم ثلاثي الأبعاد. كل النماذج والنقوش مبنية بالكود، بلا ملفات صور. */
const World = (() => {
  'use strict';
  const T = THREE, { BUS, SHOULDER, rng, clamp } = Drive, C = c => new T.Color(c), mix = (a, b, f) => C(a).lerp(C(b), f);
  const LOOKS = {
    morning: { top: '#3f8fd0', low: '#f6e3c2', sun: '#fff0d0', si: 3, amb: 1.5, fog: [120, 620], rock: ['#9a8f86', '#6f665f', '#b5a798'], land: ['#7f9a55', '#5f7f45'], tree: '#3f6b3a', dir: [-.5, .75, .45] },
    noon: { top: '#2277c4', low: '#cfe6ee', sun: '#ffffff', si: 3.3, amb: 1.6, fog: [150, 700], rock: ['#8d8f93', '#62656b', '#a9aaa8'], land: ['#8a9a58', '#66803f'], tree: '#3c6636', dir: [.35, .9, .3] },
    after: { top: '#6f93a8', low: '#dcd8c8', sun: '#fff6e0', si: 2.3, amb: 1.7, fog: [90, 480], rock: ['#8f7d6c', '#655546', '#a8937d'], land: ['#7c8a4d', '#8a6f4a'], tree: '#46683a', dir: [-.3, .8, -.5] },
    gold: { top: '#4a6fa5', low: '#ffc27a', sun: '#ffc88a', si: 3.4, amb: 1.25, fog: [110, 600], rock: ['#a87f62', '#74543f', '#c49a76'], land: ['#9a8f4d', '#74723c'], tree: '#53663a', dir: [-.4, .55, .5] },
    fog: { top: '#c3cdd0', low: '#dbe2e2', sun: '#ffffff', si: 1.1, amb: 2.3, fog: [12, 74], rock: ['#80878a', '#5d6467', '#949b9c'], land: ['#75885f', '#5f7350'], tree: '#40604a', dir: [.2, .9, .3] },
    rain: { top: '#54646f', low: '#98a6ab', sun: '#dfe9f0', si: 1.2, amb: 1.8, fog: [40, 250], rock: ['#656d73', '#43494e', '#788087'], land: ['#5e7550', '#4a603f'], tree: '#335640', dir: [.3, .9, -.2], rain: true },
    night: { top: '#060d1f', low: '#253a5c', sun: '#a8c4ff', si: 1.3, amb: 1.25, fog: [50, 330], rock: ['#6f7990', '#4a5267', '#8791a6'], land: ['#33493f', '#263a33'], tree: '#274436', dir: [.4, .7, .5], night: true },
  };
  const tex = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (o.rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  // يدمج أشكالا ملونة في شكل واحد لتخفيف الحمل على الجوال
  function fuse(list) {
    const P = [], N = [], K = [], m = new T.Matrix4(), e = new T.Euler();
    for (const [geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of list) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m.makeRotationFromEuler(e.set(rx, ry, rz)).setPosition(x, y, z)); const c = C(col), n = g.attributes.position.count;
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) K.push(c.r, c.g, c.b);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g;
  }
  const box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
  const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: '#333' }), matte = new T.MeshLambertMaterial({ vertexColors: true });
  const mesh = (g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };

  /* ---------- المركبات (مقدمتها نحو +x) ---------- */
  function sadu(g, x, y, w, h, cs) { // نقش السدو
    g.fillStyle = cs[0]; g.fillRect(x, y, w, h); const n = Math.round(w / h), s = w / n;
    for (let i = 0; i < n; i++) { g.fillStyle = cs[1]; g.beginPath(); g.moveTo(x + i * s, y + h); g.lineTo(x + (i + .5) * s, y + h * .1); g.lineTo(x + (i + 1) * s, y + h); g.fill(); g.fillStyle = cs[2]; g.beginPath(); g.moveTo(x + (i + .28) * s, y + h); g.lineTo(x + (i + .5) * s, y + h * .55); g.lineTo(x + (i + .72) * s, y + h); g.fill(); }
    g.fillStyle = cs[2]; g.fillRect(x, y - h * .16, w, h * .16); g.fillRect(x, y + h, w, h * .16);
  }
  const sideTex = (p, right) => tex(1024, 280, (g, W, H) => {
    g.fillStyle = p.body; g.fillRect(0, 0, W, H); g.save(); if (!right) { g.translate(W, 0); g.scale(-1, 1); } // المقدمة يمين اللوحة
    g.fillStyle = p.dark; g.fillRect(0, H * .8, W, H * .2); g.fillStyle = p.trim; g.beginPath(); g.moveTo(W * .5, H * .8); g.lineTo(W * .72, H * .52); g.lineTo(W, H * .52); g.lineTo(W, H * .8); g.fill();
    sadu(g, 0, H * .62, W * .66, H * .12, [p.dark, p.trim, '#fff']);
    const gl = g.createLinearGradient(0, H * .1, 0, H * .52); gl.addColorStop(0, '#29404d'); gl.addColorStop(.5, '#0f1b22'); gl.addColorStop(1, '#22353f'); g.fillStyle = gl; g.beginPath(); g.roundRect(W * .025, H * .1, W * .95, H * .42, 14); g.fill();
    g.fillStyle = '#ffffff1c'; for (let i = 0; i < 8; i++) { const x = W * (.04 + i * .118); g.beginPath(); g.moveTo(x + 40, H * .1); g.lineTo(x + 85, H * .1); g.lineTo(x + 45, H * .52); g.lineTo(x, H * .52); g.fill(); }
    g.fillStyle = '#05090c'; for (let i = 1; i < 8; i++) g.fillRect(W * (.025 + i * .1188), H * .1, 5, H * .42);
    if (right) { g.fillStyle = '#0c161c'; g.fillRect(W * .9, H * .14, W * .065, H * .7); g.strokeStyle = '#9fb0b8'; g.lineWidth = 3; g.strokeRect(W * .9, H * .14, W * .065, H * .7); g.beginPath(); g.moveTo(W * .9325, H * .14); g.lineTo(W * .9325, H * .84); g.stroke(); }
    g.fillStyle = '#ff9a2e'; for (let i = 0; i < 7; i++) g.fillRect(W * (.06 + i * .14), H * .9, 16, 7);
    g.restore(); if (p.name) { g.fillStyle = '#fff'; g.font = '800 44px Changa,Tahoma,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.name, right ? W * .8 : W * .2, H * .665); }
  });
  const endTex = (p, front) => tex(256, 320, (g, W, H) => {
    g.fillStyle = p.body; g.fillRect(0, 0, W, H); g.fillStyle = p.dark; g.fillRect(0, H * .86, W, H * .14);
    g.fillStyle = '#0f1b22'; g.beginPath(); g.roundRect(W * .06, H * (front ? .15 : .12), W * .88, H * (front ? .43 : .28), 18); g.fill(); g.fillStyle = '#ffffff20'; g.beginPath(); g.moveTo(W * .3, H * .15); g.lineTo(W * .55, H * .15); g.lineTo(W * .3, H * .55); g.lineTo(W * .1, H * .55); g.fill();
    if (front) { g.fillStyle = '#111'; g.fillRect(W * .2, H * .05, W * .6, H * .075); g.fillStyle = '#ffb21c'; g.font = '700 21px Changa,Tahoma,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.sign || 'الجبل', W / 2, H * .092); g.fillStyle = p.trim; g.fillRect(0, H * .62, W, H * .05); g.fillStyle = '#fffbe2'; for (const x of [.17, .83]) { g.beginPath(); g.ellipse(W * x, H * .76, 28, 17, 0, 0, 7); g.fill(); } g.fillStyle = '#20262a'; g.fillRect(W * .33, H * .71, W * .34, H * .09); }
    else { sadu(g, 0, H * .5, W, H * .1, [p.dark, p.trim, '#fff']); g.fillStyle = '#e4281e'; g.fillRect(W * .05, H * .68, W * .13, H * .13); g.fillRect(W * .82, H * .68, W * .13, H * .13); g.fillStyle = '#ff9a2e'; g.fillRect(W * .05, H * .63, W * .13, H * .05); g.fillRect(W * .82, H * .63, W * .13, H * .05); g.fillStyle = '#fff'; g.fillRect(W * .34, H * .71, W * .32, H * .09); g.fillStyle = '#222'; g.font = '700 21px Changa,Tahoma'; g.textAlign = 'center'; g.fillText('ع ق ب ١٤', W / 2, H * .773); }
  });
  const wheelGeo = fuse([[cyl(.5, .5, .3, 20), '#17181a', 0, 0, 0, Math.PI / 2], [cyl(.29, .29, .32, 14), '#c9cdd0', 0, 0, 0, Math.PI / 2], [cyl(.1, .1, .36, 8), '#6c7276', 0, 0, 0, Math.PI / 2], ...[0, 1, 2, 3, 4].map(i => [cyl(.045, .045, .34, 6), '#55595c', Math.cos(i * 1.257) * .19, Math.sin(i * 1.257) * .19, 0, Math.PI / 2])]);
  function wheels(o, list) { o.userData.wheels = list.map(([x, z, r = .5, st]) => { const p = new T.Group(), w = mesh(wheelGeo, paint); p.position.set(x, r, z); w.scale.set(r / .5, r / .5, 1); p.add(w); o.add(p); p.steer = st; p.w = w; return p; }); }
  const texCache = {};
  function coach(p, len) { // الأصل عند منتصف الجسم على الأرض
    const o = new T.Group(), H = 2.75, W = 2.5, s = new T.Shape(), r = .32, w = W / 2; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w - .04, H - r); s.quadraticCurveTo(w - .06, H, w - .4, H); s.lineTo(-w + .4, H); s.quadraticCurveTo(-w + .06, H, -w + .04, H - r); s.closePath();
    const shell = new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 5 }); shell.rotateY(Math.PI / 2); shell.translate(-len / 2, .42, 0);
    const parts = [[shell, p.body], [box(len - .5, .3, 2.3), '#1c2023', 0, .36, 0]];
    if (!p.rack) parts.push([box(2.4, .24, 1.7), '#e9ecec', .4, H + .52, 0], [box(1, .16, 1.2), '#cfd5d6', -3.4, H + .48, 0]);
    else { for (const z of [-1, 1]) for (const y of [.2, .42]) parts.push([box(7.4, .05, .05), '#d9dde0', -1.1, H + .42 + y, z * 1.05]); for (let i = 0; i <= 6; i++) { for (const z of [-1, 1]) parts.push([box(.05, .45, .05), '#d9dde0', -4.8 + i * 1.233, H + .62, z * 1.05]); parts.push([box(.05, .05, 2.1), '#d9dde0', -4.8 + i * 1.233, H + .46, 0]); } parts.push([box(1.5, .22, 1.6), '#e9ecec', 3.8, H + .52, 0]); for (const y of [.8, 1.25, 1.7, 2.15, 2.6, 3.05]) parts.push([box(.05, .05, .5), '#d9dde0', -len / 2 - .06, y, .7]); for (const z of [.45, .95]) parts.push([box(.05, 2.7, .05), '#d9dde0', -len / 2 - .06, 1.95, z]); }
    for (const z of [-1, 1]) parts.push([box(.5, .08, .08), '#1c2023', len / 2 + .12, 2.55, z * 1.2], [box(.1, .5, .22), p.body, len / 2 + .35, 2.3, z * 1.28], [cyl(.56, .56, .06, 18), '#101214', -len / 2 + 2.8, .5, z * 1.245, Math.PI / 2], [cyl(.56, .56, .06, 18), '#101214', len / 2 - 2.6, .5, z * 1.245, Math.PI / 2]);
    o.add(mesh(fuse(parts), paint));
    const t = texCache[p.id] ||= [sideTex(p, true), sideTex(p, false), endTex(p, true), endTex(p, false)].map(m => new T.MeshPhongMaterial({ map: m, shininess: 70, specular: '#444' }));
    const pl = (m, a, b, x, y, z, ry, rx = 0) => { const q = new T.Mesh(new T.PlaneGeometry(a, b), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0, 'YXZ'); q.receiveShadow = true; o.add(q); };
    pl(t[0], len - .02, 2.36, 0, 1.62, 1.262, 0, -.012); pl(t[1], len - .02, 2.36, 0, 1.62, -1.262, Math.PI, -.012); pl(t[2], 2.44, 2.68, len / 2 + .012, 1.76, 0, Math.PI / 2); pl(t[3], 2.44, 2.68, -len / 2 - .012, 1.76, 0, -Math.PI / 2);
    wheels(o, [[-len / 2 + 2.8, 1.16], [-len / 2 + 2.8, -1.16], [len / 2 - 2.6, 1.16, .5, 1], [len / 2 - 2.6, -1.16, .5, 1]]); return o;
  }
  const HERO = { id: 'hero', body: '#0f7f78', dark: '#0a4a4c', trim: '#ffb21c', name: 'العقبة', sign: 'السودة', rack: true };
  const COACH = [{ id: 'c0', body: '#f2c21b', dark: '#1d2a30', trim: '#d63a2b' }, { id: 'c1', body: '#d9417c', dark: '#5a1636', trim: '#ffe08a' }, { id: 'c2', body: '#f3f4f2', dark: '#1d4f91', trim: '#3aa0d8' }];
  function other(kind, tint) {
    const o = new T.Group(), i = tint * 3 | 0;
    if (kind === 'coach') return coach(COACH[i], 11);
    if (kind === 'truck') {
      const c = ['#e2572b', '#f0b51d', '#2f7dc4'][i], b = ['#f4f1e8', '#e9ecee', '#f7e9c8'][i];
      o.add(mesh(fuse([[box(9, .3, 1.5), '#22262a', 0, .75, 0], [box(6.4, 2.6, 2.5), b, -1.4, 2.25, 0], [box(6.42, .3, 2.54), c, -1.4, 1.2, 0], [box(6.42, .16, 2.54), c, -1.4, 3.3, 0], [box(2.1, 1.3, 2.4), c, 3.4, 1.35, 0], [box(1.75, 1, 2.3), c, 3.2, 2.45, 0], [box(.06, .78, 2.05), '#13222b', 4.09, 2.45, 0], [box(1.1, .62, 2.34), '#13222b', 3.35, 2.5, 0], [box(1.6, .5, 2), c, 3, 3.1, 0, 0, 0, -.25], [box(.1, .5, 1.5), '#c9cfd3', 4.47, 1.4, 0], [box(.16, .3, 2.5), '#e8eaeb', 4.5, .85, 0], ...[-1, 1].flatMap(z => [[box(.08, .24, .4), '#fffbe2', 4.49, 1.35, z * .95], [box(.06, .3, .3), '#e4281e', -4.62, 1.05, z * 1]]), ...[0, 1, 2, 3].map(k => [box(.7, .7, 2.52), c, -3.7 + k * 1.55, 2.25, 0, 0, 0, Math.PI / 4])]), paint));
      wheels(o, [[-3.1, 1.05], [-3.1, -1.05], [-1.9, 1.05], [-1.9, -1.05], [3.3, 1.05], [3.3, -1.05]]);
    } else if (kind === 'pickup') {
      const c = ['#f3f1ea', '#b9402f', '#8b98a0'][i];
      o.add(mesh(fuse([[box(5, .55, 1.8), c, 0, .85, 0], [box(1.3, .3, 1.7), c, 1.75, 1.2, 0], [box(1.9, .7, 1.6), '#14232b', .25, 1.55, 0], [box(1.6, .12, 1.6), c, .2, 1.95, 0], [box(.1, .7, 1.62), c, .3, 1.55, 0], [box(1.9, .1, 1.5), '#2a2d30', -1.55, 1.14, 0], ...[-1, 1].flatMap(z => [[box(2, .35, .1), c, -1.5, 1.28, z * .85], [box(.06, .2, .35), '#fffbe2', 2.52, 1.02, z * .65], [box(.06, .25, .2), '#e4281e', -2.52, 1, z * .75]]), [box(.1, .35, 1.8), c, -2.45, 1.28, 0], [box(.7, .5, 1.1), '#d8b45a', -1.3, 1.4, 0], [box(.7, .45, 1), '#c9a044', -2, 1.38, 0]]), paint));
      wheels(o, [[-1.6, .85, .4], [-1.6, -.85, .4], [1.6, .85, .4], [1.6, -.85, .4]]);
    } else {
      o.add(mesh(fuse([[box(1.9, .6, .8), '#c43a26', 2.1, 1.15, 0], [box(.9, .5, 1.1), '#c43a26', .7, 1.1, 0], [box(.1, .5, .7), '#2a2d30', 3.08, 1.1, 0], [cyl(.05, .05, .9, 6), '#444', 2.3, 1.85, .2], [box(1.3, .07, 1.6), '#c43a26', .7, 2.6, 0], ...[-1, 1].flatMap(z => [[box(.06, 1.3, .06), '#333', 1.3, 1.95, z * .7], [box(.06, 1.3, .06), '#333', .1, 1.95, z * .7]]), [box(.4, .75, .5), '#f4f0e4', .6, 1.7, 0], [new T.SphereGeometry(.2, 8, 6), '#fff', .62, 2.2, 0], [box(3.2, .2, 2), '#7a4a26', -1.8, .85, 0], ...[0, 1, 2].flatMap(a => [-.5, .5].flatMap(z => [0, 1].map(y => [box(.95, .55, .9), y ? '#dcb95c' : '#c9a34a', -2.8 + a, 1.25 + y * .56, z])))]), matte));
      wheels(o, [[.5, .85, .72], [.5, -.85, .72], [2.5, .7, .42], [2.5, -.7, .42], [-2.2, .95, .42], [-2.2, -.95, .42]]);
    }
    return o;
  }
  const camelGeo = (() => { const c = '#c99a5f', d = '#a87842', s = (r, x, y, z, a, b, q, k = c) => { const g = new T.SphereGeometry(r, 10, 8); g.scale(a, b, q); return [g, k, x, y, z]; }; return fuse([s(.55, 0, 1.75, 0, 1.55, .9, .8), s(.42, -.05, 2.3, 0, 1, 1, .75, d), s(.2, 1.02, 2, 0, 1.3, 1.6, .9), [cyl(.13, .2, 1.1, 8), c, 1.35, 2.4, 0, 0, 0, -.45], s(.21, 1.75, 2.88, 0, 1.6, .85, .8), s(.13, 2.02, 2.8, 0, 1.2, .9, .9, d), [cyl(.04, .03, .7, 5), d, -.9, 1.7, 0, 0, 0, -.25], [box(.9, .1, 1), '#b5302a', 0, 2.2, 0], [box(.5, .6, .06), '#e0a21c', 0, 1.95, .46], [box(.5, .6, .06), '#e0a21c', 0, 1.95, -.46]]); })();
  const legGeo = (() => { const g = fuse([[cyl(.1, .07, 1.45, 7), '#b98a50', 0, -.72, 0], [box(.2, .1, .18), '#8a6236', .04, -1.42, 0]]); return g; })();
  function camel(i) { const o = new T.Group(); o.add(mesh(camelGeo, matte)); o.userData.legs = [[-.5, .25], [-.5, -.25], [.5, .25], [.5, -.25]].map(([x, z]) => { const l = mesh(legGeo, matte); l.position.set(x, 1.47, z); o.add(l); return l; }); o.scale.setScalar(.95 + i % 3 * .09); return o; }
  const CARGO = [
    () => fuse([[box(1, .72, .9), '#b07a40', 0, .36, 0], ...[-.36, .36].map(x => [box(.1, .76, .94), '#7f5327', x, .36, 0])]),
    () => { const g = new T.SphereGeometry(.48, 9, 7); g.scale(1.1, .82, .95); return fuse([[g, '#d9c49a', 0, .4, 0], [cyl(.1, .16, .2, 7), '#b59c6c', 0, .82, 0]]); },
    () => fuse([[box(1.05, .6, .8), '#a8332a', 0, .3, 0], [box(1.07, .08, .82), '#ffb21c', 0, .32, 0], [box(.3, .1, .1), '#3a1512', 0, .65, 0]]),
    () => fuse([...[[-.2, .22], [.22, .22], [0, .58]].map(([z, y]) => [cyl(.2, .2, 1.25, 9), '#c79a62', 0, y, z, 0, 0, Math.PI / 2]), ...[[-.2, .22], [.22, .22], [0, .58]].map(([z, y]) => [cyl(.15, .15, 1.27, 9), '#ecd3a2', 0, y, z, 0, 0, Math.PI / 2])]),
    () => fuse([[cyl(.44, .38, .5, 12), '#c9a044', 0, .25, 0], ...[0, 1, 2, 3, 4, 5].map(i => [new T.SphereGeometry(.17, 6, 5), '#6e3417', Math.cos(i * 1.05) * .22, .55, Math.sin(i * 1.05) * .22]), [new T.SphereGeometry(.2, 6, 5), '#7d3d1c', 0, .62, 0]]),
  ];
  let cargoGeo;
  function hero() {
    const o = new T.Group(), b = coach(HERO, BUS.len); b.position.x = BUS.off; o.add(b); o.body = b; cargoGeo ||= CARGO.map(f => f());
    o.cargo = [...Array(10)].map((_, i) => { const m = mesh(cargoGeo[(i * 3 + (i > 4)) % 5], matte); m.position.set(-4.1 + (i % 5) * 1.42, 3.22, i < 5 ? -.52 : .52); m.rotation.y = (i * 37 % 7 - 3) * .05; b.add(m); return m; });
    // قمرة السائق
    const cab = o.cab = new T.Group(); cab.add(mesh(fuse([[box(.7, .4, 2.6), '#39423f', BUS.len / 2 - .3, 1.42, 0], [box(.3, .07, 2.6), '#0f7f78', BUS.len / 2 - .1, 1.65, 0], [box(.05, 1.8, .06), '#2b3230', BUS.len / 2 - .02, 2.5, -1.3], [box(.05, 1.8, .06), '#2b3230', BUS.len / 2 - .02, 2.5, 1.3], [box(.14, .16, 2.7), '#2b3230', BUS.len / 2 - .1, 3.36, 0], [cyl(.03, .03, .22, 6), '#c9a044', BUS.len / 2 - .2, 3.18, .35], [new T.SphereGeometry(.07, 8, 6), '#d9412f', BUS.len / 2 - .2, 3.04, .35]]), matte, false));
    const sw = new T.Group(); sw.add(new T.Mesh(new T.TorusGeometry(.3, .03, 8, 28), new T.MeshLambertMaterial({ color: '#101214' })), new T.Mesh(box(.56, .05, .03), new T.MeshLambertMaterial({ color: '#3a4044' })), new T.Mesh(cyl(.08, .08, .05), new T.MeshLambertMaterial({ color: '#ffb21c' }))); sw.children[2].rotation.x = Math.PI / 2; const hold = new T.Group(); hold.rotation.set(0, -Math.PI / 2, 0); hold.add(sw); sw.rotation.order = 'XYZ'; hold.position.set(BUS.len / 2 - .74, 1.74, -.55); cab.add(hold); o.sw = sw; cab.visible = false; b.add(cab); return o;
  }

  /* ---------- الجبل ---------- */
  function mountain(t, lv, L) {
    const root = new T.Group(), r = rng(lv.seed * 97 + 3), N = t.N, W = t.wall, hw = t.hw, step = 2, n = Math.floor((N - 1) / step), floor = Math.min(...t.y) - 58;
    // أبعد مسافة جانبية قبل أن يقترب المكان من جزء آخر من الطريق
    const reach = side => {
      const a = []; for (let i = 0; i <= n; i++) { const p = t.at(i * step); let ok = 34; for (let d = 6; d <= 34; d += 2) { const x = p.x - Math.sin(p.h) * d * side, z = p.z + Math.cos(p.h) * d * side; let m = 1e9; for (let j = 0; j < N; j += 3) m = Math.min(m, (x - t.x[j]) ** 2 + (z - t.z[j]) ** 2); if (Math.sqrt(m) < d - .6) { ok = d - 2; break; } } a.push(Math.max(1.5, ok * .92 - hw)); }
      const b = a.map((_, i) => { let m = 1e9; for (let j = -4; j <= 4; j++) m = Math.min(m, a[clamp(i + j, 0, n)]); return m; }); return b.map((_, i) => { let q = 0; for (let j = -4; j <= 4; j++) q += b[clamp(i + j, 0, n)]; return q / 9; });
    };
    const noise = (() => { const g = [...Array(1024)].map(() => r()); return (x, y) => { const a = Math.floor(x), b = Math.floor(y), f = x - a, q = y - b, v = (i, j) => g[(i * 57 + j * 131 & 1023)]; const s = f * f * (3 - 2 * f), k = q * q * (3 - 2 * q); return (v(a, b) * (1 - s) + v(a + 1, b) * s) * (1 - k) + (v(a, b + 1) * (1 - s) + v(a + 1, b + 1) * s) * k; }; })();
    const UP = [[.95, .05], [1.25, 1.3], [1.7, 3.4], [2.1, 6], [3, 9.5], [3.5, 13.5], [5, 18.5], [7, 23], [13, 27], [24, 30], [33, 31]], DOWN = [[.0, -.02], [1.05, -.12], [1.5, -1.6], [1.9, -5], [2.8, -10], [3.3, -17], [4.6, -26], [6, -38], [9, -54], [14, -74]];
    const rockTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const q = 120 + r() * 135 | 0; g.fillStyle = `rgba(${q},${q},${q},.38)`; g.fillRect(r() * w, r() * h, 1 + r() * 5, 8 + r() * 50); } for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(40,36,32,.45)'; g.lineWidth = .6 + r() * 1.6; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += (r() - .5) * 16, y += 6 + r() * 16); g.stroke(); } }, { rep: true });
    const rockMat = new T.MeshLambertMaterial({ map: rockTex, vertexColors: true, side: T.DoubleSide, flatShading: true });
    const tops = [], ends = i => clamp((i * step - 26) / 34, .04, 1) * clamp((t.len - 34 - i * step) / 34, .04, 1);
    const strip = (prof, side, lim, up) => {
      const P = [], K = [], U = [], I = [], m = prof.length;
      for (let i = 0; i <= n; i++) {
        const p = t.at(i * step), sx = -Math.sin(p.h) * side, sz = Math.cos(p.h) * side, big = up ? (.72 + noise(i * .06, 3) * .75) * ends(i) : 1, q = Math.min(1, lim[i] / prof[m - 1][0]);
        for (let j = 0; j < m; j++) {
          const [a, h0] = prof[j], jag = j < 2 && !up || !j ? 0 : (noise(i * .42, j * .9 + (up ? 0 : 40)) - .5) * Math.min(2.4, .5 + j * .32), fit = a < 3.2 ? a : 3.2 + (a - 3.2) * Math.max(.05, Math.min(1, (lim[i] - 3.2) / (prof[m - 1][0] - 3.2)));
          const d = hw + Math.max(up ? .95 : 0, Math.min(a, lim[i] < 3.4 ? lim[i] : fit) + (up && j < 4 ? Math.max(-.15, jag * .5) : jag)); let y = p.y + h0 * big + (j > 1 ? jag * .9 : 0); if (!up) y = Math.max(y, floor - 4);
          P.push(p.x + sx * d, y, p.z + sz * d); U.push(i * step / 13, y / 13); if (up && j === m - 3 && q > .5) tops.push([p.x + sx * d, y, p.z + sz * d]);
          const band = noise(i * .05, y * .16 + 9), c = mix(L.rock[0], L.rock[band > .5 ? 2 : 1], Math.abs(band - .5) * 1.8); if (up && j >= m - 3) c.lerp(C(L.land[1]), .6 * noise(i * .2, j)); if (up && ends(i) < .5) c.lerp(C(L.land[0]), (1 - ends(i)) * .75); if (!up && j < 2) c.copy(mix(L.rock[2], '#c9b48f', .5)); if (!up && j > 2) c.multiplyScalar(1 - j * .025); K.push(c.r, c.g, c.b);
          if (i < n && j < m - 1) { const a0 = i * m + j; I.push(a0, a0 + 1, a0 + m, a0 + 1, a0 + m + 1, a0 + m); }
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (side < 0) I.reverse(); // ليتجه السطح نحو الخارج فتصح الإضاءة والظلال
      g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, rockMat, up); root.add(o);
    };
    const rw = reach(W), rc = reach(-W); strip(UP, W, rw, true); strip(DOWN, -W, rc, false);

    // الأسفلت
    const wet = L.rain, road = tex(512, 1024, (g, w, h) => {
      g.fillStyle = wet ? '#30353a' : L.night ? '#3c4046' : '#4a4b4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const q = 40 + r() * 90 | 0; g.fillStyle = `rgba(${q},${q},${q},.3)`; g.fillRect(r() * w, r() * h, 2, 2); }
      g.fillStyle = 'rgba(15,15,18,.16)'; for (const x of [.15, .33, .62, .8]) g.fillRect(w * x, 0, w * .07, h); g.strokeStyle = 'rgba(20,20,22,.6)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += (r() - .5) * 40, y += r() * 26); g.stroke(); }
      g.fillStyle = '#e8e6dc'; g.fillRect(w * .025, 0, 8, h); g.fillRect(w * .975 - 8, 0, 8, h); g.fillStyle = '#f0b41c'; for (let i = 0; i < 4; i++) g.fillRect(w / 2 - 5, i * h / 4, 10, h / 8);
    }, { rep: true });
    { const P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const p = t.at(i * step), sx = -Math.sin(p.h), sz = Math.cos(p.h); for (const [j, a] of [[0, -hw], [1, hw]]) { P.push(p.x + sx * a, p.y + .02, p.z + sz * a); U.push(j, i * step / 24); } if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals(); } const o = mesh(g, new T.MeshPhongMaterial({ map: road, shininess: wet ? 90 : 8, specular: wet ? '#7f8d99' : '#111' }), false); root.add(o);
      const sh = []; for (let i = 0; i <= n; i++) { const p = t.at(i * step), sx = -Math.sin(p.h) * W, sz = Math.cos(p.h) * W; for (const a of [hw - .05, hw + 1.4]) sh.push(p.x + sx * a, p.y, p.z + sz * a); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(sh, 3)); q.setIndex(I); q.computeVertexNormals(); const s2 = mesh(q, new T.MeshLambertMaterial({ color: mix(L.rock[2], '#c9b48f', .4), side: T.DoubleSide }), false); root.add(s2); }

    // مجموعات متكررة: حجارة الحافة والأشجار والشجيرات
    const m4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), many = (geo, mat, list, cast) => { if (!list.length) return; const o = new T.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, s, sy = s, c, ry = r() * 6], i) => { o.setMatrixAt(i, m4.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), new T.Vector3(s, sy, s))); if (c) o.setColorAt(i, C(c)); }); o.castShadow = cast; o.receiveShadow = true; root.add(o); };
    const stone = new T.IcosahedronGeometry(1, 0), edge = [], rub = [], bush = [], tree = [];
    for (let s = 4; s < N - 4; s += 1.5) { const p = t.pos(s, -W * (hw + .72 + r() * .3)), k = .24 + r() * .22; edge.push([p.x, p.y + k * .3, p.z, k, k * .9, r() < .72 ? '#f2efe6' : L.rock[2]]); if (r() < .5) { const q = t.pos(s, W * (hw + .75 + r() * .5)), u = .1 + r() * .28; rub.push([q.x, q.y + u * .3, q.z, u, u, L.rock[r() * 3 | 0]]); } if (r() < .1) { const q = t.pos(s, -W * (hw + 1.7 + r() * 1.6)); bush.push([q.x, q.y - 2 - r() * 7, q.z, .6 + r() * .8, .6 + r() * .5, L.tree]); } if (r() < .14) { const q = t.pos(s, W * (hw + 1.5)); bush.push([q.x, q.y + .3, q.z, .3 + r() * .4, .4, L.tree]); } }
    for (const q of tops) if (r() < .55) { const s = 1 + r() * 1.3; tree.push([q[0], q[1] - .7, q[2], s, s * (1 + r() * .4)]); }
    many(stone, new T.MeshLambertMaterial({ flatShading: true }), edge, true); many(stone, new T.MeshLambertMaterial({ flatShading: true }), rub, false); many(new T.IcosahedronGeometry(.9, 1), new T.MeshLambertMaterial({ flatShading: true }), bush, false);
    const treeGeo = fuse([[cyl(.12, .2, 1.2, 6), '#5a4030', 0, .6, 0], [new T.ConeGeometry(1.25, 2, 7), L.tree, 0, 1.9, 0], [new T.ConeGeometry(1, 1.7, 7), mix(L.tree, '#8fae5a', .15), 0, 2.8, 0], [new T.ConeGeometry(.65, 1.4, 7), mix(L.tree, '#8fae5a', .28), 0, 3.7, 0]]);
    // لوحات المنعطفات
    const chev = new T.MeshLambertMaterial({ side: T.DoubleSide, map: tex(128, 128, (g, w) => { g.fillStyle = '#ffb21c'; g.fillRect(0, 0, w, w); g.strokeStyle = '#17181a'; g.lineWidth = 24; g.beginPath(); g.moveTo(42, 14); g.lineTo(90, 64); g.lineTo(42, 114); g.stroke(); }) });
    for (let s = START_S; s < t.len - 20; s += 9) { const k = t.at(s).k; if (Math.abs(k) < .024) continue; const out = -Math.sign(k), p = t.pos(s, out * (hw + .82)), o = new T.Group(), b = new T.Mesh(new T.PlaneGeometry(.95, .95), chev); b.position.y = 1.35; b.scale.x = k > 0 ? 1 : -1; o.add(b, mesh(box(.07, 1.3, .07), new T.MeshLambertMaterial({ color: '#999' }))); o.children[1].position.set(0, .5, -.05); o.position.set(p.x, p.y, p.z); o.rotation.y = -p.h - Math.PI / 2 - out * .5; root.add(o); }
    // قرية عسيرية عند البداية والنهاية
    const houses = []; for (const [s0, c] of [[8, 4], [t.len - 26, 9]]) for (let i = 0; i < c; i++) { const s = s0 + (i % 5) * 9 + r() * 2, d = hw + 6.5 + (i / 5 | 0) * 9 + r() * 2; if (s > N - 6) continue; const p = t.pos(s, W * d); houses.push([p.x, p.y + .5, p.z, p.h + (W > 0 ? Math.PI : 0)]); }
    const stones = ['#8a7460', '#9c8266', '#77695c'], hues = ['#1d9a8a', '#d9412f', '#f0b41c', '#2f6fc0'];
    for (const [i, [x, y, z, h]] of houses.entries()) {
      const w = 4 + r() * 1.6, H = 5.5 + r() * 4.5, l = []; l.push([box(w + .8, 1.6, w + .8), stones[1], 0, 0, 0], [box(w, H, w), stones[i % 3], 0, H / 2, 0], [box(w * .86, .5, w * .86), stones[i % 3], 0, H + .2, 0]);
      for (let q = 1; q < H - .5; q += 1.25) l.push([box(w + .12, .13, w + .12), '#f6f1e4', 0, q + .5, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) l.push([new T.ConeGeometry(.35, .8, 4), '#f6f1e4', a * w * .4, H + .75, b * w * .4]);
      for (let q = 0; q < Math.floor(H / 2.5); q++) for (const a of [-1, 1]) for (const f of [0, 1, 2]) { const u = f === 1 ? [0, a] : [a, 0]; l.push([box(f === 1 ? .8 : .12, 1, f === 1 ? .12 : .8), '#fffaf0', f === 1 ? a * w * .24 : a * (w / 2 + .03), 2 + q * 2.5, f === 1 ? -W * (w / 2 + .03) * Math.sign(W || 1) * (W > 0 ? 1 : 1) : (f - 1) * w * .24]); l.push([box(f === 1 ? .52 : .14, .72, f === 1 ? .14 : .52), L.night ? '#ffd76a' : hues[(q + f + i) % 4], f === 1 ? a * w * .24 : a * (w / 2 + .05), 2 + q * 2.5, f === 1 ? -(w / 2 + .05) * 1 : (f - 1) * w * .24]); }
      l.push([box(1, 1.9, .14), hues[i % 4], 0, 1.4, w / 2 + .06], [box(1, 1.9, .14), hues[i % 4], 0, 1.4, -w / 2 - .06]); const o = mesh(fuse(l), matte); o.position.set(x, y, z); o.rotation.y = -h; root.add(o); const k = rng(i * 77 + 9); tree.push([x + 5 + k() * 2, y - .2, z + 3, 1, 1.2]);
    }
    many(treeGeo, matte, tree, true);
    // بوابة الوصول
    const g0 = t.at(t.len - 3), gate = new T.Group(), sign = new T.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: L.night ? .55 : .12, map: tex(1024, 192, (g, w, h) => { g.fillStyle = '#0b6b45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#fff'; g.font = '800 104px Changa,Tahoma,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('حمدًا لله على السلامة', w / 2, h / 2 + 6); }) }); sign.emissiveMap = sign.map;
    const gp = []; for (const a of [-1, 1]) { gp.push([box(1.1, 6.4, 1.1), '#8a7460', 0, 3.2, a * (hw + 1)], [new T.ConeGeometry(.7, 1.3, 4), '#f6f1e4', 0, 7, a * (hw + 1), 0, Math.PI / 4]); for (let q = 1; q < 6.4; q += 1) gp.push([box(1.2, .14, 1.2), '#f6f1e4', 0, q, a * (hw + 1)]); } gp.push([box(.4, 1.9, hw * 2 + 1.2), '#0b6b45', 0, 5.6, 0]); gate.add(mesh(fuse(gp), matte)); for (const a of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(hw * 2 + 1, 1.8), sign); q.position.set(a * .22, 5.6, 0); q.rotation.y = a * Math.PI / 2; gate.add(q); } gate.position.set(g0.x, g0.y, g0.z); gate.rotation.y = -g0.h; root.add(gate);

    // الوادي والجبال البعيدة
    const cx = t.x[N >> 1], cz = t.z[N >> 1], vg = new T.PlaneGeometry(3200, 3200, 70, 70); vg.rotateX(-Math.PI / 2); { const p = vg.attributes.position, K = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = noise(x * .008 + 90, z * .008 + 90); p.setY(i, q * 26 - 10 + noise(x * .03 + 50, z * .03 + 50) * 6); const c = mix(L.land[0], L.land[1], noise(x * .02 + 70, z * .02 + 70)).lerp(C(L.rock[2]), Math.max(0, q - .62) * 1.6); K.push(c.r, c.g, c.b); } vg.setAttribute('color', new T.Float32BufferAttribute(K, 3)); vg.computeVertexNormals(); } const val = new T.Mesh(vg, new T.MeshLambertMaterial({ vertexColors: true, map: (() => { // حقول ومدرجات
      const m = tex(512, 512, (g, w) => { g.fillStyle = '#e4e4dc'; g.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * w, s = 30 + r() * 70, a = .3 + r() * .25, col = ['#c9c4a0', '#a9b583', '#f4ecc8', '#8f9f6d', '#c2a982'][r() * 5 | 0]; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.fillRect(-s / 2, -s / 3, s, s * .66); g.strokeStyle = '#6b6a4a55'; g.lineWidth = 1.5; for (let k = -s / 3; k < s / 3; k += 6) { g.beginPath(); g.moveTo(-s / 2, k); g.lineTo(s / 2, k); g.stroke(); } g.restore(); } for (let i = 0; i < 420; i++) { g.fillStyle = i % 3 ? '#4c6340' : '#3b5235'; g.beginPath(); g.arc(r() * w, r() * w, 1.5 + r() * 3.5, 0, 7); g.fill(); } }, { rep: true }); m.repeat.set(17, 17); return m; })() })); val.position.set(cx, floor - 6, cz); root.add(val);
    [[1500, 330, .8], [1150, 230, .62], [820, 130, .42]].forEach(([R, H, f], q) => { const P = [], K = [], I = [], M = 120, a = mix(L.rock[1], L.low, f), b = C(L.low); for (let i = 0; i <= M; i++) { const u = i / M * Math.PI * 2, n0 = noise((i % M) * .33 + q * 40, q * 7), y = floor + H * (.45 + n0 * .75 + (i % 2) * .06); const X = cx + Math.cos(u) * R, Z = cz + Math.sin(u) * R; P.push(X, floor - 60, Z, X, y, Z); K.push(b.r, b.g, b.b, a.r, a.g, a.b); if (i < M) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); root.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }))); if (L.fog[1] < 200) root.children.at(-1).visible = false; });
    return root;
  }
  const START_S = 20;

  /* ---------- المشهد ---------- */
  function create(canvas) {
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .15, 2600), sun = new T.DirectionalLight('#fff', 3), amb = new T.HemisphereLight('#fff', '#776', 1.5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 170 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; scene.add(sun, sun.target, amb);
    const sky = new T.Mesh(new T.SphereGeometry(2200, 24, 14), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })); scene.add(sky);
    const dot = tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#ffffff88'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const beam = new T.SpotLight('#fff1cc', 0, 90, .5, .55, 1.1); beam.target.position.set(40, -1, 0);
    const puffs = [...Array(46)].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: dot, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; }); let pi = 0;
    const puff = (x, y, z, o = {}) => { const s = puffs[pi++ % puffs.length]; Object.assign(s, { life: 1, fade: o.fade || 1.2, grow: o.grow || 1.8, vel: o.v || [0, .8, 0], a: o.a || .5 }); s.material.color.set(o.c || '#fff'); s.scale.setScalar(o.s || .5); s.position.set(x, y, z); s.visible = true; };
    const drops = 650, rp = new Float32Array(drops * 6), rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(rp, 3)), new T.LineBasicMaterial({ color: '#cfe0ea', transparent: true, opacity: .42 })); rain.frustumCulled = false; scene.add(rain); const rs = [...Array(drops)].map(() => [Math.random() * 50 - 25, Math.random() * 24, Math.random() * 50 - 25]);
    let land, L, d, bus, cars = new Map(), camels = [], rocks = [], loose = [], view = 0, eye = new T.Vector3(), aim = new T.Vector3(), snap = true, shadowsOff = false, W0 = 1, H0 = 1, shake = 0;
    const wipe = o => { scene.remove(o); o.traverse(q => { if (q.geometry && ![wheelGeo, camelGeo, legGeo, ...(cargoGeo || [])].includes(q.geometry)) q.geometry.dispose(); if (q.isMesh && q.material !== paint && q.material !== matte && !Object.values(texCache).flat().includes(q.material)) { q.material.map?.dispose(); q.material.dispose(); } if (q.isInstancedMesh) q.dispose(); }); };
    function load(drive) {
      const same = land && land.lv === drive.lv; d = drive; L = LOOKS[d.lv.look];
      if (!same) {
        if (land) wipe(land); land = mountain(d.t, d.lv, L); land.lv = d.lv; scene.add(land); scene.fog = new T.Fog(L.low, ...L.fog);
        sky.material.map?.dispose(); sky.material.map = tex(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, L.top); q.addColorStop(.3, L.top); q.addColorStop(.52, L.low); q.addColorStop(1, L.low); g.fillStyle = q; g.fillRect(0, 0, w, h); const r = rng(d.lv.seed); if (L.night) { for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(255,255,255,${.25 + r() * .7})`; const s = r() < .06 ? 2 : 1; g.fillRect(r() * w, r() * h * .47, s, s); } g.fillStyle = '#f3efd9'; g.beginPath(); g.arc(w * .56, h * .3, 11, 0, 7); g.fill(); } else if (L.fog[1] > 200) for (let i = 0; i < 15; i++) { const x = r() * w, y = h * (.27 + r() * .19), s = 12 + r() * 26; g.fillStyle = L.look === 'gold' ? '#ffe2bd2e' : '#ffffff30'; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(x + (k - 4) * s * .55, y + Math.sin(k * 2) * s * .1, s * (.9 - Math.abs(k - 4) * .12), s * .26, 0, 0, 7); g.fill(); } } }); sky.material.needsUpdate = true;
        sun.color.set(L.sun); sun.intensity = L.si; amb.color.copy(mix(L.top, '#ffffff', .55)); amb.groundColor.set(mix(L.rock[0], '#222', .3)); amb.intensity = L.amb; rain.visible = !!L.rain;
      }
      if (bus) scene.remove(bus); bus = hero(); scene.add(bus); bus.body.add(beam, beam.target); beam.position.set(BUS.len / 2 + .3, 1.6, 0); beam.intensity = L.night ? 260 : L.fog[1] < 200 ? 60 : 0;
      for (const o of [...cars.values(), ...camels, ...rocks, ...loose]) scene.remove(o); cars.clear(); loose = [];
      camels = d.camels.map((c, i) => { const o = camel(i); scene.add(o); return o; }); rocks = d.rocks.map((c, i) => { const g = new T.DodecahedronGeometry(c.r * 1.12, 0), o = mesh(g, new T.MeshLambertMaterial({ color: L.rock[i % 3], flatShading: true })); o.position.set(c.x, c.y + c.r * .55, c.z); o.rotation.set(i, i * 2, 0); scene.add(o); return o; });
      bus.cargo.forEach((m, i) => m.visible = i < d.cargo); snap = true; for (const p of puffs) p.visible = false;
    }
    const lampMat = c => new T.SpriteMaterial({ map: dot, color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), white = lampMat('#fff0c4'), red = lampMat('#ff3a24');
    function lamps(o, len, y) { for (const z of [-.85, .85]) for (const f of [1, -1]) { const s = new T.Sprite(f > 0 ? white : red); s.position.set(f * (len / 2 + .1), y, z); s.scale.setScalar(f > 0 ? 1.7 : .8); o.add(s); } }
    function throwCargo(n) { const m = bus.cargo[n]; if (!m || !m.visible) return; const p = m.getWorldPosition(new T.Vector3()), o = mesh(m.geometry, matte), out = -Math.sign(d.acc || 1), s = Math.sin(d.h), c = Math.cos(d.h); m.visible = false; o.position.copy(p); o.v = [c * d.v * .75 - s * out * 3.4, 2.4, s * d.v * .75 + c * out * 3.4]; o.life = 5; scene.add(o); loose.push(o); }
    const tmp = new T.Vector3();
    function draw(dt, t, mode) {
      bus.position.set(d.x, d.y, d.z); bus.rotation.set(d.roll, -d.h, d.pitch, 'YZX'); const bounce = Math.sin(t * 31) * .006 + Math.sin(d.s * 1.7) * .012 * Math.min(1, Math.abs(d.v) / 6); bus.body.position.y = bounce;
      for (const w of bus.body.userData.wheels) { w.w.rotation.z = -d.spin; if (w.steer) w.rotation.y = -d.steer; }
      bus.cargo.forEach((m, i) => { m.rotation.x = clamp(-d.acc * .022, -.16, .16) + (d.stress > .25 ? Math.sin(t * 24 + i) * .05 : 0); });
      for (const o of d.cars) { let m = cars.get(o); if (!m) { m = other(o.kind, o.tint); if (L.night || L.fog[1] < 260) lamps(m, o.len, o.kind === 'pickup' ? 1 : 1.35); cars.set(o, m); scene.add(m); } m.visible = Math.abs(o.s - d.s) < 330; m.position.set(o.x, o.y, o.z); m.rotation.set(0, -o.h, o.pitch, 'YZX'); for (const w of m.userData.wheels) w.w.rotation.z = -o.spin * .5 / w.position.y; }
      for (const [o, m] of cars) if (!d.cars.includes(o)) { scene.remove(m); cars.delete(o); }
      camels.forEach((m, i) => { const c = d.camels[i]; m.position.set(c.x, c.y, c.z); const go = c.v > .1, side = c.h + (d.t.wall > 0 ? Math.PI / 2 : -Math.PI / 2), want = go || !c.go ? side : c.h + 2.6; m.yaw = m.yaw === undefined ? c.h + i * 1.3 : m.yaw + clamp(Math.atan2(Math.sin(want - m.yaw), Math.cos(want - m.yaw)), -dt * 2, dt * 2) * (c.go ? 1 : 0); m.rotation.y = -m.yaw; m.userData.legs.forEach((l, k) => l.rotation.z = go ? Math.sin(c.walk * 3.4 + (k % 3 ? 0 : Math.PI)) * .38 : 0); });
      loose = loose.filter(o => { o.v[1] -= 9.8 * dt; o.position.x += o.v[0] * dt; o.position.y += o.v[1] * dt; o.position.z += o.v[2] * dt; o.rotation.x += dt * 5; o.rotation.z += dt * 3; const n = d.t.near(o.position.x, o.position.z, d.s), g = d.t.at(n.s).y; if (Math.abs(n.lat) < d.t.hw + .9 && o.position.y < g + .25 && o.v[1] < 0) { o.position.y = g + .25; o.v = [o.v[0] * .55, -o.v[1] * .35, o.v[2] * .55]; } if ((o.life -= dt) < 0) { scene.remove(o); return false; } return true; });
      if (d.state === 'run' && Math.random() < dt * (4 + d.v * .4)) { const c = Math.cos(d.h), s = Math.sin(d.h); puff(d.x - c * 3 + s * .9, d.y + .5, d.z - s * 3 - c * .9, { c: L.rain ? '#cfd8dc' : '#9a9a98', a: .22, s: .5, v: [-c, .7, -s] }); }
      if (d.v > 6 && (d.edge > -.4 || L.rain)) { const c = Math.cos(d.h), s = Math.sin(d.h); puff(d.x + s * 1.2 * d.t.wall, d.y + .2, d.z - c * 1.2 * d.t.wall, { c: L.rain ? '#dfe9ee' : '#cdb58f', a: .4, s: .5 }); }
      for (const p of puffs) if (p.visible) { p.life -= dt * p.fade; if (p.life <= 0) { p.visible = false; continue; } p.position.x += p.vel[0] * dt; p.position.y += p.vel[1] * dt; p.position.z += p.vel[2] * dt; p.scale.addScalar(p.grow * dt); p.material.opacity = p.life * p.a; }

      // الكاميرا
      const c = Math.cos(d.h), s = Math.sin(d.h), tall = H0 > W0, W = d.t.wall, fall = d.state === 'fall' || d.why === 'cliff'; let near = false;
      if (mode === 'home') { const a = t * .13 + 2.2, q = d.body(); tmp.set(q.x + Math.cos(a) * 17, d.y + 7.5 + Math.sin(t * .2) * 2, q.z + Math.sin(a) * 17); const n = d.t.near(tmp.x, tmp.z, d.s); const lim = d.t.hw + .3; if (n.lat * W > lim) { const p = d.t.pos(n.s, W * lim); tmp.x = p.x; tmp.z = p.z; tmp.y += 3; } if (snap) { eye.copy(tmp); } eye.lerp(tmp, Math.min(1, dt * 1.5)); aim.set(q.x, d.y + (tall ? 0 : 1.2), q.z); }
      else if (view === 2 && !fall) { near = true; bus.updateMatrixWorld(); eye.set(BUS.len / 2 - 1.5, 2.42, -.55); bus.body.localToWorld(eye); aim.set(BUS.len / 2 + 14, 1.4, -.3); bus.body.localToWorld(aim); }
      else if (fall) { aim.lerp(tmp.set(d.x + c * 3, d.y + 1, d.z + s * 3), .25); }
      else {
        const [back, up, ahead, ay] = view ? (tall ? [16, 20, 10, -1] : [15, 14, 9, -1]) : (tall ? [17.5, 10.5, 10, 0] : [12.5, 6.2, 9, 1.4]), k = Math.min(1, dt * 5);
        tmp.set(d.x - c * back + c * 3, d.y + up, d.z - s * back + s * 3); const n = d.t.near(tmp.x, tmp.z, d.s - back), lim = d.t.hw + .4 + up * .13; if (n.lat * W > lim) { const p = d.t.pos(n.s, W * lim); tmp.x = p.x; tmp.z = p.z; } if (snap) eye.copy(tmp); else eye.lerp(tmp, k);
        const p = d.t.at(d.s + ahead + 5); tmp.set((d.x + c * (ahead + 3)) * .55 + p.x * .45, d.y + ay + (p.y - d.y) * .4, (d.z + s * (ahead + 3)) * .55 + p.z * .45); if (snap) aim.copy(tmp); else aim.lerp(tmp, k);
      }
      snap = false; bus.cab.visible = near; bus.body.children[0].visible = !near; bus.sw.rotation.z = -d.steer * 5; shake = Math.max(0, shake - dt * 1.6); cam.position.copy(eye); if (shake) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; }
      cam.lookAt(aim); const fov = near ? (tall ? 82 : 66) : tall ? 66 : 52; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
      sky.position.copy(cam.position); sun.target.position.set(d.x + c * 12, d.y, d.z + s * 12); const D = L.dir; sun.position.set(sun.target.position.x + D[0] * 80, d.y + D[1] * 80, sun.target.position.z - W * (Math.abs(D[2]) + .3) * 80); // الشمس من جهة الوادي لتضيء الجبل
      if (rain.visible) { for (let i = 0; i < drops; i++) { const q = rs[i]; q[1] -= 30 * dt; if (q[1] < 0) q[1] += 24; const x = cam.position.x + q[0], y = cam.position.y - 12 + q[1], z = cam.position.z + q[2]; rp.set([x, y, z, x + .06, y + .75, z], i * 6); } rain.geometry.attributes.position.needsUpdate = true; }
      gl.render(scene, cam);
    }
    return {
      load, draw, throwCargo, puff, shake: n => shake = Math.max(shake, n), snap: () => snap = true, get view() { return view; }, set view(v) { view = v; snap = true; }, info: () => gl.info.render,
      size(w, h, r) { W0 = w; H0 = h; gl.setPixelRatio(r); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
      lite() { gl.setPixelRatio(1); if (!shadowsOff) { shadowsOff = true; sun.castShadow = false; } },
    };
  }
  return { create, LOOKS };
})();
