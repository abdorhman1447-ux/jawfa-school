import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import {Bob} from '../characters/Bob';
import {Dino} from '../characters/Dino';
import {Camel, CamelProps, camelMouth, camelSaddle, camelHalter} from '../characters/Camel';
import {INK, Eyes, ShemaghPattern} from '../characters/common';
import {Bulb, QMark, Heart, Sweat, DizzyStars, ShakeArcs, Finjan} from './Finjan';

/* «الحلال» — Bob and Dino look after three camels of very different sizes. No dialogue, no on-screen text.
   Reveal hook (tiny -> medium -> GIANT), watering gag x3, riding attempts x3, Dino's «خخخ» lesson, Bob's squeaky try,
   then the payoff: Bob's sneeze sounds like «خخخ» and the giant kneels with Dino on top. All motion is a function of t. */
export const JM_FPS = 30;
export const JM_DURATION_S = 32.2;
const FPS = JM_FPS;
const A = (p: string) => staticFile(p);
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const R = (x: number, pts: [number, number][], ease?: (n: number) => number) =>
  interpolate(x, pts.map((p) => p[0]), pts.map((p) => p[1]), {...CL, easing: ease});
const sp = (x: number, t0: number, damping = 12, stiffness = 160) =>
  x < t0 ? 0 : spring({frame: (x - t0) * FPS, fps: FPS, config: {damping, stiffness}});
const pop = (x: number, t0: number, t1: number) => (x < t0 || x > t1 ? 0 : sp(x, t0, 11, 190) * R(x, [[t1 - 0.2, 1], [t1, 0]]));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const inW = (x: number, a: number, b: number) => x >= a && x < b;
const OUT = Easing.out(Easing.cubic), INOUT = Easing.inOut(Easing.cubic), IN = Easing.in(Easing.quad);
const arc = (a: [number, number], b: [number, number], k: number, h = 160): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * h];

/* ----------------------------- beats (single source of truth) ----------------------------- */
const GND = 1600;
const CX = -430, MX = 330, GX = 1260; // calf, medium, giant (x of the hump)
const WIDE = 3.0;
const TROUGH_X = camelMouth({x: GX, y: GND, s: 1.55, neck: -34, lips: 1})[0] + 30;
const BOB_W = TROUGH_X - 240;
const POURS = [3.5, 5.1, 6.2]; // Bob pours into the giant's trough
const SLURPS = [4.25, 5.75];
const SUCK = 6.62, SPIT_BACK = 7.3, LAND = 7.5;
const CALF0 = 7.9;
const JUMP = 9.4, CLIMB = 10.4, SHAKE = 12.0, FLING = 12.3;
const ROPE = 13.0, SPIT = 13.95;
const LESSON = 15.4, KHH = 16.0, K_GIANT = 16.3, K_MED = 16.8, K_CALF = 17.2, STAND_UP = 18.0;
const TRY = 18.6, TRY1 = 18.9, TRY2 = 20.2, CALF_K = 20.45, SIT = 20.95, CALF_UP = 21.2, CALF_GO = 21.6, BOB_FALL = 22.7;
const RIDE = 23.0, RISE = 23.3, SNEEZE = 24.9, BURST = 26.2, CRASH = 27.3, END = 29.2;

/* ----------------------------- audio ----------------------------- */
type Cue = {f: string; t: number; vol: number; dur?: number};
const S = (n: string) => `ep_jamal/sfx/${n}.mp3`, V = (n: string) => `ep_jamal/vox/${n}.mp3`, M = (n: string) => `ep_mukayyif/sfx/${n}.mp3`;
const FJ = (n: string) => `ep_finjan/sfx/${n}.mp3`, GH = (n: string) => `ep_ghanima/sfx/${n}.mp3`;
const SFX: Cue[] = [
  {f: S('wind'), t: 0, vol: 0.25, dur: 10}, {f: S('wind'), t: 10, vol: 0.2, dur: 10}, {f: S('wind'), t: 20, vol: 0.22, dur: 9.2},
  // reveal
  {f: S('bleat'), t: 0.12, vol: 0.85}, {f: V('bob_aww_cut'), t: 0.38, vol: 0.75}, {f: M('pop'), t: 0.45, vol: 0.4},
  {f: FJ('whip'), t: 0.88, vol: 0.7}, {f: S('chew'), t: 1.1, vol: 0.5, dur: 0.7},
  {f: FJ('whip'), t: 1.68, vol: 0.7}, {f: S('groan_big'), t: 2.1, vol: 0.7}, {f: S('dun'), t: 2.78, vol: 0.9}, {f: V('bob_gulp'), t: 2.95, vol: 0.85},
  {f: S('bell'), t: WIDE + 0.05, vol: 0.5},
  // watering x3
  {f: S('slurp'), t: SLURPS[0], vol: 0.85}, {f: V('bob_huh'), t: 4.8, vol: 0.9},
  {f: S('slurp'), t: SLURPS[1], vol: 0.9}, {f: V('bob_huh'), t: 6.05, vol: 0.9},
  {f: S('slurp'), t: 6.35, vol: 0.8}, {f: S('suck'), t: SUCK, vol: 0.9}, {f: S('chew'), t: 6.9, vol: 0.6, dur: 0.4},
  {f: S('spit'), t: SPIT_BACK, vol: 0.8}, {f: S('splat'), t: LAND, vol: 0.8}, {f: S('drip'), t: LAND + 0.15, vol: 0.6},
  // Dino + calf
  {f: FJ('sip'), t: 8.3, vol: 0.6}, {f: S('bleat'), t: 8.55, vol: 0.7}, {f: GH('sparkle'), t: 8.6, vol: 0.35}, {f: V('dino_hmm'), t: 8.75, vol: 0.85},
  // attempt 1: jump
  {f: V('bob_hup'), t: JUMP, vol: 0.9}, {f: S('jump'), t: JUMP, vol: 0.6}, {f: S('fall'), t: 9.92, vol: 0.8}, {f: V('bob_ow'), t: 9.98, vol: 0.9},
  // attempt 2: climb the leg, shaken off
  {f: S('climb'), t: CLIMB + 0.05, vol: 0.7}, {f: S('groan_big'), t: 11.75, vol: 0.55}, {f: S('shake'), t: SHAKE, vol: 0.9},
  {f: S('fling'), t: FLING, vol: 0.75}, {f: S('fall'), t: 12.8, vol: 0.8}, {f: V('bob_ow'), t: 12.85, vol: 0.9},
  // attempt 3: rope, spit
  {f: V('bob_strain'), t: 13.15, vol: 0.85}, {f: S('groan_med'), t: 13.6, vol: 0.6},
  {f: S('spit'), t: SPIT, vol: 0.9}, {f: S('splat'), t: SPIT + 0.22, vol: 0.85}, {f: V('bob_eww'), t: SPIT + 0.4, vol: 0.9},
  {f: V('bob_sigh'), t: 14.75, vol: 0.8},
  // lesson
  {f: V('dino_khh'), t: KHH, vol: 1.0},
  {f: S('thump_big'), t: K_GIANT + 0.42, vol: 0.9}, {f: S('dust'), t: K_GIANT + 0.45, vol: 0.5},
  {f: S('thump_med'), t: K_MED + 0.35, vol: 0.8}, {f: S('thump_small'), t: K_CALF + 0.3, vol: 0.8},
  {f: V('bob_wow'), t: 17.5, vol: 0.9}, {f: FJ('bulb'), t: 17.9, vol: 0.55},
  {f: S('groan_big'), t: STAND_UP, vol: 0.55}, {f: S('groan_med'), t: STAND_UP + 0.15, vol: 0.45},
  // Bob tries
  {f: V('bob_khh'), t: TRY, vol: 0.95}, {f: M('boing'), t: 19.4, vol: 0.25},
  {f: S('thump_small'), t: CALF_K + 0.3, vol: 0.8}, {f: S('bleat'), t: CALF_K + 0.35, vol: 0.6},
  {f: V('bob_yay'), t: SIT + 0.05, vol: 0.9}, {f: S('bell'), t: CALF_GO, vol: 0.45}, {f: S('bleat'), t: CALF_GO + 0.2, vol: 0.6},
  {f: V('bob_huh'), t: 22.35, vol: 0.9}, {f: S('fall'), t: BOB_FALL + 0.15, vol: 0.85},
  // finale
  {f: V('dino_proud'), t: RIDE + 0.15, vol: 0.9}, {f: S('groan_big'), t: RISE, vol: 0.7}, {f: S('sparkle'), t: 24.2, vol: 0.5},
  {f: S('dust'), t: 24.6, vol: 0.55}, {f: V('bob_sneeze_cut'), t: SNEEZE, vol: 1.0},
  {f: S('thump_big'), t: BURST + 0.3, vol: 0.95}, {f: S('fling'), t: BURST + 0.33, vol: 0.8}, {f: V('dino_whoa'), t: BURST + 0.38, vol: 0.9},
  {f: S('sand_crash'), t: CRASH, vol: 0.9}, {f: V('bob_oops'), t: 27.6, vol: 0.9}, {f: V('bob_laugh'), t: 28.3, vol: 0.8},
  {f: V('dino_grr'), t: 28.75, vol: 0.9},
  {f: M('whoosh'), t: END, vol: 0.5}, {f: M('jingle'), t: END + 0.1, vol: 0.6},
];
POURS.forEach((t0) => SFX.push({f: S('pour_water'), t: t0 + 0.08, vol: 0.75}));
const MUSIC: {f: string; t: number; end: number; vol: number}[] = [
  {f: 'ep_jamal/music/reveal.mp3', t: 0, end: WIDE, vol: 0.45},
  {f: 'ep_jamal/music/main.mp3', t: WIDE, end: LESSON, vol: 0.4},
  {f: 'ep_jamal/music/mid.mp3', t: STAND_UP + 0.4, end: RIDE, vol: 0.4},
  {f: 'ep_jamal/music/end.mp3', t: RIDE + 0.1, end: END + 0.2, vol: 0.42},
];

