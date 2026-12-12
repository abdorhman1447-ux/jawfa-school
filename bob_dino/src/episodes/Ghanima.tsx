import React from 'react';
import {AbsoluteFill, Audio, Loop, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import {Bob} from '../characters/Bob';
import {Dino} from '../characters/Dino';
import {INK} from '../characters/common';

/* «الغنيمة» — no dialogue, 38 s. Same toolkit as the silent AC episode: vector rigs, punch-in camera,
   pop-in text pills, SFX on every beat, one steady music bed with a silent beat before the payoff. */
export const G_FPS = 30;
export const G_DURATION_S = 38.5;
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
const SFX: Cue[] = [
  {f: 'ep_ghanima/sfx/creak.mp3', t: 0.35, vol: 0.8},
  {f: 'ep_ghanima/vox/bob_wow.mp3', t: 1.2, vol: 0.9},
  {f: 'ep_ghanima/sfx/tada.mp3', t: 1.45, vol: 0.75},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 1.5, vol: 0.5},
  {f: 'ep_mukayyif/sfx/pop.mp3', t: 1.6, vol: 0.6},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 2.95, vol: 0.55},
  {f: 'ep_ghanima/sfx/think.mp3', t: 3.3, vol: 0.75},
  {f: 'ep_mukayyif/sfx/pop.mp3', t: 3.9, vol: 0.6},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 4.2, vol: 0.45},
  {f: 'ep_mukayyif/sfx/boing.mp3', t: 5.75, vol: 0.5},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 7.95, vol: 0.5},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 10.5, vol: 0.6},
  {f: 'ep_mukayyif/sfx/boing.mp3', t: 11.6, vol: 0.45},
  {f: 'ep_ghanima/vox/bob_smug.mp3', t: 12.0, vol: 0.9},
  {f: 'ep_mukayyif/sfx/pop.mp3', t: 13.6, vol: 0.6},
  {f: 'ep_ghanima/vox/dino_ok.mp3', t: 13.7, vol: 0.9},
  {f: 'ep_ghanima/sfx/tick.mp3', t: 15.3, vol: 0.55, dur: 2.7},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 18.0, vol: 0.45},
  {f: 'ep_ghanima/sfx/pour.mp3', t: 18.55, vol: 0.8},
  {f: 'ep_ghanima/sfx/sparkle.mp3', t: 18.9, vol: 0.5},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 19.5, vol: 0.55},
  {f: 'ep_ghanima/vox/bob_huh.mp3', t: 19.7, vol: 0.95},
  {f: 'ep_ghanima/sfx/bonk.mp3', t: 20.2, vol: 0.8},
  {f: 'ep_ghanima/vox/bob_plead.mp3', t: 21.7, vol: 0.9},
  {f: 'ep_mukayyif/sfx/pop.mp3', t: 22.9, vol: 0.6},
  {f: 'ep_ghanima/vox/dino_no.mp3', t: 22.95, vol: 0.9},
  {f: 'ep_ghanima/sfx/slide.mp3', t: 25.0, vol: 0.7},
  {f: 'ep_ghanima/vox/bob_sigh.mp3', t: 25.5, vol: 0.85},
  {f: 'ep_mukayyif/sfx/boing.mp3', t: 27.2, vol: 0.35},
  {f: 'ep_ghanima/sfx/sparkle.mp3', t: 27.9, vol: 0.45},
  {f: 'ep_ghanima/vox/bob_aww.mp3', t: 30.7, vol: 0.95},
  {f: 'ep_mukayyif/sfx/ding.mp3', t: 30.75, vol: 0.6},
  {f: 'ep_mukayyif/sfx/pop.mp3', t: 31.0, vol: 0.5},
  {f: 'ep_mukayyif/sfx/jingle.mp3', t: 33.0, vol: 0.6},
  {f: 'ep_ghanima/sfx/crunch.mp3', t: 33.2, vol: 0.55},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 34.5, vol: 0.4},
  {f: 'ep_ghanima/sfx/gulp.mp3', t: 35.25, vol: 0.8},
  {f: 'ep_ghanima/vox/dino_giggle.mp3', t: 35.6, vol: 0.85},
  {f: 'ep_mukayyif/sfx/whoosh.mp3', t: 36.3, vol: 0.4},
  {f: 'ep_ghanima/sfx/gulp.mp3', t: 37.0, vol: 0.7},
];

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
  const claw = ramp(frame, [[4.2, 0], [5.0, 1], [5.8, 1], [6.3, 0.72]], Easing.out(Easing.cubic));
  const palm = spr(frame, 5.4, 10, 170);
  const z = interpolate(t, [3, 8], [1.0, 1.08]);
  const r = interpolate(t, [3, 8], [-2, 2]);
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
        {t > 6.0 && t < 7.6 && <text x={900} y={720} textAnchor="middle" fontSize={150} fontWeight={900} fill="#e04040" fontFamily="DejaVu Sans"
                                      transform={`rotate(${Math.sin(frame / 2) * 8} 900 700)`}>!</text>}
      </svg>
    </AbsoluteFill>
  );
};

