import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import {Bob} from '../characters/Bob';
import {Dino} from '../characters/Dino';
import {INK, Eyes} from '../characters/common';

/* «هز الفنجال» — no dialogue, no on-screen text. Bob doesn't know the Saudi custom of shaking the finjan to say
   "enough", so host Dino keeps refilling. Cold open (flash-forward) -> record scratch -> rewind -> story -> reversal.
   Everything is a pure function of story time `tau`, which lets the cold open and the rewind replay the story itself. */
export const FJ_FPS = 30;
export const FJ_DURATION_S = 31.75;
const FPS = FJ_FPS;
const A = (p: string) => staticFile(p);
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const R = (x: number, pts: [number, number][], ease?: (n: number) => number) =>
  interpolate(x, pts.map((p) => p[0]), pts.map((p) => p[1]), {...CL, easing: ease});
const sp = (x: number, t0: number, damping = 12, stiffness = 160) =>
  x < t0 ? 0 : spring({frame: (x - t0) * FPS, fps: FPS, config: {damping, stiffness}});
const pop = (x: number, t0: number, t1: number) => (x < t0 || x > t1 ? 0 : sp(x, t0, 11, 190) * R(x, [[t1 - 0.2, 1], [t1, 0]]));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const inW = (x: number, a: number, b: number) => x >= a && x < b;
const OUT = Easing.out(Easing.cubic), INOUT = Easing.inOut(Easing.cubic);

/* ----------------------------- story beats (single source of truth) ----------------------------- */
// Bob's phase: pour i starts at P[i][0] and lasts P[i][1]; sip i at Q[i]. From i>=3 each empty cup is tossed onto a tower.
const P: [number, number][] = [[3.0, 0.8], [5.6, 0.6], [7.4, 0.55], [8.75, 0.4], [9.45, 0.35], [10.0, 0.35], [10.55, 0.35], [11.1, 0.35], [11.65, 0.35], [12.2, 0.35]];
const Q: [number, number][] = [[4.2, 0.7], [6.6, 0.5], [8.2, 0.4], [9.2, 0.22], [9.85, 0.2], [10.4, 0.2], [10.95, 0.2], [11.5, 0.2], [12.05, 0.2], [12.6, 0.2]];
const TOSS_FROM = 3;
const SNEAK_POUR: [number, number] = [13.75, 0.6];
const RUN0 = 14.9, CORR0 = 15.2, POOF = 16.1, CORR_POUR: [number, number] = [16.5, 0.4], COLLAPSE = 17.0;
const DEMO0 = 18.6, SHAKE_D: [number, number] = [19.45, 0.5], BOB_SHAKE: [number, number] = [20.9, 0.55], FREE = 21.4;
// Reversal: Bob pours for Dino.
const RP: [number, number][] = [[23.5, 0.55], [24.85, 0.33], [25.45, 0.33], [26.0, 0.33], [26.5, 0.33]];
const RQ: [number, number][] = [[24.15, 0.4], [25.22, 0.18], [25.82, 0.18], [26.37, 0.18], [26.87, 0.18]];
const EMPTY = 27.0, FAINT = 28.0, END = 28.75;

/* ----------------------------- audio plan ----------------------------- */
type Cue = {f: string; t: number; vol: number; dur?: number};
const F = (n: string) => `ep_finjan/sfx/${n}.mp3`, V = (n: string) => `ep_finjan/vox/${n}.mp3`;
const M = (n: string) => `ep_mukayyif/sfx/${n}.mp3`, G = (n: string) => `ep_ghanima/sfx/${n}.mp3`;
const SFX: Cue[] = [
  // cold open (flash-forward), record scratch, rewind
  {f: F('vibrate'), t: 0.0, vol: 0.55}, {f: F('rattle'), t: 0.05, vol: 0.45, dur: 1.7}, {f: V('bob_bbb'), t: 0.15, vol: 0.95},
  {f: F('heart'), t: 0.2, vol: 0.5, dur: 1.55}, {f: F('steam'), t: 0.55, vol: 0.35, dur: 1.2},
  {f: F('scratch'), t: 1.75, vol: 0.95}, {f: F('rewind'), t: 1.95, vol: 0.7},
  // welcome + first cup (close-up insert)
  {f: V('dino_hum'), t: 2.6, vol: 0.75}, {f: M('whoosh'), t: 3.28, vol: 0.35},
  {f: F('sip'), t: 4.35, vol: 0.8}, {f: V('bob_mmm'), t: 4.75, vol: 0.95},
  {f: V('bob_eh'), t: 6.2, vol: 0.95}, {f: V('bob_eh2'), t: 7.95, vol: 0.9},
  // caffeine creeping in
  {f: F('heart'), t: 10.3, vol: 0.35, dur: 2.5}, {f: F('rattle'), t: 11.3, vol: 0.3, dur: 1.5}, {f: F('steam'), t: 11.25, vol: 0.45},
  // refusal 1: hide the cup -> Dino pours behind his back anyway
  {f: M('whoosh'), t: 12.9, vol: 0.45}, {f: V('bob_hehe'), t: 13.05, vol: 0.9}, {f: V('dino_hm'), t: 13.45, vol: 0.85},
  {f: V('bob_eh2'), t: 14.45, vol: 0.95}, {f: M('boing'), t: 14.5, vol: 0.4},
  // refusal 2: run -> Dino is already there
  {f: F('whip'), t: 14.9, vol: 0.8}, {f: F('run'), t: 15.2, vol: 0.7, dur: 0.95}, {f: V('bob_scream'), t: 15.3, vol: 0.75},
  {f: F('poof'), t: 16.1, vol: 0.8}, {f: F('skid'), t: 16.12, vol: 0.75},
  // collapse (the cold-open moment), Dino figures it out
  {f: F('vibrate'), t: 17.0, vol: 0.55}, {f: F('rattle'), t: 17.0, vol: 0.45, dur: 1.5}, {f: V('bob_bbb'), t: 17.1, vol: 0.9},
  {f: F('heart'), t: 17.0, vol: 0.45, dur: 1.5}, {f: V('dino_hm'), t: 17.65, vol: 0.85}, {f: V('dino_oh'), t: 18.15, vol: 0.9},
  {f: F('bulb'), t: 18.3, vol: 0.6},
  // demonstration
  {f: M('whoosh'), t: 18.6, vol: 0.4}, {f: F('clink'), t: 18.85, vol: 0.3}, {f: M('pop'), t: 19.0, vol: 0.45},
  {f: F('sip'), t: 19.1, vol: 0.6}, {f: F('shake'), t: SHAKE_D[0], vol: 0.95}, {f: M('boing'), t: 20.05, vol: 0.3},
  // Bob gets it
  {f: F('bulb'), t: 20.45, vol: 0.65}, {f: V('bob_aha'), t: 20.5, vol: 0.95}, {f: M('whoosh'), t: 20.88, vol: 0.35},
  {f: F('shake'), t: BOB_SHAKE[0] + 0.05, vol: 1.0}, {f: F('triumph'), t: FREE - 0.05, vol: 0.75},
  {f: M('whoosh'), t: 21.6, vol: 0.35}, {f: F('clink'), t: 21.88, vol: 0.3}, {f: V('bob_phew'), t: 22.0, vol: 0.9}, {f: G('sparkle'), t: 22.15, vol: 0.4},
  // reversal
  {f: M('whoosh'), t: 22.9, vol: 0.45}, {f: F('clink'), t: 23.28, vol: 0.3},
  {f: V('dino_ahh'), t: 24.45, vol: 0.9}, {f: V('bob_groan'), t: 25.6, vol: 0.6},
  {f: F('drip'), t: EMPTY + 0.3, vol: 0.55}, {f: M('boing'), t: EMPTY + 0.42, vol: 0.3},
  {f: V('dino_giggle'), t: 27.5, vol: 0.9}, {f: M('faint'), t: FAINT, vol: 0.55}, {f: F('thud'), t: FAINT + 0.38, vol: 0.8},
  // end card
  {f: M('whoosh'), t: END, vol: 0.5}, {f: M('jingle'), t: END + 0.1, vol: 0.6},
];
P.forEach(([t0, d], i) => SFX.push({f: F(i < 3 ? 'pour' : 'pour_short'), t: t0 + (i < 3 ? 0.12 : 0.02), vol: i < 3 ? 0.75 : 0.65, dur: d + 0.15}));
Q.forEach(([t0], i) => {
  if (i > 0) SFX.push({f: F('sip'), t: t0 + 0.05, vol: i < 3 ? 0.75 : 0.5});
  if (i >= TOSS_FROM) { SFX.push({f: F('stack'), t: Q[i][0] + Q[i][1] + 0.22, vol: 0.55}); SFX.push({f: M('pop'), t: Q[i][0] + Q[i][1] + 0.04, vol: 0.3}); }
});
SFX.push({f: F('pour'), t: SNEAK_POUR[0] + 0.1, vol: 0.75, dur: SNEAK_POUR[1] + 0.2});
SFX.push({f: F('pour_short'), t: CORR_POUR[0] + 0.02, vol: 0.75});
RP.forEach(([t0, d], i) => SFX.push({f: F(i === 0 ? 'pour' : 'pour_short'), t: t0 + 0.05, vol: 0.65, dur: d + 0.15}));
RQ.forEach(([t0, d], i) => {
  SFX.push({f: F('sip'), t: t0 + 0.03, vol: 0.5});
  if (i > 0) SFX.push({f: F('stack'), t: t0 + d + 0.22, vol: 0.5});
});
const MUSIC: {f: string; t: number; end: number; vol: number}[] = [
  {f: 'ep_finjan/music/cold.mp3', t: 0, end: 1.75, vol: 0.5},
  {f: 'ep_finjan/music/main.mp3', t: 2.5, end: COLLAPSE, vol: 0.42},
  {f: 'ep_finjan/music/end.mp3', t: FREE, end: FAINT + 0.05, vol: 0.42},
];

