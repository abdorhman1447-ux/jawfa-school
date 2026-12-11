import React from 'react';
import {AbsoluteFill, Audio, Loop, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {Bob} from '../characters/Bob';
import {Dino} from '../characters/Dino';
import {INK, PAPER} from '../characters/common';
import ENV from '../ep_mukayyif_gib_env.json';

export const FPS_S = 30;
export const DURATION_SILENT_S = 46.5;
const FPS = FPS_S;
const s = (sec: number) => Math.round(sec * FPS);
const A = (p: string) => staticFile(`ep_mukayyif/${p}`);

type Line = {id: keyof typeof ENV; who: 'bob' | 'dino'; t: number; text: string};
const LINES: Line[] = [
  {id: 'b01', who: 'bob', t: 0.3, text: 'يا حَرّ! الجو خمسين درجة!'},
  {id: 'b02', who: 'bob', t: 3.75, text: 'خلنا نحطه على ثلاثة وعشرين… أحسن'},
  {id: 'd03', who: 'dino', t: 7.7, text: 'ثلاثة وعشرين؟ ذا فرن مو مكيف!'},
  {id: 'd04', who: 'dino', t: 12.7, text: 'سِتطَعْشَر! جو الديناصورات!'},
  {id: 'b05', who: 'bob', t: 15.25, text: 'د… دينو! أسناني تطقطق!'},
  {id: 'b06', who: 'bob', t: 18.5, text: 'عطني الريموت!'},
  {id: 'd07', who: 'dino', t: 20.7, text: 'لا! الريموت لي!'},
  {id: 'd08', who: 'dino', t: 28.4, text: 'طيب… نتفاهم؟'},
  {id: 'b09', who: 'bob', t: 31.0, text: 'متى يجي الفني؟'},
  {id: 'd10', who: 'dino', t: 34.3, text: 'يقول… بعد العيد'},
  {id: 'b11', who: 'bob', t: 38.2, text: 'بعد العيد؟!'},
  {id: 'd12', who: 'dino', t: 41.6, text: 'تابعونا… الحلقة الجاية: مين يدفع للفني؟'},
];

type Sfx = {f: string; t: number; vol: number; dur?: number};
const SFX: Sfx[] = [
  {f: 'heat', t: 0, vol: 0.35, dur: 7.5},
  {f: 'beep', t: 4.0, vol: 0.8},
  {f: 'ac_on', t: 4.3, vol: 0.5},
  {f: 'whoosh', t: 7.05, vol: 0.7},
  {f: 'boing', t: 7.45, vol: 0.6},
  {f: 'pop', t: 7.9, vol: 0.7},
  {f: 'whoosh', t: 11.1, vol: 0.6},
  {f: 'beeps', t: 11.3, vol: 0.8},
  {f: 'ac_on', t: 12.6, vol: 0.55},
  {f: 'wind', t: 12.8, vol: 0.6},
  {f: 'teeth', t: 15.1, vol: 0.6},
  {f: 'wind', t: 15.6, vol: 0.3},
  {f: 'whoosh', t: 18.4, vol: 0.6},
  {f: 'pop', t: 18.6, vol: 0.7},
  {f: 'pop', t: 20.8, vol: 0.7},
  {f: 'scuffle', t: 22.1, vol: 0.85},
  {f: 'beeps', t: 22.6, vol: 0.55},
  {f: 'break', t: 24.6, vol: 0.95},
  {f: 'crickets', t: 26.0, vol: 0.55},
  {f: 'heat', t: 30.0, vol: 0.22, dur: 8},
  {f: 'pop', t: 31.1, vol: 0.7},
  {f: 'pop', t: 34.3, vol: 0.7},
  {f: 'flip', t: 34.6, vol: 0.75},
  {f: 'ding', t: 37.2, vol: 0.8},
  {f: 'sting', t: 38.25, vol: 0.85},
  {f: 'faint', t: 40.3, vol: 0.8},
  {f: 'jingle', t: 41.0, vol: 0.7},
];

/* music: [file, start, dur, vol, loopLen] — cuts are part of the comedy (silence on the break, before the shock) */
const MUSIC: [string, number, number, number, number][] = [
  ['bed', 0.3, 21.8, 0.16, 19.5],
  ['chase', 22.0, 2.6, 0.42, 8],
  ['tiptoe', 28.3, 5.9, 0.34, 6],
  ['bed', 34.2, 3.8, 0.12, 19.5],
];

const envAt = (id: keyof typeof ENV, frame: number, start: number) => {
  const e = ENV[id].env;
  const i = frame - start;
  if (i < 0 || i >= e.length) return 0;
  const a = e[i] ?? 0, b = e[i - 1] ?? a;
  return (a + b) / 2;
};
const talkOf = (who: 'bob' | 'dino', frame: number) =>
  Math.max(0, ...LINES.filter((l) => l.who === who).map((l) => envAt(l.id, frame, s(l.t))));

const ramp = (frame: number, pts: [number, number][]) =>
  interpolate(frame, pts.map((p) => s(p[0])), pts.map((p) => p[1]), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/* ----------------------------- scenery ----------------------------- */
const Room: React.FC<{frame: number; heat: number; cold: number; temp: string; broken: number}> = ({frame, heat, cold, temp, broken}) => {
  const sunRot = frame * 0.6;
  const merc = interpolate(heat - cold, [-1, 1], [40, 300]);
  const droop = broken * 6;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {/* floor */}
      <rect x={0} y={1480} width={1080} height={440} fill="#efe8da" />
      <path d="M -10 1480 L 1090 1480" stroke={INK} strokeWidth={8} />
      {/* window */}
      <g strokeLinecap="round" strokeLinejoin="round">
        <rect x={70} y={560} width={250} height={300} rx={10} fill={heat > 0.2 ? '#ffe2b8' : '#dff1ff'} stroke={INK} strokeWidth={8} />
        <g transform={`rotate(${sunRot} 195 700)`} opacity={0.4 + heat * 0.6}>
          {Array.from({length: 8}).map((_, i) => (
            <path key={i} d="M 195 640 L 195 618" stroke="#f29d1f" strokeWidth={7} transform={`rotate(${i * 45} 195 700)`} />
          ))}
        </g>
        <circle cx={195} cy={700} r={42} fill="#ffc531" stroke={INK} strokeWidth={6} />
        <path d="M 195 560 L 195 860 M 70 710 L 320 710" stroke={INK} strokeWidth={6} />
      </g>
      {/* thermometer */}
      <g>
        <rect x={950} y={600} width={46} height={330} rx={23} fill="#fff" stroke={INK} strokeWidth={7} />
        <rect x={963} y={930 - merc} width={20} height={merc} rx={10} fill={cold > heat ? '#4aa8ff' : '#e04040'} />
        <circle cx={973} cy={945} r={34} fill={cold > heat ? '#4aa8ff' : '#e04040'} stroke={INK} strokeWidth={7} />
      </g>
      {/* AC unit */}
      <g transform={`rotate(${droop} 800 360)`} strokeLinecap="round">
        <rect x={250} y={330} width={580} height={170} rx={30} fill="#ffffff" stroke={INK} strokeWidth={9} />
        <path d="M 290 450 L 790 450 M 290 472 L 790 472" stroke={INK} strokeWidth={5} opacity={0.7} />
        <rect x={640} y={358} width={150} height={66} rx={10} fill={broken > 0.5 ? '#222' : temp ? '#0f2f3f' : '#2a2a2a'} stroke={INK} strokeWidth={5} />
        {temp && broken < 0.5 && (
          <text x={715} y={406} textAnchor="middle" fontFamily="DejaVu Sans Mono, monospace" fontWeight={700} fontSize={44}
                fill={cold > 0.3 ? '#7fd4ff' : '#7dff9e'}>{temp}°</text>
        )}
        <circle cx={290} cy={372} r={8} fill={broken > 0.5 ? '#555' : temp ? '#36d66b' : '#999'} />
      </g>
      {/* baseboard cushion */}
      <rect x={-20} y={1405} width={260} height={75} rx={20} fill="#c9573f" stroke={INK} strokeWidth={7} />
      <rect x={860} y={1405} width={260} height={75} rx={20} fill="#c9573f" stroke={INK} strokeWidth={7} />
    </svg>
  );
};

const HeatWaves: React.FC<{frame: number; heat: number}> = ({frame, heat}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: heat * 0.55}}>
    {Array.from({length: 6}).map((_, i) => {
      const x = 120 + i * 170, yOff = ((frame * 4 + i * 97) % 500);
      const d = Array.from({length: 9}).map((__, k) => `${k === 0 ? 'M' : 'L'} ${x + Math.sin((k + frame / 6 + i) * 1.1) * 16} ${1460 - yOff - k * 40}`).join(' ');
      return <path key={i} d={d} stroke="#f28c28" strokeWidth={6} fill="none" strokeLinecap="round" opacity={1 - yOff / 520} />;
    })}
  </svg>
);