/* text on screen (from the script) */
const Pill: React.FC<{frame: number; t0: number; t1: number; text: string; y?: number; size?: number; shadow?: string}> = ({frame, t0, t1, text, y = 230, size = 92, shadow = '#f2b71f'}) => {
  const p = popIn(frame, t0, t1);
  if (p <= 0.001) return null;
  return (
    <div style={{position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -6}deg)`, opacity: Math.min(1, p * 1.4)}}>
      <div style={{background: '#ffffff', border: `9px solid ${INK}`, borderRadius: 60, padding: '12px 56px 26px', direction: 'rtl',
                   fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: size, color: INK, boxShadow: `12px 12px 0 ${shadow}`, whiteSpace: 'nowrap'}}>{text}</div>
    </div>
  );
};

/* speech bubble pointing at a speaker (no lip movement — bubbles only) */
const Speech: React.FC<{frame: number; t0: number; t1: number; text: string; cx: number; cy: number; tx: number; ty: number}> = ({frame, t0, t1, text, cx, cy, tx, ty}) => {
  const p = popIn(frame, t0, t1);
  if (p <= 0.001) return null;
  const w = 150 + text.length * 34;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <g transform={`translate(${cx} ${cy}) scale(${p}) translate(${-cx} ${-cy})`}>
        <path d={`M ${cx - 40} ${cy + 50} L ${tx} ${ty} L ${cx + 30} ${cy + 55} Z`} fill="#fff" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <rect x={cx - w / 2} y={cy - 75} width={w} height={150} rx={60} fill="#fff" stroke={INK} strokeWidth={9} />
        <rect x={cx - 50} y={cy + 40} width={90} height={30} fill="#fff" />
        <text x={cx} y={cy + 4} textAnchor="middle" dominantBaseline="central" direction="rtl" fontFamily="Noto Kufi Arabic" fontWeight={700} fontSize={70} fill={INK}>{text}</text>
      </g>
    </svg>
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

/* subscribe nudge at the very end */
const Subscribe: React.FC<{frame: number}> = ({frame}) => {
  const p = spr(frame, 35.8, 11, 150);
  if (p <= 0.001) return null;
  return (
    <div style={{position: 'absolute', top: 1640, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - p) * 300}px)`}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 24, background: '#ffffff', border: `7px solid ${INK}`, borderRadius: 50, padding: '14px 36px 14px 40px',
                   boxShadow: `8px 8px 0 #f2b71f`, direction: 'rtl'}}>
        <span style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 52, color: INK, marginTop: -10}}>بوب ودينو</span>
        <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, background: '#e04040', border: `6px solid ${INK}`, borderRadius: 34, padding: '8px 22px', transform: `scale(${1 + 0.06 * Math.sin(frame / 5)})`}}>
          <svg width={70} height={50} viewBox="0 0 90 64"><rect x={3} y={3} width={84} height={58} rx={16} fill="#fff" stroke={INK} strokeWidth={5} /><path d="M 36 18 L 60 32 L 36 46 Z" fill="#e04040" /></svg>
          <svg width={52} height={58} viewBox="-35 -40 70 76" style={{transform: `rotate(${Math.sin(frame / 2.5) * 14}deg)`}}>
            <path d="M -24 18 L -24 -6 A 24 24 0 0 1 24 -6 L 24 18 L 30 26 L -30 26 Z" fill="#ffc531" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <circle cx={0} cy={32} r={7} fill="#ffc531" stroke={INK} strokeWidth={4} />
          </svg>
        </div>
      </div>
    </div>
  );
};

