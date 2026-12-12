import React from 'react';
import {AbsoluteFill, Audio, Loop, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import {Bob} from '../characters/Bob';
import {Dino} from '../characters/Dino';
import {INK} from '../characters/common';

/* «الغنيمة» — no dialogue, no on-screen text, 35 s. Same toolkit as the silent AC episode: vector rigs, punch-in camera,
   pop-in text pills, SFX on every beat, one steady music bed with a silent beat before the payoff. */
export const G_FPS = 30;
export const G_DURATION_S = 35.0;
const FPS = G_FPS;
const s = (sec: number) => Math.round(sec * FPS);
const A = (p: string) => staticFile(p);
const FLOOR = 1480;

const ramp = (frame: number, pts: [number, number][], ease?: (n: number) => number) =>
  interpolate(frame, pts.map((p) => s(p[0])), pts.map((p) => p[1]), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
const spr = (frame: number, t0: number, damping = 12, stiffness = 160) =>
  frame < s(t0) ? 0 : spring({frame: frame - s(t0), fps: FPS, config: {damping, stiffness}});
const popIn = (frame: number, t0: number, t1: number) => {
  if (frame < s(t0) || frame > s(t1)) return 0;
  const a = spring({frame: frame - s(t0), fps: FPS, config: {damping: 11, stiffness: 190}});
  return a * interpolate(frame, [s(t1) - 6, s(t1)], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/* ----------------------------- audio plan ----------------------------- */
type Cue = {f: string; t: number; vol: number; dur?: number};
const G = (n: string) => `ep_ghanima/sfx/${n}.mp3`, V = (n: string) => `ep_ghanima/vox/${n}.mp3`, M = (n: string) => `ep_mukayyif/sfx/${n}.mp3`;
const SFX: Cue[] = [
  // open the chest
  {f: G('creak'), t: 0.05, vol: 0.8},
  {f: V('bob_wow'), t: 0.6, vol: 0.9},
  {f: G('tada'), t: 0.85, vol: 0.75},
  {f: M('whoosh'), t: 1.0, vol: 0.5},
  // overhead: the little one glints (plant), claw + stop palm
  {f: M('whoosh'), t: 2.35, vol: 0.55},
  {f: G('think'), t: 2.45, vol: 0.6},
  {f: G('glint'), t: 2.8, vol: 0.8},
  {f: M('whoosh'), t: 2.95, vol: 0.4},
  {f: M('boing'), t: 3.8, vol: 0.5},
  {f: G('glint'), t: 4.6, vol: 0.8},
  {f: M('whoosh'), t: 5.35, vol: 0.5},
  // Bob splits it his way
  {f: M('whoosh'), t: 6.6, vol: 0.6},
  {f: M('boing'), t: 7.45, vol: 0.45},
  {f: V('bob_smug'), t: 7.85, vol: 0.9},
  {f: M('pop'), t: 9.1, vol: 0.6},
  {f: V('dino_ok'), t: 9.15, vol: 0.9},
  {f: G('tick'), t: 10.5, vol: 0.55, dur: 1.7},
  // the little one is full
  {f: M('whoosh'), t: 12.2, vol: 0.45},
  {f: G('pour'), t: 12.6, vol: 0.8},
  {f: G('sparkle'), t: 12.9, vol: 0.5},
  {f: M('whoosh'), t: 13.45, vol: 0.55},
  {f: V('bob_huh'), t: 13.6, vol: 0.95},
  // trade #1
  {f: V('bob_plead'), t: 15.05, vol: 0.9},
  {f: M('pop'), t: 15.6, vol: 0.55},
  {f: V('dino_no'), t: 15.65, vol: 0.9},
  // trade #2: sneaking a hand into the heap
  {f: V('dino_hmm'), t: 18.0, vol: 0.95},
  {f: M('pop'), t: 18.05, vol: 0.5},
  {f: V('bob_caught'), t: 18.25, vol: 0.85},
  {f: G('whistle'), t: 18.55, vol: 0.6},
  // Bob opens his own: empty, then empty again
  {f: V('bob_strain'), t: 19.05, vol: 0.85},
  {f: G('crack'), t: 19.8, vol: 0.9},
  {f: G('puff'), t: 19.85, vol: 0.7},
  {f: G('flutter'), t: 19.95, vol: 0.55},
  {f: G('bonk'), t: 20.2, vol: 0.75},
  {f: G('crack'), t: 21.05, vol: 0.8},
  {f: G('puff'), t: 21.1, vol: 0.55},
  // sits; Dino shares; silent beat; smile
  {f: G('slide'), t: 21.75, vol: 0.7},
  {f: V('bob_sigh'), t: 22.1, vol: 0.85},
  {f: M('boing'), t: 23.6, vol: 0.35},
  {f: G('sparkle'), t: 24.1, vol: 0.45},
  {f: V('bob_aww'), t: 26.65, vol: 0.95},
  {f: M('ding'), t: 26.7, vol: 0.6},
  {f: M('pop'), t: 26.95, vol: 0.5},
  // eating + final gag (empty shell lands on Bob's head)
  {f: G('crunch'), t: 27.6, vol: 0.55},
  {f: M('whoosh'), t: 28.3, vol: 0.4},
  {f: G('gulp'), t: 28.95, vol: 0.8},
  {f: M('whoosh'), t: 29.8, vol: 0.45},
  {f: M('boing'), t: 30.4, vol: 0.7},
  {f: V('dino_giggle'), t: 30.55, vol: 0.9},
  // end card
  {f: M('whoosh'), t: 31.0, vol: 0.5},
  {f: M('jingle'), t: 31.1, vol: 0.6},
];
/* music bed: steady, ducked for the sneak (tiptoe takes over) and silent right before the smile */
const BED_GAIN: [number, number][] = [[0, 1], [16.7, 1], [16.9, 0.2], [18.4, 0.2], [18.6, 1], [25.0, 1], [25.2, 0], [26.55, 0], [26.75, 1], [30.8, 1], [31.2, 0]];
/* ----------------------------- small drawings ----------------------------- */
const Pom: React.FC<{x: number; y: number; r: number; rot?: number; open?: number}> = ({x, y, r, rot = 0, open = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d={`M ${-r * 0.28} ${-r * 0.9} L ${-r * 0.36} ${-r * 1.22} L ${-r * 0.12} ${-r * 1.06} L 0 ${-r * 1.3} L ${r * 0.12} ${-r * 1.06} L ${r * 0.36} ${-r * 1.22} L ${r * 0.28} ${-r * 0.9} Z`}
          fill="#b8262c" stroke={INK} strokeWidth={Math.max(4, r * 0.09)} strokeLinejoin="round" />
    <circle r={r} fill="#d8323a" stroke={INK} strokeWidth={Math.max(4, r * 0.1)} />
    <ellipse cx={-r * 0.35} cy={-r * 0.35} rx={r * 0.22} ry={r * 0.14} fill="#ffffff" opacity={0.55} transform={`rotate(-35 ${-r * 0.35} ${-r * 0.35})`} />
    {open > 0 && (
      <g opacity={open}>
        <path d={`M ${-r * 0.8} ${-r * 0.1} Q 0 ${r * 0.5} ${r * 0.8} ${-r * 0.1} Q 0 ${-r * 0.4} ${-r * 0.8} ${-r * 0.1} Z`} fill="#ffe1c8" stroke={INK} strokeWidth={4} />
        {Array.from({length: 7}).map((_, i) => <circle key={i} cx={-r * 0.5 + i * r * 0.17} cy={0} r={r * 0.09} fill="#e8344a" stroke={INK} strokeWidth={2} />)}
      </g>
    )}
  </g>
);

/* a heap of pomegranate seeds, deterministic layout */
const Heap: React.FC<{x: number; y: number; amt: number; w?: number; seedKey?: string; glint?: number}> = ({x, y, amt, w = 300, seedKey = 'h', glint = 0}) => {
  if (amt <= 0.01) return null;
  const n = Math.round(90 * amt);
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const u = random(`${seedKey}u${i}`), v = random(`${seedKey}v${i}`);
        const hx = (u - 0.5) * w * Math.sqrt(amt);
        const top = (1 - Math.pow((2 * (u - 0.5)), 2)) * 150 * Math.sqrt(amt);
        const hy = -v * top;
        return <ellipse key={i} cx={x + hx} cy={y - 12 + hy} rx={13} ry={10} fill={i % 5 === 0 ? '#ff6a7a' : '#e2283f'} stroke={INK} strokeWidth={3}
                        transform={`rotate(${u * 180} ${x + hx} ${y - 12 + hy})`} />;
      })}
      {glint > 0 && [0, 1, 2].map((i) => {
        const ph = ((glint * 30 + i * 11) % 33) / 33;
        const gx = x + (random(`gl${i}`) - 0.5) * w * 0.6, gy = y - 60 - random(`gly${i}`) * 60;
        return <path key={i} d={`M ${gx} ${gy - 18} L ${gx + 5} ${gy} L ${gx} ${gy + 18} L ${gx - 5} ${gy} Z M ${gx - 18} ${gy} L ${gx} ${gy + 5} L ${gx + 18} ${gy} L ${gx} ${gy - 5} Z`}
                     fill="#fff6b0" opacity={Math.sin(ph * Math.PI)} />;
      })}
    </g>
  );
};

const Room: React.FC<{frame: number}> = ({frame}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="gwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d2650" /><stop offset="1" stopColor="#33407a" /></linearGradient>
      <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d1433" /><stop offset="1" stopColor="#24346e" /></linearGradient>
      <radialGradient id="gmoon"><stop offset="0" stopColor="#fff7c8" stopOpacity={0.55} /><stop offset="1" stopColor="#fff7c8" stopOpacity={0} /></radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#gwall)" />
    {/* window with the moon right above them */}
    <g strokeLinejoin="round">
      <rect x={250} y={330} width={580} height={560} rx={24} fill="url(#gsky)" stroke={INK} strokeWidth={12} />
      {Array.from({length: 16}).map((_, i) => {
        const x = 280 + random(`st${i}`) * 520, y = 360 + random(`sty${i}`) * 480, tw = 0.5 + 0.5 * Math.sin(frame / 8 + i * 2);
        return <circle key={i} cx={x} cy={y} r={3 + (i % 3)} fill="#fff6c8" opacity={0.35 + 0.65 * tw} />;
      })}
      <circle cx={600} cy={520} r={200} fill="url(#gmoon)" />
      <circle cx={600} cy={520} r={92} fill="#fff3b8" stroke={INK} strokeWidth={8} />
      <circle cx={570} cy={500} r={16} fill="#efe0a0" /><circle cx={625} cy={555} r={11} fill="#efe0a0" /><circle cx={635} cy={485} r={8} fill="#efe0a0" />
      <path d="M 540 330 L 540 890 M 250 610 L 830 610" stroke={INK} strokeWidth={10} />
      <rect x={230} y={880} width={620} height={34} rx={10} fill="#8a5a33" stroke={INK} strokeWidth={8} />
    </g>
    {/* floor */}
    <rect x={0} y={FLOOR} width={1080} height={440} fill="#6e4a2e" />
    {[1560, 1660, 1780].map((y) => <path key={y} d={`M 0 ${y} L 1080 ${y}`} stroke="#4f331f" strokeWidth={5} />)}
    <path d={`M -10 ${FLOOR} L 1090 ${FLOOR}`} stroke={INK} strokeWidth={8} />
    <ellipse cx={540} cy={1530} rx={420} ry={40} fill="#a8323a" stroke={INK} strokeWidth={6} />
  </svg>
);

/* treasure chest, front view; contents are drawn between back and front by the caller */
const ChestBack: React.FC<{open: number; frame: number; shine: number}> = ({open, frame, shine}) => {
  const lidH = 60 + 110 * open;
  const glow = open * shine * (0.75 + 0.25 * Math.sin(frame / 6));
  return (
    <g strokeLinejoin="round">
      {glow > 0.02 && (
        <g opacity={glow}>
          <defs><radialGradient id="gglow" cx="0.5" cy="0.75" r="0.6"><stop offset="0" stopColor="#fff2a0" stopOpacity={0.95} /><stop offset="1" stopColor="#ffd84a" stopOpacity={0} /></radialGradient></defs>
          <ellipse cx={540} cy={1230} rx={300} ry={230} fill="url(#gglow)" />
        </g>
      )}
      <path d={`M 392 1300 L 392 ${1300 - lidH + 26} Q 392 ${1300 - lidH} 418 ${1300 - lidH} L 662 ${1300 - lidH} Q 688 ${1300 - lidH} 688 ${1300 - lidH + 26} L 688 1300 Z`}
            fill={open > 0.5 ? '#5e3518' : '#a8672e'} stroke={INK} strokeWidth={9} />
      {open > 0.5 && <path d={`M 410 ${1300 - lidH + 30} L 670 ${1300 - lidH + 30}`} stroke="#3e220f" strokeWidth={8} opacity={0.6} />}
    </g>
  );
};
const ChestFront: React.FC = () => (
  <g strokeLinejoin="round">
    <rect x={400} y={1300} width={280} height={180} rx={14} fill="#b4722f" stroke={INK} strokeWidth={9} />
    <path d="M 400 1360 L 680 1360 M 400 1420 L 680 1420" stroke="#8a5320" strokeWidth={6} />
    <rect x={428} y={1300} width={26} height={180} fill="#c9c9c9" stroke={INK} strokeWidth={6} />
    <rect x={626} y={1300} width={26} height={180} fill="#c9c9c9" stroke={INK} strokeWidth={6} />
    <rect x={520} y={1300} width={40} height={50} rx={8} fill="#ffc531" stroke={INK} strokeWidth={6} />
    <circle cx={540} cy={1322} r={6} fill={INK} />
  </g>
);

/* top-down insert for the "let's split it" beat */
const Overhead: React.FC<{frame: number}> = ({frame}) => {
  const t = frame / FPS;
  const claw = ramp(frame, [[2.9, 0], [3.4, 1], [3.85, 1], [4.2, 0.72]], Easing.out(Easing.cubic));
  const palm = spr(frame, 3.75, 10, 190);
  const z = interpolate(t, [2.4, 5.4], [1.0, 1.1]);
  const r = interpolate(t, [2.4, 5.4], [-2, 2]);
  const glint = Math.max(popIn(frame, 2.75, 3.35), popIn(frame, 4.55, 5.15));
  return (
    <AbsoluteFill style={{transform: `scale(${z}) rotate(${r}deg)`, transformOrigin: '540px 960px'}}>
      <svg width={1080} height={1920}>
        <defs>
          <radialGradient id="ggold"><stop offset="0" stopColor="#fff2a8" /><stop offset="1" stopColor="#c9852e" /></radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="#5a3b24" />
        {[300, 620, 940, 1260, 1580].map((y) => <path key={y} d={`M 0 ${y} L 1080 ${y}`} stroke="#3f2816" strokeWidth={6} />)}
        <rect x={150} y={500} width={780} height={900} rx={40} fill="#b4722f" stroke={INK} strokeWidth={12} />
        <rect x={210} y={560} width={660} height={780} rx={22} fill="url(#ggold)" stroke={INK} strokeWidth={9} />
        {[[430, 900, 150], [700, 820, 108], [660, 1150, 58]].map(([x, y, rr], i) => (
          <g key={i}>
            <ellipse cx={x + 14} cy={y + 18} rx={rr} ry={rr * 0.95} fill="#000" opacity={0.18} />
            <circle cx={x} cy={y} r={rr} fill="#d8323a" stroke={INK} strokeWidth={9} />
            <circle cx={x} cy={y} r={rr * 0.28} fill="#b8262c" stroke={INK} strokeWidth={6} />
            {Array.from({length: 6}).map((_, k) => (
              <path key={k} d={`M ${x} ${y} L ${x} ${y - rr * 0.42}`} stroke={INK} strokeWidth={5} transform={`rotate(${k * 60} ${x} ${y})`} />
            ))}
            <ellipse cx={x - rr * 0.4} cy={y - rr * 0.45} rx={rr * 0.2} ry={rr * 0.11} fill="#fff" opacity={0.5} />
          </g>
        ))}
        {/* Dino's claw from the right */}
        <g transform={`translate(${lerp(1250, 830, claw)} ${lerp(860, 880, claw)}) rotate(-8)`}>
          <path d="M 0 -70 C 80 -80, 300 -70, 400 -60 L 400 70 C 300 80, 80 80, 0 70 C -40 40, -40 -40, 0 -70 Z" fill="#ffffff" stroke={INK} strokeWidth={10} />
          {[-48, 0, 48].map((dy) => <path key={dy} d={`M -6 ${dy - 12} L -56 ${dy} L -6 ${dy + 12} Z`} fill="#ffffff" stroke={INK} strokeWidth={8} strokeLinejoin="round" />)}
        </g>
        {/* Bob's palm — stop! — from the bottom */}
        <g transform={`translate(${330} ${lerp(2150, 1250, palm)})`}>
          <rect x={-95} y={150} width={190} height={520} fill="#ffffff" stroke={INK} strokeWidth={10} />
          <path d="M -80 160 C -90 60, -84 -20, -60 -40 L -60 -150 Q -46 -176 -30 -150 L -28 -60 L -22 -190 Q -6 -214 10 -190 L 12 -64 L 22 -176 Q 38 -198 52 -174 L 50 -56 L 64 -130 Q 80 -150 92 -126 L 84 0 C 90 70, 84 130, 80 160 Z"
                fill="#fbe3c4" stroke={INK} strokeWidth={10} strokeLinejoin="round" />
        </g>
        {glint > 0 && <g transform={`translate(700 1100) scale(${glint * 1.6}) rotate(${frame * 6})`}><path d="M 0 -60 L 14 -14 L 60 0 L 14 14 L 0 60 L -14 14 L -60 0 L -14 -14 Z" fill="#fff6b0" stroke={INK} strokeWidth={4} /></g>}
        {t > 4.0 && t < 5.2 && <text x={900} y={720} textAnchor="middle" fontSize={150} fontWeight={900} fill="#e04040" fontFamily="DejaVu Sans"
                                      transform={`rotate(${Math.sin(frame / 2) * 8} 900 700)`}>!</text>}
      </svg>
    </AbsoluteFill>
  );
};

const Sparkles: React.FC<{frame: number; cx: number; cy: number; amt: number; spread?: number}> = ({frame, cx, cy, amt, spread = 170}) => {
  if (amt <= 0.01) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: amt}}>
      {Array.from({length: 6}).map((_, i) => {
        const ph = ((frame + i * 9) % 40) / 40;
        const a = (i / 6) * Math.PI * 2 + frame / 30;
        const x = cx + Math.cos(a) * spread * (0.6 + ph * 0.4), y = cy + Math.sin(a) * spread * 0.7 * (0.6 + ph * 0.4);
        const k = Math.sin(ph * Math.PI) * 1.2;
        return <path key={i} d={`M ${x} ${y - 22 * k} L ${x + 6 * k} ${y} L ${x} ${y + 22 * k} L ${x - 6 * k} ${y} Z M ${x - 22 * k} ${y} L ${x} ${y + 6 * k} L ${x + 22 * k} ${y} L ${x} ${y - 6 * k} Z`} fill="#ffe36b" stroke={INK} strokeWidth={2} />;
      })}
    </svg>
  );
};