const Snow: React.FC<{frame: number; cold: number}> = ({frame, cold}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: cold}}>
    {Array.from({length: 70}).map((_, i) => {
      const x0 = random(`sx${i}`) * 1080, sp = 4 + random(`sp${i}`) * 7, r = 4 + random(`sr${i}`) * 8;
      const y = ((frame * sp + random(`sy${i}`) * 1900) % 1500) + 420;
      const x = x0 + Math.sin(frame / 12 + i) * 24 + (frame * 1.5) % 40;
      return <circle key={i} cx={x} cy={y} r={r} fill="#ffffff" stroke="#9fd2ff" strokeWidth={2} />;
    })}
  </svg>
);

const Wind: React.FC<{frame: number; amt: number}> = ({frame, amt}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: amt}}>
    {Array.from({length: 9}).map((_, i) => {
      const prog = ((frame * 18 + i * 140) % 900) / 900;
      const x = 280 + i * 62, y = 510 + prog * 800;
      return <path key={i} d={`M ${x} ${y} q 30 40 0 80 q -30 40 0 80`} stroke="#8fcaff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={1 - prog} />;
    })}
  </svg>
);

const DustCloud: React.FC<{frame: number; amt: number}> = ({frame, amt}) => {
  if (amt <= 0.01) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <g transform={`translate(540 1150) scale(${amt}) translate(-540 -1150)`}>
        {Array.from({length: 13}).map((_, i) => {
          const a = (i / 13) * Math.PI * 2;
          const jx = (random(`dx${i}-${Math.floor(frame / 2)}`) - 0.5) * 30, jy = (random(`dy${i}-${Math.floor(frame / 2)}`) - 0.5) * 30;
          return <circle key={i} cx={540 + Math.cos(a) * 250 + jx} cy={1150 + Math.sin(a) * 210 + jy} r={140} fill="#f4f1ea" stroke={INK} strokeWidth={8} />;
        })}
        <circle cx={540} cy={1150} r={260} fill="#f4f1ea" />
        {/* things poking out */}
        {Math.floor(frame / 4) % 3 === 0 && <path d="M 800 1080 L 900 1040" stroke={INK} strokeWidth={9} strokeLinecap="round" />}
        {Math.floor(frame / 4) % 3 === 1 && <rect x={250} y={960} width={40} height={80} rx={8} fill="#d9d9d9" stroke={INK} strokeWidth={6} transform="rotate(-30 270 1000)" />}
        {Math.floor(frame / 4) % 3 === 2 && <path d="M 300 1300 L 220 1360 M 700 1330 L 760 1400" stroke={INK} strokeWidth={9} strokeLinecap="round" />}
        <text x={540} y={1120} textAnchor="middle" fontSize={120} fontWeight={900} fill="#e04040" fontFamily="DejaVu Sans">!@#</text>
      </g>
    </svg>
  );
};