/* ----------------------------- props ----------------------------- */
const COFFEE = '#c99a45';
export const Finjan: React.FC<{x: number; y: number; s?: number; fill?: number; rot?: number; steam?: number; frame?: number}> = ({x, y, s = 1, fill = 0, rot = 0, steam = 0, frame = 0}) => (
  // (x,y) = centre of the cup's base
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {steam > 0.02 && [0, 1, 2].map((i) => {
      const ph = ((frame + i * 13) % 40) / 40;
      return <path key={i} d={`M ${-12 + i * 12} ${-44 - ph * 30} q 8 -10 0 -20 q -8 -10 0 -20`} stroke="#ffffff" strokeWidth={4} fill="none" strokeLinecap="round"
                   opacity={steam * Math.sin(ph * Math.PI) * 0.8} />;
    })}
    <path d="M -26 -40 L 26 -40 L 18 -6 Q 0 2 -18 -6 Z" fill="#ffffff" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M -24 -31 L 24 -31" stroke="#d9a441" strokeWidth={4} />
    <path d="M -12 -18 l 6 -6 l 6 6 l 6 -6 l 6 6" stroke="#3f9e8e" strokeWidth={3} fill="none" />
    {fill > 0.02 && <ellipse cx={0} cy={-40 + 3} rx={24 * (0.75 + 0.25 * fill)} ry={5} fill={COFFEE} stroke={INK} strokeWidth={2.5} opacity={Math.min(1, fill * 2)} />}
    <ellipse cx={0} cy={-40} rx={26} ry={6} fill="none" stroke={INK} strokeWidth={4} />
    <ellipse cx={0} cy={-2} rx={13} ry={3.5} fill="#e9e3d6" stroke={INK} strokeWidth={3} />
  </g>
);