/* a pomegranate cracked open: two empty halves falling apart */
const EmptyPom: React.FC<{x: number; y: number; r: number; k: number}> = ({x, y, r, k}) => {
  const half = (side: 1 | -1) => (
    <g transform={`translate(${x + side * (8 + 40 * k)} ${y + 30 * k * k}) rotate(${side * (20 + 70 * k)})`}>
      <path d={`M 0 ${-r} A ${r} ${r} 0 0 ${side === 1 ? 1 : 0} 0 ${r} Z`} fill="#d8323a" stroke={INK} strokeWidth={Math.max(4, r * 0.1)} strokeLinejoin="round" />
      <path d={`M 0 ${-r * 0.82} A ${r * 0.82} ${r * 0.82} 0 0 ${side === 1 ? 1 : 0} 0 ${r * 0.82} Z`} fill="#7a5a3c" stroke={INK} strokeWidth={4} />
      <path d={`M ${side * r * 0.1} ${-r * 0.5} L ${side * r * 0.55} ${-r * 0.2} M ${side * r * 0.1} ${r * 0.1} L ${side * r * 0.6} ${r * 0.25}`} stroke="#c8b8a0" strokeWidth={3} />
    </g>
  );
  return <g>{half(-1)}{half(1)}</g>;
};

const Puff: React.FC<{x: number; y: number; t0: number; frame: number; size?: number}> = ({x, y, t0, frame, size = 1}) => {
  const k = (frame - s(t0)) / s(0.7);
  if (k < 0 || k > 1) return null;
  return (
    <g opacity={1 - k}>
      {Array.from({length: 7}).map((_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return <circle key={i} cx={x + Math.cos(a) * 70 * k * size} cy={y + Math.sin(a) * 50 * k * size - 30 * k} r={(26 + 30 * k) * size} fill="#bfb6a6" stroke={INK} strokeWidth={4} />;
      })}
    </g>
  );
};

