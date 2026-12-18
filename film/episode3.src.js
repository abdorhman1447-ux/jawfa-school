// «البئر المقفلة» — الحلقة 3: الحصن. Full 3D episode, built only from code (three.js).
// Build: npx esbuild episode3.src.js --bundle --format=iife --minify --outfile=episode3.bundle.js
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const W = 1080, H = 1920, FPS = 24, DURATION = 75;

/* =============== math & noise (deterministic) =============== */
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// tileable value noise (period p cells)
function tnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), m = k => ((k % p) + p) % p;
  const a = hash2(m(xi), m(yi), s), b = hash2(m(xi + 1), m(yi), s), c = hash2(m(xi), m(yi + 1), s), d = hash2(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function tfbm(u, v, base, oct, s) { let f = 0, a = 0.5, p = base; for (let i = 0; i < oct; i++) { f += a * tnoise(u * p, v * p, p, s + i * 17); p *= 2; a *= 0.5; } return f; }
function fbm(x, y, oct, s) { let f = 0, a = 0.5; for (let i = 0; i < oct; i++) { f += a * vnoise(x, y, s + i * 17); x *= 2.03; y *= 2.03; a *= 0.5; } return f; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/* =============== texture baking =============== */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
function texFrom(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function bake(size, fn) {
  const cc = canvas(size), rc = canvas(size), hc = canvas(size);
  const ci = cc.getContext('2d').createImageData(size, size), ri = rc.getContext('2d').createImageData(size, size), hi = hc.getContext('2d').createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, y / size), k = (y * size + x) * 4;
    ci.data[k] = clamp(o.c[0]) * 255; ci.data[k + 1] = clamp(o.c[1]) * 255; ci.data[k + 2] = clamp(o.c[2]) * 255; ci.data[k + 3] = 255;
    ri.data[k] = ri.data[k + 1] = ri.data[k + 2] = clamp(o.r) * 255; ri.data[k + 3] = 255;
    hi.data[k] = hi.data[k + 1] = hi.data[k + 2] = clamp(o.h) * 255; hi.data[k + 3] = 255;
  }
  cc.getContext('2d').putImageData(ci, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0); hc.getContext('2d').putImageData(hi, 0, 0);
  return { color: texFrom(cc, true), rough: texFrom(rc), bump: texFrom(hc), canvas: cc };
}
function matFrom(T, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: T.color, roughnessMap: T.rough, bumpMap: T.bump, bumpScale: o.bump ?? 2, roughness: 1, metalness: o.metal ?? 0 });
  if (o.repeat) [T.color, T.rough, T.bump].forEach(t => t.repeat.set(o.repeat, o.repeat));
  return m;
}

// dry-stone masonry of the Sarawat: grey-brown blocks, dark joints (tileable)
function stoneFn(u, v) {
  const rows = 11, wv = v + (tfbm(u, v, 4, 3, 9) - 0.5) * 0.03;
  const ry = wv * rows + (tfbm(u, v, 2, 2, 19) - 0.5) * 0.6, row = Math.floor(ry), fy = ry - row, rowM = ((row % rows) + rows) % rows;
  const per = 2 + Math.floor(hash2(rowM, 1, 3) * 3), off = hash2(rowM, 2, 3);
  const wu = u + (tfbm(u, v, 8, 3, 5) - 0.5) * 0.03, bx = wu * per + off, bi = Math.floor(bx), fx = bx - bi, biM = ((bi % per) + per) % per;
  const id = hash2(biM, rowM, 7), id2 = hash2(biM, rowM, 8);
  const ex = Math.min(fx, 1 - fx) * 7 / per, ey = Math.min(fy, 1 - fy);
  const edge = Math.min(ex, ey);
  const gap = 1 - sm(0.01, 0.035 + id2 * 0.02, edge);
  const n = tfbm(u, v, 16, 5, 11), n2 = tfbm(u, v, 64, 3, 21), n3 = tfbm(u, v, 128, 2, 23);
  let c = mixc([0.27, 0.25, 0.23], [0.50, 0.46, 0.40], id);
  c = mixc(c, [0.46, 0.36, 0.27], sm(0.65, 0.95, id2) * 0.7);
  c = c.map(x => x * (0.7 + n * 0.5 + n2 * 0.18 + n3 * 0.08));
  c = mixc(c, [0.50, 0.50, 0.38], sm(0.7, 0.76, tfbm(u, v, 24, 4, 31)) * 0.45);
  const under = sm(0.0, 0.25, fy) ; // darker lower lip of each slab
  c = c.map(x => x * (0.8 + under * 0.2));
  c = mixc(c, [0.15, 0.13, 0.11], gap * 0.7);
  const tilt = (fx - 0.5) * (id2 - 0.5) * 0.4 + (fy - 0.5) * 0.15;
  return { c, r: 0.88 - n2 * 0.12, h: (1 - gap) * (0.5 + sm(0, 0.12, edge) * 0.2 + n * 0.25 + n3 * 0.1 + tilt) };
}
function rockFn(u, v) {
  const n = tfbm(u, v, 6, 6, 41), n2 = tfbm(u, v, 24, 4, 43);
  const ridge = 1 - Math.abs(tfbm(u, v, 10, 4, 47) * 2 - 1);
  const crack = sm(0.94, 0.99, ridge) * 0.6;
  let c = mixc([0.30, 0.28, 0.25], [0.52, 0.47, 0.40], n);
  c = c.map(x => x * (0.8 + n2 * 0.35));
  c = mixc(c, [0.40, 0.42, 0.26], sm(0.62, 0.7, tfbm(u, v, 12, 3, 49)) * 0.45); // dry shrub/lichen
  c = mixc(c, [0.08, 0.07, 0.06], crack * 0.8);
  return { c, r: 0.92, h: n * 0.6 + n2 * 0.3 - crack * 0.4 };
}
function woodFn(u, v) {
  const planks = 6, px = u * planks, pi = Math.floor(px), fx = px - pi;
  const grain = tfbm(u + pi * 0.37, v, 4, 2, 61) * 0.5 + tnoise((u + pi * 0.37) * 64, v * 4, 64, 63) * 0.5;
  const fine = tnoise(u * 256, v * 8, 256, 67);
  const seam = 1 - sm(0.0, 0.035, Math.min(fx, 1 - fx));
  const age = tfbm(u, v, 8, 4, 69);
  let c = mixc([0.24, 0.15, 0.09], [0.42, 0.29, 0.18], grain * 0.7 + fine * 0.3);
  c = c.map(x => x * (0.7 + age * 0.5));
  c = mixc(c, [0.05, 0.035, 0.025], seam);
  return { c, r: 0.75 + age * 0.2, h: 0.5 + fine * 0.25 + grain * 0.2 - seam * 0.5 };
}
function rustFn(scale) {
  return (u, v) => {
    const n = tfbm(u, v, scale, 6, 1), n2 = tfbm(u, v, scale * 3, 4, 51), fine = tfbm(u, v, scale * 6, 3, 71);
    const flake = sm(0.46, 0.62, n * 0.7 + fine * 0.3);
    const ironC = [0.075 + n2 * 0.05, 0.07 + n2 * 0.045, 0.068 + n2 * 0.04];
    const rr = mixc([0.15, 0.085, 0.05], [0.30, 0.15, 0.075], n2);
    return { c: mixc(ironC, rr, flake), r: mix(0.55, 0.95, flake), h: 0.35 + flake * 0.3 + n2 * 0.25 };
  };
}
function brassFn(u, v) {
  const n = tfbm(u, v, 6, 5, 7), tarn = sm(0.5, 0.75, n);
  return { c: [mix(0.80, 0.45, tarn), mix(0.58, 0.32, tarn), mix(0.26, 0.14, tarn)], r: mix(0.22, 0.55, tarn), h: 0.5 + n * 0.2 };
}
// cracked drought earth: tileable Voronoi plates
function earthFn(u, v) {
  const cells = 14; let f1 = 9, f2 = 9;
  const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, mx = ((cx % cells) + cells) % cells, my = ((cy % cells) + cells) % cells;
    const px = cx + 0.02 + 0.96 * hash2(mx, my, 81), py = cy + 0.02 + 0.96 * hash2(mx, my, 83);
    const d = Math.hypot(x - px, y - py); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  const e = f2 - f1, crack = 1 - sm(0.02, 0.07, e), n = tfbm(u, v, 32, 4, 87);
  let c = mixc([0.55, 0.45, 0.33], [0.70, 0.60, 0.46], n).map(k => k * (0.9 + sm(0.05, 0.4, e) * 0.15));
  c = mixc(c, [0.12, 0.09, 0.07], crack);
  return { c, r: 0.97, h: (1 - crack) * (0.5 + sm(0.04, 0.2, e) * 0.35) + n * 0.15 };
}
function leatherFn(u, v) {
  const n = tfbm(u, v, 48, 4, 91), b = tfbm(u, v, 6, 4, 93);
  return { c: [0.27 + b * 0.12, 0.15 + b * 0.06, 0.08 + b * 0.03].map(x => x * (0.85 + n * 0.3)), r: 0.6 + n * 0.25, h: n };
}
function paperFn(u, v) {
  const n = tfbm(u, v, 6, 5, 101), f = tnoise(u * 300, v * 40, 300, 103), stain = sm(0.62, 0.7, tfbm(u, v, 4, 4, 107));
  const edge = sm(0.0, 0.08, Math.min(u, 1 - u, v, 1 - v));
  let c = mixc([0.80, 0.72, 0.55], [0.90, 0.84, 0.69], n).map(x => x * (0.97 + f * 0.05));
  c = mixc(c, [0.62, 0.48, 0.30], stain * 0.35 + (1 - edge) * 0.35);
  return { c, r: 0.9, h: 0.5 + f * 0.2 };
}

/* =============== geometry helpers =============== */
// a box whose UVs repeat once every `tile` metres on every face
function boxUV(w, h, d, tile = 2, taper = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (taper !== 1) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * taper); p.setZ(i, p.getZ(i) * taper); } }
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  g.computeVertexNormals(); return g;
}
function mesh(g, m, o = {}) { const x = new THREE.Mesh(g, m); x.castShadow = o.cast ?? true; x.receiveShadow = o.recv ?? true; if (o.p) x.position.set(...o.p); if (o.r) x.rotation.set(...o.r); return x; }