/* ----------------------------- sets ----------------------------- */
const Sky: React.FC<{frame: number}> = ({frame}) => (
  <g>
    <defs>
      <linearGradient id="jmsky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5fa8d8" /><stop offset="0.55" stopColor="#f6c98a" /><stop offset="1" stopColor="#f7a764" />
      </linearGradient>
      <radialGradient id="jmsun"><stop offset="0" stopColor="#fff6c8" /><stop offset="0.35" stopColor="#ffe08a" stopOpacity={0.9} /><stop offset="1" stopColor="#ffd06a" stopOpacity={0} /></radialGradient>
    </defs>
    <rect x={-3000} y={-2600} width={8000} height={4300} fill="url(#jmsky)" />
    <circle cx={1500} cy={520} r={330} fill="url(#jmsun)" />
    <circle cx={1500} cy={520} r={110} fill="#fff3c0" />
    {[0, 1, 2].map((i) => {
      const x = ((frame * (0.6 + i * 0.2) + i * 900) % 4200) - 1600;
      return <path key={i} d={`M ${x} ${250 + i * 160} q 60 -60 130 -10 q 50 -40 110 10 q 60 -10 60 30 l -300 0 z`} fill="#ffffff" opacity={0.7} />;
    })}
  </g>
);
const FarDunes: React.FC = () => (
  <g>
    <path d="M -3000 1300 C -2400 1080, -1800 1220, -1200 1150 C -600 1080, -100 1250, 500 1140 C 1100 1040, 1700 1220, 2300 1130 C 2900 1060, 3600 1200, 4200 1150 L 4200 2000 L -3000 2000 Z" fill="#e9b36d" />
    <path d="M -3000 1420 C -2200 1300, -1500 1430, -800 1350 C -100 1280, 600 1440, 1300 1360 C 2000 1280, 2800 1420, 4200 1360 L 4200 2000 L -3000 2000 Z" fill="#e2a45b" />
  </g>
);
const Palm: React.FC<{x: number; y: number; s?: number; frame: number}> = ({x, y, s = 1, frame}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round" strokeLinecap="round">
    <path d="M -10 0 C -14 -150, 4 -300, 30 -420 L 52 -416 C 30 -300, 16 -150, 18 0 Z" fill="#8a5a2c" stroke={INK} strokeWidth={8} />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${-6 + i * 1} ${-60 - i * 72} l 26 8`} stroke="#5e3a18" strokeWidth={6} />)}
    {[-150, -105, -60, -15, 30, 75, 120, 165].map((a, i) => {
      const sw = Math.sin(frame / 25 + i) * 4;
      return <path key={i} transform={`rotate(${a + sw} 42 -424)`} d="M 42 -424 C 92 -440, 150 -420, 200 -380 C 150 -396, 96 -404, 42 -410 Z" fill={i % 2 ? '#3f8f3a' : '#57a84a'} stroke={INK} strokeWidth={7} />;
    })}
    <circle cx={34} cy={-400} r={12} fill="#c0702a" stroke={INK} strokeWidth={5} /><circle cx={54} cy={-396} r={12} fill="#c0702a" stroke={INK} strokeWidth={5} />
  </g>
);
const Tent: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
    <path d="M -360 0 L -330 -230 L -120 -300 L 120 -300 L 330 -230 L 360 0 Z" fill="#2b2420" stroke={INK} strokeWidth={9} />
    <rect x={-345} y={-120} width={690} height={46} fill="#a3202a" stroke={INK} strokeWidth={6} />
    {Array.from({length: 11}).map((_, i) => <path key={i} d={`M ${-330 + i * 62} -97 l 16 -14 l 16 14 l -16 14 z`} fill="#f3e6cf" />)}
    <path d="M -100 0 L -100 -200 L 100 -200 L 100 0 Z" fill="#5a2a1a" stroke={INK} strokeWidth={8} />
    <path d="M -100 -200 L 0 -150 L 100 -200" stroke="#f3e6cf" strokeWidth={8} fill="none" />
    {[-330, 0, 330].map((px, i) => <path key={i} d={`M ${px} -300 L ${px} -340`} stroke="#6b4a2a" strokeWidth={10} />)}
  </g>
);
const Ground: React.FC = () => (
  <g>
    <rect x={-3000} y={GND - 40} width={8000} height={1400} fill="#f0c27e" />
    <path d={`M -3000 ${GND - 40} C -2000 ${GND - 70}, -1000 ${GND - 20}, 0 ${GND - 50} C 1000 ${GND - 80}, 2000 ${GND - 30}, 4200 ${GND - 50} L 4200 ${GND + 10} L -3000 ${GND + 10} Z`} fill="#f0c27e" />
    {Array.from({length: 26}).map((_, i) => {
      const x = -2400 + i * 230 + random(`rp${i}`) * 80, y = GND + 60 + random(`rpy${i}`) * 260;
      return <path key={i} d={`M ${x} ${y} q 40 -16 80 0 q 40 16 80 0`} stroke="#d9a35e" strokeWidth={7} fill="none" strokeLinecap="round" />;
    })}
    {/* fence behind the camels */}
    {Array.from({length: 22}).map((_, i) => <rect key={i} x={-1500 + i * 180} y={GND - 260} width={20} height={230} fill="#8a5a2c" stroke={INK} strokeWidth={5} />)}
    <path d={`M -1500 ${GND - 220} L 2400 ${GND - 220} M -1500 ${GND - 130} L 2400 ${GND - 130}`} stroke="#6b4a2a" strokeWidth={10} />
  </g>
);
const Trough: React.FC<{x: number; w: number; water: number}> = ({x, w, water}) => (
  <g strokeLinejoin="round">
    <path d={`M ${x - w / 2} ${GND - 90} L ${x + w / 2} ${GND - 90} L ${x + w / 2 - 20} ${GND - 4} L ${x - w / 2 + 20} ${GND - 4} Z`} fill="#8b939c" stroke={INK} strokeWidth={9} />
    {water > 0.02 && <rect x={x - w / 2 + 14} y={GND - 90 + 8 + (1 - water) * 50} width={w - 28} height={10} rx={5} fill="#58b6ef" stroke={INK} strokeWidth={4} />}
    <path d={`M ${x - w / 2 + 16} ${GND - 70} L ${x + w / 2 - 16} ${GND - 70}`} stroke="#ffffff" strokeWidth={5} opacity={0.4} />
  </g>
);
const Bucket: React.FC<{x: number; y: number; tilt: number; water: number}> = ({x, y, tilt, water}) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`} strokeLinejoin="round" strokeLinecap="round">
    <path d="M -30 -6 C -30 -60, 30 -60, 30 -6" stroke={INK} strokeWidth={6} fill="none" />
    <path d="M -36 0 L 36 0 L 28 78 L -28 78 Z" fill="#b8c0c8" stroke={INK} strokeWidth={8} />
    {water > 0.05 && <ellipse cx={0} cy={6} rx={30} ry={6} fill="#58b6ef" stroke={INK} strokeWidth={3} />}
    <path d="M -32 24 L 32 24" stroke="#8b939c" strokeWidth={6} />
  </g>
);
const Water: React.FC<{a: [number, number]; b: [number, number]; head: number; tail: number}> = ({a, b, head, tail}) => {
  if (head <= tail + 0.01) return null;
  const pt = (u: number) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u * u)];
  const pts = Array.from({length: 12}).map((_, i) => pt(lerp(tail, head, i / 11)));
  const d = 'M ' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ');
  return <g fill="none" strokeLinecap="round"><path d={d} stroke={INK} strokeWidth={22} /><path d={d} stroke="#58b6ef" strokeWidth={14} /></g>;
};
const Ghutra: React.FC<{x: number; y: number; rot: number; s?: number}> = ({x, y, rot, s = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <defs><ShemaghPattern id="jmgh" /></defs>
    <path d="M -90 -30 C -40 -60, 50 -60, 90 -30 L 70 50 C 20 30, -20 30, -70 50 Z" fill="url(#jmgh)" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M -60 -36 C -20 -50, 30 -50, 60 -36" stroke={INK} strokeWidth={9} fill="none" />
  </g>
);
const Dust: React.FC<{x: number; y: number; k: number; w?: number}> = ({x, y, k, w = 1}) => k <= 0 || k >= 1 ? null : (
  <g opacity={1 - k}>
    {Array.from({length: 8}).map((_, i) => {
      const side = i % 2 ? 1 : -1, d = (60 + i * 25) * w * (0.3 + k);
      return <circle key={i} cx={x + side * d} cy={y - 20 - k * 60 - (i % 3) * 20} r={(40 + i * 6) * w * (1 - k * 0.4)} fill="#f6dcaa" stroke={INK} strokeWidth={5} />;
    })}
  </g>
);
const Goo: React.FC<{x: number; y: number; p: number; frame: number}> = ({x, y, p, frame}) => p <= 0.01 ? null : (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    <path d="M -70 -40 C -40 -80, 50 -70, 70 -30 C 90 10, 60 40, 40 30 C 36 70, 20 80, 14 50 C 6 90, -10 90, -14 50 C -40 60, -86 20, -70 -40 Z" fill="#cfe8a8" stroke={INK} strokeWidth={6} opacity={0.92} />
    <ellipse cx={-20} cy={-30} rx={16} ry={9} fill="#ffffff" opacity={0.7} />
    <path d={`M 14 ${60 + (frame % 20)} l 0 10`} stroke="#cfe8a8" strokeWidth={10} strokeLinecap="round" />
  </g>
);
const Drips: React.FC<{x: number; y: number; frame: number; p: number}> = ({x, y, frame, p}) => p <= 0.01 ? null : (
  <g opacity={p}>
    {[-90, -30, 40, 100].map((dx, i) => {
      const ph = ((frame + i * 7) % 18) / 18;
      return <path key={i} d={`M ${x + dx} ${y + ph * 120} c -8 14, -6 22, 0 22 c 6 0, 8 -8, 0 -22 z`} fill="#58b6ef" stroke={INK} strokeWidth={3} opacity={1 - ph} />;
    })}
  </g>
);
const Vein: React.FC<{x: number; y: number; p: number}> = ({x, y, p}) => p <= 0.01 ? null : (
  <g transform={`translate(${x} ${y}) scale(${p})`} stroke="#e02a2a" strokeWidth={10} strokeLinecap="round" fill="none">
    <path d="M -30 -10 Q -10 -10 -10 -30 M 10 -30 Q 10 -10 30 -10 M 30 10 Q 10 10 10 30 M -10 30 Q -10 10 -30 10" />
  </g>
);

/* ----------------------------- camera ----------------------------- */
type Shot = {z: number; cx: number; cy: number; shake?: number};
const camera = (t: number): Shot => {
  if (t < 0.9) return {z: R(t, [[0, 2.3], [0.9, 2.45]]), cx: -560, cy: 1350};
  if (t < 1.15) return {z: 1.7, cx: R(t, [[0.9, -560], [1.15, MX - 360]], IN), cy: R(t, [[0.9, 1350], [1.15, 1060]])};
  if (t < 1.68) return {z: R(t, [[1.15, 1.7], [1.68, 1.78]]), cx: MX - 360, cy: 1060};
  if (t < 1.95) return {z: 1.6, cx: R(t, [[1.68, MX - 360], [1.95, GX - 140]], IN), cy: R(t, [[1.68, 1060], [1.95, 1330]])};
  if (t < WIDE) return {z: R(t, [[1.95, 1.6], [WIDE, 1.15]], INOUT), cx: GX - 300, cy: R(t, [[1.95, 1330], [2.75, 640]], INOUT), shake: inW(t, 2.78, 3.0) ? 8 : 0};
  if (t < 3.35) return {z: 0.58, cx: 420, cy: 1250};
  if (t < CALF0) return {z: R(t, [[3.35, 0.95], [CALF0, 1.03]]), cx: (BOB_W + GX) / 2 - 150, cy: 1190, shake: inW(t, LAND, LAND + 0.2) ? 6 : 0};
  if (t < 9.0) return {z: R(t, [[CALF0, 1.45], [9.0, 1.55]]), cx: -560, cy: 1280};
  if (t < ROPE) return {z: 0.92, cx: 900, cy: 1200, shake: inW(t, SHAKE, FLING) ? 6 : 0};
  if (t < LESSON) return {z: R(t, [[ROPE, 1.25], [LESSON, 1.35]]), cx: -200, cy: 1200};
  if (t < TRY2) return {z: 0.56, cx: 430, cy: 1260, shake: (inW(t, K_GIANT + 0.42, K_GIANT + 0.7) ? 14 : 0) + (inW(t, K_MED + 0.35, K_MED + 0.55) ? 6 : 0)};
  if (t < RIDE) return {z: R(t, [[TRY2, 1.25], [RIDE, 1.32]]), cx: -330, cy: 1200};
  if (t < SNEEZE) return {z: R(t, [[RIDE, 0.7], [SNEEZE, 0.6]]), cx: 1060, cy: R(t, [[RIDE, 1200], [24.4, 1000]], INOUT)};
  if (t < BURST) return {z: R(t, [[SNEEZE, 1.6], [BURST, 1.85]]), cx: 760, cy: 1110, shake: t > BURST - 0.05 ? 10 : 0};
  if (t < CRASH + 0.4) return {z: 0.62, cx: R(t, [[BURST, 980], [CRASH, 600]], INOUT), cy: 1200, shake: inW(t, BURST + 0.3, BURST + 0.55) ? 14 : inW(t, CRASH, CRASH + 0.2) ? 10 : 0};
  return {z: R(t, [[CRASH + 0.4, 0.86], [END, 0.92]]), cx: 520, cy: 1260};
};

/* ----------------------------- the scene ----------------------------- */
const Scene: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const blink = (seed: number) => (frame + seed) % 97 < 3;
  const idleChew = (k: number) => (Math.sin(frame / 4 + k) + 1) / 2 * 0.7;
  // ---------- camels ----------
  const kneelAt = (t0: number, up: number, dur = 0.5) => (t < up ? R(t, [[t0, 0], [t0 + dur, 1]], INOUT) : R(t, [[up, 1], [up + 0.5, 0]], INOUT));
  // giant
  let gNeck = 0, gLips = 0, gEyes: CamelProps['eyes'] = 'half', gKneel = kneelAt(K_GIANT, STAND_UP), gLeg = 0, gChew = idleChew(0);
  if (inW(t, 2.4, 3.0)) { gNeck = -18 * R(t, [[2.4, 0], [2.75, 1]], OUT); gEyes = 'normal'; }
  const slurpPose = (t0: number) => R(t, [[t0 - 0.25, 0], [t0, 1], [t0 + 0.35, 1], [t0 + 0.6, 0]], INOUT);
  const sl = Math.max(slurpPose(SLURPS[0]), slurpPose(SLURPS[1]));
  gNeck += -34 * sl; gLips = Math.max(gLips, sl);
  if (inW(t, 6.2, 7.5)) { gNeck = -40 * R(t, [[6.2, 0], [6.35, 1]]) + 26 * R(t, [[6.5, 0], [6.62, 1]]) - 14 * R(t, [[7.15, 0], [7.3, 1]]); gLips = 1; gEyes = 'happy'; }
  if (inW(t, 7.5, 7.9)) { gEyes = 'happy'; gNeck = R(t, [[7.5, -14], [7.9, 0]]); }
  if (inW(t, 11.7, FLING)) { gNeck = -22 * R(t, [[11.7, 0], [11.95, 1]]); gEyes = 'normal'; }
  if (inW(t, SHAKE, FLING + 0.1)) gLeg = Math.sin(frame * 2.7) * 46;
  if (inW(t, KHH, K_GIANT + 0.5)) gEyes = 'shock';
  if (inW(t, TRY1, TRY2)) gEyes = 'half';
  // finale: Dino rides; burst kneels it hard
  if (t >= RIDE) {
    gKneel = t < BURST + 0.05 ? R(t, [[RISE, 1], [RISE + 0.8, 0]], INOUT) : R(t, [[BURST + 0.05, 0], [BURST + 0.3, 1]], IN);
    gEyes = t > BURST ? 'shock' : 'normal';
    if (t > CRASH) gEyes = 'happy';
  }
  const giant: CamelProps = {x: GX, y: GND, s: 1.55, kneel: gKneel, neck: gNeck, chew: gChew, lips: gLips, eyes: gEyes, blink: blink(7) && gEyes !== 'shock', saddle: true, legShake: gLeg, body: '#c8945a', shade: '#a2703e', bell: frame / 6, uid: 'gi'};
  // medium
  let mNeck = 0, mLips = 0, mEyes: CamelProps['eyes'] = 'half';
  const mKneel = t >= RIDE ? 0 : kneelAt(K_MED, STAND_UP + 0.15, 0.45);
  if (inW(t, 1.15, 1.68)) mEyes = 'half';
  if (inW(t, ROPE, LESSON)) {
    mNeck = -6 * R(t, [[ROPE, 0], [13.5, 1]]) + 4 * Math.sin(frame * 1.3) * (t < 13.7 ? 1 : 0);
    if (t > 13.6) { mNeck = lerp(-6, 4, R(t, [[13.6, 0], [13.85, 1]])); mLips = R(t, [[13.7, 0], [13.9, 1], [14.1, 1], [14.25, 0]]); mEyes = t < 14.1 ? 'angry' : 'happy'; }
  }
  if (inW(t, KHH, K_MED + 0.4)) mEyes = 'shock';
  const medium: CamelProps = {x: MX, y: GND, s: 1.0, kneel: mKneel, neck: mNeck, chew: idleChew(2), lips: mLips, eyes: mEyes, blink: blink(41), bell: frame / 5 + 1, uid: 'me'};
  // calf
  let cX = CX, cKneel = t < TRY ? kneelAt(K_CALF, STAND_UP + 0.3, 0.3) : 0, cNeck = 0, cWalk = 0, cEyes: CamelProps['eyes'] = 'normal';
  if (inW(t, 8.15, 8.55)) { cNeck = -26 * R(t, [[8.15, 0], [8.3, 1], [8.45, 1], [8.55, 0]]); }
  if (inW(t, 8.45, 9.0) || t < 0.9) cEyes = 'happy';
  if (t >= TRY) {
    cKneel = t < CALF_UP ? R(t, [[CALF_K, 0], [CALF_K + 0.3, 1]], INOUT) : R(t, [[CALF_UP, 1], [CALF_UP + 0.35, 0]], OUT);
    if (t >= CALF_GO) { cX = CX - 520 * R(t, [[CALF_GO, 0], [22.4, 1]], Easing.in(Easing.sin)); cWalk = (t - CALF_GO) * 16; cEyes = 'happy'; }
    if (t >= 22.4) { cX = CX - 520; cWalk = 0; }
    if (t >= RIDE) { cX = 40; cEyes = t > CRASH ? 'happy' : 'normal'; }
  }
  if (inW(t, KHH, K_CALF + 0.3)) cEyes = 'shock';
  const calf: CamelProps = {x: cX, y: GND, s: 0.5, head: 1.55, kneel: cKneel, neck: cNeck, chew: idleChew(4) * 0.4, eyes: cEyes, blink: blink(63) && cEyes === 'normal', walk: cWalk, body: '#f2dab0', shade: '#d6b27a', bell: frame / 4, uid: 'ca'};

  const seatCalf = {...calf, x: CX, kneel: t < CALF_GO ? cKneel : 0, walk: 0};
  const SEAT_Y = camelSaddle(seatCalf)[1] + 60;
  // ---------- Bob ----------
  let bobX = 600, bobY = GND, armR = 0, armL = 0, bobRot = 0, bobSquash = 1 + Math.sin(frame / 9) * 0.01, bobFlip = false, bobShiver = 0;
  let bobEyes: Eyes = 'normal', bobMouth: 'auto' | 'sad' | 'open' | 'grin' | 'flat' = 'auto', outfit: 'shemagh' | 'plain' = 'shemagh';
  if (t < 0.9) { bobX = 300; bobEyes = 'happy'; }
  if (inW(t, 1.95, WIDE)) { bobX = GX - 420; bobEyes = 'shock'; bobMouth = 'open'; }
  // watering
  const pourK = (t0: number) => R(t, [[t0, 0], [t0 + 0.18, 1], [t0 + 0.5, 1], [t0 + 0.65, 0]], INOUT);
  let bucketTilt = 0;
  if (inW(t, WIDE, CALF0)) {
    bobX = BOB_W; armR = 70;
    POURS.forEach((t0, i) => { if (i < 2) bucketTilt = Math.max(bucketTilt, pourK(t0) * 95); });
    if (inW(t, 6.2, 6.62)) bucketTilt = 60 * R(t, [[6.2, 0], [6.3, 1]]);
    if (inW(t, 4.75, 5.1) || inW(t, 6.0, 6.2)) bobEyes = 'shock';
    if (t > 5.75) bobEyes = 'shock';
    if (t >= SUCK) { bobEyes = 'shock'; bobMouth = 'open'; }
    if (t >= LAND) { bobEyes = 'normal'; bobMouth = 'flat'; armR = R(t, [[LAND, 70], [LAND + 0.2, 10]]); }
  }
  if (inW(t, SUCK, LAND)) outfit = 'plain';
  // attempts
  if (inW(t, 9.0, ROPE)) {
    bobX = 800; bobEyes = 'angry'; bobMouth = 'flat';
    const j = R(t, [[JUMP, 0], [JUMP + 0.5, 1]]);
    if (inW(t, JUMP, 9.92)) { bobY = GND - Math.sin(j * Math.PI) * 330; armL = 150; armR = 150; bobEyes = 'normal'; bobMouth = 'grin'; }
    if (inW(t, 9.92, CLIMB)) { bobSquash = 1 + 0.3 * Math.sin(R(t, [[9.92, 0], [10.25, 1]]) * Math.PI); bobEyes = 'dizzy'; bobMouth = 'open'; }
    if (inW(t, CLIMB, FLING)) {
      const legX = GX + (-108 * 1.55) + gLeg * 1.55;
      const c = R(t, [[CLIMB, 0], [11.7, 1]]);
      bobX = lerp(800, legX + 40, R(t, [[CLIMB, 0], [CLIMB + 0.25, 1]]));
      bobY = GND - (c * 430 + Math.sin(c * 20) * 12);
      armL = 165; armR = 165; bobEyes = 'angry'; bobMouth = 'grin';
      if (t > SHAKE) { bobShiver = Math.sin(frame * 2.7) * 30; bobEyes = 'shock'; bobMouth = 'open'; }
    }
    if (inW(t, FLING, ROPE)) {
      const k = R(t, [[FLING, 0], [12.8, 1]]);
      const p = arc([GX - 128, GND - 430], [640, GND], k, 380);
      bobX = p[0]; bobY = p[1]; bobRot = -360 * k; armL = 140; armR = 140; bobEyes = 'dizzy'; bobMouth = 'open';
      if (t > 12.8) { bobRot = 0; bobSquash = 1 + 0.3 * Math.sin(R(t, [[12.8, 0], [13.0, 1]]) * Math.PI); }
    }
  }
  // rope + spit
  if (inW(t, ROPE, LESSON)) {
    bobX = -330; armR = 80; bobRot = -10 - 3 * Math.sin(frame * 1.4); bobEyes = 'angry'; bobMouth = 'grin';
    if (t > 13.75) { bobRot = 0; bobEyes = 'shock'; bobMouth = 'open'; }
    if (t > SPIT + 0.22) { bobEyes = 'closed'; bobMouth = 'flat'; armR = R(t, [[SPIT + 0.22, 80], [SPIT + 0.4, 0]]); }
    if (t > 14.6) { bobSquash = lerp(1, 1.12, R(t, [[14.6, 0], [14.9, 1]])); bobMouth = 'sad'; }
  }
  // lesson
  if (inW(t, LESSON, TRY)) {
    bobX = 760; bobEyes = 'normal';
    if (t > KHH) { bobEyes = 'shock'; bobMouth = 'open'; }
    if (t > 17.45) { bobEyes = 'star'; bobMouth = 'grin'; }
  }
  // Bob tries
  if (inW(t, TRY, RIDE)) {
    bobX = 760; armR = 20;
    if (inW(t, TRY1 - 0.1, TRY1 + 0.6) || inW(t, TRY2 - 0.1, TRY2 + 0.5)) { bobMouth = 'open'; armL = 40; }
    if (inW(t, TRY1 + 0.6, TRY2)) { bobEyes = 'normal'; bobMouth = 'flat'; }
    if (t >= TRY2) bobX = -330;
    if (t >= CALF_K + 0.3) { bobEyes = 'happy'; bobMouth = 'grin'; }
    if (t >= SIT) { bobX = CX + 30; bobY = SEAT_Y + 90 - (t < SIT + 0.25 ? 120 * Math.sin(R(t, [[SIT, 0], [SIT + 0.25, 1]]) * Math.PI) : 0); armL = 60; armR = 60; }
    if (t >= 22.3) { bobEyes = 'normal'; bobMouth = 'flat'; }
    if (t >= BOB_FALL) { bobY = lerp(SEAT_Y + 90, GND, R(t, [[BOB_FALL, 0], [BOB_FALL + 0.2, 1]], IN)); bobSquash = 1 + 0.25 * Math.sin(R(t, [[BOB_FALL + 0.15, 0], [BOB_FALL + 0.45, 1]]) * Math.PI); bobEyes = 'dizzy'; }
  }
  // finale
  if (t >= RIDE) {
    bobX = 760; bobEyes = 'normal'; bobMouth = 'flat';
    if (inW(t, RIDE, SNEEZE)) { bobEyes = t > RISE + 0.6 ? 'star' : 'normal'; bobMouth = t > RISE + 0.6 ? 'open' : 'flat'; }
    if (inW(t, SNEEZE, BURST)) {
      const b = R(t, [[SNEEZE, 0], [BURST - 0.1, 1]]);
      bobRot = -10 * b; bobEyes = 'closed'; bobMouth = 'open'; bobSquash = 1 - 0.06 * b;
    }
    if (inW(t, BURST, BURST + 0.4)) { bobRot = 14 * (1 - R(t, [[BURST, 0], [BURST + 0.4, 1]])); bobEyes = 'closed'; bobMouth = 'open'; bobSquash = 1.15; }
    if (t >= 27.4) { armR = 155; bobEyes = 'shock'; bobMouth = 'flat'; }
    if (t >= 28.2) { armR = R(t, [[28.2, 155], [28.35, 30]]); bobEyes = 'happy'; bobMouth = 'grin'; bobSquash = 1 + 0.05 * Math.sin(frame * 1.5); }
  }
  // ---------- Dino ----------
  let dX = -700, dY = GND, dFlip = true, dEyes: Eyes = 'happy', dTalk = 0, dRot = 0, dScale = 1.0, dVisible = t >= CALF0 && t < 9.0;
  if (dVisible) { dX = CX - 300; dY = GND; dFlip = true; }
  if (inW(t, 0, 0.9)) { dVisible = false; }
  if (inW(t, WIDE, 3.35)) { dVisible = true; dX = -120; dFlip = true; }
  if (inW(t, LESSON, TRY)) {
    dVisible = true; dFlip = true;
    dX = lerp(-900, -160, R(t, [[LESSON, 0], [15.9, 1]], OUT)); dEyes = 'sly';
    if (inW(t, KHH - 0.05, KHH + 1.0)) { dEyes = 'closed'; dTalk = 0.6 + 0.2 * Math.sin(frame * 2); }
    if (t > K_CALF + 0.3) dEyes = 'sly';
  }
  if (inW(t, TRY, TRY2)) { dVisible = true; dX = -160; dEyes = 'sly'; }
  // finale: Dino on the saddle, then catapulted into a dune
  let riding = false;
  if (t >= RIDE) {
    dVisible = true; dScale = 0.78; dFlip = false;
    const sad = camelSaddle(giant);
    if (t < BURST + 0.3) { riding = true; dX = sad[0] + 10; dY = sad[1] + 30; dEyes = t > RISE + 0.4 ? 'closed' : 'happy'; }
    else {
      const k = R(t, [[BURST + 0.3, 0], [CRASH, 1]]);
      const from: [number, number] = [GX + 25, GND - 640];
      const to: [number, number] = [260, GND - 300];
      const p = arc(from, to, k, 520);
      dX = p[0]; dY = p[1]; dRot = -200 * k; dEyes = 'shock'; dTalk = 0.6;
      if (t >= CRASH) { dX = 260; dY = GND - 440; dRot = -180; dTalk = 0; }
      if (t >= 28.6) { dRot = -180 + 180 * R(t, [[28.6, 0], [28.85, 1]], OUT); dY = lerp(GND - 440, GND, R(t, [[28.6, 0], [28.85, 1]], OUT)); dEyes = 'angry'; dTalk = 0.3; }
    }
  }
  // ---------- props ----------
  const handR = (bx: number, by: number, ar: number): [number, number] => {
    const th = (ar * Math.PI) / 180;
    return [bx + (30 * Math.cos(th) + 98 * Math.sin(th) + 30) * 1.2, by + (532 - 30 * Math.sin(th) + 98 * Math.cos(th) - 832) * 1.2];
  };
  const bh = handR(bobX, bobY, armR);
  const trough = {x: TROUGH_X, w: 300};
  let water = 0;
  POURS.forEach((t0, i) => { if (i < 2 && t >= t0 + 0.15) water = R(t, [[t0 + 0.15, 0], [t0 + 0.5, 1]]); });
  if (t >= SLURPS[0] - 0.05 && t < POURS[1]) water = 1 - R(t, [[SLURPS[0], 0], [SLURPS[0] + 0.25, 1]]);
  if (t >= SLURPS[1] - 0.05) water = 1 - R(t, [[SLURPS[1], 0], [SLURPS[1] + 0.25, 1]]);
  const bucketWater = t < 6.35 ? 1 : 0;
  const gMouth = camelMouth(giant), mMouth = camelMouth(medium), halter = camelHalter(medium);
  const front: React.ReactNode[] = [];
  if (inW(t, WIDE, CALF0)) {
    front.push(<Bucket key="bk" x={bh[0]} y={bh[1] - 10} tilt={bucketTilt} water={bucketWater} />);
    POURS.forEach((t0, i) => {
      if (i > 1) return;
      const k = (t - t0) / 0.65;
      if (k > 0.1 && k < 0.95) front.push(<Water key={`w${i}`} a={[bh[0] + 40, bh[1] + 10]} b={[trough.x - 40, GND - 90]} head={R(k, [[0.12, 0], [0.3, 1]])} tail={R(k, [[0.75, 0], [0.92, 1]])} />);
    });
  }
  // ghutra: sucked off, chewed, spat back
  if (inW(t, SUCK, LAND)) {
    const head: [number, number] = [bobX + 10, bobY - 620];
    let g: [number, number], r = 0, s = 1;
    if (t < SUCK + 0.18) { const k = R(t, [[SUCK, 0], [SUCK + 0.18, 1]], IN); g = [lerp(head[0], gMouth[0], k), lerp(head[1], gMouth[1], k)]; r = 40 * k; s = lerp(1, 0.7, k); }
    else if (t < SPIT_BACK) { g = [gMouth[0] - 10, gMouth[1] + 20]; r = 70 + Math.sin(frame * 1.5) * 15; s = 0.6; }
    else { const k = R(t, [[SPIT_BACK, 0], [LAND, 1]]); g = arc([gMouth[0], gMouth[1]], head, k, 120); r = lerp(70, 0, k); s = lerp(0.6, 1, k); }
    front.push(<Ghutra key="gh" x={g[0]} y={g[1]} rot={r} s={s * 1.2} />);
  }
  // rope to the medium camel
  if (inW(t, ROPE, SPIT + 0.22)) {
    const sag = t < 13.75 ? 10 : 60;
    front.push(<path key="rope" d={`M ${bh[0]} ${bh[1]} Q ${(bh[0] + halter[0]) / 2} ${(bh[1] + halter[1]) / 2 + sag} ${halter[0]} ${halter[1]}`} stroke="#7a5228" strokeWidth={10} fill="none" strokeLinecap="round" />);
  }
  // spit glob
  if (inW(t, SPIT, SPIT + 0.22)) {
    const k = R(t, [[SPIT, 0], [SPIT + 0.22, 1]]);
    const p = arc(mMouth, [bobX + 20, bobY - 500], k, 70);
    front.push(<circle key="spit" cx={p[0]} cy={p[1]} r={26} fill="#cfe8a8" stroke={INK} strokeWidth={6} />);
  }
  // Dino's finjan for the calf
  if (inW(t, CALF0, 9.0)) {
    const dh: [number, number] = [dX + 178, dY - 362];
    const cm = camelMouth(calf);
    const k = R(t, [[8.05, 0], [8.2, 1], [8.5, 1], [8.65, 0]]);
    front.push(<Finjan key="cfj" x={lerp(dh[0], cm[0] - 20, k)} y={lerp(dh[1] + 30, cm[1] + 50, k)} rot={-30 * k} fill={t < 8.4 ? 1 : 0} steam={0} frame={frame} />);
  }
  const bobHead: [number, number] = [bobX + 20, bobY - 560];
  const bobEl = (
    <Bob x={bobX} y={bobY} scale={1.2} rot={bobRot} squash={bobSquash} flip={bobFlip} eyes={bobEyes} mouth={bobMouth} shiver={bobShiver}
         armR={armR} armL={armL} outfit={outfit} sweat={inW(t, 5.5, 6.62) ? 1 : 0} uid="jmbob" />
  );
  const dinoEl = dVisible && <Dino x={dX} y={dY} scale={dScale} flip={dFlip} eyes={dEyes} talk={dTalk} rot={dRot} />;
  const climbing = inW(t, CLIMB, FLING);
  const onCalf = inW(t, SIT, CALF_GO + 0.5);
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <Ground />
        <Tent x={-1150} y={GND - 30} />
        <Palm x={-760} y={GND - 60} s={1.3} frame={frame} />
        <Palm x={1880} y={GND - 60} s={1.5} frame={frame} />
        <Trough x={trough.x} w={trough.w} water={water} />
        <Trough x={MX - 470} w={200} water={0.8} />
        <ellipse cx={CX - 290} cy={GND - 20} rx={60} ry={16} fill="#8b939c" stroke={INK} strokeWidth={6} />
        {!riding && <Camel {...giant} />}
        <Camel {...medium} />
        {!onCalf && <Camel {...calf} />}
      </svg>
      {riding && dinoEl}
      {riding && <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}><Camel {...giant} /></svg>}
      {!climbing && !onCalf && bobEl}
      {onCalf && <div style={{position: 'absolute', inset: 0, clipPath: t < CALF_GO + 0.25 ? `polygon(-4000px -4000px, 6000px -4000px, 6000px ${SEAT_Y + 30}px, -4000px ${SEAT_Y + 30}px)` : undefined}}>{bobEl}</div>}
      {onCalf && <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}><Camel {...calf} /></svg>}
      {!riding && t < CRASH && dinoEl}
      {climbing && bobEl}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {front}
        <Dust x={GX} y={GND} k={R(t, [[K_GIANT + 0.4, 0], [K_GIANT + 1.1, 1]])} w={1.6} />
        <Dust x={MX} y={GND} k={R(t, [[K_MED + 0.33, 0], [K_MED + 0.9, 1]])} w={1.1} />
        <Dust x={CX} y={GND} k={R(t, [[K_CALF + 0.28, 0], [K_CALF + 0.7, 1]])} w={0.6} />
        <Dust x={GX} y={GND} k={R(t, [[BURST + 0.3, 0], [BURST + 1.0, 1]])} w={1.6} />
        <Dust x={bobX} y={GND} k={R(t, [[BOB_FALL + 0.15, 0], [BOB_FALL + 0.7, 1]])} w={0.7} />
        <Dust x={640} y={GND} k={R(t, [[12.8, 0], [13.3, 1]])} w={0.7} />
        <Dust x={800} y={GND} k={R(t, [[9.92, 0], [10.4, 1]])} w={0.7} />
        {/* sand blowing into Bob's face */}
        {inW(t, 24.5, SNEEZE + 0.6) && Array.from({length: 14}).map((_, i) => {
          const ph = ((frame * 2 + i * 5) % 30) / 30;
          return <circle key={i} cx={1500 - ph * 760} cy={GND - 520 + Math.sin(i * 2.1 + ph * 6) * 50} r={5} fill="#d9a35e" opacity={0.9} />;
        })}
        <Goo x={bobHead[0] + 30} y={bobHead[1] + 70} p={inW(t, SPIT + 0.22, LESSON) ? sp(t, SPIT + 0.22, 9, 220) : 0} frame={frame} />
        <Drips x={bobHead[0]} y={bobHead[1] - 60} frame={frame} p={inW(t, LAND, 9.9) ? 1 : 0} />
        {t >= CRASH && t < 28.6 && <Dust x={260} y={GND - 40} k={R(t, [[CRASH, 0], [CRASH + 0.6, 1]])} w={1} />}
        {/* emotes */}
        <Heart x={-560} y={1080} p={pop(t, 0.4, 0.95)} frame={frame} />
        <Heart x={CX - 120} y={GND - 520} p={pop(t, 8.55, 9.0)} frame={frame} />
        <QMark x={bobHead[0] + 60} y={bobHead[1] - 150} p={Math.max(pop(t, 4.8, 5.1), pop(t, 6.05, 6.25), pop(t, 22.35, BOB_FALL + 0.3))} frame={frame} n={t > 6 && t < 7 ? 2 : 1} />
        <Bulb x={bobHead[0] + 40} y={bobHead[1] - 200} p={pop(t, 17.9, 18.55)} frame={frame} />
        <Sweat x={bobHead[0] + 160} y={bobHead[1] + 20} p={pop(t, 11.0, 12.3)} />
        <ShakeArcs x={GX - 170} y={GND - 120} p={inW(t, SHAKE, FLING) ? 1 : 0} frame={frame} r={120} />
        <DizzyStars x={bobHead[0]} y={bobHead[1] - 80} p={Math.max(inW(t, 9.95, 10.4) ? 1 : 0, inW(t, 12.8, ROPE) ? 1 : 0, t > BOB_FALL + 0.2 && t < RIDE ? 1 : 0)} frame={frame} />
        <Vein x={170} y={GND - 480} p={t > 28.7 ? sp(t, 28.7, 9, 220) : 0} />
        <Vein x={bobHead[0] + 120} y={bobHead[1] - 60} p={pop(t, 9.0, 9.4)} />
      </svg>
      {!riding && t >= CRASH && dinoEl}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {t >= CRASH && <path d={`M -10 ${GND + 240} C 0 ${GND - 60}, 120 ${GND - 200 * (t < 28.6 ? 1 : 0.6)}, 260 ${GND - 200 * (t < 28.6 ? 1 : 0.6)} C 400 ${GND - 200 * (t < 28.6 ? 1 : 0.6)}, 520 ${GND - 60}, 530 ${GND + 240} Z`} fill="#f0c27e" stroke={INK} strokeWidth={9} />}
      </svg>
    </>
  );
};