const Moth: React.FC<{x: number; y: number; t0: number; frame: number}> = ({x, y, t0, frame}) => {
  const k = (frame - s(t0)) / s(1.2);
  if (k < 0 || k > 1) return null;
  const mx = x + Math.sin(k * 14) * 40 + k * 60, my = y - k * 380;
  const flap = Math.abs(Math.sin(frame * 1.3));
  return (
    <g transform={`translate(${mx} ${my})`}>
      <ellipse rx={7} ry={14} fill="#8d8478" stroke={INK} strokeWidth={3} />
      <ellipse cx={-14} cy={-4} rx={16} ry={11 * flap + 2} fill="#cfc6b6" stroke={INK} strokeWidth={3} />
      <ellipse cx={14} cy={-4} rx={16} ry={11 * flap + 2} fill="#cfc6b6" stroke={INK} strokeWidth={3} />
    </g>
  );
};

/* thought bubble holding a pictogram (no words) */
const Think: React.FC<{frame: number; t0: number; t1: number; cx: number; cy: number; tx: number; ty: number; w?: number; h?: number; children: React.ReactNode}> =
  ({frame, t0, t1, cx, cy, tx, ty, w = 170, h = 130, children}) => {
  const p = popIn(frame, t0, t1);
  if (p <= 0.001) return null;
  const bob = Math.sin(frame / 7) * 5;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {[0.3, 0.55, 0.75].map((k, i) => <circle key={i} cx={tx + (cx - tx) * k} cy={ty + (cy - ty) * k} r={(9 + i * 8) * p} fill="#fff" stroke={INK} strokeWidth={6} />)}
      <g transform={`translate(${cx} ${cy + bob}) scale(${p})`}>
        {Array.from({length: 10}).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * w * 0.85} cy={Math.sin(a) * h * 0.8} r={h * 0.42} fill="#fff" stroke={INK} strokeWidth={8} />;
        })}
        <ellipse rx={w * 0.95} ry={h * 0.9} fill="#fff" />
        {children}
      </g>
    </svg>
  );
};

