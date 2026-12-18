// «البئر المقفلة» — realism test: the brass key beside the rusty padlock, rendered in real 3D (three.js).
// Everything here is built from code: geometry, procedural PBR textures, lights, lens and grade.
// Build: npx esbuild key3d.src.js --bundle --format=iife --outfile=key3d.bundle.js
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const W = 1080, H = 1920, FPS = 24, DURATION = 4;

/* ---------------- deterministic noise ---------------- */
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct, s) { let f = 0, a = 0.5; for (let i = 0; i < oct; i++) { f += a * vnoise(x, y, s + i * 17); x *= 2.03; y *= 2.03; a *= 0.5; } return f; }
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Bakes color / roughness / bump maps from one function of (u,v) → {c:[r,g,b], r, h}
function bake(size, fn) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const cc = mk(), rc = mk(), hc = mk();
  const ci = cc.getContext('2d').createImageData(size, size), ri = rc.getContext('2d').createImageData(size, size), hi = hc.getContext('2d').createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, y / size), k = (y * size + x) * 4;
    ci.data[k] = o.c[0] * 255; ci.data[k + 1] = o.c[1] * 255; ci.data[k + 2] = o.c[2] * 255; ci.data[k + 3] = 255;
    ri.data[k] = ri.data[k + 1] = ri.data[k + 2] = o.r * 255; ri.data[k + 3] = 255;
    hi.data[k] = hi.data[k + 1] = hi.data[k + 2] = o.h * 255; hi.data[k + 3] = 255;
  }
  cc.getContext('2d').putImageData(ci, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0); hc.getContext('2d').putImageData(hi, 0, 0);
  const t = c => { const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; return tx; };
  const color = t(cc); color.colorSpace = THREE.SRGBColorSpace;
  return { color, rough: t(rc), bump: t(hc) };
}

// rusted, pitted cast iron
function rustFn(scale, seed, iron = 0) {
  return (u, v) => {
    const n = fbm(u * scale, v * scale, 6, seed);
    const n2 = fbm(u * scale * 3.1, v * scale * 3.1, 4, seed + 50);
    const pits = sm(0.72, 0.8, fbm(u * scale * 9, v * scale * 9, 2, seed + 90));
    const fine = fbm(u * scale * 6, v * scale * 6, 3, seed + 70);
    const flake = sm(0.46 + iron * 0.08, 0.62 + iron * 0.08, n * 0.7 + fine * 0.3);         // 1 = rust crust, 0 = bare dark iron
    const streak = fbm(u * scale * 0.6, v * scale * 6, 3, seed + 33);       // vertical runs
    const ironC = [0.075 + n2 * 0.05, 0.07 + n2 * 0.045, 0.068 + n2 * 0.04];
    const rustA = [0.30, 0.15, 0.075], rustB = [0.15, 0.085, 0.05], rustC = [0.40, 0.24, 0.12];
    const rt = n2, rr = [mix(mix(rustB[0], rustA[0], rt), rustC[0], sm(0.65, 0.9, streak) * 0.6),
      mix(mix(rustB[1], rustA[1], rt), rustC[1], sm(0.65, 0.9, streak) * 0.6),
      mix(mix(rustB[2], rustA[2], rt), rustC[2], sm(0.65, 0.9, streak) * 0.6)];
    const c = [0, 1, 2].map(i => mix(ironC[i], rr[i], flake) * (1 - pits * 0.6));
    return { c, r: mix(0.55, 0.95, flake) - n2 * 0.1, h: 0.35 + flake * 0.3 + n2 * 0.25 - pits * 0.35 };
  };
}
// aged brass: warm metal, darker tarnish in patches, fine scratches
function brassFn(u, v) {
  const n = fbm(u * 6, v * 6, 5, 7), sc = Math.abs(Math.sin((u * 140 + fbm(u * 3, v * 40, 2, 3) * 30))) > 0.985 ? 1 : 0;
  const tarn = sm(0.5, 0.75, n);
  const c = [mix(0.80, 0.45, tarn) + sc * 0.08, mix(0.58, 0.32, tarn) + sc * 0.06, mix(0.26, 0.14, tarn) + sc * 0.03];
  return { c, r: mix(0.22, 0.55, tarn) - sc * 0.12, h: 0.5 + n * 0.2 - sc * 0.2 };
}