/* ----------------------------- end card ----------------------------- */
const EndCard: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const card = sp(t, END, 13, 110);
  if (card <= 0) return null;
  const flap = Math.sin(frame / 3) * 14;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1060, transform: `translateY(${(card - 1) * 1100}px)`,
                 background: '#ffe9a8', borderBottom: `10px solid ${INK}`, direction: 'rtl', textAlign: 'center', paddingTop: 220}}>
      <div style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 150, color: INK, lineHeight: 1.2}}>بوب ودينو</div>
      <svg width={640} height={320} viewBox="-320 -170 640 320" style={{marginTop: 20}}>
        {/* teaser: a falcon on a glove + ? */}
        <g transform="translate(-40 10)" strokeLinejoin="round" strokeLinecap="round">
          <path d="M -140 90 L -40 40 L 40 60 L -60 120 Z" fill="#c9935a" stroke={INK} strokeWidth={8} />
          <path d="M -30 40 C -60 -20, -40 -90, 10 -110 C 50 -124, 80 -100, 76 -70 L 100 -60 L 74 -50 C 70 -10, 40 30, -30 40 Z" fill="#8a5a2c" stroke={INK} strokeWidth={8} />
          <g transform={`rotate(${flap} -10 -40)`}><path d="M -10 -40 C -80 -80, -140 -60, -170 -20 C -120 -30, -70 -20, -20 0 Z" fill="#6b4a2a" stroke={INK} strokeWidth={8} /></g>
          <circle cx={40} cy={-88} r={9} fill="#ffc531" stroke={INK} strokeWidth={4} /><circle cx={42} cy={-88} r={4} fill={INK} />
          <path d="M 76 -70 L 100 -60 L 76 -52" fill="#ffc531" stroke={INK} strokeWidth={6} />
        </g>
        <g transform={`translate(200 -20) rotate(${Math.sin(frame / 5) * 10})`}>
          <path d="M -34 -40 C -34 -96, 44 -96, 44 -48 C 44 -16, 6 -10, 6 22" stroke={INK} strokeWidth={30} fill="none" strokeLinecap="round" />
          <path d="M -34 -40 C -34 -96, 44 -96, 44 -48 C 44 -16, 6 -10, 6 22" stroke="#d03030" strokeWidth={16} fill="none" strokeLinecap="round" />
          <circle cx={6} cy={64} r={16} fill="#d03030" stroke={INK} strokeWidth={7} />
        </g>
      </svg>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 26, marginTop: 10, background: '#e04040', border: `7px solid ${INK}`, borderRadius: 50,
                   padding: '20px 50px', transform: `scale(${1 + 0.05 * Math.sin(frame / 5)})`}}>
        <svg width={90} height={64} viewBox="0 0 90 64"><rect x={3} y={3} width={84} height={58} rx={16} fill="#fff" stroke={INK} strokeWidth={5} /><path d="M 36 18 L 60 32 L 36 46 Z" fill="#e04040" /></svg>
        <svg width={70} height={76} viewBox="-35 -40 70 76" style={{transform: `rotate(${Math.sin(frame / 2.5) * 14}deg)`}}>
          <path d="M -24 18 L -24 -6 A 24 24 0 0 1 24 -6 L 24 18 L 30 26 L -30 26 Z" fill="#ffc531" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <circle cx={0} cy={32} r={7} fill="#ffc531" stroke={INK} strokeWidth={4} />
        </svg>
      </div>
    </div>
  );
};