/* emotes: question marks, sweat, anger vein, heart */
const Emotes: React.FC<{frame: number; bobX: number; bobHead: number; dinoX: number; dinoHead: number}> = ({frame, bobX, bobHead, dinoX, dinoHead}) => {
  const q = popIn(frame, 13.55, 14.95);
  const sweat = popIn(frame, 18.1, 19.0);
  const vein = popIn(frame, 18.0, 18.9);
  const heart = popIn(frame, 26.9, 28.2);
  const pulse = 0.9 + 0.15 * Math.abs(Math.sin(frame / 3));
  const dizzy = popIn(frame, 19.9, 21.5);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {q > 0 && [-1, 0, 1].map((i) => (
        <text key={i} x={bobX + i * 85} y={bobHead - 70 - Math.abs(Math.sin(frame / 4 + i)) * 30} textAnchor="middle" fontSize={120 + (i === 0 ? 40 : 0)} fontWeight={900}
              fill="#e04040" stroke={INK} strokeWidth={4} fontFamily="DejaVu Sans" transform={`scale(1)`} opacity={q}
              style={{transformBox: 'fill-box', transformOrigin: 'center', transform: `scale(${q}) rotate(${i * 12 + Math.sin(frame / 3) * 6}deg)`}}>?</text>
      ))}
      {sweat > 0 && (
        <g transform={`translate(${bobX + 110} ${bobHead + 40 + Math.sin(frame / 3) * 5}) scale(${sweat * 1.3})`}>
          <path d="M 0 -50 Q 34 0 26 22 A 27 27 0 0 1 -26 22 Q -34 0 0 -50 Z" fill="#8fd0ff" stroke={INK} strokeWidth={6} />
        </g>
      )}
      {vein > 0 && (
        <g transform={`translate(${dinoX - 140} ${dinoHead - 40}) scale(${vein * pulse})`} stroke="#e02020" strokeWidth={10} fill="none" strokeLinecap="round">
          {[0, 90, 180, 270].map((a) => <path key={a} d="M 12 -38 Q 12 -12 38 -12" transform={`rotate(${a})`} />)}
        </g>
      )}
      {dizzy > 0 && [0, 1, 2].map((i) => {
        const a = frame / 5 + (i * Math.PI * 2) / 3;
        const x = bobX + Math.cos(a) * 110, y = bobHead - 20 + Math.sin(a) * 26;
        return <path key={i} opacity={dizzy} d={`M ${x} ${y - 20} L ${x + 6} ${y - 6} L ${x + 20} ${y - 5} L ${x + 9} ${y + 5} L ${x + 13} ${y + 19} L ${x} ${y + 11} L ${x - 13} ${y + 19} L ${x - 9} ${y + 5} L ${x - 20} ${y - 5} L ${x - 6} ${y - 6} Z`} fill="#ffc531" stroke={INK} strokeWidth={4} />;
      })}
      {heart > 0 && (
        <g transform={`translate(${(bobX + dinoX - 200) / 2} ${bobHead - 60 - (frame - s(26.9)) * 1.5}) scale(${heart * 1.8 * pulse})`}>
          <path d="M 0 30 C -60 -10 -40 -55 0 -28 C 40 -55 60 -10 0 30 Z" fill="#e04040" stroke={INK} strokeWidth={5} />
        </g>
      )}
    </svg>
  );
};