/* Brass dallah. Origin = the grip on its handle; spout points left unless flip. */
const DALLAH_TIP: [number, number] = [-196, -78];
const dallahTip = (x: number, y: number, s: number, tilt: number, flip: boolean): [number, number] => {
  const lx = DALLAH_TIP[0] * (flip ? -1 : 1) * s, ly = DALLAH_TIP[1] * s;
  const a = (tilt * Math.PI) / 180;
  return [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a)];
};
const Dallah: React.FC<{x: number; y: number; s?: number; tilt?: number; flip?: boolean}> = ({x, y, s = 1, tilt = 0, flip = false}) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s * (flip ? -1 : 1)} ${s})`} strokeLinejoin="round" strokeLinecap="round">
    {/* spout */}
    <path d="M -110 -6 C -140 -20, -160 -40, -176 -62 L -198 -80 L -186 -66 C -170 -50, -150 -18, -112 14 Z" fill="#d9a441" stroke={INK} strokeWidth={6} />
    {/* handle */}
    <path d="M -36 -52 C -6 -56, 6 -20, -2 6 C -8 30, -22 48, -34 56" stroke={INK} strokeWidth={15} fill="none" />
    <path d="M -36 -52 C -6 -56, 6 -20, -2 6 C -8 30, -22 48, -34 56" stroke="#b07a22" strokeWidth={7} fill="none" />
    {/* foot + belly */}
    <path d="M -108 88 L -40 88 L -48 74 L -100 74 Z" fill="#b07a22" stroke={INK} strokeWidth={6} />
    <path d="M -74 -8 C -128 -8, -136 30, -122 54 C -112 74, -36 74, -26 54 C -12 30, -20 -8, -74 -8 Z" fill="#d9a441" stroke={INK} strokeWidth={6} />
    <path d="M -110 30 C -100 50, -60 56, -40 40" stroke="#f4d27a" strokeWidth={7} fill="none" opacity={0.9} />
    {/* waist + shoulder */}
    <path d="M -96 -6 C -92 -22, -56 -22, -52 -6 Z" fill="#b07a22" stroke={INK} strokeWidth={5} />
    <path d="M -90 -18 C -100 -40, -114 -50, -116 -60 L -32 -60 C -34 -50, -48 -40, -58 -18 Z" fill="#d9a441" stroke={INK} strokeWidth={6} />
    {/* lid: stepped dome + finial */}
    <path d="M -118 -60 L -30 -60 L -36 -70 L -112 -70 Z" fill="#b07a22" stroke={INK} strokeWidth={5} />
    <path d="M -104 -70 C -100 -100, -48 -100, -44 -70 Z" fill="#d9a441" stroke={INK} strokeWidth={6} />
    <path d="M -82 -96 C -86 -112, -62 -112, -66 -96 Z" fill="#b07a22" stroke={INK} strokeWidth={5} />
    <circle cx={-74} cy={-118} r={8} fill="#f4d27a" stroke={INK} strokeWidth={5} />
    <path d="M -92 -84 C -84 -92, -72 -92, -66 -86" stroke="#f4d27a" strokeWidth={5} fill="none" />
  </g>
);

/* coffee stream along a quadratic arc; head/tail in 0..1 */
const Stream: React.FC<{a: [number, number]; b: [number, number]; head: number; tail: number; lift?: number}> = ({a, b, head, tail, lift = 30}) => {
  if (head <= tail + 0.01) return null;
  const c: [number, number] = [lerp(a[0], b[0], 0.35), Math.min(a[1], b[1]) - lift];
  const pt = (u: number) => {
    const v = 1 - u;
    return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
  };
  const pts = Array.from({length: 18}).map((_, i) => pt(lerp(tail, head, i / 17)));
  const d = 'M ' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ');
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} stroke={INK} strokeWidth={13} />
      <path d={d} stroke={COFFEE} strokeWidth={7} />
    </g>
  );
};

const CupTower: React.FC<{x: number; y: number; n: number; frame: number; wobble?: number}> = ({x, y, n, frame, wobble = 0}) => (
  <g>
    {Array.from({length: Math.floor(n)}).map((_, i) => {
      const sway = Math.sin(frame / 4 + i * 0.6) * wobble * i * 1.6;
      return <Finjan key={i} x={x + sway} y={y - i * 30} s={0.95} />;
    })}
  </g>
);

const Tray: React.FC<{x: number; y: number; cups: number; dallah?: boolean}> = ({x, y, cups, dallah = false}) => (
  <g>
    <ellipse cx={x} cy={y + 8} rx={150} ry={34} fill="#9c6a1e" stroke={INK} strokeWidth={6} />
    <ellipse cx={x} cy={y} rx={150} ry={34} fill="#d9a441" stroke={INK} strokeWidth={7} />
    <ellipse cx={x} cy={y} rx={118} ry={24} fill="none" stroke="#b07a22" strokeWidth={5} />
    {/* dates bowl */}
    <g transform={`translate(${x + 62} ${y - 4})`}>
      {[[-26, -22], [-6, -28], [14, -22], [-16, -36], [6, -40], [26, -30]].map(([dx, dy], i) => (
        <ellipse key={i} cx={dx} cy={dy} rx={13} ry={8} fill={i % 2 ? '#6b3410' : '#7d4016'} stroke={INK} strokeWidth={3} transform={`rotate(${i * 30 - 40} ${dx} ${dy})`} />
      ))}
      <path d="M -44 -22 L 44 -22 C 40 6, -40 6, -44 -22 Z" fill="#cfe7ef" stroke={INK} strokeWidth={5} opacity={0.95} />
    </g>
    {Array.from({length: cups}).map((_, i) => <Finjan key={i} x={x - 70 + (i % 2) * 6} y={y - 6 - i * 28} s={0.85} />)}
    {dallah && <Dallah x={x + 10} y={y - 96} s={0.85} />}
  </g>
);

/* ----------------------------- sets ----------------------------- */
const SADU = (id: string) => (
  <pattern id={id} width={96} height={64} patternUnits="userSpaceOnUse">
    <rect width={96} height={64} fill="#a3202a" />
    <rect y={0} width={96} height={10} fill="#1d1a1a" /><rect y={54} width={96} height={10} fill="#1d1a1a" />
    <path d="M 0 32 L 16 18 L 32 32 L 48 18 L 64 32 L 80 18 L 96 32 L 80 46 L 64 32 L 48 46 L 32 32 L 16 46 Z" fill="#f3e6cf" />
    <path d="M 16 26 L 22 32 L 16 38 L 10 32 Z M 48 26 L 54 32 L 48 38 L 42 32 Z M 80 26 L 86 32 L 80 38 L 74 32 Z" fill="#1d1a1a" />
    <rect y={12} width={96} height={3} fill="#e8b23a" /><rect y={49} width={96} height={3} fill="#e8b23a" />
  </pattern>
);

const Wall: React.FC<{x0: number; x1: number; frame: number; lanterns: number[]; windows: number[]}> = ({x0, x1, frame, lanterns, windows}) => {
  const w = x1 - x0;
  return (
    <g>
      <rect x={x0} y={-400} width={w} height={1900} fill="url(#fjwall)" />
      {/* Najdi parapet triangles */}
      <rect x={x0} y={180} width={w} height={26} fill="#c9935a" />
      {Array.from({length: Math.ceil(w / 60) + 1}).map((_, i) => {
        const x = x0 + i * 60;
        return <path key={i} d={`M ${x} 206 L ${x + 30} 250 L ${x + 60} 206 Z`} fill="#f6ead3" stroke="#b9824b" strokeWidth={3} />;
      })}
      {Array.from({length: Math.ceil(w / 120) + 1}).map((_, i) => {
        const x = x0 + 40 + i * 120;
        return <path key={i} d={`M ${x} 300 L ${x + 18} 270 L ${x + 36} 300 Z`} fill="#9a6838" opacity={0.55} />;
      })}
      {windows.map((wx, i) => (
        <g key={i}>
          <path d={`M ${wx - 130} 900 L ${wx - 130} 560 Q ${wx} 420 ${wx + 130} 560 L ${wx + 130} 900 Z`} fill="#f6ead3" stroke={INK} strokeWidth={9} />
          <path d={`M ${wx - 104} 880 L ${wx - 104} 572 Q ${wx} 466 ${wx + 104} 572 L ${wx + 104} 880 Z`} fill="#1c2a55" />
          <circle cx={wx + 40} cy={600} r={34} fill="#fff4c4" opacity={0.9} />
          <circle cx={wx + 54} cy={590} r={30} fill="#1c2a55" />
          {[[wx - 60, 650], [wx - 20, 720], [wx + 70, 760], [wx - 74, 800]].map(([sx, sy], j) => <circle key={j} cx={sx} cy={sy} r={4} fill="#fff4c4" opacity={0.5 + 0.5 * Math.sin(frame / 9 + j)} />)}
          {/* teal shutters, open */}
          <path d={`M ${wx - 130} 560 L ${wx - 210} 590 L ${wx - 210} 900 L ${wx - 130} 900 Z`} fill="#2f8f8a" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <path d={`M ${wx + 130} 560 L ${wx + 210} 590 L ${wx + 210} 900 L ${wx + 130} 900 Z`} fill="#2f8f8a" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          {[0, 1, 2, 3].map((j) => <path key={j} d={`M ${wx - 200} ${630 + j * 66} L ${wx - 140} ${620 + j * 66} M ${wx + 140} ${620 + j * 66} L ${wx + 200} ${630 + j * 66}`} stroke="#1f6b67" strokeWidth={6} />)}
          <rect x={wx - 160} y={900} width={320} height={26} rx={6} fill="#c9935a" stroke={INK} strokeWidth={7} />
        </g>
      ))}
      {lanterns.map((lx, i) => {
        const sw = Math.sin(frame / 22 + i) * 3;
        return (
          <g key={i} transform={`rotate(${sw} ${lx} 0)`}>
            <circle cx={lx} cy={560} r={200} fill="url(#fjglow)" />
            <path d={`M ${lx} 0 L ${lx} 440`} stroke={INK} strokeWidth={5} />
            <path d={`M ${lx - 40} 470 L ${lx} 440 L ${lx + 40} 470 Z`} fill="#b07a22" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <path d={`M ${lx - 44} 470 L ${lx + 44} 470 L ${lx + 34} 600 L ${lx - 34} 600 Z`} fill="#ffd77a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
            <path d={`M ${lx - 15} 470 L ${lx - 12} 600 M ${lx + 15} 470 L ${lx + 12} 600`} stroke="#b07a22" strokeWidth={5} />
            <path d={`M ${lx - 40} 600 L ${lx + 40} 600 L ${lx} 640 Z`} fill="#b07a22" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
};

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="fjwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0d6ab" /><stop offset="1" stopColor="#d9ab70" /></linearGradient>
    <radialGradient id="fjglow"><stop offset="0" stopColor="#fff0b8" stopOpacity={0.6} /><stop offset="1" stopColor="#fff0b8" stopOpacity={0} /></radialGradient>
    <linearGradient id="fjcarpet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c1b22" /><stop offset="1" stopColor="#9e2a2c" /></linearGradient>
    {SADU('fjsadu')}
  </defs>
);

const Carpet: React.FC<{x0: number; x1: number; y: number}> = ({x0, x1, y}) => (
  <g>
    <rect x={x0} y={y} width={x1 - x0} height={900} fill="url(#fjcarpet)" />
    <rect x={x0} y={y + 30} width={x1 - x0} height={30} fill="url(#fjsadu)" opacity={0.9} />
    {Array.from({length: Math.ceil((x1 - x0) / 180) + 1}).map((_, i) => {
      const cx = x0 + i * 180 + 90;
      return <path key={i} d={`M ${cx} ${y + 120} L ${cx + 50} ${y + 190} L ${cx} ${y + 260} L ${cx - 50} ${y + 190} Z`} fill="#e8b23a" stroke="#4a0f12" strokeWidth={5} opacity={0.85} />;
    })}
  </g>
);

const Majlis: React.FC<{frame: number}> = ({frame}) => (
  <g>
    <Wall x0={-1400} x1={2400} frame={frame} lanterns={[720]} windows={[300, -700, 1500]} />
    {/* back cushions (masnad) along the wall */}
    <rect x={-1400} y={1300} width={3800} height={180} fill="url(#fjsadu)" stroke={INK} strokeWidth={9} />
    {Array.from({length: 16}).map((_, i) => {
      const x = -1380 + i * 250;
      return <rect key={i} x={x} y={1150} width={230} height={170} rx={60} fill={i % 2 ? '#2f8f8a' : '#a3202a'} stroke={INK} strokeWidth={9} />;
    })}
    <Carpet x0={-1400} x1={2400} y={1480} />
    {/* incense burner */}
    <g transform="translate(70 1600)">
      {[0, 1, 2].map((i) => {
        const ph = ((frame + i * 20) % 60) / 60;
        return <path key={i} d={`M 0 ${-80 - ph * 220} q 24 -30 0 -60 q -24 -30 0 -60`} stroke="#ffffff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.45 * Math.sin(ph * Math.PI)}
                     transform={`translate(${Math.sin(ph * 6 + i) * 14} 0)`} />;
      })}
      <path d="M -46 0 L 46 0 L 32 -40 L -32 -40 Z" fill="#6b3a1c" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d="M -40 -40 L 40 -40 L 50 -86 L -50 -86 Z" fill="#8a4b24" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d="M -30 -62 l 10 -10 l 10 10 l 10 -10 l 10 10 l 10 -10 l 10 10" stroke="#e8b23a" strokeWidth={5} fill="none" />
      <ellipse cx={0} cy={-88} rx={42} ry={10} fill="#ff8a3a" stroke={INK} strokeWidth={5} />
    </g>
  </g>
);

/* floor mattress Bob sits on (drawn in front of him) */
const Seat: React.FC = () => (
  <g>
    <rect x={40} y={1428} width={560} height={110} rx={26} fill="url(#fjsadu)" stroke={INK} strokeWidth={9} />
    <path d="M 70 1440 L 570 1440" stroke="#ffffff" strokeWidth={6} opacity={0.25} />
  </g>
);

const Corridor: React.FC<{off: number; frame: number; speed: number}> = ({off, frame, speed}) => {
  const span = 1400;
  const o = ((off % span) + span) % span;
  return (
    <g>
      <g transform={`translate(${o} 0)`}>
        <Wall x0={-span * 2} x1={span * 2} frame={frame} lanterns={[-1000, -300, 400, 1100]} windows={[-1300, -600, 100, 800]} />
        <rect x={-span * 2} y={1340} width={span * 4} height={160} fill="url(#fjsadu)" stroke={INK} strokeWidth={9} />
        <Carpet x0={-span * 2} x1={span * 2} y={1500} />
      </g>
      {speed > 0.05 && Array.from({length: 14}).map((_, i) => {
        const y = 300 + random(`sl${i}`) * 1400, len = 200 + random(`sll${i}`) * 400;
        const x = ((random(`slx${i}`) * 1600 + frame * 90 * speed) % 1700) - 300;
        return <path key={i} d={`M ${x} ${y} L ${x + len} ${y}`} stroke="#ffffff" strokeWidth={8} strokeLinecap="round" opacity={0.55 * speed} />;
      })}
    </g>
  );
};

/* ----------------------------- emotes ----------------------------- */
export const Bulb: React.FC<{x: number; y: number; p: number; frame: number}> = ({x, y, p, frame}) => p <= 0.01 ? null : (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    {Array.from({length: 8}).map((_, i) => {
      const a = (i / 8) * Math.PI * 2, r0 = 78, r1 = 104 + 8 * Math.sin(frame / 3);
      return <path key={i} d={`M ${Math.cos(a) * r0} ${Math.sin(a) * r0 - 10} L ${Math.cos(a) * r1} ${Math.sin(a) * r1 - 10}`} stroke="#ffc531" strokeWidth={9} strokeLinecap="round" />;
    })}
    <path d="M -46 -10 C -46 -70, 46 -70, 46 -10 C 46 20, 22 30, 20 52 L -20 52 C -22 30, -46 20, -46 -10 Z" fill="#fff07a" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <rect x={-22} y={52} width={44} height={24} rx={6} fill="#b9b9b9" stroke={INK} strokeWidth={7} />
    <path d="M -14 22 L -6 -8 L 0 14 L 6 -8 L 14 22" stroke="#e0a020" strokeWidth={5} fill="none" strokeLinejoin="round" />
  </g>
);
export const QMark: React.FC<{x: number; y: number; p: number; frame: number; n?: number}> = ({x, y, p, frame, n = 1}) => p <= 0.01 ? null : (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    {Array.from({length: n}).map((_, i) => (
      <g key={i} transform={`translate(${(i - (n - 1) / 2) * 70} ${Math.sin(frame / 4 + i) * 8}) rotate(${Math.sin(frame / 5 + i) * 10})`}>
        <path d="M -24 -30 C -24 -66, 30 -66, 30 -34 C 30 -12, 4 -8, 4 14" stroke={INK} strokeWidth={22} fill="none" strokeLinecap="round" />
        <path d="M -24 -30 C -24 -66, 30 -66, 30 -34 C 30 -12, 4 -8, 4 14" stroke="#ff5a4a" strokeWidth={12} fill="none" strokeLinecap="round" />
        <circle cx={4} cy={42} r={11} fill="#ff5a4a" stroke={INK} strokeWidth={5} />
      </g>
    ))}
  </g>
);
export const Heart: React.FC<{x: number; y: number; p: number; frame: number}> = ({x, y, p, frame}) => p <= 0.01 ? null : (
  <g transform={`translate(${x} ${y - (1 - p) * 30}) scale(${p * (0.9 + 0.12 * Math.abs(Math.sin(frame / 3)))})`}>
    <path d="M 0 30 C -70 -20, -40 -70, 0 -36 C 40 -70, 70 -20, 0 30 Z" fill="#ff4d6d" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <ellipse cx={-22} cy={-30} rx={10} ry={6} fill="#ffffff" opacity={0.7} transform="rotate(-30 -22 -30)" />
  </g>
);
export const Jitter: React.FC<{x: number; y: number; amt: number; frame: number; r?: number}> = ({x, y, amt, frame, r = 170}) => amt <= 0.02 ? null : (
  <g opacity={Math.min(1, amt * 1.4)} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round">
    {[-1, 1].map((side) => [0, 1].map((j) => {
      const fx = x + side * (r + j * 34), fy = y - 40 + j * 70 + (frame % 2) * 6;
      return <path key={`${side}${j}`} d={`M ${fx} ${fy - 30} l ${side * 14} 12 l ${-side * 14} 12 l ${side * 14} 12 l ${-side * 14} 12`} />;
    }))}
  </g>
);
const EarSteam: React.FC<{x: number; y: number; amt: number; frame: number; w?: number}> = ({x, y, amt, frame, w = 150}) => amt <= 0.02 ? null : (
  <g>
    {[-1, 1].map((side) => [0, 1, 2].map((i) => {
      const ph = ((frame * 1.6 + i * 9) % 26) / 26;
      const cx = x + side * (w + ph * 90), cy = y - ph * 120;
      return <circle key={`${side}${i}`} cx={cx} cy={cy} r={14 + ph * 34} fill="#ffffff" stroke={INK} strokeWidth={4} opacity={amt * (1 - ph)} />;
    }))}
  </g>
);
export const Sweat: React.FC<{x: number; y: number; p: number}> = ({x, y, p}) => p <= 0.01 ? null : (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    <path d="M 0 -40 C -26 -4, -22 22, 0 22 C 22 22, 26 -4, 0 -40 Z" fill="#7cc6ff" stroke={INK} strokeWidth={6} />
    <ellipse cx={-6} cy={4} rx={5} ry={8} fill="#ffffff" opacity={0.7} />
  </g>
);
export const DizzyStars: React.FC<{x: number; y: number; p: number; frame: number}> = ({x, y, p, frame}) => p <= 0.01 ? null : (
  <g opacity={p}>
    {[0, 1, 2].map((i) => {
      const a = frame / 5 + (i * Math.PI * 2) / 3;
      const sx = x + Math.cos(a) * 110, sy = y + Math.sin(a) * 26;
      return <path key={i} d={`M ${sx} ${sy - 20} L ${sx + 6} ${sy - 6} L ${sx + 20} ${sy - 5} L ${sx + 9} ${sy + 4} L ${sx + 13} ${sy + 18} L ${sx} ${sy + 10} L ${sx - 13} ${sy + 18} L ${sx - 9} ${sy + 4} L ${sx - 20} ${sy - 5} L ${sx - 6} ${sy - 6} Z`}
                   fill="#ffc531" stroke={INK} strokeWidth={4} />;
    })}
  </g>
);
/* curved motion arcs around something being shaken */
export const ShakeArcs: React.FC<{x: number; y: number; p: number; frame: number; r?: number}> = ({x, y, p, frame, r = 70}) => p <= 0.01 ? null : (
  <g stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" opacity={p}>
    {[-1, 1].map((side) => [0, 1].map((j) => {
      const rr = r + j * 26 + (frame % 3) * 3;
      return <path key={`${side}${j}`} d={`M ${x + side * rr * 0.5} ${y - rr} Q ${x + side * rr * 1.1} ${y - rr * 0.3} ${x + side * rr * 0.6} ${y + rr * 0.4}`} />;
    }))}
  </g>
);
export const Poof: React.FC<{x: number; y: number; k: number}> = ({x, y, k}) => k <= 0 || k >= 1 ? null : (
  <g opacity={1 - k}>
    {Array.from({length: 9}).map((_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const d = 40 + k * 220;
      return <circle key={i} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d * 0.7} r={70 * (1 - k * 0.5)} fill="#ffffff" stroke={INK} strokeWidth={6} />;
    })}
  </g>
);

/* ----------------------------- rig helpers ----------------------------- */
const BS = 1.2, DS = 1.05;
const BOB_X = 330, BOB_SIT_Y = 1720, BOB_STAND_Y = 1580, DINO_X = 850, DINO_Y = 1520, DINO_SIT_Y = 1640;
const TRAY: [number, number] = [960, 1590];
const BOB_TOWER: [number, number] = [130, 1612], DINO_TOWER: [number, number] = [612, 1665];
const handR = (bx: number, by: number, armR: number, flip = false): [number, number] => {
  const th = (armR * Math.PI) / 180;
  const nx = 840 + 30 * Math.cos(th) + 98 * Math.sin(th), ny = 532 - 30 * Math.sin(th) + 98 * Math.cos(th);
  return [bx + (nx - 810) * BS * (flip ? -1 : 1), by + (ny - 832) * BS];
};
const dinoHand = (dx: number, dy: number, flip = false): [number, number] => [dx + (flip ? 178 : -178), dy - 362];
const dinoMouth = (dx: number, dy: number): [number, number] => [dx - 222, dy - 470];
const arc = (a: [number, number], b: [number, number], k: number, h = 160): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * h];
/* which pour/sip window are we in? returns index and progress */
const win = (tau: number, list: [number, number][]) => {
  for (let i = list.length - 1; i >= 0; i--) if (tau >= list[i][0]) return {i, k: Math.min(1, (tau - list[i][0]) / list[i][1]), past: tau - list[i][0] - list[i][1]};
  return {i: -1, k: 0, past: -1};
};

type Shot = {z: number; cx: number; cy: number; shake?: number};
const camera = (tau: number): Shot => {
  const drift = Math.sin(tau * 0.9) * 6;
  if (tau < 3.3) return {z: R(tau, [[2.5, 1.0], [3.3, 1.06]]), cx: 540, cy: 1080};
  if (tau < 4.1) return {z: R(tau, [[3.3, 2.0], [4.1, 2.12]]), cx: 535, cy: 1290};
  if (tau < 8.2) return {z: R(tau, [[4.1, 1.35], [8.2, 1.48]]), cx: 560 + drift, cy: 1225};
  if (tau < 12.9) {
    let bump = 0;
    P.forEach(([t0], i) => { if (i >= 3 && tau >= t0) bump += 0.08 * Math.exp(-(tau - t0) * 7); });
    return {z: 1.3 + 0.28 * R(tau, [[8.2, 0], [12.9, 1]]) + bump, cx: 430, cy: 1250, shake: 3 * R(tau, [[10, 0], [12.9, 1]])};
  }
  if (tau < RUN0) return {z: 1.32, cx: 540 + drift, cy: 1225};
  if (tau < CORR0) return {z: 1.32, cx: R(tau, [[RUN0, 540], [CORR0, -560]], Easing.in(Easing.quad)), cy: 1225};
  if (tau < COLLAPSE) return {z: R(tau, [[CORR0, 1.0], [COLLAPSE, 1.1]]), cx: 540, cy: 1060, shake: tau > POOF && tau < POOF + 0.35 ? 10 : 0};
  if (tau < DEMO0) return {z: 1.32, cx: 500, cy: 1210, shake: 7};
  if (tau < 20.4) return {z: R(tau, [[DEMO0, 1.7], [20.4, 1.8]]), cx: 700, cy: 1085};
  if (tau < BOB_SHAKE[0] - 0.02) return {z: 1.85, cx: 390, cy: 1200, shake: 4};
  if (tau < 21.6) return {z: R(tau, [[BOB_SHAKE[0], 2.2], [21.6, 2.3]]), cx: 470, cy: 1310};
  if (tau < 22.9) return {z: R(tau, [[21.6, 1.3], [22.9, 1.36]]), cx: 540, cy: 1210};
  if (tau < EMPTY) {
    let bump = 0;
    RP.forEach(([t0], i) => { if (i >= 1 && tau >= t0) bump += 0.07 * Math.exp(-(tau - t0) * 7); });
    return {z: 1.22 + 0.16 * R(tau, [[23.5, 0], [EMPTY, 1]]) + bump, cx: 560, cy: 1170};
  }
  if (tau < 27.4) return {z: R(tau, [[EMPTY, 2.0], [27.4, 2.15]]), cx: 690, cy: 1215};
  if (tau < FAINT) return {z: R(tau, [[27.4, 1.85], [FAINT, 1.95]]), cx: 640, cy: 1150};
  return {z: R(tau, [[FAINT, 1.3], [END, 1.22]]), cx: 520, cy: 1200, shake: tau > FAINT + 0.35 && tau < FAINT + 0.6 ? 12 : 0};
};

/* ----------------------------- the story at time tau ----------------------------- */
const Story: React.FC<{tau: number; jf: number; cam?: Shot}> = ({tau, jf, cam}) => {
  const shot = cam ?? camera(tau);
  const corridor = inW(tau, CORR0, COLLAPSE);
  const sh = shot.shake ? Math.sin(jf * 2.3) * shot.shake : 0;
  const shy = shot.shake ? Math.cos(jf * 1.9) * shot.shake : 0;
  const world: React.CSSProperties = {
    position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0',
    transform: `translate(${540 + sh}px, ${960 + shy}px) scale(${shot.z}) translate(${-shot.cx}px, ${-shot.cy}px)`,
  };
  return <div style={world}>{corridor ? <CorridorScene tau={tau} jf={jf} /> : <MajlisScene tau={tau} jf={jf} />}</div>;
};

const caffeine = (tau: number) => (tau < FREE ? R(tau, [[7.9, 0], [9.5, 0.35], [12.6, 1]]) : R(tau, [[FREE, 1], [FREE + 0.4, 0]]));

const MajlisScene: React.FC<{tau: number; jf: number}> = ({tau, jf}) => {
  const c = caffeine(tau);
  const collapse = inW(tau, COLLAPSE, BOB_SHAKE[0]);
  const reversal = tau >= 22.9;
  // ---------- Bob ----------
  const stand = sp(tau, 22.9, 13, 170);
  let bobX = BOB_X, bobY = lerp(BOB_SIT_Y, BOB_STAND_Y, stand), armR = 60, armL = 0, bobRot = 0, bobSquash = 1 + Math.sin(jf / 9) * 0.01;
  let bobEyes: Eyes = 'normal', bobMouth: 'auto' | 'sad' | 'open' | 'grin' | 'flat' = 'auto', bobFlip = false;
  let bobShiver = c * c * 12 * Math.sin(jf * 2.9) + (collapse ? 14 * Math.sin(jf * 3.7) : 0);
  if (c > 0.35) bobEyes = 'shock';
  // phase 1: sips
  const sip = win(tau, Q);
  const inSip = sip.i >= 0 && sip.k < 1 && tau < 12.9;
  if (inSip) {
    const d = Q[sip.i][1];
    const up = R(tau - Q[sip.i][0], [[0, 0], [d * 0.3, 1], [d * 0.75, 1], [d, 0]]);
    armR = lerp(60, 165, up);
  }
  if (inW(tau, 4.7, 5.5)) bobEyes = 'happy';
  if (inW(tau, 7.95, 8.2)) bobEyes = 'shock';
  // refusal 1: hide cup behind back
  const hide = R(tau, [[12.9, 0], [13.15, 1], [14.4, 1], [14.6, 0]], OUT);
  armR = lerp(armR, -32, hide);
  if (inW(tau, 12.9, 13.75)) { bobEyes = 'sly'; bobMouth = 'grin'; }
  if (inW(tau, 14.45, RUN0)) { bobEyes = 'shock'; bobMouth = 'open'; }
  // run out
  if (inW(tau, RUN0, CORR0)) { bobFlip = true; bobY = BOB_STAND_Y; bobX = R(tau, [[RUN0, BOB_X], [CORR0, -420]], Easing.in(Easing.quad)); bobRot = 10; bobMouth = 'open'; bobEyes = 'shock'; }
  // collapse
  if (collapse) { bobEyes = 'shock'; bobMouth = jf % 6 < 3 ? 'open' : 'flat'; armR = 50; }
  // aha + shake
  if (inW(tau, 20.45, 20.9)) { bobEyes = 'star'; bobMouth = 'grin'; }
  if (inW(tau, 20.6, 20.85)) armR = lerp(50, 165, R(tau, [[20.6, 0], [20.66, 1], [20.8, 1], [20.85, 0]]));
  const bobShaking = inW(tau, BOB_SHAKE[0], BOB_SHAKE[0] + BOB_SHAKE[1]);
  if (bobShaking) { armR = 62 + Math.sin(jf * 2.6) * 6; bobMouth = 'grin'; bobEyes = 'happy'; }
  if (inW(tau, BOB_SHAKE[0] + BOB_SHAKE[1], 22.9)) { bobEyes = tau > 21.9 ? 'closed' : 'happy'; bobMouth = 'auto'; armR = R(tau, [[21.5, 60], [21.8, 0]]); }
  if (inW(tau, 22.0, 22.9)) bobSquash = 1 + 0.16 * Math.sin(R(tau, [[22.0, 0], [22.9, 1]]) * Math.PI);
  // reversal: Bob hosts
  if (reversal) {
    armR = lerp(0, 100, sp(tau, 23.0, 14, 170));
    bobEyes = 'happy'; bobMouth = 'grin';
    if (tau > 25.3) { bobEyes = 'normal'; bobMouth = 'flat'; armR = lerp(100, 90, R(tau, [[25.3, 0], [26.6, 1]])); }
    if (tau > EMPTY + 0.35) { bobEyes = 'shock'; bobMouth = 'open'; }
    if (tau > FAINT) { bobEyes = 'dizzy'; bobMouth = 'open'; const fk = R(tau, [[FAINT, 0], [FAINT + 0.38, 1]], Easing.in(Easing.quad)); bobRot = -16 * fk; bobY = lerp(BOB_STAND_Y, BOB_SIT_Y, fk); bobSquash = 1 + 0.25 * Math.sin(R(tau, [[FAINT + 0.3, 0], [FAINT + 0.6, 1]]) * Math.PI); armR = 140; armL = 120; }
  }
  const sipLift = armR > 100 ? R(armR, [[100, 0], [165, 1]]) : 0;
  const bobSitting = (tau < 22.95 && !inW(tau, RUN0, CORR0)) || tau > FAINT + 0.12;
  const bobHead: [number, number] = [bobX + (bobFlip ? -1 : 1) * 30, bobY - 500];
  // ---------- Dino ----------
  const dsit = sp(tau, 22.95, 13, 170);
  const dinoY = lerp(DINO_Y, DINO_SIT_Y, dsit), dinoX = DINO_X;
  let dEyes: Eyes = 'happy', dTalk = 0, dRot = 0;
  if (inW(tau, 2.6, 4.8)) dTalk = 0.25 + 0.2 * Math.sin(jf / 2.2);
  if (inW(tau, 13.4, 13.75)) { dEyes = 'normal'; dTalk = 0.3; }
  if (inW(tau, 13.75, 14.6)) dEyes = 'sly';
  if (inW(tau, 17.6, 18.15)) { dEyes = 'normal'; dRot = -6 * Math.sin(R(tau, [[17.6, 0], [18.15, 1]]) * Math.PI); dTalk = 0.2; }
  if (inW(tau, 18.15, 18.6)) { dEyes = 'shock'; dTalk = 0.6; }
  if (inW(tau, 21.6, 22.3)) { dEyes = 'closed'; dRot = -9 * Math.sin(R(tau, [[21.6, 0], [22.3, 1]]) * Math.PI); }
  if (reversal) {
    dEyes = 'happy';
    if (inW(tau, 24.4, 24.8)) { dEyes = 'closed'; dTalk = 0.5; }
    if (tau > 24.8) dEyes = 'sly';
    if (inW(tau, 27.45, 28.3)) { dEyes = 'happy'; dTalk = 0.3 + 0.3 * Math.abs(Math.sin(jf / 1.6)); }
  }
  const dinoSitting = dsit > 0.02;
  // ---------- dallah ----------
  const dh = dinoHand(dinoX, dinoY);
  const dGrip: [number, number] = [dh[0] + 4, dh[1] + 104];
  let dTilt = 8, dallahAt: 'dino' | 'tray' | 'bob' = 'dino';
  const pour = win(tau, P);
  const pourK = (k: number) => R(k, [[0, 0], [0.2, 1], [0.85, 1], [1, 0]], INOUT);
  if (pour.i >= 0 && pour.k < 1 && tau < 12.9) dTilt = lerp(8, -30, pourK(pour.k));
  if (inW(tau, SNEAK_POUR[0], SNEAK_POUR[0] + SNEAK_POUR[1])) dTilt = lerp(8, -38, pourK((tau - SNEAK_POUR[0]) / SNEAK_POUR[1]));
  if (tau >= DEMO0 + 0.25) dallahAt = 'tray';
  if (tau >= 23.0) dallahAt = 'bob';
  // ---------- cups ----------
  const tossCount = Q.filter(([t0, d], i) => i >= TOSS_FROM && tau >= t0 + d + 0.22).length;
  const props: React.ReactNode[] = [];
  const behind: React.ReactNode[] = [];
  let bobCupFill = 0;
  if (tau < 3.2) bobCupFill = 0;
  // fill/empty along P/Q in phase 1
  if (tau >= 3.0 && tau < 12.9) {
    const lastP = win(tau, P), lastQ = win(tau, Q);
    const pStart = lastP.i >= 0 ? P[lastP.i][0] : -1, qStart = lastQ.i >= 0 ? Q[lastQ.i][0] : -1;
    if (pStart > qStart) bobCupFill = R(lastP.k, [[0.2, 0], [0.85, 1]]);
    else bobCupFill = 1 - R(lastQ.k, [[0.3, 0], [0.75, 1]]);
  }
  if (tau >= 12.9) bobCupFill = R(tau, [[SNEAK_POUR[0] + 0.15, 0], [SNEAK_POUR[0] + SNEAK_POUR[1], 1]]);
  if (tau >= COLLAPSE) bobCupFill = tau < 20.6 ? 1 : R(tau, [[20.6, 1], [20.8, 0]]);
  const bh = handR(bobX, bobY, armR, bobFlip);
  let bobCupVisible = tau < 21.6 && !inW(tau, RUN0, CORR0);
  let bobCupRot = armR > 120 ? R(armR, [[120, 0], [165, 70]]) : 0;
  if (bobShaking) bobCupRot = Math.sin(jf * 2.8) * 32;
  if (collapse) bobCupRot = Math.sin(jf * 3.3) * 8;
  // new cup pops into the hand after each toss
  let cupScale = 1;
  Q.forEach(([t0, d], i) => { if (i >= TOSS_FROM && tau >= t0 + d && tau < t0 + d + 0.25) cupScale = Math.min(cupScale, sp(tau, t0 + d + 0.02, 10, 260)); });
  // flying cups (toss to tower)
  Q.forEach(([t0, d], i) => {
    if (i < TOSS_FROM) return;
    const k = R(tau, [[t0 + d, 0], [t0 + d + 0.22, 1]]);
    if (k > 0 && k < 1) {
      const top: [number, number] = [BOB_TOWER[0], BOB_TOWER[1] - tossCount * 30];
      const p = arc(handR(bobX, bobY, 60), top, k, 220);
      props.push(<Finjan key={`toss${i}`} x={p[0]} y={p[1]} s={0.95} rot={k * 540} />);
    }
  });
  if (tau < 22.9) props.push(<CupTower key="bt" x={BOB_TOWER[0]} y={BOB_TOWER[1]} n={tossCount} frame={jf} wobble={c} />);
  // Bob's cup flies to the tray after he shakes it
  if (inW(tau, 21.6, 21.9)) {
    const p = arc(handR(bobX, bobY, 60), [TRAY[0] - 70, TRAY[1] - 40], R(tau, [[21.6, 0], [21.9, 1]]), 200);
    props.push(<Finjan key="toTray" x={p[0]} y={p[1]} rot={R(tau, [[21.6, 0], [21.9, 1]]) * 360} />);
  }
  const trayCups = tau < 18.85 ? 3 : tau < 21.9 ? 2 : 3;
  // ---------- Dino's own cup (demo + reversal) ----------
  let dCup: {pos: [number, number]; rot: number; fill: number} | null = null;
  if (tau >= 18.85) {
    const fly = R(tau, [[18.85, 0], [19.05, 1]], OUT);
    const fromTray: [number, number] = [TRAY[0] - 70, TRAY[1] - 40];
    let pos = arc(fromTray, [dh[0], dh[1] + 14], fly, 120);
    let rot = 0, fill = R(tau, [[18.95, 0], [19.05, 1]]);
    const mouth = dinoMouth(dinoX, dinoY);
    // demo sip then shake
    const ds = R(tau, [[19.1, 0], [19.2, 1], [19.32, 1], [19.42, 0]]);
    if (inW(tau, 19.1, 19.42)) { pos = [lerp(pos[0], mouth[0] + 30, ds), lerp(pos[1], mouth[1] + 40, ds)]; rot = -60 * ds; fill = 1 - R(tau, [[19.15, 0], [19.3, 1]]); }
    if (tau >= 19.3 && tau < 23.5) fill = 0;
    if (inW(tau, SHAKE_D[0], SHAKE_D[0] + SHAKE_D[1])) { rot = Math.sin(jf * 2.8) * 34; pos = [pos[0] + Math.sin(jf * 2.8) * 10, pos[1]]; }
    if (inW(tau, 20.0, 20.4)) pos = [pos[0] - 30 * sp(tau, 20.0, 10, 200), pos[1]];
    // reversal: Dino drinks what Bob pours
    if (reversal) {
      const rp = win(tau, RP), rq = win(tau, RQ);
      const pS = rp.i >= 0 ? RP[rp.i][0] : -1, qS = rq.i >= 0 ? RQ[rq.i][0] : -1;
      fill = pS > qS ? R(rp.k, [[0.2, 0], [0.85, 1]]) : rq.i >= 0 ? 1 - R(rq.k, [[0.3, 0], [0.75, 1]]) : 0;
      if (rq.i >= 0 && rq.k < 1 && qS >= pS) {
        const d = RQ[rq.i][1];
        const u = R(tau - qS, [[0, 0], [d * 0.3, 1], [d * 0.75, 1], [d, 0]]);
        pos = [lerp(pos[0], mouth[0] + 30, u), lerp(pos[1], mouth[1] + 40, u)]; rot = -60 * u;
      }
      if (inW(tau, 27.45, FAINT + 0.5)) pos = [pos[0] - 40 * sp(tau, 27.45, 10, 200), pos[1] - 10];
    }
    dCup = {pos, rot, fill};
  }
  const dinoTossCount = RQ.filter(([t0, d], i) => i >= 1 && tau >= t0 + d + 0.22).length;
  RQ.forEach(([t0, d], i) => {
    if (i < 1) return;
    const k = R(tau, [[t0 + d, 0], [t0 + d + 0.22, 1]]);
    if (k > 0 && k < 1) {
      const p = arc([dh[0], dh[1] + 14], [DINO_TOWER[0], DINO_TOWER[1] - dinoTossCount * 30], k, 200);
      props.push(<Finjan key={`dtoss${i}`} x={p[0]} y={p[1]} s={0.95} rot={-k * 540} />);
    }
  });
  if (reversal) props.push(<CupTower key="dt" x={DINO_TOWER[0]} y={DINO_TOWER[1]} n={dinoTossCount} frame={jf} />);

  // ---------- streams ----------
  const cupRim = (base: [number, number], s = 1): [number, number] => [base[0], base[1] - 40 * s];
  if (pour.i >= 0 && pour.k < 1 && tau < 12.9 && dallahAt === 'dino') {
    const k = pour.k;
    const tip = dallahTip(dGrip[0], dGrip[1], 0.95, dTilt, false);
    props.push(<Stream key="st" a={tip} b={cupRim(bh)} head={R(k, [[0.15, 0], [0.32, 1]])} tail={R(k, [[0.78, 0], [0.92, 1]])} lift={12} />);
  }
  if (inW(tau, SNEAK_POUR[0], SNEAK_POUR[0] + SNEAK_POUR[1])) {
    const k = (tau - SNEAK_POUR[0]) / SNEAK_POUR[1];
    const tip = dallahTip(dGrip[0], dGrip[1], 0.95, dTilt, false);
    const head = R(k, [[0.12, 0], [0.4, 1]]), tail = R(k, [[0.78, 0], [0.95, 1]]);
    behind.push(<Stream key="sneak" a={tip} b={cupRim(bh)} head={head} tail={tail} lift={720} />);
    props.push(<Stream key="sneakF" a={tip} b={cupRim(bh)} head={Math.min(head, 0.5)} tail={Math.min(tail, 0.5)} lift={720} />);
  }
  // ---------- Bob holds the dallah (reversal) ----------
  let bDallah: React.ReactNode = null;
  if (dallahAt === 'bob') {
    const g = handR(bobX, bobY, armR);
    const fly = R(tau, [[23.0, 0], [23.28, 1]], OUT);
    const from: [number, number] = [TRAY[0] + 10, TRAY[1] - 96];
    let tilt = -8;
    const rp = win(tau, RP);
    if (rp.i >= 0 && rp.k < 1) tilt = lerp(-8, 30 + rp.i * 4, pourK(rp.k));
    if (tau >= EMPTY) tilt = lerp(-8, 112, R(tau, [[EMPTY, 0], [EMPTY + 0.3, 1]], OUT));
    if (tau >= FAINT) tilt = lerp(112, 200, R(tau, [[FAINT, 0], [FAINT + 0.38, 1]]));
    const pos = fly < 1 ? arc(from, g, fly, 140) : g;
    const ds = R(tau, [[FAINT + 0.1, 0], [FAINT + 0.4, 1]], Easing.in(Easing.quad));
    const fallPos: [number, number] = [lerp(pos[0], 560, ds), lerp(pos[1], 1560, ds)];
    bDallah = <Dallah key="bd" x={fallPos[0]} y={fallPos[1]} s={0.9} tilt={tilt} flip />;
    if (rp.i >= 0 && rp.k < 1 && dCup && tau < EMPTY) {
      const tip = dallahTip(pos[0], pos[1], 0.9, tilt, true);
      props.push(<Stream key="rst" a={tip} b={cupRim(dCup.pos)} head={R(rp.k, [[0.15, 0], [0.32, 1]])} tail={R(rp.k, [[0.78, 0], [0.92, 1]])} lift={10} />);
    }
    // the last drop
    const dk = R(tau, [[EMPTY + 0.12, 0], [EMPTY + 0.3, 1]], Easing.in(Easing.quad));
    if (dk > 0 && dk < 1 && dCup) {
      const tip = dallahTip(pos[0], pos[1], 0.9, tilt, true);
      const y = lerp(tip[1], dCup.pos[1] - 40, dk);
      props.push(<path key="drop" d={`M ${tip[0]} ${y - 14} C ${tip[0] - 10} ${y + 2}, ${tip[0] + 10} ${y + 2}, ${tip[0]} ${y - 14} Z`} fill={COFFEE} stroke={INK} strokeWidth={3} />);
    }
  }

  // ---------- render ----------
  const bobEl = (
    <Bob x={bobX} y={bobY} scale={BS} rot={bobRot} squash={bobSquash} flip={bobFlip} eyes={bobEyes} mouth={bobMouth}
         shiver={bobShiver} armR={armR} armL={armL} sweat={reversal && tau > 25.3 && tau < FAINT ? 1 : 0} uid="fjbob" />
  );
  const clip = (y: number, el: React.ReactNode) => <AbsoluteFill style={{clipPath: `inset(0 0 ${1920 - y}px 0)`}}>{el}</AbsoluteFill>;
  const bobCup = bobCupVisible && (
    <Finjan x={bh[0] + bobShiver * 0.6 - sipLift * 12} y={bh[1] + sipLift * 46} fill={bobCupFill} rot={bobCupRot} s={cupScale} steam={bobCupFill} frame={jf} />
  );
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <Defs />
        <Majlis frame={jf} />
        {!bobSitting && <Seat />}
        {armR < 0 && bobCup}
        {behind}
      </svg>
      {bobSitting ? clip(1500, bobEl) : bobEl}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {bobSitting && <Seat />}
        <Tray x={TRAY[0]} y={TRAY[1]} cups={trayCups} dallah={dallahAt === 'tray'} />
      </svg>
      {dinoSitting ? clip(1500, <Dino x={dinoX} y={dinoY} scale={DS} eyes={dEyes} talk={dTalk} rot={dRot} />) :
        <Dino x={dinoX} y={dinoY} scale={DS} eyes={dEyes} talk={dTalk} rot={dRot} />}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <Defs />
        {dinoSitting && <rect x={560} y={1428} width={600} height={110} rx={26} fill="url(#fjsadu)" stroke={INK} strokeWidth={9} />}
        {dallahAt === 'dino' && tau < DEMO0 && <path d={`M ${dh[0] + 4} ${dh[1] - 6} Q ${dh[0] - 22} ${dh[1] + 50} ${dGrip[0] - 4} ${dGrip[1] - 10}`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />}
        {dallahAt === 'dino' && tau < DEMO0 && <Dallah x={dGrip[0]} y={dGrip[1]} s={0.95} tilt={dTilt} />}
        {inW(tau, DEMO0, DEMO0 + 0.25) && (() => { const p = arc(dGrip, [TRAY[0] + 10, TRAY[1] - 96], R(tau, [[DEMO0, 0], [DEMO0 + 0.25, 1]]), 120); return <Dallah x={p[0]} y={p[1]} s={lerp(0.95, 0.85, R(tau, [[DEMO0, 0], [DEMO0 + 0.25, 1]]))} />; })()}
        {props}
        {armR >= 0 && bobCup}
        {dCup && <Finjan x={dCup.pos[0]} y={dCup.pos[1]} rot={dCup.rot} fill={dCup.fill} steam={dCup.fill} frame={jf} />}
        {bDallah}
        {/* emotes */}
        <Jitter x={bobHead[0]} y={bobHead[1] + 40} amt={collapse ? 1 : c * (tau < 12.9 ? 1 : 0.8)} frame={jf} />
        <EarSteam x={bobHead[0]} y={bobHead[1] + 10} amt={R(c, [[0.55, 0], [1, 1]])} frame={jf} />
        <QMark x={bobHead[0] + 40} y={bobHead[1] - 170} p={Math.max(pop(tau, 6.2, 6.9), pop(tau, 14.45, 14.95))} frame={jf} n={tau > 14 ? 2 : 1} />
        <QMark x={dinoX - 120} y={dinoY - 690} p={pop(tau, 17.62, 18.15)} frame={jf} />
        <Bulb x={dinoX - 150} y={dinoY - 720} p={pop(tau, 18.3, 19.05)} frame={jf} />
        <Bulb x={bobHead[0] + 20} y={bobHead[1] - 200} p={pop(tau, 20.45, 20.95)} frame={jf} />
        <ShakeArcs x={dCup ? dCup.pos[0] : 0} y={dCup ? dCup.pos[1] - 20 : 0} p={inW(tau, SHAKE_D[0], SHAKE_D[0] + SHAKE_D[1]) ? 1 : 0} frame={jf} />
        <ShakeArcs x={bh[0]} y={bh[1] - 20} p={bobShaking ? 1 : 0} frame={jf} r={60} />
        <Heart x={bobHead[0] + 150} y={bobHead[1] - 120} p={pop(tau, 22.1, 22.95)} frame={jf} />
        <Sweat x={bobHead[0] + 150} y={bobHead[1] - 40} p={pop(tau, 25.5, 27.2)} />
        <DizzyStars x={bobX + 10} y={bobY - 720} p={tau > FAINT + 0.4 ? 1 : 0} frame={jf} />
      </svg>
    </>
  );
};

const CorridorScene: React.FC<{tau: number; jf: number}> = ({tau, jf}) => {
  const runK = R(tau, [[CORR0, 0], [POOF, 1]]);
  const decel = R(tau, [[POOF, 0], [POOF + 0.35, 1]], OUT);
  const off = 2600 * (tau < POOF ? tau - CORR0 : POOF - CORR0 + 0.35 * 0.5 * decel);
  const speed = tau < POOF ? 1 : 1 - decel;
  const bounce = speed * Math.abs(Math.sin(jf * 1.1)) * 26;
  const skid = tau >= POOF;
  const bobX = skid ? lerp(640, 600, decel) : 640, bobY = 1560 - bounce;
  const armR = skid ? 45 : 70 + Math.sin(jf * 1.1) * 20;
  const bh = handR(bobX, bobY, armR, true);
  const dinoX = 150, dinoY = 1490;
  const dh = dinoHand(dinoX, dinoY, true);
  const grip: [number, number] = [dh[0] - 6, dh[1] + 46];
  const pk = (tau - CORR_POUR[0]) / CORR_POUR[1];
  const tilt = inW(tau, CORR_POUR[0], CORR_POUR[0] + CORR_POUR[1]) ? lerp(-8, 30, R(pk, [[0, 0], [0.2, 1], [0.85, 1], [1, 0]], INOUT)) : -8;
  const dinoOn = tau >= POOF + 0.05;
  const fill = R(pk, [[0.2, 0], [0.85, 1]]);
  void runK;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <Defs />
        <Corridor off={off} frame={jf} speed={speed} />
        {/* dust behind the runner */}
        {speed > 0.1 && [0, 1, 2, 3].map((i) => {
          const ph = ((jf + i * 4) % 16) / 16;
          return <circle key={i} cx={bobX + 120 + ph * 260} cy={1560 - 20 - ph * 40} r={30 + ph * 40} fill="#f3e3c4" stroke={INK} strokeWidth={5} opacity={(1 - ph) * speed} />;
        })}
        {skid && decel < 1 && [0, 1, 2].map((i) => <path key={i} d={`M ${bobX + 60 + i * 40} ${1560 - 10 - i * 18} l 90 0`} stroke={INK} strokeWidth={8} strokeLinecap="round" opacity={1 - decel} />)}
        {/* leg-wheel */}
        {speed > 0.1 && <g opacity={speed}><ellipse cx={bobX} cy={1530 - bounce} rx={70} ry={40} fill="none" stroke={INK} strokeWidth={8} strokeDasharray="40 22" transform={`rotate(${jf * 40} ${bobX} ${1530 - bounce})`} /></g>}
      </svg>
      <Bob x={bobX} y={bobY} scale={BS} flip rot={skid ? 14 * (1 - decel * 0.6) : -12} eyes={tau > POOF ? 'shock' : 'shock'} mouth="open" armR={armR} armL={60 + Math.sin(jf * 1.1 + 2) * 25} uid="fjbobc" />
      {dinoOn && <Dino x={dinoX} y={dinoY} scale={DS} flip eyes="happy" talk={0} />}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <Finjan x={bh[0]} y={bh[1]} fill={tau >= CORR_POUR[0] ? fill : 0} rot={skid ? 0 : Math.sin(jf) * 20} steam={fill} frame={jf} />
        {dinoOn && <Dallah x={grip[0]} y={grip[1]} s={0.95} tilt={tilt} flip />}
        {inW(tau, CORR_POUR[0], CORR_POUR[0] + CORR_POUR[1]) && (
          <Stream a={dallahTip(grip[0], grip[1], 0.95, tilt, true)} b={[bh[0], bh[1] - 40]} head={R(pk, [[0.15, 0], [0.32, 1]])} tail={R(pk, [[0.78, 0], [0.92, 1]])} lift={10} />
        )}
        <Poof x={dinoX + 60} y={dinoY - 300} k={R(tau, [[POOF, 0], [POOF + 0.45, 1]])} />
        <QMark x={bobX - 20} y={bobY - 720} p={pop(tau, POOF + 0.3, COLLAPSE)} frame={jf} n={2} />
      </svg>
    </>
  );
};

/* ----------------------------- end card ----------------------------- */
const EndCard: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const card = sp(t, END, 13, 110);
  if (card <= 0) return null;
  const shake = Math.sin(frame * 1.1) * 7 * (Math.floor(frame / 12) % 2);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1060, transform: `translateY(${(card - 1) * 1100}px)`,
                 background: '#ffe9a8', borderBottom: `10px solid ${INK}`, direction: 'rtl', textAlign: 'center', paddingTop: 220}}>
      <div style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 150, color: INK, lineHeight: 1.2}}>بوب ودينو</div>
      <svg width={640} height={320} viewBox="-320 -170 640 320" style={{marginTop: 20}}>
        {/* teaser: a bowl of dates + ? */}
        <g transform={`rotate(${shake}) translate(-40 30)`}>
          {[[-60, -40], [-20, -56], [20, -50], [60, -38], [-40, -70], [4, -82], [44, -72]].map(([dx, dy], i) => (
            <ellipse key={i} cx={dx} cy={dy} rx={30} ry={18} fill={i % 2 ? '#6b3410' : '#7d4016'} stroke={INK} strokeWidth={6} transform={`rotate(${i * 27 - 40} ${dx} ${dy})`} />
          ))}
          <path d="M -120 -40 L 120 -40 C 110 40, -110 40, -120 -40 Z" fill="#cfe7ef" stroke={INK} strokeWidth={9} />
          <path d="M -50 42 L 50 42 L 36 60 L -36 60 Z" fill="#cfe7ef" stroke={INK} strokeWidth={8} />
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
const COLD_END = 1.75, FREEZE_END = 1.95, REWIND_END = 2.5;
const COLD_TAU = (t: number) => 17.1 + t * 0.28;
export const FinjanEpisode: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  let view: React.ReactNode;
  if (t < COLD_END) {
    const tau = COLD_TAU(t);
    const z = R(t, [[0, 1.55], [COLD_END, 1.85]], OUT);
    view = <Story tau={tau} jf={frame} cam={{z, cx: 360, cy: 1175, shake: 9}} />;
  } else if (t < FREEZE_END) {
    const k = sp(t, COLD_END, 14, 260);
    view = (
      <AbsoluteFill style={{background: '#16131a'}}>
        <div style={{position: 'absolute', inset: 0, transform: `scale(${lerp(1, 0.84, k)}) rotate(${-4 * k}deg)`, border: `${26 * k}px solid #ffffff`, overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,0.5)'}}>
          <Story tau={COLD_TAU(COLD_END)} jf={Math.round(COLD_END * FPS)} cam={{z: 1.85, cx: 360, cy: 1175}} />
          <AbsoluteFill style={{background: '#ffffff', opacity: R(t, [[COLD_END, 0.85], [COLD_END + 0.12, 0]])}} />
        </div>
      </AbsoluteFill>
    );
  } else if (t < REWIND_END) {
    const k = R(t, [[FREEZE_END, 0], [REWIND_END, 1]], Easing.inOut(Easing.quad));
    const tau = lerp(COLD_TAU(COLD_END), 2.5, k);
    view = (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <div style={{position: 'absolute', inset: 0, filter: 'saturate(0.55) hue-rotate(-12deg) contrast(1.1)'}}><Story tau={tau} jf={frame} /></div>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          {Array.from({length: 96}).map((_, i) => <rect key={i} x={0} y={i * 20} width={1080} height={6} fill="#000" opacity={0.18} />)}
          {[0, 1, 2].map((i) => {
            const y = (random(`tear${frame}_${i}`) * 1920) | 0;
            return <rect key={i} x={0} y={y} width={1080} height={18 + random(`th${frame}${i}`) * 40} fill="#ffffff" opacity={0.25} />;
          })}
          <g transform="translate(150 330)">
            <path d="M 60 -50 L 0 0 L 60 50 Z M 130 -50 L 70 0 L 130 50 Z" fill="#ffffff" stroke={INK} strokeWidth={8} strokeLinejoin="round" opacity={frame % 8 < 5 ? 1 : 0.3} />
          </g>
        </svg>
      </AbsoluteFill>
    );
  } else {
    view = <Story tau={t} jf={frame} />;
  }
  return (
    <AbsoluteFill style={{background: '#16131a', overflow: 'hidden'}}>
      {view}
      {/* cinematic vignette + warm grade */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 55%, rgba(40,15,0,0.38) 100%)', pointerEvents: 'none'}} />
      {/* whip-pan blur flash */}
      <AbsoluteFill style={{background: '#ffffff', opacity: Math.max(R(t, [[CORR0 - 0.06, 0], [CORR0, 0.6], [CORR0 + 0.1, 0]]), R(t, [[COLLAPSE - 0.04, 0], [COLLAPSE, 0.5], [COLLAPSE + 0.1, 0]]))}} />
      <EndCard t={t} frame={frame} />
      {SFX.map((c, i) => (
        <Sequence key={`s${i}`} from={Math.round(c.t * FPS)} durationInFrames={c.dur ? Math.round(c.dur * FPS) : undefined}>
          <Audio src={A(c.f)} volume={c.vol} />
        </Sequence>
      ))}
      {MUSIC.map((m, i) => (
        <Sequence key={`m${i}`} from={Math.round(m.t * FPS)} durationInFrames={Math.round((m.end - m.t) * FPS)}>
          <Audio src={A(m.f)} volume={(f) => m.vol * interpolate(f, [0, 3, (m.end - m.t) * FPS - 4, (m.end - m.t) * FPS], [0, 1, 1, 0], CL)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