const BreakFx: React.FC<{frame: number; start: number}> = ({frame, start}) => {
  const t = frame - start;
  if (t < 0) return null;
  const spark = t < 30 && t % 6 < 3;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {spark && Array.from({length: 8}).map((_, i) => (
        <path key={i} d="M 715 390 L 715 300" stroke="#ffc531" strokeWidth={9} strokeLinecap="round" transform={`rotate(${i * 45 + t * 7} 715 390)`} />
      ))}
      {t < 110 && Array.from({length: 6}).map((_, i) => {
        const p = Math.min(1, (t - i * 6) / 70);
        if (p <= 0) return null;
        return <circle key={i} cx={560 + i * 40 + Math.sin(t / 8 + i) * 20} cy={330 - p * 260} r={40 + p * 50} fill="#9a9a9a" opacity={0.7 * (1 - p)} stroke={INK} strokeWidth={4} />;
      })}
    </svg>
  );
};

const Stars: React.FC<{frame: number; cx: number; cy: number; amt: number}> = ({frame, cx, cy, amt}) => {
  if (amt <= 0.01) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: amt}}>
      {[0, 1, 2].map((i) => {
        const a = frame / 6 + (i * Math.PI * 2) / 3;
        const x = cx + Math.cos(a) * 110, y = cy + Math.sin(a) * 30;
        return <path key={i} d={`M ${x} ${y - 22} L ${x + 7} ${y - 7} L ${x + 22} ${y - 6} L ${x + 10} ${y + 5} L ${x + 14} ${y + 21} L ${x} ${y + 12} L ${x - 14} ${y + 21} L ${x - 10} ${y + 5} L ${x - 22} ${y - 6} L ${x - 7} ${y - 7} Z`} fill="#ffc531" stroke={INK} strokeWidth={4} />;
      })}
    </svg>
  );
};

/* ----------------------------- bubbles & emotes ----------------------------- */
const popIn = (frame: number, t0: number, t1: number) => {
  const a = spring({frame: frame - s(t0), fps: FPS, config: {damping: 11, stiffness: 190}});
  const b = interpolate(frame, [s(t1) - 6, s(t1)], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return frame < s(t0) || frame > s(t1) ? 0 : a * b;
};

const Remote: React.FC<{rot?: number}> = ({rot = -20}) => (
  <g transform={`rotate(${rot})`}>
    <rect x={-26} y={-62} width={52} height={124} rx={14} fill="#dcdcdc" stroke={INK} strokeWidth={7} />
    <circle cx={0} cy={-34} r={9} fill="#e04040" stroke={INK} strokeWidth={4} />
    {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={-15 + c * 18} y={-10 + r * 20} width={12} height={12} rx={3} fill="#ffffff" stroke={INK} strokeWidth={3} />))}
  </g>
);
const Snowflake: React.FC<{r?: number}> = ({r = 34}) => (
  <g stroke="#3a8de0" strokeWidth={7} strokeLinecap="round">
    {[0, 60, 120].map((a) => <path key={a} d={`M 0 ${-r} L 0 ${r} M -10 ${-r + 10} L 0 ${-r + 20} L 10 ${-r + 10} M -10 ${r - 10} L 0 ${r - 20} L 10 ${r - 10}`} transform={`rotate(${a})`} />)}
  </g>
);
const Heart: React.FC = () => <path d="M 0 30 C -60 -10 -40 -55 0 -28 C 40 -55 60 -10 0 30 Z" fill="#e04040" stroke={INK} strokeWidth={6} />;
const Big: React.FC<{x: number; y: number; c?: string; size?: number; children: React.ReactNode}> = ({x, y, c = INK, size = 70, children}) => (
  <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={900} fill={c} fontFamily="DejaVu Sans">{children}</text>
);