function crescentPath(cx, cy, s, hole = true) {
  const c1 = [cx, cy + 0.13 * s], r1 = 0.2 * s, c2 = [cx + 0.085 * s, cy + 0.19 * s], r2 = 0.175 * s;
  const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r1 * r1 - a * a);
  const mx = c1[0] + a * dx / d, my = c1[1] + a * dy / d;
  const P = [[mx + h * dy / d, my - h * dx / d], [mx - h * dy / d, my + h * dx / d]];
  const angOn = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const arcPts = (c, r, a0, a1, via) => {
    const TAU = Math.PI * 2, nrm = x => ((x % TAU) + TAU) % TAU;
    const span = nrm(a1 - a0), ccw = nrm(via - a0) < span, sweep = ccw ? span : span - TAU, pts = [];
    for (let i = 0; i <= 40; i++) { const t = a0 + sweep * i / 40; pts.push(new THREE.Vector2(c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r)); }
    return pts;
  };
  const away = Math.atan2(c1[1] - c2[1], c1[0] - c2[0]);
  const pts = arcPts(c1, r1, angOn(c1, P[0]), angOn(c1, P[1]), away).concat(arcPts(c2, r2, angOn(c2, P[1]), angOn(c2, P[0]), away).slice(1, -1));
  return hole ? new THREE.Path(pts) : new THREE.Shape(pts);
}
function starPath(cx, cy, s, hole = true) {
  const p = hole ? new THREE.Path() : new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.05 : 0.12) * s, a = Math.PI / 2 + i * Math.PI / 5, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? p.lineTo(x, y) : p.moveTo(x, y); }
  p.closePath(); return p;
}

/* =============== shared materials (filled at init) =============== */
const M = {};
const TEXT_FONT = 'Amiri';

/* =============== characters (seen from behind / silhouettes) =============== */
function shemaghTex(red) {
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = '#efeae2'; g.fillRect(0, 0, 256, 256);
  if (red) {
    g.fillStyle = '#a3161c';
    for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { g.fillRect(x + 4, y + 4, 8, 8); g.fillRect(x, y + 7, 16, 2); g.fillRect(x + 7, y, 2, 16); }
  } else { g.fillStyle = 'rgba(0,0,0,0.04)'; for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1); }
  const t = texFrom(c, true); t.repeat.set(3, 3); return t;
}
function makePerson(o) {
  const s = (o.h || 1.75) / 1.75, root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(s);
  const cloth = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.92, sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xffffff) });
  const prof = [[0.0, 0], [0.19, 0.02], [0.215, 0.5], [0.2, 0.95], [0.21, 1.3], [0.235, 1.42], [0.16, 1.49], [0.06, 1.52], [0, 1.52]].map(p => new THREE.Vector2(p[0], p[1]));
  body.add(mesh(new THREE.LatheGeometry(prof, 32), cloth(o.thobe || 0xe9e5dc)));
  if (o.jacket) { const jp = [[0.0, 0.88], [0.24, 0.9], [0.225, 1.3], [0.25, 1.43], [0.17, 1.5], [0.0, 1.5]].map(p => new THREE.Vector2(p[0], p[1])); body.add(mesh(new THREE.LatheGeometry(jp, 32), cloth(o.jacket))); }
  if (o.bisht) { const bp = [[0.34, 0.02], [0.3, 0.6], [0.27, 1.2], [0.27, 1.42], [0.17, 1.5]].map(p => new THREE.Vector2(p[0], p[1]));
    const bm = new THREE.MeshPhysicalMaterial({ color: o.bisht, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0x8a6a3a), side: THREE.DoubleSide });
    body.add(mesh(new THREE.LatheGeometry(bp, 40, Math.PI * 0.62, Math.PI * 1.76), bm));
    const trim = new THREE.MeshStandardMaterial({ color: 0xc9a050, metalness: 0.9, roughness: 0.35 });
    for (const a of [Math.PI * 0.62, Math.PI * 2.38]) { const tr = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 8), trim, { p: [Math.sin(a) * 0.3, 0.75, Math.cos(a) * 0.3] }); tr.rotation.z = Math.sin(a) * 0.06; body.add(tr); }
  }
  const skin = new THREE.MeshStandardMaterial({ color: 0x8d5f43, roughness: 0.6 });
  body.add(mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 16), skin, { p: [0, 1.55, 0] }));
  body.add(mesh(new THREE.SphereGeometry(0.105, 24, 16), skin, { p: [0, 1.66, 0.01] }));
  if (o.shemagh) {
    const sm_ = new THREE.MeshStandardMaterial({ map: shemaghTex(o.shemagh === 'red'), roughness: 0.95, side: THREE.DoubleSide });
    body.add(mesh(new THREE.SphereGeometry(0.118, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), sm_, { p: [0, 1.67, 0] }));
    const dp = [[0.12, 1.71], [0.15, 1.6], [0.2, 1.48], [0.26, 1.36], [0.28, 1.28]].map(p => new THREE.Vector2(p[0], p[1]));
    body.add(mesh(new THREE.LatheGeometry(dp, 32, Math.PI * 0.55, Math.PI * 0.9), sm_));
    body.add(mesh(new THREE.TorusGeometry(0.108, 0.013, 8, 32), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.5 }), { p: [0, 1.73, 0], r: [Math.PI / 2, 0, 0] }));
  }
  if (o.cap) body.add(mesh(new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.9 }), { p: [0, 1.68, 0] }));
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * 0.24, 1.42, 0); body.add(pivot);
    pivot.add(mesh(new THREE.CapsuleGeometry(0.05, 0.5, 6, 12), cloth(o.jacket || o.thobe || 0xe9e5dc), { p: [0, -0.3, 0] }));
    pivot.add(mesh(new THREE.SphereGeometry(0.045, 12, 8), skin, { p: [0, -0.6, 0] }));
    arms.push(pivot);
  }
  if (o.skin) { /* waterskin carried on the back */
    const sk = mesh(new THREE.SphereGeometry(0.18, 20, 12), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.7 }), { p: [0, 1.15, -0.2] });
    sk.scale.set(1, 0.6, 0.35); body.add(sk);
  }
  root.userData.update = (t, walk = 0, phase = 0) => {
    const ph = t * 5.2 * walk + phase;
    body.position.y = Math.abs(Math.sin(ph)) * 0.025 * walk;
    body.rotation.z = Math.sin(ph) * 0.02 * walk;
    arms[0].rotation.x = Math.sin(ph) * 0.35 * walk; arms[1].rotation.x = -Math.sin(ph) * 0.35 * walk;
  };
  return root;
}