/* end card: brand + "next time" mystery box + subscribe (same shape as the AC episode) */
const EndCard: React.FC<{frame: number}> = ({frame}) => {
  const card = spr(frame, 31.0, 13, 110);
  if (card <= 0.001) return null;
  const shake = Math.sin(frame * 1.1) * 7 * (Math.floor(frame / 12) % 2);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1040, transform: `translateY(${(card - 1) * 1100}px)`,
                 background: '#ffe9a8', borderBottom: `10px solid ${INK}`, direction: 'rtl', textAlign: 'center', paddingTop: 170}}>
      <div style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 150, color: INK, lineHeight: 1.2}}>بوب ودينو</div>
      <svg width={620} height={330} viewBox="-310 -170 620 330" style={{marginTop: 30}}>
        <g transform={`rotate(${shake})`}>
          <rect x={-130} y={-60} width={260} height={190} rx={14} fill="#5b8def" stroke={INK} strokeWidth={9} />
          <rect x={-150} y={-110} width={300} height={60} rx={12} fill="#7aa5ff" stroke={INK} strokeWidth={9} />
          <rect x={-22} y={-110} width={44} height={240} fill="#ffc531" stroke={INK} strokeWidth={7} />
          <path d="M 0 -110 C -70 -190, -120 -110, 0 -110 C 120 -110, 70 -190, 0 -110" fill="#ffc531" stroke={INK} strokeWidth={7} />
        </g>
        <text x={220} y={20} textAnchor="middle" dominantBaseline="central" fontSize={170} fontWeight={900} fill="#d03030" fontFamily="DejaVu Sans"
              transform={`rotate(${Math.sin(frame / 5) * 10} 220 20)`}>?</text>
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
export const Ghanima: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const overhead = t >= 2.4 && t < 5.4;

  const lid = ramp(frame, [[0.1, 0], [0.8, 1]], Easing.out(Easing.back(1.6)));

  // ---- Bob ----
  let bobX = 250, bobRot = 0, bobSquash = 1 + Math.sin(frame / 9) * 0.01, armL = 0, armR = 0;
  let bobEyes: React.ComponentProps<typeof Bob>['eyes'] = 'normal';
  let bobMouth: React.ComponentProps<typeof Bob>['mouth'] = 'auto';
  let sunk = 0;
  if (t < 2.4) {
    armR = ramp(frame, [[0, 0], [0.15, 62], [0.75, 75], [1.0, 30]]);
    bobEyes = t < 0.6 ? 'normal' : 'star'; bobMouth = t < 0.6 ? 'flat' : 'open';
    if (t >= 0.6) bobSquash = 1 - 0.06 * spr(frame, 0.6, 8, 200);
  } else if (t < 6.6) {
    armR = 150; bobEyes = 'sly'; bobMouth = 'grin'; bobRot = Math.sin(frame / 8) * 2;
  } else if (t < 12.2) {
    armL = -22; armR = -22;
    bobEyes = t < 9.0 ? 'sly' : 'normal';
    bobMouth = t < 10.5 ? 'grin' : t < 11.0 ? 'flat' : 'sad';
    if (t >= 7.85 && t < 9.0) { bobRot = -6 + Math.sin(frame / 4) * 2; bobSquash = 1 + Math.abs(Math.sin(frame / 4)) * 0.03; }
    if (t >= 10.5) bobSquash = 1 + 0.06 * ramp(frame, [[10.5, 0], [11.4, 1]]);
  } else if (t < 15.0) {
    armL = -22; armR = -22; bobEyes = t < 13.5 ? 'normal' : 'shock'; bobMouth = t < 13.5 ? 'sad' : 'open';
  } else if (t < 16.8) { // trade #1: offers the big one
    armL = -22; armR = 72; bobEyes = 'normal'; bobMouth = t < 15.65 ? 'grin' : 'flat'; bobX = 250 + 40 * spr(frame, 15.0);
  } else if (t < 19.0) { // trade #2: sneaking toward the heap
    const sneak = ramp(frame, [[16.8, 0], [17.9, 1]], Easing.inOut(Easing.quad));
    const back = ramp(frame, [[18.5, 0], [18.95, 1]], Easing.out(Easing.cubic));
    bobX = lerp(290, 360, sneak * (1 - back)) - 40 * back;
    bobRot = 9 * sneak * (1 - back) + (sneak > 0 && sneak < 1 ? Math.sin(frame / 2) * 2 : 0);
    armL = -22; armR = lerp(-22, 88, sneak) * (1 - back) + -22 * back;
    bobEyes = t < 18.1 ? 'sly' : 'shock'; bobMouth = t < 18.1 ? 'grin' : t < 18.5 ? 'open' : 'flat';
    if (t >= 18.5) bobEyes = 'closed';
    if (t >= 17.0 && t < 17.9) bobSquash = 1 + Math.abs(Math.sin(frame / 3)) * 0.05; // tiptoe bounce
    if (t >= 18.1 && t < 18.5) bobSquash = 0.92; // frozen, caught
  } else if (t < 21.7) { // opens his own: empty, empty
    armL = -10; armR = 70; bobX = 250;
    bobEyes = t < 19.8 ? 'angry' : t < 21.0 ? 'dizzy' : 'closed';
    bobMouth = t < 19.8 ? 'flat' : t < 21.0 ? 'open' : 'sad';
    if (t < 19.8) bobSquash = 1 + Math.abs(Math.sin(frame * 0.9)) * 0.05; // straining
    if (t >= 20.5) { armL = -10; armR = 70; }
  } else {
    sunk = 170 * spr(frame, 21.7, 13, 140);
    bobX = 290; armL = 0; armR = 0; bobEyes = 'closed'; bobMouth = 'sad';
    if (t >= 24.6) { armR = 28; bobEyes = 'normal'; bobMouth = 'flat'; }
    if (t >= 26.6) { bobEyes = 'happy'; bobMouth = 'grin'; bobSquash = 1 - 0.05 * Math.sin(Math.min(1, (t - 26.6) / 0.4) * Math.PI); }
    if (t >= 27.6) { armR = 40 + Math.abs(Math.sin(frame / 5)) * 20; bobMouth = Math.floor(frame / 5) % 2 ? 'grin' : 'flat'; }
    if (t >= 28.25 && t < 28.7) armR = 110;
    if (t >= 29.75 && t < 30.2) { armL = 120; }
    if (t >= 30.4) { bobEyes = t < 30.9 ? 'shock' : 'normal'; bobMouth = 'flat'; bobSquash = 1 - 0.07 * Math.sin(Math.min(1, (t - 30.4) / 0.3) * Math.PI); }
  }
  const bobY = FLOOR + sunk;
  const bobHead = bobY - 600; // roughly the top of the face, scene px (scale 1.2)

  // ---- Dino ----
  let dinoX = 860, dinoRot = Math.sin(frame / 14) * 2, dinoSquash = 1 + Math.sin(frame / 7) * 0.015, dinoTalk = 0, dinoSunk = 0;
  let dinoEyes: React.ComponentProps<typeof Dino>['eyes'] = 'normal';
  if (t < 2.4) { dinoEyes = t >= 0.65 ? 'shock' : 'normal'; if (t >= 0.65) dinoSquash = 1 - 0.08 * spr(frame, 0.65, 7, 200); }
  else if (t < 6.6) { dinoEyes = 'sly'; dinoRot = 7; dinoX = 880; }
  else if (t < 12.2) {
    dinoEyes = t < 9.0 ? 'normal' : 'happy';
    if (t >= 9.0 && t < 10.4) { dinoRot = 4 * Math.sin(frame / 3); dinoSquash = 1 + 0.07 * Math.abs(Math.sin(frame / 3.2)); } // happy nod
  } else if (t < 16.8) {
    dinoEyes = 'happy';
    if (t >= 15.6 && t < 16.7) { dinoRot = Math.sin(frame * 0.75) * 9; dinoEyes = 'closed'; }
  } else if (t < 19.0) {
    dinoEyes = t < 18.0 ? 'happy' : 'sly'; if (t >= 18.0) dinoRot = -5;
  } else if (t < 22.7) {
    dinoEyes = t < 19.8 ? 'normal' : 'shock';
  } else {
    const walk = ramp(frame, [[22.6, 0], [23.6, 1]], Easing.inOut(Easing.cubic));
    dinoX = lerp(860, 730, walk); dinoSunk = 70 * spr(frame, 23.6, 12, 150);
    dinoRot = walk > 0 && walk < 1 ? Math.sin(frame / 2.5) * 5 : 0;
    dinoEyes = t < 26.6 ? 'normal' : 'happy';
    if (t >= 28.85 && t < 29.25) dinoTalk = 0.9;
    if (t >= 30.5) { dinoTalk = 0.6 + 0.3 * Math.abs(Math.sin(frame / 2)); dinoRot = Math.sin(frame / 2) * 4; dinoEyes = 'happy'; }
  }
  const dinoArm = (x: number, y: number) => ({x: x - 189, y: y - 359});
  const dinoHead = FLOOR - dinoSunk - 520;

  // ---- fruit ----
  const inBox = {B: [490, 1286], M: [578, 1292], S: [636, 1300]};
  const grab = ramp(frame, [[6.6, 0], [7.1, 1]], Easing.out(Easing.back(1.4)));
  const flick = ramp(frame, [[7.4, 0], [7.9, 1]], Easing.inOut(Easing.quad));
  const chestB = [bobX - 30, 1188], chestM = [bobX + 58, 1236];
  let B = [lerp(inBox.B[0], chestB[0], grab), lerp(inBox.B[1], chestB[1], grab) - Math.sin(grab * Math.PI) * 140];
  let M = [lerp(inBox.M[0], chestM[0], grab), lerp(inBox.M[1], chestM[1], grab) - Math.sin(grab * Math.PI) * 120];
  const da = dinoArm(dinoX, FLOOR - dinoSunk);
  const S = [lerp(inBox.S[0], da.x, flick), lerp(inBox.S[1], da.y + 10, flick) - Math.sin(flick * Math.PI) * 160];
  let sRot = 0, sOpen = 0;
  if (t >= 10.5 && t < 19) { const sag = 12 * ramp(frame, [[10.5, 0], [11.4, 1]]); B = [B[0], B[1] + sag]; M = [M[0], M[1] + sag]; }
  if (t >= 12.2) { sRot = 180 * ramp(frame, [[12.2, 0], [12.55, 1]], Easing.inOut(Easing.cubic)); sOpen = ramp(frame, [[12.6, 0], [12.7, 1]]); }
  if (t >= 15.0 && t < 16.8) {
    const k = spr(frame, 15.0, 12, 150) * (1 - ramp(frame, [[16.4, 0], [16.75, 1]]));
    B = [lerp(chestB[0], bobX + 190, k), lerp(chestB[1] + 12, 1140, k)];
  }
  // Bob holds the big one up and squeezes; it cracks empty, then the medium one
  const bigCrack = ramp(frame, [[19.8, 0], [20.3, 1]], Easing.out(Easing.cubic));
  const medCrack = ramp(frame, [[21.05, 0], [21.5, 1]], Easing.out(Easing.cubic));
  if (t >= 19.0) {
    const lift = spr(frame, 19.0, 12, 170);
    const shake = t < 19.8 ? Math.sin(frame * 1.7) * 6 : 0;
    B = [lerp(chestB[0], bobX + 165, lift) + shake, lerp(chestB[1] + 12, 1080, lift)];
    if (t >= 20.5) { const lm = spr(frame, 20.5, 12, 170); M = [lerp(chestM[0], bobX + 165, lm), lerp(chestM[1] + 12, 1100, lm)]; }
  }
  const shells = t >= 21.7;
  const shellDrop = spr(frame, 21.7, 10, 170);
  // the final gag: Bob tosses a half-shell over his shoulder and it lands on his head
  const hatK = ramp(frame, [[29.8, 0], [30.4, 1]], Easing.in(Easing.quad));
  const onHead = t >= 30.4;

  // ---- seeds ----
  const heapX = 790;
  const heapGrow = ramp(frame, [[12.7, 0], [13.5, 1]], Easing.out(Easing.cubic));
  const share = ramp(frame, [[24.0, 0], [25.0, 1]], Easing.inOut(Easing.cubic));
  const eat = ramp(frame, [[27.6, 0], [31.0, 0.6]]);
  const heapAmt = heapGrow * (1 - 0.5 * share) * (1 - eat);
  const handful = t >= 25.0 ? 1 - eat : 0;

  // ---- camera ----
  let camScale = 1, originX = 540, originY = 1150, camX = 0, camY = 0;
  if (t < 2.4) { camScale = 1 + 0.6 * ramp(frame, [[1.0, 0], [1.6, 1]], Easing.out(Easing.cubic)); originY = 1300; }
  else if (t < 6.6) { camScale = 1.25; originY = 1250; }
  else if (t < 12.2) { camScale = 1 + 0.12 * ramp(frame, [[10.5, 0], [12.2, 1]]); originX = 420; originY = 1150; } // creeping push while Bob's face drops
  else if (t < 15.0) {
    const z = ramp(frame, [[13.45, 0], [13.75, 1]], Easing.out(Easing.cubic));
    camScale = 1 + 0.95 * z; originX = 250; originY = 960;
  } else if (t < 16.8) { camScale = 1.1; originX = 560; originY = 1200; }
  else if (t < 19.0) { camScale = 1.15 + 0.1 * ramp(frame, [[16.8, 0], [18.0, 1]]); originX = 600; originY = 1250; if (t >= 18.0 && t < 18.5) camScale = 1.42; }
  else if (t < 21.7) {
    camScale = 1.3; originX = 300; originY = 1050;
    const bk = frame - s(20.2);
    if (bk >= 0 && bk < 14) { camX = (random(`bx${frame}`) - 0.5) * 30 * (1 - bk / 14); camY = (random(`by${frame}`) - 0.5) * 30 * (1 - bk / 14); }
  } else if (t < 27.6) {
    camScale = 1.18 + 0.22 * ramp(frame, [[25.0, 0], [26.6, 1]], Easing.inOut(Easing.quad)); originX = 420; originY = 1260;
  } else { camScale = 1.08; originX = 480; originY = 1300; }

  return (
    <AbsoluteFill style={{background: '#1d2650', overflow: 'hidden'}}>
      {!overhead && (
        <AbsoluteFill style={{transform: `translate(${camX}px, ${camY}px) scale(${camScale})`, transformOrigin: `${originX}px ${originY}px`}}>
          <Room frame={frame} />
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
            <ChestBack open={lid} frame={frame} shine={1 - ramp(frame, [[21.5, 0], [22.5, 1]])} />
            {grab < 0.05 && <><Pom x={inBox.B[0]} y={inBox.B[1]} r={62} /><Pom x={inBox.M[0]} y={inBox.M[1]} r={46} /></>}
            {flick < 0.05 && <Pom x={inBox.S[0]} y={inBox.S[1]} r={34} />}
            <ChestFront />
          </svg>
          <AbsoluteFill style={{clipPath: `inset(0 0 ${1920 - FLOOR - 14}px 0)`}}>
            <Dino x={dinoX} y={FLOOR + dinoSunk} scale={1.05} rot={dinoRot} squash={dinoSquash} talk={dinoTalk} eyes={dinoEyes} />
            <Bob x={bobX} y={bobY} scale={1.2} rot={bobRot} squash={bobSquash} eyes={bobEyes} mouth={bobMouth} armL={armL} armR={armR} />
          </AbsoluteFill>
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
            <Heap x={heapX} y={FLOOR + 8} amt={heapAmt} seedKey="heap" glint={t >= 12.9 && t < 21.7 ? frame / 30 : 0} />
            {/* Bob's two big ones: whole → cracked empty → shells on the floor */}
            {grab >= 0.05 && !shells && (
              <>
                {bigCrack <= 0 ? <Pom x={B[0]} y={B[1]} r={62} rot={Math.sin(frame / 9) * 4} /> : <EmptyPom x={B[0]} y={B[1]} r={62} k={bigCrack} />}
                {medCrack <= 0 ? <Pom x={M[0]} y={M[1]} r={46} /> : <EmptyPom x={M[0]} y={M[1]} r={46} k={medCrack} />}
              </>
            )}
            {shells && (
              <>
                <EmptyPom x={lerp(B[0], bobX - 60, shellDrop)} y={lerp(B[1], FLOOR - 40, shellDrop)} r={62} k={1} />
                <EmptyPom x={lerp(M[0], bobX + 80, shellDrop)} y={lerp(M[1], FLOOR - 30, shellDrop)} r={46} k={1} />
              </>
            )}
            {/* half-shell flying over Bob's shoulder and landing on his head */}
            {hatK > 0 && (() => {
              const hx = lerp(bobX - 60, bobX - 8, hatK), hy = lerp(FLOOR - 40, bobHead + 60, hatK) - Math.sin(hatK * Math.PI) * 420;
              const rot = onHead ? 0 : -720 * hatK;
              const sq = onHead ? 1 + 0.15 * Math.max(0, 1 - (t - 30.4) / 0.25) : 1;
              return (
                <g transform={`translate(${hx} ${hy}) rotate(${rot}) scale(${sq} ${1 / sq})`}>
                  <path d="M -66 10 A 66 66 0 0 1 66 10 Z" fill="#d8323a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
                  <path d="M -66 10 L 66 10" stroke={INK} strokeWidth={7} />
                  <ellipse cx={-22} cy={-22} rx={14} ry={8} fill="#fff" opacity={0.5} />
                </g>
              );
            })()}
            {flick >= 0.05 && sOpen < 1 && <Pom x={S[0]} y={S[1]} r={34} rot={sRot} open={sOpen} />}
            {t >= 12.6 && t < 13.7 && Array.from({length: 16}).map((_, i) => {
              const k = Math.min(1, Math.max(0, (t - 12.6 - i * 0.04) / 0.5));
              if (k <= 0 || k >= 1) return null;
              const x = lerp(S[0], heapX + (random(`sp${i}`) - 0.5) * 220, k), y = lerp(S[1], FLOOR - 20, k * k) - Math.sin(k * Math.PI) * 60;
              return <ellipse key={i} cx={x} cy={y} rx={12} ry={9} fill="#e2283f" stroke={INK} strokeWidth={3} />;
            })}
            <Puff x={bobX + 165} y={1080} t0={19.8} frame={frame} />
            <Puff x={bobX + 165} y={1100} t0={21.05} frame={frame} size={0.7} />
            <Moth x={bobX + 165} y={1060} t0={19.9} frame={frame} />
            {share > 0 && share < 1 && (
              <g transform={`translate(${lerp(heapX, bobX + 80, share)} ${lerp(FLOOR - 40, 1290, share) - Math.sin(share * Math.PI) * 180})`}>
                <Heap x={0} y={0} amt={0.25} w={110} seedKey="hand" />
              </g>
            )}
            {handful > 0 && <Heap x={bobX + 80} y={1290} amt={0.25 * handful} w={110} seedKey="hand" />}
            {[28.3].map((t0, j) => {
              const k = (t - t0) / 0.65;
              if (k <= 0 || k >= 1) return null;
              const dh = dinoArm(dinoX, FLOOR - dinoSunk);
              const x = lerp(bobX + 90, dh.x - 30, k), y = lerp(1250, dh.y - 200, k) - Math.sin(k * Math.PI) * 260;
              return <g key={j}>{[0, 1, 2].map((q) => <ellipse key={q} cx={x + q * 16} cy={y + q * 8} rx={10} ry={8} fill="#e2283f" stroke={INK} strokeWidth={3} />)}</g>;
            })}
          </svg>
          <Sparkles frame={frame} cx={540} cy={1250} amt={ramp(frame, [[0.6, 0], [0.9, 1], [2.3, 1], [2.4, 0]])} spread={220} />
          <Sparkles frame={frame} cx={heapX} cy={1400} amt={ramp(frame, [[12.8, 0], [13.1, 1], [21.4, 1], [21.7, 0]])} spread={160} />
          <Sparkles frame={frame} cx={bobX + 20} cy={1150} amt={ramp(frame, [[26.6, 0], [26.9, 1], [27.6, 1], [27.8, 0]])} spread={190} />
          <Emotes frame={frame} bobX={bobX} bobHead={bobHead} dinoX={dinoX} dinoHead={dinoHead} />
          {/* pictogram thoughts instead of words */}
          <Think frame={frame} t0={9.1} t1={10.5} cx={720} cy={720} tx={dinoX - 230} ty={dinoHead + 20}>
            <path d="M -60 0 L -15 45 L 70 -50" stroke="#2fa35a" strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Think>
          <Think frame={frame} t0={15.6} t1={16.7} cx={740} cy={720} tx={dinoX - 230} ty={dinoHead + 20}>
            <g transform="scale(0.9)"><Pom x={0} y={10} r={62} /></g>
            <path d="M -75 -65 L 75 75 M 75 -65 L -75 75" stroke="#e04040" strokeWidth={20} strokeLinecap="round" />
          </Think>
        </AbsoluteFill>
      )}
      {overhead && <Overhead frame={frame} />}
      <EndCard frame={frame} />

      {/* ---- audio ---- */}
      {SFX.map((x, i) => (
        <Sequence key={i} from={s(x.t)} durationInFrames={x.dur ? s(x.dur) : s(5)} layout="none">
          <Audio src={A(x.f)} volume={(f) => (x.dur ? x.vol * interpolate(f, [0, 8, s(x.dur) - 12, s(x.dur)], [0, 1, 1, 0], {extrapolateRight: 'clamp'}) : x.vol)} />
        </Sequence>
      ))}
      <Sequence from={s(16.8)} durationInFrames={s(1.75)} layout="none">
        <Audio src={A('ep_mukayyif/sfx/tiptoe.mp3')} volume={(f) => 0.4 * interpolate(f, [0, 6, s(1.75) - 8, s(1.75)], [0, 1, 1, 0], {extrapolateRight: 'clamp'})} />
      </Sequence>
      <Sequence from={0} durationInFrames={s(31.3)} layout="none">
        <Loop durationInFrames={s(19.5)}>
          <Audio src={A('ep_mukayyif/sfx/bed.mp3')} volume={() => 0.17 * interpolate(frame, BED_GAIN.map((g) => s(g[0])), BED_GAIN.map((g) => g[1]), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
        </Loop>
      </Sequence>
    </AbsoluteFill>
  );
};