/* thought bubble: cloud + trailing dots toward the thinker's head */
const Think: React.FC<{frame: number; t0: number; t1: number; cx: number; cy: number; tx: number; ty: number; w?: number; h?: number; children: React.ReactNode}> =
  ({frame, t0, t1, cx, cy, tx, ty, w = 230, h = 150, children}) => {
  const p = popIn(frame, t0, t1);
  if (p <= 0.001) return null;
  const bob = Math.sin(frame / 9) * 6;
  const lumps = 11;
  return (
    <g opacity={Math.min(1, p * 1.5)}>
      {[0.25, 0.5, 0.72].map((k, i) => (
        <circle key={i} cx={tx + (cx - tx) * k} cy={ty + (cy - ty) * k + bob * k} r={(10 + i * 9) * p} fill="#fff" stroke={INK} strokeWidth={6} />
      ))}
      <g transform={`translate(${cx} ${cy + bob}) scale(${p})`}>
        {Array.from({length: lumps}).map((_, i) => {
          const a = (i / lumps) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * w * 0.86} cy={Math.sin(a) * h * 0.82} r={h * 0.42} fill="#fff" stroke={INK} strokeWidth={8} />;
        })}
        <ellipse cx={0} cy={0} rx={w * 0.95} ry={h * 0.9} fill="#fff" />
        {children}
      </g>
    </g>
  );
};

const Bubbles: React.FC<{frame: number; bobX: number; dinoX: number}> = ({frame, bobX, dinoX}) => {
  const t = frame / FPS;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {/* Dino: "23? no — 16 and snow!" */}
      <Think frame={frame} t0={7.9} t1={11.0} cx={650} cy={640} tx={dinoX - 230} ty={880} w={260}>
        <g transform="translate(-130 0)">
          <rect x={-80} y={-46} width={160} height={92} rx={14} fill="#f6f3ec" stroke={INK} strokeWidth={6} />
          <Big x={0} y={-4} size={58}>23°</Big>
          {t > 8.6 && <path d="M -70 -60 L 70 60 M 70 -60 L -70 60" stroke="#e04040" strokeWidth={14} strokeLinecap="round" />}
        </g>
        {t > 9.3 && <g transform="translate(110 0)">
          <Snowflake r={30} />
          <g transform="translate(0 0)"><Big x={0} y={74} size={52} c="#2f7fd0">16°</Big></g>
        </g>}
        {t > 9.3 && <path d="M -20 0 L 40 0 M 24 -16 L 42 0 L 24 16" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      </Think>
      {/* Bob: "give me the remote!" */}
      <Think frame={frame} t0={18.6} t1={20.6} cx={330} cy={610} tx={bobX + 60} ty={830} w={190} h={140}>
        <g transform="translate(-40 0)"><Remote rot={-25} /></g>
        <Big x={80} y={0} size={120} c="#e04040">!</Big>
      </Think>
      {/* Dino: "it's MINE" */}
      <Think frame={frame} t0={20.8} t1={22.05} cx={740} cy={620} tx={dinoX - 230} ty={880} w={190} h={140}>
        <g transform="translate(-50 0)"><Remote rot={20} /></g>
        <g transform="translate(70 0)"><Heart /></g>
      </Think>
      {/* Bob: "when does the repair guy come?" */}
      <Think frame={frame} t0={31.1} t1={34.2} cx={330} cy={600} tx={bobX + 60} ty={830} w={230} h={150}>
        <g transform="translate(-95 0) rotate(-35)">
          <path d="M -12 -80 L 12 -80 L 12 40 L -12 40 Z" fill="#9aa3ad" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -34 -96 A 36 36 0 1 0 34 -96 L 18 -110 L 18 -84 L -18 -84 L -18 -110 Z" fill="#9aa3ad" stroke={INK} strokeWidth={6} strokeLinejoin="round" transform="translate(0 0)" />
        </g>
        <g transform="translate(50 -5)">
          <circle r={56} fill="#fff7d6" stroke={INK} strokeWidth={7} />
          <path d={`M 0 0 L 0 -38`} stroke={INK} strokeWidth={7} strokeLinecap="round" transform={`rotate(${frame * 12})`} />
          <path d={`M 0 0 L 26 0`} stroke={INK} strokeWidth={7} strokeLinecap="round" transform={`rotate(${frame * 1})`} />
        </g>
        <Big x={150} y={-10} size={90} c="#e04040">?</Big>
      </Think>
      <CalendarGag frame={frame} />
    </svg>
  );
};

