import React from 'react';
import {INK, smoothPath} from './common';

/* A camel drawn in the series' flat ink style. Local coords: facing left, hooves on y=0, x=0 under the hump.
   One rig for every size: `s` scales it, `head` enlarges the head (a calf), colours tint it. */
export type CamelProps = {
  x: number; y: number; s?: number; flip?: boolean;
  kneel?: number; // 0 standing .. 1 kneeling (front legs fold first)
  neck?: number; // degrees, negative lowers the head forward
  chew?: number; // 0..1 jaw
  blink?: boolean;
  head?: number; // head scale (calf ≈ 1.5)
  body?: string; shade?: string;
  saddle?: boolean;
  legShake?: number; // px, near front leg wobble
  lips?: number; // 0..1 lips pushed out (slurp/spit)
  eyes?: 'normal' | 'half' | 'shock' | 'happy' | 'angry';
  bell?: number; // bell swing phase
  walk?: number; // walk-cycle phase (radians), 0 = still
  uid?: string;
};

const BODY = smoothPath([
  [-175, 12], [-158, -40], [-102, -82], [-48, -168], [14, -214], [78, -176], [138, -88], [188, -36], [198, 14], [166, 58], [66, 76], [-58, 72], [-148, 56],
]);
const HEAD = smoothPath([[-300, -652], [-338, -672], [-392, -664], [-444, -642], [-466, -612], [-456, -584], [-414, -572], [-362, -578], [-312, -596]]);

const leg = (a: number[], b: number[], c: number[], col: string, w: number, k: number) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]} L ${c[0]} ${c[1]}`} stroke={INK} strokeWidth={w + 14 * k} />
    <path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]} L ${c[0]} ${c[1]}`} stroke={col} strokeWidth={w} />
    <circle cx={b[0]} cy={b[1]} r={w * 0.62} fill={col} stroke={INK} strokeWidth={6 * k} />
    <ellipse cx={c[0] - 4} cy={c[1] - 4} rx={w * 0.95} ry={w * 0.42} fill="#6b4a2a" stroke={INK} strokeWidth={6 * k} />
  </g>
);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const cl = (v: number) => Math.max(0, Math.min(1, v));
const mix = (p: number[], q: number[], k: number) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];