/* =============== props =============== */
function fogTexture() {
  const c = canvas(256), g = c.getContext('2d'), im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const dx = x / 128 - 1, dy = y / 128 - 1, r = Math.sqrt(dx * dx + dy * dy);
    const n = fbm(x / 40, y / 40, 4, 5), a = clamp((1 - r) * 1.4) * sm(0.35, 0.75, n);
    const k = (y * 256 + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255;
  }
  g.putImageData(im, 0, 0); return texFrom(c);
}
function softDot() {
  const c = canvas(64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return texFrom(c);
}
function fogCards(scene, n, box, size, color, opacity, seed) {
  const grp = new THREE.Group(); grp.userData.fx = true; scene.add(grp);
  const cards = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: M.fog, color, transparent: true, opacity, depthWrite: false, fog: false }));
    const s = size * (0.7 + hash2(i, 1, seed) * 0.6); m.scale.set(s, s * 0.55, 1);
    m.userData.base = [box[0] + hash2(i, 2, seed) * (box[3] - box[0]), box[1] + hash2(i, 3, seed) * (box[4] - box[1]), box[2] + hash2(i, 4, seed) * (box[5] - box[2])];
    m.userData.sp = 0.5 + hash2(i, 5, seed); grp.add(m); cards.push(m);
  }
  grp.userData.update = (t, cam, wind = [1, 0]) => {
    for (const m of cards) {
      const b = m.userData.base, span = box[3] - box[0];
      let x = b[0] + t * wind[0] * m.userData.sp; x = box[0] + (((x - box[0]) % span) + span) % span;
      m.position.set(x, b[1] + Math.sin(t * 0.3 + b[2]) * 0.3, b[2] + t * wind[1] * m.userData.sp);
      m.quaternion.copy(cam.quaternion);
      const edge = Math.min(x - box[0], box[3] - x) / (span * 0.15); m.material.opacity = opacity * clamp(edge);
    }
  };
  return grp;
}
function dustMotes(scene, n, box, size, color, seed) {
  const pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: M.dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color, fog: false }));
  pts.userData.fx = true; scene.add(pts);
  pts.userData.update = (t, drift = [0.04, 0.02, 0]) => {
    for (let i = 0; i < n; i++) {
      const r = [hash2(i, 1, seed), hash2(i, 2, seed), hash2(i, 3, seed), hash2(i, 4, seed)];
      const h = box[4] - box[1];
      pos[i * 3] = box[0] + r[0] * (box[3] - box[0]) + Math.sin(t * 0.5 + r[3] * 9) * 0.08 + t * drift[0];
      pos[i * 3 + 1] = box[1] + (((r[1] * h + t * (drift[1] + r[3] * 0.02)) % h) + h) % h;
      pos[i * 3 + 2] = box[2] + r[2] * (box[5] - box[2]) + Math.cos(t * 0.4 + r[0] * 7) * 0.06;
    }
    g.attributes.position.needsUpdate = true;
  };
  return pts;
}
// visible light shaft: a tapered beam with soft edges, additive
function lightBeam(scene, from, to, r0, r1, color, opacity) {
  const len = from.distanceTo(to), g = new THREE.CylinderGeometry(r0, r1, len, 32, 1, true);
  const m = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: opacity } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(abs(dot(vN,vV)),2.0); float l=smoothstep(0.0,0.15,vUv.y)*smoothstep(1.0,0.6,vUv.y); gl_FragColor=vec4(color*opacity*f*l,1.); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const b = new THREE.Mesh(g, m); b.userData.fx = true;
  b.position.copy(from.clone().add(to).multiplyScalar(0.5));
  b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize());
  scene.add(b); return b;
}
function skyDome(scene, top, horizon, bottom, sunDir, sunColor, sunSize = 0.9994) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(horizon) }, bot: { value: new THREE.Color(bottom) }, sun: { value: sunDir.clone().normalize() }, sunC: { value: new THREE.Color(sunColor) }, sunS: { value: sunSize } },
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top,hor,bot,sun,sunC; uniform float sunS; varying vec3 vD;
      void main(){ float y=vD.y; vec3 c = y>0. ? mix(hor, top, pow(y,0.55)) : mix(hor, bot, pow(-y,0.4));
        float s=dot(vD,sun); c += sunC*(pow(max(s,0.),180.)*0.6 + pow(max(s,0.),12.)*0.25) + sunC*smoothstep(sunS,sunS+0.0004,s)*4.0;
        gl_FragColor=vec4(c,1.); }`,
  });
  const d = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), m); d.renderOrder = -1; scene.add(d); return d;
}
function makeKey() {
  const key = new THREE.Group();
  const bow = new THREE.Shape(); bow.absarc(0, 0, 0.56, 0, Math.PI * 2, false);
  bow.holes.push(crescentPath(0, 0, 1), starPath(0, -0.2, 1));
  const bowM = mesh(new THREE.ExtrudeGeometry(bow, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 40 }), M.brass); key.add(bowM);
  key.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.25, 24), M.brass, { p: [1.675, 0, 0.045], r: [0, 0, -Math.PI / 2] }));
  for (const x of [0.66, 0.8, 2.2]) key.add(mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 24), M.brass, { p: [x, 0, 0.045], r: [0, Math.PI / 2, 0] }));
  const bit = new THREE.Shape(); bit.moveTo(2.35, -0.05); bit.lineTo(2.35, -0.5); bit.lineTo(2.47, -0.5); bit.lineTo(2.47, -0.34); bit.lineTo(2.56, -0.34); bit.lineTo(2.56, -0.5); bit.lineTo(2.72, -0.5); bit.lineTo(2.72, -0.22); bit.lineTo(2.8, -0.22); bit.lineTo(2.8, -0.05);
  key.add(mesh(new THREE.ExtrudeGeometry(bit, { depth: 0.06, bevelEnabled: false }), M.brass));
  return key;
}

/* =============== world builders =============== */
function mountainH(x, z) {
  const r = Math.hypot(x, z);
  let h = 62 * Math.exp(-((r / 52) ** 2));
  h += 48 * Math.exp(-(((x - 190) ** 2 + (z + 140) ** 2) / 95 ** 2)) + 60 * Math.exp(-(((x + 230) ** 2 + (z + 210) ** 2) / 120 ** 2));
  h += 34 * Math.exp(-(((x - 40) ** 2 + (z + 330) ** 2) / 130 ** 2)) + 26 * Math.exp(-(((x + 320) ** 2 + (z - 60) ** 2) / 110 ** 2));
  h += (fbm(x / 30 + 50, z / 30 + 50, 5, 4) - 0.5) * 16 * clamp(r / 25);
  h = mix(h, 62, 1 - sm(6, 12, r));
  return h - 4;
}
function makeFort() {
  const f = new THREE.Group(), st = M.stone, dark = M.void;
  f.add(mesh(boxUV(17, 8, 15, 2.4), st, { p: [0, -3, 0] }));
  f.add(mesh(boxUV(14, 7, 12, 2.4), st, { p: [0, 3.5, 0] }));
  const tw = mesh(boxUV(6.5, 20, 6.5, 2.4, 0.86), st, { p: [3.2, 10, -2.5] }); f.add(tw);
  const tw2 = mesh(boxUV(4.6, 12, 4.6, 2.4, 0.9), st, { p: [-4.6, 6, 3.2] }); f.add(tw2);
  // protruding slate ledges (typical of Sarawat towers)
  for (const [y, s] of [[7.2, 1.03], [13, 0.97], [18.6, 0.92]]) f.add(mesh(new THREE.BoxGeometry(6.5 * s + 0.35, 0.18, 6.5 * s + 0.35), M.slate, { p: [3.2, y, -2.5] }));
  // white stepped crenellations
  const cren = (cx, cy, cz, w, d) => {
    for (let i = -w / 2 + 0.4; i <= w / 2 - 0.3; i += 0.9) for (const [x, z] of [[i, -d / 2], [i, d / 2]]) f.add(mesh(new THREE.BoxGeometry(0.5, 0.8, 0.35), M.plaster, { p: [cx + x, cy + 0.4, cz + z] }));
    for (let i = -d / 2 + 0.4; i <= d / 2 - 0.3; i += 0.9) for (const x of [-w / 2, w / 2]) f.add(mesh(new THREE.BoxGeometry(0.35, 0.8, 0.5), M.plaster, { p: [cx + x, cy + 0.4, cz + i] }));
  };
  cren(3.2, 20, -2.5, 5.6, 5.6); cren(-4.6, 12, 3.2, 4.1, 4.1); cren(0, 7, 0, 14, 12);
  // windows (dark, with wooden lintels)
  const win = (x, y, z, ry, w = 0.55, h = 0.95) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    g.add(mesh(new THREE.BoxGeometry(w, h, 0.1), dark, { cast: false })); g.add(mesh(new THREE.BoxGeometry(w + 0.25, 0.12, 0.16), M.wood, { p: [0, h / 2 + 0.06, 0] })); f.add(g);
  };
  for (const y of [8.5, 12.5, 16.5]) { const tp = 1 - (y / 20) * 0.14; win(3.2, y, -2.5 + 3.25 * tp + 0.02, 0); win(3.2 + 3.25 * tp + 0.02, y, -2.5, Math.PI / 2); win(3.2 - 3.25 * tp - 0.02, y, -2.5 - 1.2, -Math.PI / 2); }
  for (const y of [5, 9]) { win(-4.6, y, 3.2 + 2.3 * (1 - y / 120) + 0.02, 0, 0.45, 0.8); win(-4.6 - 2.3 + 0.02, y, 3.2, -Math.PI / 2, 0.45, 0.8); }
  win(-2.5, 4.5, 6.02, 0, 0.5, 0.8); win(1.5, 4.5, 6.02, 0, 0.5, 0.8); win(7.02, 4.5, 2.5, Math.PI / 2, 0.5, 0.8);
  return f;
}
function makeDoorLeaf(w, h, side) {
  const g = new THREE.Group(), body = mesh(boxUV(w, h, 0.18, 1.8), M.woodDoor, { p: [side * w / 2, h / 2, 0] }); g.add(body);
  for (const y of [0.5, h / 2, h - 0.5]) g.add(mesh(new THREE.BoxGeometry(w * 0.96, 0.09, 0.025), M.iron, { p: [side * w / 2, y, 0.1] }));
  const stud = new THREE.SphereGeometry(0.035, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { const s = mesh(stud, M.iron, { p: [side * (0.18 + i * (w - 0.36) / 4), 0.35 + j * (h - 0.7) / 8, 0.09], r: [Math.PI / 2, 0, 0] }); g.add(s); }
  return g;
}

/* =============== renderer =============== */
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = canvas(W, H);
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const SHOTS = [];
let composer, renderPass, bokeh, grade, bloom;

function addSun(scene, color, intensity, pos, target, half, size = 2048) {
  const l = new THREE.DirectionalLight(color, intensity); l.position.copy(pos); l.target.position.copy(target);
  l.castShadow = true; l.shadow.mapSize.set(size, size); const c = l.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = pos.distanceTo(target) * 2.2;
  l.shadow.bias = -0.0005; l.shadow.normalBias = 0.02; scene.add(l, l.target); return l;
}
function newScene(env, fogColor, fogDensity, bg) {
  const s = new THREE.Scene(); s.environment = M.env; s.environmentIntensity = env;
  if (fogColor !== null) s.fog = new THREE.FogExp2(fogColor, fogDensity);
  s.background = new THREE.Color(bg ?? 0x000000); return s;
}
function updFx(scene, ...args) { scene.traverse(o => { if (o.userData.update && o.userData.fx) o.userData.update(...args); }); }

/* =============== build all shots =============== */
function build() {
  const cam = (fov = 35, near = 0.1, far = 2000) => new THREE.PerspectiveCamera(fov, W / H, near, far);

  /* ---------- MOUNTAIN world: shots 1 & 2 ---------- */
  const mtn = newScene(0.3, 0xb6bec4, 0.0042, 0x9aa8b4);
  skyDome(mtn, 0x5d7fa6, 0xe8d3b0, 0x9aa8b4, new THREE.Vector3(-0.75, 0.16, -0.45), 0xffd9a0);
  const tg = new THREE.PlaneGeometry(900, 900, 300, 300); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setY(i, mountainH(tp.getX(i), tp.getZ(i)));
  tg.computeVertexNormals();
  const terrainUV = tg.attributes.uv; for (let i = 0; i < terrainUV.count; i++) terrainUV.setXY(i, terrainUV.getX(i) * 110, terrainUV.getY(i) * 110);
  mtn.add(mesh(tg, M.rock, { cast: false }));
  const fort = makeFort(); fort.position.set(0, mountainH(0, 0) + 0.5, 0); fort.rotation.y = 0.35; mtn.add(fort);
  // path of flat stones spiralling to the gate
  const pathPts = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = 0.55 - k * 0.75, r = 64 - k * 50; pathPts.push([Math.sin(a) * r, Math.cos(a) * r]); }
  for (let i = 0; i < pathPts.length - 1; i++) for (let j = 0; j < 3; j++) {
    const [x, z] = pathPts[i], [x2, z2] = pathPts[i + 1], k = j / 3, px = mix(x, x2, k) + (hash2(i, j, 5) - 0.5) * 0.8, pz = mix(z, z2, k) + (hash2(i, j, 6) - 0.5) * 0.8;
    const s = mesh(new THREE.BoxGeometry(0.9 + hash2(i, j, 7) * 0.6, 0.16, 0.7 + hash2(i, j, 8) * 0.4), M.slate, { p: [px, Math.min(mountainH(px - 0.5, pz - 0.5), mountainH(px + 0.5, pz - 0.5), mountainH(px - 0.5, pz + 0.5), mountainH(px + 0.5, pz + 0.5)) + 0.03, pz], r: [0, hash2(i, j, 9) * 3, 0] }); s.scale.y = 0.6; mtn.add(s);
  }
  // scattered boulders and juniper shrubs
  const shrubM = new THREE.MeshStandardMaterial({ color: 0x2c3322, roughness: 1, flatShading: true });
  for (let i = 0; i < 260; i++) {
    const a = hash2(i, 1, 21) * Math.PI * 2, r = 14 + hash2(i, 2, 21) * 110, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (hash2(i, 3, 21) < 0.5) { const b = mesh(new THREE.DodecahedronGeometry(0.4 + hash2(i, 4, 21) * 1.4, 1), M.rock, { p: [x, mountainH(x, z), z], r: [hash2(i, 5, 21) * 3, hash2(i, 6, 21) * 3, 0] }); b.scale.y = 0.6; mtn.add(b); }
    else { const g = new THREE.IcosahedronGeometry(0.35 + hash2(i, 4, 21) * 0.6, 1), pa = g.attributes.position; for (let v = 0; v < pa.count; v++) { const f = 0.7 + hash2(v, i, 77) * 0.55; pa.setXYZ(v, pa.getX(v) * f, pa.getY(v) * f, pa.getZ(v) * f); } g.computeVertexNormals(); const b = mesh(g, shrubM, { p: [x, mountainH(x, z) + 0.2, z] }); b.scale.set(1, 0.7 + hash2(i, 7, 21) * 0.5, 1.1); mtn.add(b); }
  }
  const msun = addSun(mtn, 0xffd2a0, 3.4, new THREE.Vector3(-140, 60, -90), new THREE.Vector3(0, 55, 0), 40, 4096);
  mtn.add(new THREE.HemisphereLight(0x9db4d4, 0x4a3e32, 0.9));
  const mfogFort = fogCards(mtn, 10, [-26, 58, -16, 26, 74, -4], 16, 0xffffff, 0.3, 3);
  const mfogFar = fogCards(mtn, 18, [-120, 18, -160, 120, 40, -40], 70, 0xe4e8ec, 0.6, 4);
  const mfogNear = fogCards(mtn, 10, [-30, 10, 20, 30, 40, 70], 20, 0xffffff, 0.35, 6);
  const salem = makePerson({ jacket: 0x4a3324, shemagh: 'red' }), fahd = makePerson({ h: 1.36, thobe: 0xb7a07c, cap: true });
  mtn.add(salem, fahd);
  const cam1 = cam(36), cam2 = cam(40);

  SHOTS.push({ a: 0, b: 7, scene: mtn, cam: cam1, fin: 1.2, exp: 0.95, grade: { warm: 0.5 }, bloom: 0.25,
    pose(t, lt) {
      const k = ease(lt / 7);
      cam1.position.set(mix(30, 22, k), mix(44, 48, k), mix(72, 52, k)); cam1.lookAt(0, mix(66, 68, k), 0);
      salem.visible = fahd.visible = false; mfogNear.visible = true;
      mfogFort.userData.update(t, cam1, [1.6, 0]); mfogFar.userData.update(t, cam1, [3, 0]); mfogNear.userData.update(t, cam1, [2, 0]);
      return { focus: cam1.position.distanceTo(new THREE.Vector3(0, 66, 0)), aperture: 0.0006 };
    } });
  SHOTS.push({ a: 7, b: 16, scene: mtn, cam: cam2, exp: 1.0, grade: { warm: 0.4 }, bloom: 0.2,
    pose(t, lt) {
      salem.visible = fahd.visible = true;
      const along = k => { const idx = k * 60, i = Math.floor(idx), f = idx - i; const a = pathPts[Math.min(60, i)], b = pathPts[Math.min(60, i + 1)]; return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; };
      const ks = 0.2 + lt * 0.011, kf = ks + 0.012;
      const [sx, sz] = along(ks), [fx, fz] = along(kf), [nx, nz] = along(ks + 0.02);
      salem.position.set(sx + 0.5, mountainH(sx, sz) + 0.05, sz); salem.lookAt(nx, salem.position.y, nz);
      fahd.position.set(fx - 0.4, mountainH(fx, fz) + 0.05, fz); fahd.lookAt(nx, fahd.position.y, nz);
      salem.userData.update(t, 1); fahd.userData.update(t, 1.2, 1.3);
      const bx = sx - nx, bz = sz - nz, bl = Math.hypot(bx, bz) || 1, d = 9.5 - lt * 0.2;
      const cx = sx + bx / bl * d - bz / bl * 1.6, cz = sz + bz / bl * d + bx / bl * 1.6;
      cam2.position.set(cx, Math.max(mountainH(cx, cz), salem.position.y) + 2.6, cz);
      cam2.lookAt(nx, salem.position.y + 1.6 + lt * 0.12, nz);
      mfogFort.userData.update(t, cam2, [1.6, 0]); mfogFar.userData.update(t, cam2, [3, 0]); mfogNear.visible = false;
      return { focus: cam2.position.distanceTo(salem.position), aperture: 0.0012 };
    } });

  /* ---------- GATE exterior: shot 3 ---------- */
  const gate = newScene(0.25, 0xc4b8a6, 0.012, 0xc9b9a2);
  skyDome(gate, 0x6f8db0, 0xf0d4a8, 0xb9a890, new THREE.Vector3(0.9, 0.25, 0.4), 0xffd59a);
  const gw = new THREE.Group(); gate.add(gw);
  gw.add(mesh(boxUV(4.2, 9, 1.4, 2.2), M.stone, { p: [-3.7, 4.5, -0.6] }), mesh(boxUV(4.2, 9, 1.4, 2.2), M.stone, { p: [3.7, 4.5, -0.6] }), mesh(boxUV(3.2, 4.0, 1.4, 2.2), M.stone, { p: [0, 7.0, -0.6] }));
  const lintel = mesh(boxUV(3.8, 0.75, 0.5, 1.8), M.woodDoor, { p: [0, 4.6, 0.02] }); gw.add(lintel);
  // the carved emblem on the lintel: crescent over star, in relief
  const emb = new THREE.Group(); emb.position.set(0, 4.6, 0.28); gw.add(emb);
  const ex = { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 30 };
  emb.add(mesh(new THREE.ExtrudeGeometry(crescentPath(0, -0.06, 1.25, false), ex), M.woodCarve), mesh(new THREE.ExtrudeGeometry(starPath(0, -0.21, 1.15, false), ex), M.woodCarve));
  const ring = mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 48), M.woodCarve, { p: [0, -0.05, 0.02] }); emb.add(ring);
  const doorL = makeDoorLeaf(1.6, 4.2, 1), doorR = makeDoorLeaf(1.6, 4.2, -1); doorL.position.set(-1.6, 0, -0.1); doorR.position.set(1.6, 0, -0.1); gw.add(doorL, doorR);
  gw.add(mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), M.iron, { p: [-0.12, 2.1, 0.06] }), mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 24), M.iron, { p: [0.15, 2.0, 0.08] }));
  const gground = new THREE.PlaneGeometry(40, 40); gground.rotateX(-Math.PI / 2); const gu = gground.attributes.uv; for (let i = 0; i < gu.count; i++) gu.setXY(i, gu.getX(i) * 10, gu.getY(i) * 10);
  gate.add(mesh(gground, M.rock, { cast: false }));
  addSun(gate, 0xffcf96, 4.2, new THREE.Vector3(14, 6, 9), new THREE.Vector3(0, 3, 0), 9);
  gate.add(new THREE.HemisphereLight(0x9ab0d0, 0x5a4a3a, 0.55));
  const gdust = dustMotes(gate, 140, [-3, 0, 0, 3, 6, 4], 0.03, 0xffe2b0, 31);
  const cam3 = cam(38);
  SHOTS.push({ a: 16, b: 22, scene: gate, cam: cam3, exp: 1.0, grade: { warm: 0.5 }, bloom: 0.2,
    pose(t, lt) {
      const k = ease(lt / 6);
      cam3.position.set(mix(1.2, 0.25, k), mix(1.7, 3.9, k), mix(9.5, 2.6, k)); cam3.lookAt(0, mix(3.0, 4.55, k), 0);
      gdust.userData.update(t, [0.05, 0.03, 0]);
      return { focus: cam3.position.distanceTo(new THREE.Vector3(0, 4.55, 0.3)), aperture: 0.002 };
    } });

  /* ---------- HALL interior: shots 4 & 5 ---------- */
  const hall = newScene(0.08, 0x0b0906, 0.03, 0x000000);
  const hw = new THREE.Group(); hall.add(hw);
  const floorG = new THREE.PlaneGeometry(8, 12); floorG.rotateX(-Math.PI / 2); const fu = floorG.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * 3.5, fu.getY(i) * 5);
  hw.add(mesh(floorG, M.stone, { cast: false }));
  hw.add(mesh(boxUV(0.6, 4.6, 12, 2.2), M.stone, { p: [4.3, 2.3, 0] }), mesh(boxUV(8.6, 4.6, 0.6, 2.2), M.stone, { p: [0, 2.3, -6.3] }));
  hw.add(mesh(boxUV(2.7, 4.6, 0.6, 2.2), M.stone, { p: [-2.95, 2.3, 6.3] }), mesh(boxUV(2.7, 4.6, 0.6, 2.2), M.stone, { p: [2.95, 2.3, 6.3] }), mesh(boxUV(3.2, 0.4, 0.6, 2.2), M.stone, { p: [0, 4.4, 6.3] }));
  // left wall with a niche at z=-2, y=1.2
  const NZ = -2, NY = 1.25, NW = 0.7, NH = 0.5;
  hw.add(mesh(boxUV(0.6, 4.6, 6 + NZ - NW / 2 + 0, 2.2), M.stone, { p: [-4.3, 2.3, (NZ - NW / 2 - 6) / 2] }));
  hw.add(mesh(boxUV(0.6, 4.6, 6 - NZ - NW / 2, 2.2), M.stone, { p: [-4.3, 2.3, (NZ + NW / 2 + 6) / 2] }));
  hw.add(mesh(boxUV(0.6, NY - NH / 2, NW, 2.2), M.stone, { p: [-4.3, (NY - NH / 2) / 2, NZ] }), mesh(boxUV(0.6, 4.6 - NY - NH / 2, NW, 2.2), M.stone, { p: [-4.3, (4.6 + NY + NH / 2) / 2, NZ] }));
  hw.add(mesh(boxUV(0.6, NH + 0.2, NW + 0.2, 1), M.stoneDark, { p: [-4.95, NY, NZ] }));
  const chestSmall = mesh(boxUV(0.34, 0.22, 0.4, 0.5), M.wood, { p: [-4.4, NY - NH / 2 + 0.11, NZ] }); hw.add(chestSmall);
  const plug = mesh(boxUV(0.55, NH - 0.02, NW - 0.02, 0.9), M.stone, { p: [-4.28, NY, NZ] }); hw.add(plug);
  // roof: beams with gaps
  for (let i = 0; i < 20; i++) { if (i === 6 || i === 12) continue; hw.add(mesh(boxUV(8.6, 0.25, 0.5, 1.5), M.wood, { p: [0, 4.75, -5.7 + i * 0.6] })); }
  for (const [z0, z1] of [[-6.3, -2.35], [-1.85, 1.25], [1.75, 6.3]]) hw.add(mesh(boxUV(9, 0.3, z1 - z0, 3), M.wood, { p: [0, 5.05, (z0 + z1) / 2], cast: true }));
  // doors (open inward toward camera)
  const hdL = makeDoorLeaf(1.6, 4.2, 1), hdR = makeDoorLeaf(1.6, 4.2, -1); hdL.position.set(-1.6, 0, 5.9); hdR.position.set(1.6, 0, 5.9); hdL.rotation.y = Math.PI; hdR.rotation.y = Math.PI; hw.add(hdL, hdR);
  // bright outside behind the door
  const outside = mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshBasicMaterial({ color: 0xffe6c0, fog: false }), { p: [0, 3, 9], r: [0, Math.PI, 0], cast: false, recv: false }); hw.add(outside);
  const doorSun = addSun(hall, 0xffd8a8, 0, new THREE.Vector3(1.5, 7, 22), new THREE.Vector3(0, 0, 0), 8);
  const roofSun = addSun(hall, 0xffd3a0, 0, new THREE.Vector3(5, 20, -1.6), new THREE.Vector3(-1, 0, -2.1), 8);
  hall.add(new THREE.HemisphereLight(0x4a5a74, 0x1a120a, 0.12));
  const nicheFill = new THREE.PointLight(0xffc488, 0, 5, 1.5); nicheFill.position.set(-2.6, 2.2, -1.2); hall.add(nicheFill);
  const beamDoor = lightBeam(hall, new THREE.Vector3(0, 2.2, 6.3), new THREE.Vector3(0.4, 0.3, 1.0), 1.7, 2.1, 0xffd9a8, 0);
  const shafts = [];
  for (const z of [-2.1, 1.5]) for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) shafts.push(lightBeam(hall, new THREE.Vector3(x, 4.9, z), new THREE.Vector3(x - 1.47, 0.0, z - 0.12), 0.3, 0.45, 0xffd9a8, 0));
  const shaftA = { material: { uniforms: { opacity: { set value(v) { shafts.slice(0, 5).forEach(b => b.material.uniforms.opacity.value = v); } } } } };
  const shaftB = { material: { uniforms: { opacity: { set value(v) { shafts.slice(5).forEach(b => b.material.uniforms.opacity.value = v); } } } } };
  const hdust = dustMotes(hall, 400, [-4, 0, -5, 4, 4.5, 6], 0.025, 0xffe0b0, 41);
  const sil1 = makePerson({ jacket: 0x4a3324, shemagh: 'red' }), sil2 = makePerson({ h: 1.36, thobe: 0xb7a07c, cap: true });
  sil1.position.set(-0.45, 0, 6.5); sil2.position.set(0.55, 0, 6.6); sil1.rotation.y = sil2.rotation.y = Math.PI; hall.add(sil1, sil2);
  const cam4 = cam(40), cam5 = cam(38);
  SHOTS.push({ a: 22, b: 26, scene: hall, cam: cam4, exp: 1.1, grade: { warm: 0.4 }, bloom: 0.35,
    pose(t, lt) {
      const o = ease((lt - 0.4) / 2.3);
      hdL.rotation.y = Math.PI - o * 1.6; hdR.rotation.y = Math.PI + o * 1.6;
      doorSun.intensity = 5 * o; roofSun.intensity = 0; nicheFill.intensity = 0; beamDoor.material.uniforms.opacity.value = 0.35 * o; shaftA.material.uniforms.opacity.value = shaftB.material.uniforms.opacity.value = 0;
      outside.visible = true; sil1.visible = sil2.visible = true; sil1.userData.update(t, 0); sil2.userData.update(t, 0);
      cam4.position.set(0.3, 1.3, -3.5 + lt * 0.15); cam4.lookAt(0, 2.0, 6);
      hdust.userData.update(t);
      return { focus: 9.5, aperture: 0.0015 };
    } });
  SHOTS.push({ a: 26, b: 33, scene: hall, cam: cam5, exp: 1.25, grade: { warm: 0.45 }, bloom: 0.3,
    pose(t, lt) {
      hdL.rotation.y = Math.PI - 1.6; hdR.rotation.y = Math.PI + 1.6;
      doorSun.intensity = 2.5; roofSun.intensity = 9; beamDoor.material.uniforms.opacity.value = 0.15; nicheFill.intensity = 3.5;
      shaftA.material.uniforms.opacity.value = 0.5; shaftB.material.uniforms.opacity.value = 0.35;
      sil1.visible = sil2.visible = false;
      // the stone slides out, tips and falls
      const s = ease((lt - 2.2) / 1.2), f = clamp((lt - 3.4) / 0.45);
      plug.position.set(-4.28 + s * 0.42 + f * 0.25, NY - f * f * (NY - 0.25), NZ); plug.rotation.z = -f * 1.3;
      const k = ease(lt / 7);
      cam5.position.set(mix(2.6, -1.3, k), mix(2.3, 1.5, k), mix(3.6, 0.1, k)); cam5.lookAt(mix(-2.5, -4.3, k), mix(2.0, NY, k), mix(-1.0, NZ, k));
      hdust.userData.update(t);
      return { focus: cam5.position.distanceTo(new THREE.Vector3(-4.2, NY, NZ)), aperture: 0.002 };
    } });

  /* ---------- CHEST close-up: shot 6 ---------- */
  const chs = newScene(0.12, 0x070503, 0.08, 0x000000);
  const nb = mesh(boxUV(2.2, 0.1, 2, 1), M.stone, { p: [0, -0.05, 0] }); chs.add(nb);
  chs.add(mesh(boxUV(2.2, 1.6, 0.2, 1), M.stone, { p: [0, 0.8, -0.75] }));
  const chest = new THREE.Group(); chs.add(chest);
  chest.add(mesh(new RoundedBoxGeometry(0.56, 0.3, 0.38, 3, 0.012), M.wood, { p: [0, 0.15, 0] }));
  for (const x of [-0.28, 0.28]) for (const z of [-0.19, 0.19]) chest.add(mesh(new THREE.BoxGeometry(0.07, 0.31, 0.07), M.brass, { p: [x * 0.98, 0.155, z * 0.98] }));
  const lid = new THREE.Group(); lid.position.set(0, 0.3, -0.19); chest.add(lid);
  lid.add(mesh(new RoundedBoxGeometry(0.57, 0.09, 0.39, 3, 0.015), M.wood, { p: [0, 0.045, 0.19] }));
  lid.add(mesh(new THREE.BoxGeometry(0.58, 0.02, 0.06), M.brass, { p: [0, 0.07, 0.19] }));
  chest.add(mesh(new THREE.BoxGeometry(0.16, 0.16, 0.012), M.brass, { p: [0, 0.18, 0.196] }));
  chest.add(mesh(new THREE.CircleGeometry(0.022, 20), M.void, { p: [0, 0.19, 0.203] }));
  const book = mesh(boxUV(0.36, 0.06, 0.26, 0.4), M.leather, { p: [0, 0.2, 0] }); chest.add(book);
  const ckey = makeKey(); ckey.scale.setScalar(0.075);
  const keyRig = new THREE.Group(); keyRig.position.set(0, 0.19, 0.2); keyRig.add(ckey); chest.add(keyRig);
  ckey.rotation.set(0, Math.PI / 2, 0); ckey.position.set(0, 0, 0.2);
  const cspot = new THREE.SpotLight(0xffd29a, 60, 8, 0.35, 0.6, 1.5); cspot.position.set(1.2, 2.6, 1.6); cspot.target.position.set(0, 0.2, 0); cspot.castShadow = true; cspot.shadow.mapSize.set(2048, 2048); cspot.shadow.bias = -0.0004; chs.add(cspot, cspot.target);
  const cglow = new THREE.PointLight(0xffb060, 0, 1.2, 2); cglow.position.set(0, 0.35, 0); chs.add(cglow);
  chs.add(new THREE.HemisphereLight(0x5a6a84, 0x140c06, 0.12));
  const cdust = dustMotes(chs, 160, [-0.8, 0, -0.5, 0.8, 1.4, 0.8], 0.006, 0xffe0b0, 51);
  const cam6 = cam(32, 0.02, 50);
  SHOTS.push({ a: 33, b: 37, scene: chs, cam: cam6, exp: 1.15, grade: { warm: 0.5 }, bloom: 0.3,
    pose(t, lt) {
      const turn = ease((lt - 0.9) / 0.6), open = ease((lt - 2.1) / 1.4);
      keyRig.rotation.z = -turn * Math.PI / 2;
      lid.rotation.x = -open * 1.9; cglow.intensity = open * 0.8;
      const k = ease(lt / 4);
      cam6.position.set(mix(0.62, 0.42, k), mix(0.5, 0.78, k), mix(1.25, 0.95, k)); cam6.lookAt(0, mix(0.2, 0.22, k), mix(0.12, 0.0, k));
      cdust.userData.update(t, [0.005, 0.01, 0]);
      const fp = new THREE.Vector3(0, 0.19, mix(0.3, 0.0, open));
      return { focus: cam6.position.distanceTo(fp), aperture: 0.012 };
    } });

  /* ---------- DIARY: shots 7 & 10 ---------- */
  const dia = newScene(0.15, 0x060403, 0.05, 0x000000);
  const cloth = mesh(boxUV(3, 0.05, 3, 1), M.stone, { p: [0, -0.025, 0] }); dia.add(cloth);
  const cover = mesh(new RoundedBoxGeometry(0.62, 0.02, 0.44, 2, 0.006), M.leather, { p: [0, 0.01, 0] }); dia.add(cover);
  const pageL = mesh(new THREE.PlaneGeometry(0.29, 0.41), new THREE.MeshStandardMaterial({ map: M.pageL, roughness: 0.9, bumpMap: M.paperT.bump, bumpScale: 0.6 }), { p: [-0.152, 0.024, 0], r: [-Math.PI / 2, 0, 0.012] });
  const pageRGroup = new THREE.Group(); pageRGroup.position.set(0, 0.024, 0); dia.add(pageRGroup);
  const pageR = mesh(new THREE.PlaneGeometry(0.29, 0.41), new THREE.MeshStandardMaterial({ map: M.pageR, roughness: 0.9, bumpMap: M.paperT.bump, bumpScale: 0.6, side: THREE.DoubleSide }), { p: [0.152, 0, 0], r: [-Math.PI / 2, 0, -0.01] });
  pageRGroup.add(pageR); dia.add(pageL);
  const pageStack = mesh(new THREE.BoxGeometry(0.6, 0.012, 0.41), new THREE.MeshStandardMaterial({ color: 0xcdbb94, roughness: 0.9 }), { p: [0, 0.016, 0] }); dia.add(pageStack);
  const dspot = new THREE.SpotLight(0xffd6a0, 5, 6, 0.42, 0.8, 1.5); dspot.position.set(-1.0, 2.0, 0.8); dspot.target.position.set(0, 0, 0); dspot.castShadow = true; dspot.shadow.mapSize.set(2048, 2048); dia.add(dspot, dspot.target);
  dia.add(new THREE.HemisphereLight(0x5a6a84, 0x140c06, 0.15));
  const ddust = dustMotes(dia, 120, [-0.5, 0.02, -0.4, 0.5, 0.8, 0.4], 0.004, 0xffe0b0, 61);
  const cam7 = cam(30, 0.02, 30), cam10 = cam(32, 0.02, 30);
  SHOTS.push({ a: 37, b: 42, scene: dia, cam: cam7, fin: 0.25, exp: 1.1, grade: { warm: 0.5 }, bloom: 0.25,
    pose(t, lt) {
      pageRGroup.rotation.z = 0; dspot.color.set(0xffd6a0); dspot.intensity = 5;
      const k = ease(lt / 5);
      cam7.position.set(mix(-0.06, -0.12, k), mix(0.95, 0.62, k), mix(0.32, 0.2, k)); cam7.lookAt(mix(-0.08, -0.15, k), 0, mix(0.0, -0.03, k));
      ddust.userData.update(t, [0.003, 0.006, 0]);
      return { focus: cam7.position.distanceTo(new THREE.Vector3(-0.15, 0.02, -0.05)), aperture: 0.008 };
    } });
  SHOTS.push({ a: 57, b: 61, scene: dia, cam: cam10, fin: 0.3, fout: 0.5, exp: 0.9, grade: { warm: 0.75 }, bloom: 0.25,
    pose(t, lt) {
      dspot.color.set(0xff9a55); dspot.intensity = mix(4.5, 2.2, lt / 4);
      pageRGroup.rotation.z = ease((lt - 1.0) / 1.6) * Math.PI * 0.96;
      const k = ease(lt / 4);
      cam10.position.set(0.02, mix(0.75, 0.95, k), mix(0.3, 0.38, k)); cam10.lookAt(0, 0.02, 0);
      ddust.userData.update(t, [0.003, 0.006, 0]);
      return { focus: cam10.position.distanceTo(new THREE.Vector3(0, 0.02, 0)), aperture: 0.006 };
    } });

  /* ---------- FLASHBACK 1: drought: shot 8 ---------- */
  const dr = newScene(0.3, 0xd8c7a6, 0.012, 0xd9c8a8);
  skyDome(dr, 0xa9a292, 0xdccdb0, 0xd9c8a8, new THREE.Vector3(-0.1, 0.22, -1), 0xffffff, 0.9990);
  const eg = new THREE.PlaneGeometry(220, 220, 120, 120); eg.rotateX(-Math.PI / 2);
  const ep = eg.attributes.position; for (let i = 0; i < ep.count; i++) { const x = ep.getX(i), z = ep.getZ(i); ep.setY(i, z < -40 ? (fbm(x / 25, z / 25, 4, 9) - 0.3) * 18 * sm(-40, -90, z) : 0); }
  eg.computeVertexNormals(); const eu = eg.attributes.uv; for (let i = 0; i < eu.count; i++) eu.setXY(i, eu.getX(i) * 34, eu.getY(i) * 34);
  dr.add(mesh(eg, M.earth, { cast: false }));
  // a dead tree
  const treeM = new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 1 });
  const tree = new THREE.Group(); tree.position.set(5.5, 0, -14); dr.add(tree);
  tree.add(mesh(new THREE.CylinderGeometry(0.12, 0.2, 3, 8), treeM, { p: [0, 1.5, 0], r: [0, 0, 0.1] }));
  for (let i = 0; i < 7; i++) { const b = mesh(new THREE.CylinderGeometry(0.02, 0.07, 1.6, 6), treeM, { p: [Math.sin(i) * 0.4, 2.6 + i * 0.12, Math.cos(i) * 0.3], r: [Math.cos(i * 2) * 0.9, 0, Math.sin(i * 1.7) * 1.1] }); tree.add(b); }
  const people = [];
  for (let i = 0; i < 5; i++) {
    const p = makePerson({ h: 1.6 + hash2(i, 1, 71) * 0.2, thobe: [0xd9d1c0, 0xb8a888, 0xcfc5ae][i % 3], shemagh: i % 2 ? 'white' : null, cap: i % 2 === 0, skin: i !== 2 });
    dr.add(p); people.push(p);
  }
  addSun(dr, 0xfff2dc, 3.2, new THREE.Vector3(-6, 14, -60), new THREE.Vector3(0, 0, -8), 18);
  dr.add(new THREE.HemisphereLight(0xe6dcc8, 0x7a6248, 0.35));
  const drDust = dustMotes(dr, 300, [-12, 0, -16, 12, 2.5, 4], 0.05, 0xe8d6b4, 81);
  const cam8 = cam(34);
  SHOTS.push({ a: 42, b: 50, scene: dr, cam: cam8, fin: 0.5, exp: 0.85, grade: { sepia: 1, haze: 1, flicker: 1 }, bloom: 0.15,
    pose(t, lt) {
      people.forEach((p, i) => { const x = -3.2 + lt * 0.75 - i * 1.25; p.position.set(x, 0, -8 - i * 0.5); p.rotation.y = Math.PI / 2; p.userData.update(t, 0.7, i); });
      const k = ease(lt / 8);
      cam8.position.set(mix(-1.2, 0.6, k), 0.5, 5); cam8.lookAt(mix(-1.2, 0.8, k), 1.25, -8);
      drDust.userData.update(t, [0.6, 0.02, 0]);
      const f = ease((lt - 1.5) / 2);
      return { focus: mix(3.2, 12, f), aperture: 0.0025 };
    } });

  /* ---------- FLASHBACK 2: the stranger counts money: shot 9 ---------- */
  const st = newScene(0.25, 0x1a120a, 0.04, 0x120c07);
  const tbl = mesh(boxUV(1.6, 0.08, 0.9, 0.8), M.wood, { p: [0, 0.4, 0] }); st.add(tbl);
  for (const x of [-0.7, 0.7]) for (const z of [-0.35, 0.35]) st.add(mesh(new THREE.BoxGeometry(0.07, 0.4, 0.07), M.wood, { p: [x, 0.2, z] }));
  const fl = new THREE.PlaneGeometry(12, 12); fl.rotateX(-Math.PI / 2); st.add(mesh(fl, M.rock, { cast: false }));
  st.add(mesh(boxUV(12, 4, 0.4, 2), M.stone, { p: [0, 2, -3] }));
  const doorway = mesh(new THREE.PlaneGeometry(1.6, 2.5), new THREE.MeshBasicMaterial({ color: 0xfff0d0, fog: false }), { p: [-2.2, 1.25, -2.78], cast: false, recv: false }); st.add(doorway);
  const noteMat = new THREE.MeshStandardMaterial({ map: M.note, roughness: 0.8, side: THREE.DoubleSide });
  const noteG = new THREE.PlaneGeometry(0.17, 0.075);
  const pile = new THREE.Group(); pile.position.set(0.1, 0.445, 0.12); st.add(pile);
  for (let i = 0; i < 9; i++) pile.add(mesh(noteG, noteMat, { p: [(hash2(i, 1, 91) - 0.5) * 0.02, i * 0.0015, (hash2(i, 2, 91) - 0.5) * 0.02], r: [-Math.PI / 2, 0, (hash2(i, 3, 91) - 0.5) * 0.3] }));
  const falling = []; for (let i = 0; i < 7; i++) { const n = mesh(noteG, noteMat); st.add(n); falling.push(n); }
  const stranger = makePerson({ h: 1.85, thobe: 0xf3efe6, bisht: 0x2a1c12, shemagh: 'white' }); stranger.position.set(0.15, -0.35, -0.75); st.add(stranger);
  const villagers = []; for (let i = 0; i < 3; i++) { const v = makePerson({ h: 1.7, thobe: 0xcfc5ae, shemagh: i === 1 ? 'white' : null, cap: i !== 1 }); v.position.set(-2.6 + i * 0.6, 0, -2.0 + i * 0.25); v.rotation.y = 0.6; st.add(v); villagers.push(v); }
  const lamp = new THREE.PointLight(0xffc27a, 6, 6, 1.6); lamp.position.set(0.9, 1.4, 0.6); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); st.add(lamp);
  addSun(st, 0xfff0d0, 2.0, new THREE.Vector3(-6, 4, -8), new THREE.Vector3(0, 0.5, 0), 6);
  st.add(new THREE.HemisphereLight(0x8a7a6a, 0x201810, 0.25));
  const cam9 = cam(36, 0.05, 80);
  SHOTS.push({ a: 50, b: 57, scene: st, cam: cam9, exp: 1.05, grade: { sepia: 1, flicker: 1 }, bloom: 0.2,
    pose(t, lt) {
      falling.forEach((n, i) => {
        const t0 = 0.5 + i * 0.75, k = clamp((lt - t0) / 0.45);
        if (lt < t0) { n.visible = false; return; } n.visible = true;
        const land = [0.1 + (hash2(i, 4, 93) - 0.5) * 0.03, 0.445 + (9 + i) * 0.0015, 0.12 + (hash2(i, 5, 93) - 0.5) * 0.03];
        n.position.set(mix(0.35, land[0], k), land[1] + (1 - k) * 0.25 - Math.sin(k * Math.PI) * 0.03, mix(-0.15, land[2], k));
        n.rotation.set(-Math.PI / 2 + (1 - k) * 0.7, 0, (hash2(i, 6, 93) - 0.5) * 0.4 + (1 - k) * 0.6);
      });
      stranger.userData.update(t, 0); villagers.forEach((v, i) => v.userData.update(t + i, 0));
      const k = ease(lt / 7);
      cam9.position.set(mix(0.42, 0.3, k), mix(0.62, 0.58, k), mix(0.95, 0.72, k)); cam9.lookAt(0.08, mix(0.5, 0.56, k), -0.1);
      return { focus: cam9.position.distanceTo(new THREE.Vector3(0.1, 0.45, 0.12)), aperture: 0.006 };
    } });

  /* ---------- WINDOW at night: shot 11 ---------- */
  const nt = newScene(0.06, 0x0a1018, 0.0028, 0x02040a);
  skyDome(nt, 0x02050c, 0x1a2a44, 0x05070c, new THREE.Vector3(0.5, 0.35, -1), 0xbfd0ff, 0.99985);
  // stars
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(1500 * 3);
  for (let i = 0; i < 1500; i++) { const a = hash2(i, 1, 99) * Math.PI * 2, e = Math.asin(hash2(i, 2, 99) * 0.95 + 0.05); sp[i * 3] = Math.cos(e) * Math.sin(a) * 800; sp[i * 3 + 1] = Math.sin(e) * 800; sp[i * 3 + 2] = -Math.cos(e) * Math.cos(a) * 800; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  nt.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0xcfd8ff, fog: false, transparent: true, opacity: 0.8 })));
  // inner wall with a window opening (x -0.6..0.6, y 1.0..2.2) at z=0
  const iw = new THREE.Group(); nt.add(iw);
  iw.add(mesh(boxUV(3, 4, 0.7, 2.2), M.stone, { p: [-2.1, 2, 0] }), mesh(boxUV(3, 4, 0.7, 2.2), M.stone, { p: [2.1, 2, 0] }), mesh(boxUV(1.2, 1.0, 0.7, 2.2), M.stone, { p: [0, 0.5, 0] }), mesh(boxUV(1.2, 1.8, 0.7, 2.2), M.stone, { p: [0, 3.1, 0] }));
  iw.add(mesh(new THREE.BoxGeometry(1.5, 0.14, 0.8), M.wood, { p: [0, 2.25, 0.05] }));
  const ifl = new THREE.PlaneGeometry(6, 6); ifl.rotateX(-Math.PI / 2); iw.add(mesh(ifl, M.stone, { p: [0, 0, 2.5] }));
  // valley far below: ground, village, grandfather's house and the well
  const vg = new THREE.PlaneGeometry(1400, 1400, 200, 200); vg.rotateX(-Math.PI / 2);
  const vp = vg.attributes.position; for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), z = vp.getZ(i); vp.setY(i, -70 + (fbm(x / 120, z / 120, 5, 13) - 0.5) * 60 * sm(150, 500, Math.hypot(x, z + 260))); }
  vg.computeVertexNormals(); const vu = vg.attributes.uv; for (let i = 0; i < vu.count; i++) vu.setXY(i, vu.getX(i) * 140, vu.getY(i) * 140);
  nt.add(mesh(vg, M.rock, { cast: false }));
  const houseM = M.stone, litM = new THREE.MeshBasicMaterial({ color: 0xffb35c, fog: false });
  const vil = new THREE.Group(); vil.position.set(0, -70, -260); nt.add(vil);
  for (let i = 0; i < 26; i++) {
    const x = (hash2(i, 1, 111) - 0.5) * 120, z = (hash2(i, 2, 111) - 0.5) * 90, w = 5 + hash2(i, 3, 111) * 5, h = 5 + hash2(i, 4, 111) * 8;
    vil.add(mesh(boxUV(w, h, w, 3), houseM, { p: [x, h / 2, z], cast: false }));
    if (hash2(i, 5, 111) < 0.4) vil.add(mesh(new THREE.PlaneGeometry(0.8, 1.1), litM, { p: [x, h * 0.6, z + w / 2 + 0.05], cast: false, recv: false }));
  }
  const gh = mesh(boxUV(9, 8, 8, 3), houseM, { p: [18, 4, 40] }); vil.add(gh);
  vil.add(mesh(new THREE.PlaneGeometry(0.9, 1.2), litM, { p: [16, 5, 44.05], cast: false, recv: false }));
  const well = mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.9, 24), M.stone, { p: [24, 0.45, 50] }); vil.add(well);
  const lantern = new THREE.Group(); vil.add(lantern);
  lantern.add(mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc070, fog: false }), { cast: false, recv: false }));
  const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.dot, color: 0xffb050, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); lanternGlow.scale.set(16, 16, 1); lantern.add(lanternGlow);
  const lanternLight = new THREE.PointLight(0xffa850, 800, 30, 1.6); lantern.add(lanternLight);
  const moonL = new THREE.DirectionalLight(0x9db4ff, 0.9); moonL.position.set(60, 50, -120); nt.add(moonL);
  const moonRim = new THREE.DirectionalLight(0x8aa4e0, 1.6); moonRim.position.set(0.4, 3, -6); moonRim.target.position.set(0, 1.3, 1.2); nt.add(moonRim, moonRim.target);
  nt.add(new THREE.HemisphereLight(0x22324e, 0x06070a, 0.25));
  const w1 = makePerson({ jacket: 0x4a3324, shemagh: 'red' }), w2 = makePerson({ h: 1.36, thobe: 0xb7a07c, cap: true });
  w1.position.set(-0.55, 0, 0.9); w2.position.set(0.45, 0, 0.75); w1.rotation.y = w2.rotation.y = Math.PI; nt.add(w1, w2);
  const nfog = fogCards(nt, 12, [-200, -60, -320, 200, -35, -150], 120, 0x8aa0c0, 0.25, 12);
  const cam11 = cam(34, 0.1, 2500);
  SHOTS.push({ a: 61, b: 71, scene: nt, cam: cam11, fin: 0.6, fout: 1.2, exp: 1.25, grade: { cool: 0.8 }, bloom: 0.55,
    pose(t, lt) {
      w1.userData.update(t, 0); w2.userData.update(t + 1, 0);
      const lk = clamp((lt - 1.0) / 8);
      lantern.position.set(24 + Math.sin(lk * 4) * 4 - 6 + lk * 10, 1.6 + Math.abs(Math.sin(t * 2.4)) * 0.15, 50 + Math.cos(lk * 3) * 3);
      lanternLight.intensity = 800 * (0.85 + 0.15 * vnoise(t * 8, 0, 5));
      const k = ease(lt / 10);
      cam11.position.set(mix(0.1, 0.0, k), mix(1.75, 1.6, k), mix(3.4, -0.5, k));
      const lw = new THREE.Vector3(); lantern.getWorldPosition(lw);
      cam11.lookAt(new THREE.Vector3(0, 1.3, -8).lerp(lw, ease((lt - 3.5) / 4)));
      nfog.userData.update(t, cam11, [6, 0]);
      const fNear = cam11.position.distanceTo(new THREE.Vector3(0, 1.6, 0.8)), fFar = 300;
      return { focus: mix(fNear, fFar, ease((lt - 2.5) / 2)), aperture: mix(0.0015, 0.0006, ease((lt - 2.5) / 2)) };
    } });

  /* ---------- end card: shot 12 (2D only) ---------- */
  SHOTS.push({ a: 71, b: 75, black: true });
}

/* =============== overlay text =============== */
const SUBS = [
  [1.6, 5.6, 'الحصن... مكان ما أحد يطلع له من سنين.', 's'],
  [8.0, 11.8, 'أبوي يقول اللي يدخل الحصن، يطلع وهو ساكت!', 'f'],
  [12.4, 15.4, 'وأنت ما تسكت أبد، فلا تخاف.', 's'],
  [18.2, 21.2, 'نفس النقش... بالضبط.', 's'],
  [38.6, 40.6, 'يوميات جدي...', 's'],
  [42.8, 49.2, 'سنة القحط... ما بقى ماء في القرية، إلا في بيرنا.', 'g'],
  [50.8, 55.1, 'وجانا رجال من برا... يبي يشتري أراضينا بالرخيص.', 'g'],
  [65.5, 68.0, 'فيه أحد... عند البير!', 'f'],
];
const SUB_COL = { s: '#ffffff', f: '#ffe39a', g: '#d9e4ee' };
function drawSubs(t) {
  for (const [a, b, txt, who] of SUBS) {
    if (t < a || t > b) continue;
    const al = ease((t - a) / 0.18) * (1 - ease((t - (b - 0.2)) / 0.2));
    octx.save(); octx.globalAlpha = al; octx.textAlign = 'center'; octx.direction = 'rtl'; octx.font = '700 58px Amiri';
    const words = txt.split(' '), lines = []; let cur = '';
    for (const w of words) { const test = cur ? cur + ' ' + w : w; if (octx.measureText(test).width > 900 && cur) { lines.push(cur); cur = w; } else cur = test; }
    lines.push(cur);
    lines.forEach((ln, i) => { const y = 1560 + i * 78; octx.lineWidth = 10; octx.strokeStyle = 'rgba(0,0,0,0.85)'; octx.lineJoin = 'round'; octx.strokeText(ln, W / 2, y); octx.fillStyle = SUB_COL[who]; octx.fillText(ln, W / 2, y); });
    octx.restore();
  }
}
function drawTitle(t) {
  const a = ease((t - 2.4) / 1.0) * (1 - ease((t - 6.0) / 0.8)); if (a <= 0) return;
  octx.save(); octx.globalAlpha = a; octx.textAlign = 'center'; octx.direction = 'rtl'; octx.shadowColor = 'rgba(0,0,0,0.7)'; octx.shadowBlur = 30;
  octx.fillStyle = '#fff8ea'; octx.font = '700 150px Amiri'; octx.fillText('البئر المقفلة', W / 2, 360);
  octx.fillStyle = '#f0e2c4'; octx.font = '500 46px Kufi'; octx.fillText('الحلقة ٣ · الحصن', W / 2, 450);
  octx.restore();
}
function drawEnd(lt) {
  octx.fillStyle = '#000'; octx.fillRect(0, 0, W, H);
  const a = ease((lt - 0.2) / 0.7);
  octx.save(); octx.globalAlpha = a; octx.textAlign = 'center'; octx.direction = 'rtl';
  octx.fillStyle = '#c9b38a'; octx.font = '500 40px Kufi'; octx.fillText('الحلقة ٤', W / 2, H / 2 - 40);
  octx.fillStyle = '#efe6d6'; octx.font = '700 84px Amiri'; octx.fillText('الظل', W / 2, H / 2 + 60);
  octx.restore();
}

/* =============== page textures with writing =============== */
function pageTexture(side) {
  const P = bake(512, paperFn), c = canvas(1024, 1448), g = c.getContext('2d');
  g.drawImage(P.canvas, 0, 0, 1024, 1448);
  g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = 'rgba(48,26,10,0.88)';
  if (side === 'L') {
    g.font = '700 104px Amiri'; g.fillText('يوميات مسفر', 512, 330);
    g.font = '400 70px Amiri'; g.fillText('١٤٠٠هـ', 512, 450);
    g.strokeStyle = 'rgba(48,26,10,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(300, 500); g.lineTo(724, 500); g.stroke();
    g.font = '400 44px Amiri'; g.fillStyle = 'rgba(48,26,10,0.55)';
    ['كتبت هذي الأوراق لأحفادي...', 'اللي بيجي بعدي يعرف', 'ليش قفلنا البير.'].forEach((l, i) => g.fillText(l, 512, 640 + i * 78));
  } else {
    g.font = '400 42px Amiri'; g.fillStyle = 'rgba(48,26,10,0.62)'; g.textAlign = 'right';
    ['سنة القحط يبست المزارع', 'وجفت العيون كلها', 'وما بقى ماء إلا في بيرنا', 'خلف البيت...', '', 'وجانا رجال من برا', 'ومعه فلوس كثيرة', 'يبي الأراضي كلها...'].forEach((l, i) => g.fillText(l, 900, 200 + i * 74));
    // small ink sketch of the well with the emblem
    g.strokeStyle = 'rgba(48,26,10,0.6)'; g.lineWidth = 4; g.beginPath(); g.ellipse(512, 1060, 170, 60, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(342, 1060); g.lineTo(342, 1180); g.moveTo(682, 1060); g.lineTo(682, 1180); g.stroke(); g.beginPath(); g.ellipse(512, 1180, 170, 60, 0, 0, Math.PI); g.stroke();
    g.font = '400 60px Amiri'; g.textAlign = 'center'; g.fillText('☾', 512, 1040);
  }
  // ink bleed / aging
  g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(140,110,70,0.08)'; g.fillRect(0, 0, 1024, 1448);
  const t = texFrom(c, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function noteTexture() {
  const c = canvas(512, 226), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#9fae94'); gr.addColorStop(0.5, '#c6cbb0'); gr.addColorStop(1, '#94a68e'); g.fillStyle = gr; g.fillRect(0, 0, 512, 226);
  g.strokeStyle = 'rgba(40,70,50,0.35)'; g.lineWidth = 1.2;
  for (let k = 0; k < 26; k++) { g.beginPath(); for (let x = 0; x <= 512; x += 4) { const y = 113 + Math.sin(x / 22 + k * 0.6) * (40 + k * 2.2) * Math.sin(x / 140 + k); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(30,60,40,0.8)'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 206);
  g.fillStyle = 'rgba(30,55,40,0.85)'; g.font = '700 64px Amiri'; g.textAlign = 'center'; g.fillText('١٠٠', 90, 140); g.fillText('١٠٠', 422, 140);
  g.beginPath(); g.ellipse(256, 113, 60, 72, 0, 0, Math.PI * 2); g.strokeStyle = 'rgba(30,60,40,0.5)'; g.lineWidth = 3; g.stroke();
  return texFrom(c, true);
}

/* =============== init & frame =============== */
let ready = (async () => {
  await Promise.all([document.fonts.load('700 58px Amiri'), document.fonts.load('400 40px Amiri'), document.fonts.load('500 40px Kufi')]);
  const pmrem = new THREE.PMREMGenerator(renderer); M.env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  M.fog = fogTexture(); M.dot = softDot();
  M.stoneT = bake(1024, stoneFn); M.stone = matFrom(M.stoneT, { bump: 3 });
  M.stoneDark = new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 1 });
  M.rockT = bake(1024, rockFn); M.rock = matFrom(M.rockT, { bump: 2.5 });
  M.woodT = bake(1024, woodFn); M.wood = matFrom(M.woodT, { bump: 1.5 });
  M.woodDoor = matFrom(M.woodT, { bump: 2.5 });
  M.woodCarve = new THREE.MeshStandardMaterial({ map: M.woodT.color, roughnessMap: M.woodT.rough, color: 0x9a7a60, roughness: 1 });
  M.ironT = bake(512, rustFn(6)); M.iron = matFrom(M.ironT, { bump: 1.5, metal: 0.5 });
  M.brassT = bake(512, brassFn); M.brass = new THREE.MeshPhysicalMaterial({ map: M.brassT.color, roughnessMap: M.brassT.rough, metalness: 1, roughness: 1, clearcoat: 0.15 });
  M.earthT = bake(1024, earthFn); M.earth = matFrom(M.earthT, { bump: 4 });
  M.leatherT = bake(512, leatherFn); M.leather = matFrom(M.leatherT, { bump: 1 }); M.leather.roughness = 1;
  M.paperT = bake(512, paperFn);
  M.slate = new THREE.MeshStandardMaterial({ map: M.rockT.color, color: 0x6e6a64, roughness: 0.95 });
  M.plaster = new THREE.MeshStandardMaterial({ color: 0xe4ddd0, roughness: 0.95, bumpMap: M.rockT.bump, bumpScale: 1 });
  M.void = new THREE.MeshBasicMaterial({ color: 0x030202 });
  M.pageL = pageTexture('L'); M.pageR = pageTexture('R'); M.note = noteTexture();

  build();

  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(SHOTS[0].scene, SHOTS[0].cam); composer.addPass(renderPass);
  bokeh = new BokehPass(SHOTS[0].scene, SHOTS[0].cam, { focus: 10, aperture: 0.002, maxblur: 0.012 });
  const bokehRender = bokeh.render.bind(bokeh), hidden = [];
  bokeh.render = (...a) => { hidden.length = 0; bokeh.scene.traverse(o => { if (o.userData.fx && o.visible) { o.visible = false; hidden.push(o); } }); bokehRender(...a); hidden.forEach(o => o.visible = true); };
  composer.addPass(bokeh);
  bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.5, 0.9); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2(W, H) }, sepia: { value: 0 }, haze: { value: 0 }, warm: { value: 0 }, cool: { value: 0 }, flicker: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float time, sepia, haze, warm, cool, flicker; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        uv.x += haze * 0.0025 * sin(uv.y * 90.0 + time * 7.0) * smoothstep(0.35, 0.7, uv.y);
        vec2 d = uv - 0.5; float r2 = dot(d,d); vec2 ca = d * 0.006 * r2 * 4.0;
        vec3 c = vec3(texture2D(tDiffuse, uv + ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - ca).b);
        float l = dot(c, vec3(0.299,0.587,0.114));
        c = mix(c, c * vec3(0.88, 0.97, 1.1), (1.0 - smoothstep(0.0, 0.35, l)) * 0.45);
        c = mix(c, c * vec3(1.08, 1.0, 0.88), smoothstep(0.35, 0.9, l) * 0.45);
        c = mix(c, c * vec3(1.1, 1.0, 0.85), warm * 0.35);
        c = mix(c, c * vec3(0.8, 0.95, 1.2), cool * 0.4);
        vec3 sep = vec3(l) * vec3(1.12, 0.95, 0.72); c = mix(c, sep, sepia * 0.88);
        float fl = 1.0 + flicker * 0.06 * (h(vec2(floor(time * 24.0), 3.0)) - 0.5);
        c *= fl;
        float sc = step(0.9985, h(vec2(floor(uv.x * 400.0), floor(time * 24.0)))) * flicker * 0.25; c += sc;
        c *= 1.0 - smoothstep(0.12, 0.62, r2 * 1.6) * (0.7 + sepia * 0.2);
        float g = h(uv * res + fract(time * 7.13) * 91.0) - 0.5; c += g * (0.05 + sepia * 0.03) * (1.0 - l * 0.6);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(grade);
  window.renderFrame(0);
})();

window.renderFrame = t => {
  const s = SHOTS.find(x => t >= x.a && t < x.b) || SHOTS[SHOTS.length - 1], lt = t - s.a;
  if (s.black) { drawEnd(lt); return; }
  const lens = s.pose(t, lt);
  // hand-held breath
  const hx = (vnoise(t * 0.8, 1, 3) - 0.5) * 0.004, hy = (vnoise(t * 0.7, 2, 3) - 0.5) * 0.003;
  s.cam.rotation.x += hy; s.cam.rotation.y += hx; s.cam.updateMatrixWorld();
  renderer.toneMappingExposure = s.exp ?? 1;
  renderPass.scene = bokeh.scene = s.scene; renderPass.camera = bokeh.camera = s.cam;
  bokeh.uniforms.focus.value = lens.focus; bokeh.uniforms.aperture.value = lens.aperture; bokeh.uniforms.maxblur.value = 0.012;
  bloom.strength = s.bloom ?? 0.25;
  const G = s.grade || {}; for (const k of ['sepia', 'haze', 'warm', 'cool', 'flicker']) grade.uniforms[k].value = G[k] || 0;
  grade.uniforms.time.value = t;
  composer.render();
  octx.drawImage(gl, 0, 0);
  let fade = 0;
  if (s.fin) fade = Math.max(fade, 1 - clamp(lt / s.fin));
  if (s.fout) fade = Math.max(fade, 1 - clamp((s.b - t) / s.fout));
  if (fade > 0) { octx.fillStyle = `rgba(0,0,0,${fade})`; octx.fillRect(0, 0, W, H); }
  drawTitle(t); drawSubs(t);
};
window.filmReady = ready;
window.FILM = { W, H, FPS, DURATION };