/* "after Eid": Dino's bubble is a calendar flipping faster and faster until the crescent */
const CalendarGag: React.FC<{frame: number}> = ({frame}) => {
  const p = popIn(frame, 34.3, 38.0);
  if (p <= 0.001) return null;
  const t = frame / FPS;
  const prog = interpolate(t, [34.6, 37.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pages = Math.floor(Math.pow(prog, 2.2) * 75);
  const day = (pages % 30) + 1;
  const done = t >= 37.2;
  const flipT = (frame % 3) / 3;
  const glow = done ? spring({frame: frame - s(37.2), fps: FPS, config: {damping: 10}}) : 0;
  return (
    <g transform={`translate(560 640) scale(${p}) rotate(${Math.sin(frame / 10) * 2})`}>
      {[0.3, 0.55, 0.78].map((k, i) => <circle key={i} cx={-60 * (1 - k) + 0} cy={250 * (1 - k) + 40} r={10 + i * 8} fill="#fff" stroke={INK} strokeWidth={6} transform="translate(30 30)" />)}
      {done && Array.from({length: 10}).map((_, i) => (
        <path key={i} d="M 0 -230 L 0 -290" stroke="#ffc531" strokeWidth={10} strokeLinecap="round" transform={`rotate(${i * 36 + frame * 2}) scale(${0.6 + 0.4 * glow})`} />
      ))}
      <rect x={-190} y={-200} width={380} height={400} rx={26} fill="#fff" stroke={INK} strokeWidth={9} />
      <rect x={-190} y={-200} width={380} height={95} rx={26} fill="#e04040" stroke={INK} strokeWidth={9} />
      {[-110, 0, 110].map((x) => <rect key={x} x={x - 9} y={-226} width={18} height={50} rx={9} fill="#9aa3ad" stroke={INK} strokeWidth={5} />)}
      {!done && <Big x={0} y={40} size={190}>{day}</Big>}
      {!done && prog > 0 && prog < 1 && (
        <g transform={`translate(0 -105) scale(1 ${1 - flipT}) translate(0 105)`}>
          <rect x={-190} y={-105} width={380} height={305} fill="#fffdf6" stroke={INK} strokeWidth={6} />
          <Big x={0} y={40} size={190}>{day === 1 ? 30 : day - 1}</Big>
        </g>
      )}
      {done && (
        <g transform={`scale(${0.7 + 0.3 * glow})`}>
          <path d="M 30 -60 A 95 95 0 1 0 30 150 A 75 75 0 1 1 30 -60 Z" fill="#ffc531" stroke={INK} strokeWidth={8} transform="translate(-40 -10)" />
          <g transform="translate(95 20)">
            <path d="M 0 -80 L 0 -60" stroke={INK} strokeWidth={6} />
            <path d="M -30 -60 L 30 -60 L 40 -30 L 30 60 L -30 60 L -40 -30 Z" fill="#2f9e6e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
            <ellipse cx={0} cy={5} rx={16} ry={30} fill="#ffe680" stroke={INK} strokeWidth={4} />
          </g>
        </g>
      )}
    </g>
  );
};

/* little symbols over heads that carry the emotion */
const Vein: React.FC<{x: number; y: number; k: number}> = ({x, y, k}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} stroke="#e02020" strokeWidth={10} fill="none" strokeLinecap="round">
    {[0, 90, 180, 270].map((a) => <path key={a} d="M 12 -38 Q 12 -12 38 -12" transform={`rotate(${a})`} />)}
  </g>
);
const Note: React.FC<{x: number; y: number; o: number}> = ({x, y, o}) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <path d="M 0 0 L 0 -60 L 34 -70 L 34 -14" stroke={INK} strokeWidth={7} fill="none" strokeLinejoin="round" />
    <ellipse cx={-10} cy={2} rx={14} ry={11} fill={INK} /><ellipse cx={24} cy={-12} rx={14} ry={11} fill={INK} />
  </g>
);
const Emotes: React.FC<{frame: number; bobX: number; dinoX: number; bobRot: number}> = ({frame, bobX, dinoX, bobRot}) => {
  const t = frame / FPS;
  const pulse = 0.9 + 0.15 * Math.abs(Math.sin(frame / 3));
  const bv = popIn(frame, 18.5, 22.0) || popIn(frame, 28.3, 30.9);
  const dv = popIn(frame, 20.7, 22.05);
  const sweat = popIn(frame, 28.4, 31.0);
  const qx = popIn(frame, 38.2, 40.3);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {bv > 0 && <Vein x={bobX + 120} y={850} k={bv * pulse} />}
      {dv > 0 && <Vein x={dinoX - 130} y={880} k={dv * pulse} />}
      {t >= 12.8 && t < 15.2 && [0, 1, 2].map((i) => {
        const ph = ((frame + i * 22) % 66) / 66;
        return <Note key={i} x={dinoX - 300 + i * 90 + Math.sin(ph * 6 + i) * 20} y={900 - ph * 220} o={Math.sin(ph * Math.PI)} />;
      })}
      {sweat > 0 && (
        <g transform={`translate(${dinoX - 120} ${880 + Math.sin(frame / 4) * 6}) scale(${sweat})`}>
          <path d="M 0 -50 Q 34 0 26 22 A 27 27 0 0 1 -26 22 Q -34 0 0 -50 Z" fill="#8fd0ff" stroke={INK} strokeWidth={6} />
        </g>
      )}
      {qx > 0 && bobRot > -30 && (
        <g transform={`translate(${bobX + 20} 780) scale(${qx}) rotate(${Math.sin(frame / 2) * 6})`}>
          <Big x={-30} y={0} size={150} c="#e04040">?</Big><Big x={45} y={0} size={150} c="#e04040">!</Big>
        </g>
      )}
    </svg>
  );
};