export const Camel: React.FC<CamelProps> = ({
  x, y, s = 1, flip = false, kneel = 0, neck = 0, chew = 0, blink = false, head = 1, body = '#d9a866', shade = '#b8844a',
  saddle = false, legShake = 0, lips = 0, eyes = 'normal', bell = 0, walk = 0, uid = 'c',
}) => {
  const k = Math.pow(1 / s, 0.8);
  const kf = cl(kneel * 1.7), kb = cl(kneel * 1.7 - 0.7);
  const drop = 250;
  const fy = kf * drop, by = kb * drop; // front / back body drop
  const tilt = (-Math.atan2(fy - by, 250) * 180) / Math.PI;
  const bodyT = `translate(0 ${(fy + by) / 2}) rotate(${tilt} 0 -400)`;
  // leg joints: standing -> folded
  const fH = [-118, -392 + fy], bH = [112, -382 + by];
  const fH2 = [-150, -392 + fy], bH2 = [86, -382 + by];
  const frontNear = {k: mix([-112, -192], [-170, -26], kf), h: mix([-108 + legShake, 0], [-70, -14], kf)};
  const frontFar = {k: mix([-150, -196], [-200, -30], kf), h: mix([-146, 0], [-110, -12], kf)};
  const backNear = {k: mix([124, -192], [60, -30], kb), h: mix([118, 0], [170, -12], kb)};
  const backFar = {k: mix([96, -196], [30, -34], kb), h: mix([92, 0], [140, -12], kb)};
  const lw = 30;
  const sw = walk ? Math.sin(walk) * 34 : 0, lift = walk ? Math.abs(Math.sin(walk)) * 8 : 0;
  frontNear.h[0] += sw; frontFar.h[0] -= sw; backNear.h[0] -= sw; backFar.h[0] += sw;
  frontNear.k[0] += sw * 0.5; frontFar.k[0] -= sw * 0.5; backNear.k[0] -= sw * 0.5; backFar.k[0] += sw * 0.5;
  const hs = head;
  const hp = [-330, -620]; // head anchor for scaling
  const eyeY = -642, eyeX = -372;
  return (
    <g transform={`translate(${x} ${y - lift * s}) scale(${s * (flip ? -1 : 1)} ${s})`} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <pattern id={`${uid}-sad`} width={60} height={40} patternUnits="userSpaceOnUse">
          <rect width={60} height={40} fill="#a3202a" /><rect width={60} height={7} fill="#1d1a1a" /><rect y={33} width={60} height={7} fill="#1d1a1a" />
          <path d="M 0 20 L 10 11 L 20 20 L 30 11 L 40 20 L 50 11 L 60 20 L 50 29 L 40 20 L 30 29 L 20 20 L 10 29 Z" fill="#f3e6cf" />
        </pattern>
      </defs>
      {/* far legs */}
      {leg(fH2, frontFar.k, frontFar.h, shade, lw, k)}
      {leg(bH2, backFar.k, backFar.h, shade, lw, k)}
      <g transform={bodyT}>
        {/* tail */}
        <path d="M 192 -412 C 222 -380, 226 -330, 214 -290" stroke={INK} strokeWidth={14 * k} fill="none" />
        <path d="M 214 -300 C 200 -270, 226 -262, 222 -290 Z" fill={shade} stroke={INK} strokeWidth={6 * k} />
        {/* body */}
        <g transform="translate(0 -400)"><path d={BODY} fill={body} stroke={INK} strokeWidth={10 * k} /></g>
        <path d="M -20 -560 C 20 -585, 70 -560, 100 -510" stroke="#ffffff" strokeWidth={10 * k} fill="none" opacity={0.35} />
        {saddle && (
          <g>
            <path d="M -90 -520 C -40 -640, 90 -640, 130 -500 L 110 -470 C 60 -560, -40 -560, -70 -480 Z" fill={`url(#${uid}-sad)`} stroke={INK} strokeWidth={8 * k} />
            {[-70, -30, 20, 70, 110].map((tx, i) => <g key={i}><path d={`M ${tx} ${-478 - (i % 2) * 20} L ${tx} ${-430 - (i % 2) * 20}`} stroke={INK} strokeWidth={4 * k} /><circle cx={tx} cy={-424 - (i % 2) * 20} r={9} fill={i % 2 ? '#2f8f8a' : '#e8b23a'} stroke={INK} strokeWidth={4 * k} /></g>)}
            <path d="M -20 -610 L -20 -660 M 60 -612 L 60 -662" stroke="#6b4a2a" strokeWidth={14 * k} />
            <path d="M -36 -664 L -4 -664 M 44 -666 L 76 -666" stroke={INK} strokeWidth={10 * k} />
          </g>
        )}
        {/* neck + head rotate about the neck base */}
        <g transform={`rotate(${neck} -160 -430)`}>
          <path d="M -140 -476 C -200 -470, -250 -470, -300 -566 C -312 -594, -322 -616, -326 -630 L -358 -604 C -346 -560, -320 -510, -250 -414 C -220 -396, -180 -392, -150 -396 Z"
                fill={body} stroke={INK} strokeWidth={10 * k} />
          {/* bell */}
          <g transform={`rotate(${Math.sin(bell) * 18} -262 -440)`}>
            <path d="M -262 -440 L -262 -410" stroke={INK} strokeWidth={5 * k} />
            <path d="M -276 -384 C -276 -414, -248 -414, -248 -384 Z" fill="#e8b23a" stroke={INK} strokeWidth={5 * k} />
          </g>
          <path d="M -300 -560 C -282 -520, -262 -480, -250 -450" stroke="#2f8f8a" strokeWidth={10 * k} fill="none" />
          <g transform={`translate(${hp[0]} ${hp[1]}) scale(${hs}) translate(${-hp[0]} ${-hp[1]})`}>
            {/* ear */}
            <path d="M -312 -660 L -300 -694 L -286 -656 Z" fill={shade} stroke={INK} strokeWidth={7 * k} />
            <path d={HEAD} fill={body} stroke={INK} strokeWidth={9 * k} />
            {/* lips: lower lip droops, chews; pushed out for slurp/spit */}
            <path d={`M ${-462 - lips * 26} ${-598 + chew * 6} C ${-470 - lips * 30} ${-572 + chew * 14}, ${-430} ${-560 + chew * 16}, -404 ${-574 + chew * 6}`} fill={shade} stroke={INK} strokeWidth={8 * k} />
            {lips > 0.05 && <ellipse cx={-470 - lips * 24} cy={-604} rx={10 + lips * 10} ry={8 + lips * 8} fill="#5a2a1a" stroke={INK} strokeWidth={6 * k} />}
            <path d="M -452 -622 C -446 -616, -446 -608, -452 -604" stroke={INK} strokeWidth={6 * k} fill="none" />
            {/* eye */}
            {blink || eyes === 'happy' ? (
              <path d={eyes === 'happy' ? `M ${eyeX - 14} ${eyeY + 4} Q ${eyeX} ${eyeY - 12} ${eyeX + 14} ${eyeY + 4}` : `M ${eyeX - 14} ${eyeY} L ${eyeX + 14} ${eyeY}`} stroke={INK} strokeWidth={7 * k} fill="none" />
            ) : (
              <g>
                <ellipse cx={eyeX} cy={eyeY} rx={eyes === 'shock' ? 17 : 13} ry={eyes === 'shock' ? 19 : 15} fill="#ffffff" stroke={INK} strokeWidth={6 * k} />
                <circle cx={eyeX - 4} cy={eyeY + 2} r={eyes === 'shock' ? 5 : 8} fill={INK} />
                {eyes === 'half' && <path d={`M ${eyeX - 17} ${eyeY - 2} L ${eyeX + 17} ${eyeY - 2} L ${eyeX + 14} ${eyeY - 16} L ${eyeX - 14} ${eyeY - 16} Z`} fill={body} stroke={INK} strokeWidth={6 * k} />}
                {eyes === 'angry' && <path d={`M ${eyeX - 22} ${eyeY - 24} L ${eyeX + 14} ${eyeY - 12}`} stroke={INK} strokeWidth={8 * k} />}
              </g>
            )}
            {/* lashes */}
            <path d={`M ${eyeX - 8} ${eyeY - 15} l -6 -12 M ${eyeX + 2} ${eyeY - 16} l 0 -13 M ${eyeX + 11} ${eyeY - 14} l 6 -11`} stroke={INK} strokeWidth={5 * k} />
          </g>
        </g>
        {/* hump shine */}
      </g>
      {/* near legs */}
      {leg(bH, backNear.k, backNear.h, body, lw, k)}
      {leg(fH, frontNear.k, frontNear.h, body, lw, k)}
    </g>
  );
};