/* ----------------------------- episode ----------------------------- */
export const Ghanima: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const overhead = t >= 3.0 && t < 8.0;

  // ---- chest ----
  const lid = ramp(frame, [[0.4, 0], [1.35, 1]], Easing.out(Easing.back(1.6)));

  // ---- Bob ----
  let bobX = 250, bobY = FLOOR, bobRot = 0, bobSquash = 1 + Math.sin(frame / 9) * 0.01, armL = 0, armR = 0;
  let bobEyes: React.ComponentProps<typeof Bob>['eyes'] = 'normal';
  let bobMouth: React.ComponentProps<typeof Bob>['mouth'] = 'auto';
  let sunk = 0; // Bob sitting on the floor (sinks behind the floor line)
  if (t < 3) {
    armR = ramp(frame, [[0.1, 0], [0.4, 62], [1.3, 75], [1.6, 30]]);
    bobEyes = t < 1.2 ? 'normal' : 'star'; bobMouth = t < 1.2 ? 'flat' : 'open';
    if (t >= 1.2) bobSquash = 1 - 0.06 * spr(frame, 1.2, 8, 200);
  } else if (t < 10.4) {
    // medium shot after the overhead: palm up, "wait, I'll do the splitting"
    armR = t >= 8 ? 150 : 0; bobEyes = 'sly'; bobMouth = 'grin'; bobRot = t >= 8 ? Math.sin(frame / 8) * 2 : 0;
  } else if (t < 18) {
    armL = -22; armR = -22; // hugging the two big ones
    bobEyes = t < 13.2 ? 'sly' : t < 15.2 ? 'normal' : 'normal';
    bobMouth = t < 15.2 ? 'grin' : t < 16 ? 'flat' : 'sad';
    if (t >= 11.9 && t < 13.3) { bobRot = -6 + Math.sin(frame / 4) * 2; bobSquash = 1 + Math.abs(Math.sin(frame / 4)) * 0.03; }
    if (t >= 15.2) bobSquash = 1 + 0.06 * ramp(frame, [[15.2, 0], [16.3, 1]]); // face drops, shoulders slump
  } else if (t < 25) {
    armL = -22; armR = -22; bobEyes = t < 19.5 ? 'normal' : 'shock'; bobMouth = t < 19.5 ? 'sad' : 'open';
    if (t >= 21.4) { armR = 72; armL = -22; bobEyes = 'normal'; bobMouth = 'grin'; bobX = 250 + 40 * spr(frame, 21.4); }
    if (t >= 23.0) { bobMouth = 'flat'; }
  } else {
    sunk = 170 * spr(frame, 25.0, 13, 140);
    bobX = 290; armL = 0; armR = 0; bobEyes = 'closed'; bobMouth = 'sad';
    if (t >= 28.3) { armR = 28; bobEyes = 'normal'; bobMouth = 'flat'; }
    if (t >= 30.6) { bobEyes = 'happy'; bobMouth = 'grin'; bobSquash = 1 - 0.05 * Math.sin(Math.min(1, (t - 30.6) / 0.4) * Math.PI); }
    if (t >= 33) { armR = 40 + Math.abs(Math.sin(frame / 5)) * 20; bobEyes = 'happy'; bobMouth = Math.floor(frame / 5) % 2 ? 'grin' : 'flat'; }
    if (t >= 34.4 && t < 34.9) armR = 110;
    if (t >= 36.2 && t < 36.7) armR = 110;
  }
  bobY = FLOOR + sunk;

  // ---- Dino ----
  let dinoX = 860, dinoRot = Math.sin(frame / 14) * 2, dinoSquash = 1 + Math.sin(frame / 7) * 0.015, dinoTalk = 0, dinoSunk = 0;
  let dinoEyes: React.ComponentProps<typeof Dino>['eyes'] = 'normal';
  if (t < 3) { dinoEyes = t >= 1.25 ? 'shock' : 'normal'; if (t >= 1.25) dinoSquash = 1 - 0.08 * spr(frame, 1.25, 7, 200); }
  else if (t < 10.4) { dinoEyes = 'sly'; dinoRot = 7; dinoX = 880; }
  else if (t < 18) {
    dinoEyes = t < 13.1 ? 'normal' : 'happy';
    if (t >= 13.1 && t < 15.6) { dinoRot = Math.sin(frame / 5) * 3; dinoSquash = 1 + Math.abs(Math.sin(frame / 4)) * 0.04; }
  } else if (t < 25) {
    dinoEyes = 'happy';
    if (t >= 22.9 && t < 24.4) { dinoRot = Math.sin(frame * 0.75) * 9; dinoEyes = 'closed'; }
  } else {
    const walk = ramp(frame, [[26.0, 0], [27.2, 1]], Easing.inOut(Easing.cubic));
    dinoX = lerp(860, 730, walk); dinoSunk = 70 * spr(frame, 27.2, 12, 150);
    dinoRot = walk > 0 && walk < 1 ? Math.sin(frame / 2.5) * 5 : 0;
    dinoEyes = t < 30.6 ? 'normal' : 'happy';
    if (t >= 34.85 && t < 35.3) dinoTalk = 0.9;
    if (t >= 36.65 && t < 37.05) dinoTalk = 0.9;
  }
  const dinoArm = (x: number, y: number) => ({x: x - 189, y: y - 359}); // Dino's little arm, scene px at scale 1.05

  // ---- fruit positions ----
  const inBox = {B: [490, 1286], M: [578, 1292], S: [636, 1300]};
  const grab = ramp(frame, [[10.5, 0], [11.1, 1]], Easing.out(Easing.back(1.4)));
  const flick = ramp(frame, [[11.5, 0], [12.0, 1]], Easing.inOut(Easing.quad));
  const chestB = [bobX - 30, 1188], chestM = [bobX + 58, 1236];
  let B = [lerp(inBox.B[0], chestB[0], grab), lerp(inBox.B[1], chestB[1], grab) - Math.sin(grab * Math.PI) * 140];
  let M = [lerp(inBox.M[0], chestM[0], grab), lerp(inBox.M[1], chestM[1], grab) - Math.sin(grab * Math.PI) * 120];
  const da = dinoArm(dinoX, FLOOR - dinoSunk);
  let S = [lerp(inBox.S[0], da.x, flick), lerp(inBox.S[1], da.y + 10, flick) - Math.sin(flick * Math.PI) * 160];
  let sRot = 0, sOpen = 0;
  if (t >= 15.2 && t < 25) { const sag = 12 * ramp(frame, [[15.2, 0], [16.3, 1]]); B = [B[0], B[1] + sag]; M = [M[0], M[1] + sag]; }
  if (t >= 18) {
    sRot = 180 * ramp(frame, [[18.0, 0], [18.45, 1]], Easing.inOut(Easing.cubic));
    sOpen = ramp(frame, [[18.5, 0], [18.65, 1]]);
  }
  if (t >= 21.4 && t < 25) { // offering the big one to Dino
    const off = spr(frame, 21.4, 12, 150);
    const back = ramp(frame, [[24.3, 0], [24.8, 1]]);
    const k = off * (1 - back);
    B = [lerp(chestB[0] + 0, bobX + 190, k), lerp(chestB[1] + 12, 1140, k)];
  }
  const fruitsOnFloor = t >= 25;
  if (fruitsOnFloor) {
    const drop = spr(frame, 25.0, 10, 170);
    B = [lerp(B[0], bobX - 55, drop), lerp(B[1], FLOOR - 62, drop)];
    M = [lerp(M[0], bobX + 70, drop), lerp(M[1], FLOOR - 46, drop)];
  }

  // ---- seeds heap ----
  const heapX = 790;
  const heapGrow = ramp(frame, [[18.6, 0], [19.5, 1]], Easing.out(Easing.cubic));
  const share = ramp(frame, [[27.8, 0], [29.0, 1]], Easing.inOut(Easing.cubic));
  const eat = ramp(frame, [[33.2, 0], [38.0, 0.75]]);
  const heapAmt = heapGrow * (1 - 0.5 * share) * (1 - eat);
  const handful = t >= 29.0 ? (1 - eat) : 0;

  // ---- camera per shot ----
  let camScale = 1, originX = 540, originY = 1150, camX = 0, camY = 0;
  if (t < 3) {
    const z = ramp(frame, [[1.5, 0], [2.4, 1]], Easing.out(Easing.cubic));
    camScale = 1 + 0.65 * z; originX = 540; originY = 1300;
  } else if (t >= 8 && t < 10.4) { camScale = 1.25; originX = 540; originY = 1250; }
  else if (t >= 10.4 && t < 18) { camScale = 1.0 + 0.04 * ramp(frame, [[10.4, 0], [18, 1]]); }
  else if (t >= 18 && t < 25) {
    const z = ramp(frame, [[19.5, 0], [19.9, 1]], Easing.out(Easing.cubic)) * (1 - ramp(frame, [[21.25, 0], [21.5, 1]]));
    camScale = 1 + 0.95 * z; originX = 250; originY = 960;
    const bk = frame - s(20.2);
    if (bk >= 0 && bk < 14) { camX = (random(`bx${frame}`) - 0.5) * 30 * (1 - bk / 14); camY = (random(`by${frame}`) - 0.5) * 30 * (1 - bk / 14); }
  } else if (t >= 25 && t < 33) {
    const push = ramp(frame, [[29.0, 0], [30.6, 1]], Easing.inOut(Easing.quad));
    camScale = 1.18 + 0.22 * push; originX = 420; originY = 1260;
  }

  const showWorld = !overhead;

  return (
    <AbsoluteFill style={{background: '#1d2650', overflow: 'hidden'}}>
      {showWorld && (
        <AbsoluteFill style={{transform: `translate(${camX}px, ${camY}px) scale(${camScale})`, transformOrigin: `${originX}px ${originY}px`}}>
          <Room frame={frame} />
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
            <ChestBack open={lid} frame={frame} shine={1 - ramp(frame, [[24.5, 0], [25.5, 1]])} />
            {/* fruits still inside the chest sit behind its front */}
            {grab < 0.05 && <><Pom x={inBox.B[0]} y={inBox.B[1]} r={62} /><Pom x={inBox.M[0]} y={inBox.M[1]} r={46} /></>}
            {flick < 0.05 && <Pom x={inBox.S[0]} y={inBox.S[1]} r={34} />}
            <ChestFront />
          </svg>
          {/* characters: sitting = sunk behind the floor line */}
          <AbsoluteFill style={{clipPath: `inset(0 0 ${1920 - FLOOR - 14}px 0)`}}>
            <Dino x={dinoX} y={FLOOR + dinoSunk} scale={1.05} rot={dinoRot} squash={dinoSquash} talk={dinoTalk} eyes={dinoEyes} />
            <Bob x={bobX} y={bobY} scale={1.2} rot={bobRot} squash={bobSquash} eyes={bobEyes} mouth={bobMouth} armL={armL} armR={armR} />
          </AbsoluteFill>
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
            <Heap x={heapX} y={FLOOR + 8} amt={heapAmt} seedKey="heap" glint={t >= 18.9 && t < 25 ? frame / 30 : 0} />
            {grab >= 0.05 && <><Pom x={B[0]} y={B[1]} r={62} rot={fruitsOnFloor ? 0 : Math.sin(frame / 9) * 4} /><Pom x={M[0]} y={M[1]} r={46} /></>}
            {flick >= 0.05 && sOpen < 1 && <Pom x={S[0]} y={S[1]} r={34} rot={sRot} open={sOpen} />}
            {/* seeds spilling out of the little one */}
            {t >= 18.5 && t < 19.6 && Array.from({length: 14}).map((_, i) => {
              const k = Math.min(1, Math.max(0, (t - 18.5 - i * 0.05) / 0.5));
              if (k <= 0 || k >= 1) return null;
              const x = lerp(S[0], heapX + (random(`sp${i}`) - 0.5) * 220, k), y = lerp(S[1], FLOOR - 20, k * k) - Math.sin(k * Math.PI) * 60;
              return <ellipse key={i} cx={x} cy={y} rx={12} ry={9} fill="#e2283f" stroke={INK} strokeWidth={3} />;
            })}
            {/* the handful Dino shares with Bob */}
            {share > 0 && share < 1 && (
              <g transform={`translate(${lerp(heapX, bobX + 80, share)} ${lerp(FLOOR - 40, 1290, share) - Math.sin(share * Math.PI) * 180})`}>
                <Heap x={0} y={0} amt={0.25} w={110} seedKey="hand" />
              </g>
            )}
            {handful > 0 && <Heap x={bobX + 80} y={1290} amt={0.25 * handful} w={110} seedKey="hand" />}
            {/* crumbs tossed to Dino */}
            {[34.5, 36.3].map((t0, j) => {
              const k = (t - t0) / 0.7;
              if (k <= 0 || k >= 1) return null;
              const dh = dinoArm(dinoX, FLOOR - dinoSunk);
              const x = lerp(bobX + 90, dh.x - 30, k), y = lerp(1250, dh.y - 200, k) - Math.sin(k * Math.PI) * 260;
              return <g key={j}>{[0, 1, 2].map((q) => <ellipse key={q} cx={x + q * 16} cy={y + q * 8} rx={10} ry={8} fill="#e2283f" stroke={INK} strokeWidth={3} />)}</g>;
            })}
          </svg>
          <Sparkles frame={frame} cx={540} cy={1250} amt={ramp(frame, [[1.2, 0], [1.5, 1], [2.9, 1], [3.0, 0]])} spread={220} />
          <Sparkles frame={frame} cx={heapX} cy={1400} amt={ramp(frame, [[18.7, 0], [19.0, 1], [24.5, 1], [25, 0]])} spread={160} />
          <Sparkles frame={frame} cx={bobX + 20} cy={1150} amt={ramp(frame, [[30.6, 0], [30.9, 1], [32.8, 1], [33, 0]])} spread={190} />
        </AbsoluteFill>
      )}
      {overhead && <Overhead frame={frame} />}

      {/* speech bubbles (no lip-sync) */}
      <Speech frame={frame} t0={13.6} t1={15.6} text="تمام!" cx={740} cy={760} tx={dinoX - 200} ty={960} />
      <Speech frame={frame} t0={22.9} t1={24.6} text="لا شكرًا" cx={720} cy={760} tx={dinoX - 200} ty={960} />

      {/* on-screen text from the script */}
      <Pill frame={frame} t0={1.6} t1={3.0} text="غنيمة!" size={120} />
      <Pill frame={frame} t0={3.9} t1={7.9} text="القسمة بيننا" />
      <Pill frame={frame} t0={20.0} t1={21.3} text="؟؟؟" size={130} shadow="#e04040" />
      <Pill frame={frame} t0={31.0} t1={33.0} text="الخير يرجع" />
      <Pill frame={frame} t0={33.3} t1={38.5} text="مين كان بيقسّم زي بوب؟" size={70} />
      <Subscribe frame={frame} />

      {/* ---- audio ---- */}
      {SFX.map((x, i) => (
        <Sequence key={i} from={s(x.t)} durationInFrames={x.dur ? s(x.dur) : s(5)} layout="none">
          <Audio src={A(x.f)} volume={(f) => (x.dur ? x.vol * interpolate(f, [0, 8, s(x.dur) - 12, s(x.dur)], [0, 1, 1, 0], {extrapolateRight: 'clamp'}) : x.vol)} />
        </Sequence>
      ))}
      {/* one steady bed to 0:33 with a silent beat right before Bob's smile */}
      <Sequence from={0} durationInFrames={s(33.2)} layout="none">
        <Loop durationInFrames={s(19.5)}>
          <Audio src={A('ep_mukayyif/sfx/bed.mp3')} volume={(f) => {
            const g = frame; // absolute frame drives the duck so it survives the loop
            void f;
            return 0.17 * interpolate(g, [s(28.9), s(29.1), s(30.55), s(30.75), s(32.9), s(33.2)], [1, 0, 0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          }} />
        </Loop>
      </Sequence>
    </AbsoluteFill>
  );
};