/* end card teaser: wrench + money + "?" = who pays the repair guy; plus a subscribe button */
const EndTeaser: React.FC<{frame: number}> = ({frame}) => (
  <div style={{marginTop: 40}}>
    <svg width={760} height={250} viewBox="-380 -125 760 250">
      <g transform="translate(-230 0) rotate(-30)">
        <path d="M -12 -70 L 12 -70 L 12 70 L -12 70 Z" fill="#9aa3ad" stroke={INK} strokeWidth={7} />
        <path d="M -34 -86 A 36 36 0 1 0 34 -86 L 18 -100 L 18 -74 L -18 -74 L -18 -100 Z" fill="#9aa3ad" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      </g>
      <Big x={-115} y={0} size={90}>+</Big>
      <g transform={`translate(10 0) rotate(${Math.sin(frame / 6) * 6})`}>
        <rect x={-75} y={-45} width={150} height={90} rx={10} fill="#8fd18f" stroke={INK} strokeWidth={7} />
        <circle r={24} fill="#cfeccf" stroke={INK} strokeWidth={5} />
      </g>
      <Big x={130} y={0} size={90}>=</Big>
      <Big x={250} y={0} size={170} c="#d03030">?</Big>
    </svg>
    <div style={{display: 'inline-flex', alignItems: 'center', gap: 26, marginTop: 30, background: '#e04040', border: `7px solid ${INK}`, borderRadius: 50,
                 padding: '20px 50px', transform: `scale(${1 + 0.05 * Math.sin(frame / 5)})`}}>
      <svg width={90} height={64} viewBox="0 0 90 64"><rect x={3} y={3} width={84} height={58} rx={16} fill="#fff" stroke={INK} strokeWidth={5} /><path d="M 36 18 L 60 32 L 36 46 Z" fill="#e04040" /></svg>
      <svg width={70} height={76} viewBox="-35 -40 70 76" style={{transform: `rotate(${Math.sin(frame / 2.5) * 14}deg)`}}>
        <path d="M -24 18 L -24 -6 A 24 24 0 0 1 24 -6 L 24 18 L 30 26 L -30 26 Z" fill="#ffc531" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={0} cy={32} r={7} fill="#ffc531" stroke={INK} strokeWidth={4} />
      </svg>
    </div>
  </div>
);