/* World position of a point on the camel, following the same transforms as the drawing. */
const rot = (p: number[], c: number[], deg: number) => {
  const a = (deg * Math.PI) / 180, dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};
const toWorld = (pr: CamelProps, p: number[]): [number, number] => {
  const s = pr.s ?? 1, kneel = pr.kneel ?? 0;
  const kf = cl(kneel * 1.7), kb = cl(kneel * 1.7 - 0.7);
  const fy = kf * 250, by = kb * 250;
  const tilt = (-Math.atan2(fy - by, 250) * 180) / Math.PI;
  const q = rot(p, [0, -400], tilt);
  const lx = q[0], ly = q[1] + (fy + by) / 2;
  return [pr.x + lx * s * (pr.flip ? -1 : 1), pr.y + ly * s];
};
const inHead = (pr: CamelProps, p: number[]) => {
  const hs = pr.head ?? 1, hp = [-330, -620];
  const q = [hp[0] + (p[0] - hp[0]) * hs, hp[1] + (p[1] - hp[1]) * hs];
  return rot(q, [-160, -430], pr.neck ?? 0);
};
export const camelMouth = (pr: CamelProps) => toWorld(pr, inHead(pr, [-466, -596]));
export const camelEye = (pr: CamelProps) => toWorld(pr, inHead(pr, [-372, -642]));
export const camelHalter = (pr: CamelProps) => toWorld(pr, inHead(pr, [-420, -625]));
export const camelSaddle = (pr: CamelProps) => toWorld(pr, [20, -650]);