/* ----------------------------- episode ----------------------------- */
export const JamalEpisode: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cam = camera(t);
  const sh = cam.shake ? Math.sin(frame * 2.3) * cam.shake : 0, shy = cam.shake ? Math.cos(frame * 1.9) * cam.shake : 0;
  const layer = (par: number): React.CSSProperties => {
    const z = 1 + (cam.z - 1) * par;
    return {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0',
            transform: `translate(${540 + sh}px, ${960 + shy}px) scale(${z}) translate(${-(540 + (cam.cx - 540) * par)}px, ${-(960 + (cam.cy - 960) * par)}px)`};
  };
  const whip = Math.max(R(t, [[0.88, 0], [0.98, 0.5], [1.15, 0]]), R(t, [[1.68, 0], [1.8, 0.5], [1.95, 0]]));
  return (
    <AbsoluteFill style={{background: '#5fa8d8', overflow: 'hidden'}}>
      <div style={layer(0.25)}><svg width={1080} height={1920} style={{overflow: 'visible'}}><Sky frame={frame} /></svg></div>
      <div style={layer(0.6)}><svg width={1080} height={1920} style={{overflow: 'visible'}}><FarDunes /></svg></div>
      <div style={{...layer(1), filter: whip > 0.05 ? `blur(${whip * 14}px)` : undefined}}><Scene t={t} frame={frame} /></div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 58%, rgba(70,30,0,0.32) 100%)'}} />
      <AbsoluteFill style={{background: '#ffffff', opacity: R(t, [[WIDE - 0.02, 0], [WIDE, 0.55], [WIDE + 0.12, 0]])}} />
      <EndCard t={t} frame={frame} />
      {SFX.map((c, i) => (
        <Sequence key={`s${i}`} from={Math.round(c.t * FPS)} durationInFrames={c.dur ? Math.round(c.dur * FPS) : undefined}>
          <Audio src={A(c.f)} volume={c.vol} />
        </Sequence>
      ))}
      {MUSIC.map((m, i) => (
        <Sequence key={`m${i}`} from={Math.round(m.t * FPS)} durationInFrames={Math.round((m.end - m.t) * FPS)}>
          <Audio src={A(m.f)} volume={(f) => m.vol * interpolate(f, [0, 3, (m.end - m.t) * FPS - 5, (m.end - m.t) * FPS], [0, 1, 1, 0], CL)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