/* ----------------------------- episode ----------------------------- */
export const MukayyifSilent: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  const heat = ramp(frame, [[0, 1], [4.2, 1], [6.5, 0], [27.6, 0], [31, 0.9], [46.5, 0.9]]);
  const cold = ramp(frame, [[12.6, 0], [14, 1], [24.6, 1], [27.6, 0]]);
  const wind = ramp(frame, [[12.6, 0], [13, 1], [24.4, 1], [24.7, 0]]);
  const broken = t >= 24.6 ? 1 : 0;
  let temp = '';
  if (t >= 4.0 && t < 11.3) temp = '23';
  else if (t >= 11.3 && t < 12.6) temp = String(Math.round(interpolate(t, [11.3, 12.6], [23, 16])));
  else if (t >= 12.6 && t < 22.1) temp = '16';
  else if (t >= 22.1 && t < 24.6) temp = random(`tmp${Math.floor(frame / 3)}`) > 0.5 ? '30' : '16';

  const fight = ramp(frame, [[22.0, 0], [22.35, 1], [24.4, 1], [24.7, 0]]);
  const hidden = t >= 22.2 && t < 24.6;

  // ---- Bob ----
  const bobTalk = talkOf('bob', frame);
  let bobX = 220, bobArmR = 0, bobArmL = 0, bobEyes: React.ComponentProps<typeof Bob>['eyes'] = 'normal', bobHold = false, bobRot = 0;
  let bobSquash = 1 + Math.sin(frame / 9) * 0.01;
  if (t < 3.5) { bobArmR = 60 + Math.sin(frame * 0.9) * 40; bobEyes = t < 3.1 ? 'closed' : 'normal'; bobSquash = 1.05 + Math.sin(frame / 5) * 0.015; }
  else if (t < 11.15) { bobHold = true; bobArmR = t < 6.8 ? 75 : 25; bobEyes = t >= 4.1 && t < 7.0 ? 'happy' : 'normal';
    if (t >= 4.3 && t < 6.8) { bobRot = Math.sin(frame / 6) * 4; bobSquash = 1 + Math.sin(frame / 3) * 0.03; } }
  else if (t < 12.6) { bobEyes = 'shock'; bobArmR = 20; }
  if (t >= 12.6 && t < 18.4) { bobEyes = t < 15.2 ? 'shock' : 'normal'; bobArmL = -28; bobArmR = -28; }
  if (t >= 18.4 && t < 22.2) {
    const lunge = spring({frame: frame - s(18.4), fps, config: {damping: 10}});
    bobX = 220 + 130 * lunge; bobArmR = 95; bobEyes = 'angry';
  }
  if (t >= 24.6 && t < 28.2) { bobEyes = 'dizzy'; bobX = 200; }
  if (t >= 28.2 && t < 38.15) { bobEyes = t < 30.9 ? 'angry' : 'normal'; bobArmL = -30; bobArmR = -30; bobX = 215;
    if (t >= 31 && t < 34.2) { bobArmR = 25 + Math.abs(Math.sin(frame / 4)) * 25; bobSquash = 1 + Math.abs(Math.sin(frame / 4)) * 0.03; }
    if (t >= 34.3) bobEyes = 'normal';
  }
  if (t >= 38.15) { bobEyes = 'shock'; bobX = 215; bobArmL = 40; bobArmR = 40; }
  if (t >= 40.3) {
    const fall = spring({frame: frame - s(40.3), fps, config: {damping: 9, stiffness: 120}});
    bobRot = -88 * fall; bobEyes = 'dizzy'; bobArmL = 70; bobArmR = 70;
  }
  const bobShiver = t >= 12.9 && t < 22.1 ? Math.sin(frame * 2.7) * 7 : 0;
  const bobPop = t >= 24.6 ? spring({frame: frame - s(24.6), fps, config: {damping: 7}}) : 1;
  const bobSweat = heat > 0.3 ? heat : 0;

  // ---- Dino ----
  const dinoTalk = talkOf('dino', frame);
  const enter = spring({frame: frame - s(7.0), fps, config: {damping: 11, stiffness: 120}});
  let dinoX = interpolate(enter, [0, 1], [1400, 860]);
  let dinoEyes: React.ComponentProps<typeof Dino>['eyes'] = 'normal';
  let dinoRot = Math.sin(frame / 14) * 2;
  let dinoSquash = 1 + Math.sin(frame / 7) * 0.015;
  const land = frame - s(7.45);
  if (land >= 0 && land < 12) dinoSquash = 1 + Math.sin((land / 12) * Math.PI) * 0.18;
  let dinoHold = t >= 11.3 && t < 22.2;
  let dinoClack = 0;
  if (t >= 7.7 && t < 11.1) { dinoEyes = 'sly'; if (t >= 9.2 && t < 10.6) dinoRot = Math.sin(frame * 0.7) * 7; }
  if (t >= 11.05 && t < 11.7) { const k = Math.sin(((t - 11.05) / 0.65) * Math.PI); dinoX = 860 - 170 * k; }
  if (t >= 11.3 && t < 12.6) { dinoClack = (Math.floor(frame / 3) % 2) * 0.5; dinoEyes = 'sly'; }
  if (t >= 12.6 && t < 18.4) { dinoEyes = 'happy'; dinoRot = -6 + Math.sin(frame / 10) * 2; }
  if (t >= 18.4 && t < 22.2) { dinoEyes = t >= 20.6 ? 'angry' : 'shock'; dinoRot = t >= 20.7 ? 6 + Math.sin(frame * 0.8) * 8 : 6; dinoX = 900; }
  if (t >= 24.6 && t < 28.2) { dinoEyes = 'dizzy'; dinoX = 900; dinoRot = 0; }
  if (t >= 28.2) { dinoX = 880; dinoEyes = t < 31 ? 'sly' : t < 34.3 ? 'normal' : t < 38.1 ? 'closed' : 'shock';
    if (t >= 28.4 && t < 30.6) { dinoRot = Math.sin(frame / 3) * 3; dinoSquash = 1 - 0.04 + Math.sin(frame / 3) * 0.02; }
    if (t >= 34.3 && t < 37.9) { dinoRot = -4 + Math.sin(frame / 8) * 3; dinoSquash = 1 + Math.abs(Math.sin(frame / 7)) * 0.04; }
  }
  if (t >= 41) dinoEyes = 'happy';
  const dinoPop = t >= 24.6 ? spring({frame: frame - s(24.6), fps, config: {damping: 7}}) : 1;

  // ---- camera ----
  let camScale = 1, camX = 0, camY = 0, originX = 540, originY = 1100;
  const blast = frame - s(12.7);
  if (blast >= 0 && blast < 20) camScale = 1 + 0.06 * Math.sin((blast / 20) * Math.PI);
  if (fight > 0) { camX = (random(`cx${frame}`) - 0.5) * 26 * fight; camY = (random(`cy${frame}`) - 0.5) * 26 * fight; }
  const bk = frame - s(24.6);
  if (bk >= 0 && bk < 25) { const d = 1 - bk / 25; camX += (random(`bx${frame}`) - 0.5) * 40 * d; camY += (random(`by${frame}`) - 0.5) * 40 * d; }
  if (t >= 38.1 && t < 41) {
    const z = spring({frame: frame - s(38.1), fps, config: {damping: 14}});
    camScale = 1 + 0.45 * z; originX = 260; originY = 980;
  }

  // ---- end card ----
  const card = spring({frame: frame - s(41.0), fps, config: {damping: 13, stiffness: 110}});

  const hotTint = `rgba(255, 140, 50, ${0.16 * heat})`;
  const coldTint = `rgba(70, 160, 255, ${0.18 * cold})`;
  const titleIn = ramp(frame, [[0, 0], [0.3, 1], [3.6, 1], [4.1, 0]]);

  return (
    <AbsoluteFill style={{background: PAPER, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${camX}px, ${camY}px) scale(${camScale})`, transformOrigin: `${originX}px ${originY}px`}}>
        <Room frame={frame} heat={heat} cold={cold} temp={temp} broken={broken} />
        <Wind frame={frame} amt={wind} />
        {t >= 24.6 && <BreakFx frame={frame} start={s(24.6)} />}
        {t >= 24.6 && <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          <g transform="rotate(25 560 1470)"><rect x={530} y={1440} width={34} height={70} rx={8} fill="#d9d9d9" stroke={INK} strokeWidth={6} /><circle cx={547} cy={1456} r={5} fill="#e04040" /></g>
        </svg>}
        {!hidden && (
          <>
            <Dino x={dinoX} y={1480} scale={1.05 * (t >= 24.6 ? 0.8 + 0.2 * dinoPop : 1)} rot={dinoRot} squash={dinoSquash}
                  talk={Math.max(dinoTalk, dinoClack)} eyes={dinoEyes} holdRemote={dinoHold} cold={cold * 0.6} />
            <Bob x={bobX} y={1480} scale={1.2 * (t >= 24.6 ? 0.8 + 0.2 * bobPop : 1)} rot={bobRot} squash={bobSquash} talk={bobTalk}
                 eyes={bobEyes} armL={bobArmL} armR={bobArmR} holdRemote={bobHold} sweat={bobSweat} cold={cold * 0.7} shiver={bobShiver} />
          </>
        )}
        <DustCloud frame={frame} amt={fight} />
        <Stars frame={frame} cx={bobX + 30} cy={880} amt={ramp(frame, [[24.7, 0], [25, 1], [27.8, 1], [28.2, 0]])} />
        <Stars frame={frame + 20} cx={dinoX - 200} cy={760} amt={ramp(frame, [[24.7, 0], [25, 1], [27.8, 1], [28.2, 0]])} />
        <HeatWaves frame={frame} heat={heat} />
        <Snow frame={frame} cold={cold} />
        <AbsoluteFill style={{background: hotTint, mixBlendMode: 'multiply'}} />
        <AbsoluteFill style={{background: coldTint, mixBlendMode: 'multiply'}} />
      </AbsoluteFill>

      {/* title pill */}
      <div style={{position: 'absolute', top: 110, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: titleIn, transform: `translateY(${(1 - titleIn) * -40}px)`}}>
        <div style={{background: '#ffffff', border: `7px solid ${INK}`, borderRadius: 60, padding: '10px 44px 18px', direction: 'rtl', fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 54, color: INK, boxShadow: `8px 8px 0 #f2b71f`}}>
          بوب ودينو
        </div>
      </div>

      <Bubbles frame={frame} bobX={bobX} dinoX={dinoX} />
      <Emotes frame={frame} bobX={bobX} dinoX={dinoX} bobRot={bobRot} />

      {/* end card */}
      {card > 0.001 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1000, transform: `translateY(${(card - 1) * 1050}px)`,
                     background: '#ffe9a8', borderBottom: `10px solid ${INK}`, direction: 'rtl', textAlign: 'center', paddingTop: 170}}>
          <div style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 150, color: INK, lineHeight: 1.2}}>بوب ودينو</div>
          <EndTeaser frame={frame} />
        </div>
      )}

      {/* ---- audio ---- */}
      {LINES.map((l) => (
        <Sequence key={l.id} from={s(l.t)} durationInFrames={ENV[l.id].frames + 10} layout="none">
          <Audio src={A(`gib/${l.id}.mp3`)} volume={1} />
        </Sequence>
      ))}
      {SFX.map((x, i) => (
        <Sequence key={i} from={s(x.t)} durationInFrames={x.dur ? s(x.dur) : s(5)} layout="none">
          <Audio src={A(`sfx/${x.f}.mp3`)} volume={(f) => (x.dur ? x.vol * interpolate(f, [0, 10, s(x.dur) - 20, s(x.dur)], [0, 1, 1, 0], {extrapolateRight: 'clamp'}) : x.vol)} />
        </Sequence>
      ))}
      {MUSIC.map(([f, st, d, v, loop], i) => (
        <Sequence key={`mus${i}`} from={s(st)} durationInFrames={s(d)} layout="none">
          <Loop durationInFrames={s(loop)}>
            <Audio src={A(`sfx/${f}.mp3`)} volume={(fr) => v * interpolate(fr, [0, 6, s(d) - 6, s(d)], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
          </Loop>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

// keep Easing referenced for future tweaks
void Easing;