/* ---------------- renderer & scene ---------------- */
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050302);
scene.fog = new THREE.FogExp2(0x0b0705, 0.06);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.28;

const camera = new THREE.PerspectiveCamera(37, W / H, 0.1, 60);

let ready = (async () => {
  await Promise.all([document.fonts.load('700 58px Amiri')]);

  const lidT = bake(2048, rustFn(20, 1));
  const lockT = bake(1024, rustFn(11, 21, 0.4));
  const brassT = bake(1024, brassFn);
  [lidT.color, lidT.rough, lidT.bump].forEach(t => t.repeat.set(1, 1));

  const lidMat = new THREE.MeshStandardMaterial({ map: lidT.color, roughnessMap: lidT.rough, bumpMap: lidT.bump, bumpScale: 2.2, metalness: 0.35, roughness: 1 });
  const ironMat = new THREE.MeshStandardMaterial({ map: lockT.color, roughnessMap: lockT.rough, bumpMap: lockT.bump, bumpScale: 1.6, metalness: 0.55, roughness: 1 });
  const brassMat = new THREE.MeshPhysicalMaterial({ map: brassT.color, roughnessMap: brassT.rough, bumpMap: brassT.bump, bumpScale: 0.5, metalness: 1, roughness: 1, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

  // --- the well's iron lid (ground plane) with rivets and a welded band
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(9, 9, 1, 1), lidMat);
  lid.rotation.x = -Math.PI / 2; lid.receiveShadow = true; scene.add(lid);
  const band = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.09, 12, 160), ironMat);
  band.rotation.x = -Math.PI / 2; band.position.set(0.4, 0.02, -0.2); band.scale.set(1, 1, 0.5); band.receiveShadow = band.castShadow = true; scene.add(band);
  const rivetG = new THREE.SphereGeometry(0.075, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, r = new THREE.Mesh(rivetG, ironMat);
    r.position.set(0.4 + Math.cos(a) * 3.35, 0, -0.2 + Math.sin(a) * 3.35); r.castShadow = r.receiveShadow = true; scene.add(r);
  }

  // --- padlock lying on its back: body, keyhole, shackle
  const lock = new THREE.Group(); scene.add(lock);
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.6, 1.4, 6, 0.12), ironMat);
  body.position.y = 0.3; body.castShadow = body.receiveShadow = true; lock.add(body);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.04, 0.74, 4, 0.02), ironMat);
  plate.position.set(0, 0.61, 0.18); plate.castShadow = plate.receiveShadow = true; lock.add(plate);
  for (const [px, pz] of [[-0.23, -0.1], [0.23, -0.1], [-0.23, 0.46], [0.23, 0.46]]) {
    const rv = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), ironMat); rv.position.set(px, 0.63, pz); lock.add(rv);
  }
  // keyhole: a round head and a narrow tapered slot (deliberately small)
  const kh = new THREE.Shape();
  kh.moveTo(-0.028, 0.02); kh.lineTo(-0.045, -0.24); kh.lineTo(0.045, -0.24); kh.lineTo(0.028, 0.02);
  kh.absarc(0, 0.06, 0.07, -0.95, Math.PI + 0.95, false);
  const keyhole = new THREE.Mesh(new THREE.ShapeGeometry(kh, 24), voidMat);
  keyhole.rotation.x = -Math.PI / 2; keyhole.position.set(0, 0.632, 0.12); lock.add(keyhole);
  // shackle: half torus + two legs, lying flat, threading the chain
  const shArc = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 20, 48, Math.PI), ironMat);
  shArc.rotation.x = -Math.PI / 2; shArc.rotation.z = Math.PI; shArc.position.set(0, 0.3, -1.1); shArc.castShadow = true; lock.add(shArc);
  for (const sx of [-0.5, 0.5]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 20), ironMat);
    leg.rotation.x = Math.PI / 2; leg.position.set(sx, 0.3, -0.9); leg.castShadow = true; lock.add(leg);
  }
  // --- heavy chain running away from the shackle (alternating flat/upright links)
  const linkG = new THREE.TorusGeometry(0.2, 0.055, 14, 40);
  let cz = -1.6, cx = 0, ang = 0;
  for (let i = 0; i < 14; i++) {
    const L = new THREE.Mesh(linkG, ironMat); L.scale.set(1, 1.45, 1);
    if (i % 2 === 0) { L.rotation.set(0, Math.PI / 2 + ang, Math.PI / 2); L.position.set(cx, i === 0 ? 0.3 : 0.24, cz); }
    else { L.rotation.set(-Math.PI / 2, 0, -ang); L.position.set(cx, 0.06, cz); }
    L.castShadow = L.receiveShadow = true; scene.add(L);
    ang += (hash2(i, 3, 9) - 0.45) * 0.18; cz -= 0.42 * Math.cos(ang); cx += 0.42 * Math.sin(ang);
  }

  // --- the brass key: bow with crescent-over-star cut-outs, shaft, collars, toothed bit
  const key = new THREE.Group();
  const bow = new THREE.Shape(); bow.absarc(0, 0, 0.56, 0, Math.PI * 2, false);
  // crescent = circle C1 minus circle C2, traced as a polygon
  const crescent = (() => {
    const c1 = [0, 0.13], r1 = 0.2, c2 = [0.085, 0.19], r2 = 0.175;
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
    const pts = arcPts(c1, r1, angOn(c1, P[0]), angOn(c1, P[1]), away)
      .concat(arcPts(c2, r2, angOn(c2, P[1]), angOn(c2, P[0]), away).slice(1, -1));
    return new THREE.Path(pts);
  })();
  const star = new THREE.Path();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.05 : 0.12, a = Math.PI / 2 + i * Math.PI / 5, x = Math.cos(a) * r, y = -0.2 + Math.sin(a) * r; i ? star.lineTo(x, y) : star.moveTo(x, y); }
  star.closePath();
  bow.holes.push(crescent, star);
  const ext = { depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 48 };
  const bowM = new THREE.Mesh(new THREE.ExtrudeGeometry(bow, ext), brassMat); bowM.castShadow = bowM.receiveShadow = true; key.add(bowM);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.03, 10, 80), brassMat); rim.position.z = 0.12; key.add(rim);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.25, 32), brassMat);
  shaft.rotation.z = -Math.PI / 2; shaft.position.set(0.55 + 1.125, 0, 0.045); shaft.castShadow = true; key.add(shaft);
  for (const x of [0.66, 0.8, 2.2]) { const col = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 12, 32), brassMat); col.rotation.y = Math.PI / 2; col.position.set(x, 0, 0.045); col.castShadow = true; key.add(col); }
  const bit = new THREE.Shape();
  bit.moveTo(2.35, -0.05); bit.lineTo(2.35, -0.5); bit.lineTo(2.47, -0.5); bit.lineTo(2.47, -0.34); bit.lineTo(2.56, -0.34); bit.lineTo(2.56, -0.5); bit.lineTo(2.72, -0.5); bit.lineTo(2.72, -0.22); bit.lineTo(2.8, -0.22); bit.lineTo(2.8, -0.05);
  const bitM = new THREE.Mesh(new THREE.ExtrudeGeometry(bit, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }), brassMat);
  bitM.position.z = 0.003; bitM.castShadow = true; key.add(bitM);
  key.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  key.rotation.x = -Math.PI / 2;
  const keyRig = new THREE.Group(); keyRig.add(key); keyRig.position.set(-0.5, 0.03, 2.55); keyRig.rotation.y = 0.8; keyRig.scale.setScalar(0.85); scene.add(keyRig);

  // --- dust motes in the light
  const nD = 260, dpos = new Float32Array(nD * 3), dseed = [];
  for (let i = 0; i < nD; i++) dseed.push([hash2(i, 1, 4), hash2(i, 2, 4), hash2(i, 3, 4), hash2(i, 4, 4)]);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d');
  const grd = sx.createRadialGradient(32, 32, 0, 32, 32, 32); grd.addColorStop(0, 'rgba(255,230,190,1)'); grd.addColorStop(1, 'rgba(255,230,190,0)'); sx.fillStyle = grd; sx.fillRect(0, 0, 64, 64);
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.035, map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0 }));
  scene.add(dust);

  // --- lights: a low golden shaft from the right, a warm lantern from the left, a cold moon fill
  const sun = new THREE.SpotLight(0xffc27a, 200, 30, 0.42, 0.75, 1.6);
  sun.position.set(4.2, 6.5, -2.2); sun.target.position.set(0.3, 0, 0.8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
  const lantern = new THREE.SpotLight(0xff9a48, 50, 16, 0.9, 1, 1.8);
  lantern.position.set(-3.6, 2.4, 2.6); lantern.target.position.set(0, 0, 0.6); lantern.castShadow = true;
  lantern.shadow.mapSize.set(1024, 1024); lantern.shadow.radius = 10; lantern.shadow.bias = -0.0006; scene.add(lantern, lantern.target);
  const moon = new THREE.HemisphereLight(0x5f7aa8, 0x120a06, 0.22); scene.add(moon);

  // --- lens & film: depth of field, bloom, then grade/grain/aberration in display space
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 6, aperture: 0.004, maxblur: 0.012 }); composer.addPass(bokeh);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.92));
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2(W, H) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float time; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - 0.5; float r2 = dot(d,d);
        vec2 ca = d * 0.006 * r2 * 4.0;
        vec3 c = vec3(texture2D(tDiffuse, vUv + ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - ca).b);
        float l = dot(c, vec3(0.299,0.587,0.114));
        c = mix(c, c * vec3(0.86, 0.97, 1.12), (1.0 - smoothstep(0.0, 0.35, l)) * 0.5);   // cool shadows
        c = mix(c, c * vec3(1.08, 1.0, 0.86), smoothstep(0.35, 0.9, l) * 0.5);          // warm highlights
        c *= 1.0 - smoothstep(0.12, 0.62, r2 * 1.6) * 0.75;                              // vignette
        float g = h(vUv * res + fract(time * 7.13) * 91.0) - 0.5;
        c += g * 0.055 * (1.0 - l * 0.6);                                                 // film grain
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(grade);

  // ---------- timeline (4 s) ----------
  const easeIO = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const keyFocus = new THREE.Vector3(-0.5, 0, 2.55), holeFocus = new THREE.Vector3(0, 0.63, 0.12);
  window.renderFrame = t => {
    const k = easeIO(t / DURATION);
    // slow push-in and drift, with a hand-held breath
    const hx = (vnoise(t * 0.9, 1, 3) - 0.5) * 0.04, hy = (vnoise(t * 0.8, 2, 3) - 0.5) * 0.03;
    camera.position.set(mix(1.1, 0.75, k) + hx, mix(6.2, 5.4, k) + hy, mix(5.9, 5.1, k));
    camera.lookAt(mix(0.15, 0.2, k) + hx * 0.3, 0.05, mix(0.85, 0.75, k));
    camera.updateMatrixWorld();
    // rack focus: key engraving first, then over to the tiny keyhole
    const f = easeIO((t - 1.4) / 1.3);
    const fp = keyFocus.clone().lerp(holeFocus, f);
    bokeh.uniforms.focus.value = camera.position.distanceTo(fp);
    // lantern flicker
    lantern.intensity = 50 * (0.85 + 0.15 * vnoise(t * 9, 0, 11) + 0.05 * Math.sin(t * 37));
    // dust drifting through the golden shaft
    for (let i = 0; i < nD; i++) {
      const s = dseed[i];
      dpos[i * 3] = -1.5 + s[0] * 4 + Math.sin(t * 0.4 + s[3] * 9) * 0.15 + t * 0.05;
      dpos[i * 3 + 1] = 0.2 + ((s[1] * 3 + t * (0.03 + s[3] * 0.05)) % 3);
      dpos[i * 3 + 2] = -1 + s[2] * 3.6;
    }
    dg.attributes.position.needsUpdate = true;
    grade.uniforms.time.value = t;
    composer.render();
    // composite to the output canvas + subtitle (same style as the episode)
    octx.drawImage(gl, 0, 0);
    const sub = 'المفتاح... مو للبير...', a0 = 0.5, a1 = 3.2;
    const al = easeIO((t - a0) / 0.18) * (1 - easeIO((t - (a1 - 0.2)) / 0.2));
    if (al > 0) {
      octx.save(); octx.globalAlpha = al; octx.textAlign = 'center'; octx.direction = 'rtl'; octx.font = '700 58px Amiri';
      octx.lineWidth = 10; octx.strokeStyle = 'rgba(0,0,0,0.85)'; octx.lineJoin = 'round'; octx.strokeText(sub, W / 2, 1560);
      octx.fillStyle = '#fff'; octx.fillText(sub, W / 2, 1560); octx.restore();
    }
  };
  window.renderFrame(0);
})();
window.filmReady = ready;
window.FILM = { W, H, FPS, DURATION };
