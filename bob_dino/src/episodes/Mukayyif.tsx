import React from 'react';
import {AbsoluteFill, Audio, Loop, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {Bob} from '../characters/Bob';
import {Dino} from '../characters/Dino';
import {INK, PAPER} from '../characters/common';
import ENV from '../ep_mukayyif_env.json';

export const FPS = 30;
export const DURATION_S = 46.5;
const s = (sec: number) => Math.round(sec * FPS);
const A = (p: string) => staticFile(`ep_mukayyif/${p}`);

type Line = {id: keyof typeof ENV; who: 'bob' | 'dino'; t: number; text: string};
export const LINES: Line[] = [
  {id: 'b01', who: 'bob', t: 0.3, text: 'يا حَرّ! الجو خمسين درجة!'},
  {id: 'b02', who: 'bob', t: 3.6, text: 'خلنا نحطه على ثلاثة وعشرين… أحسن'},
  {id: 'd03', who: 'dino', t: 7.7, text: 'ثلاثة وعشرين؟ ذا فرن مو مكيف!'},
  {id: 'd04', who: 'dino', t: 12.7, text: 'سِتطَعْشَر! جو الديناصورات!'},
  {id: 'b05', who: 'bob', t: 15.25, text: 'د… دينو! أسناني تطقطق!'},
  {id: 'b06', who: 'bob', t: 18.5, text: 'عطني الريموت!'},
  {id: 'd07', who: 'dino', t: 20.3, text: 'لا! الريموت لي!'},
  {id: 'd08', who: 'dino', t: 28.4, text: 'طيب… نتفاهم؟'},
  {id: 'b09', who: 'bob', t: 32.5, text: 'متى يجي الفني؟'},
  {id: 'd10', who: 'dino', t: 34.9, text: 'يقول… بعد العيد'},
  {id: 'b11', who: 'bob', t: 38.0, text: 'بعد العيد؟!'},
  {id: 'd12', who: 'dino', t: 41.6, text: 'تابعونا… الحلقة الجاية: مين يدفع للفني؟'},
];

type Sfx = {f: string; t: number; vol: number; dur?: number};
const SFX: Sfx[] = [
  {f: 'heat', t: 0, vol: 0.35, dur: 7.5},
  {f: 'beep', t: 4.0, vol: 0.8},
  {f: 'ac_on', t: 4.3, vol: 0.5},
  {f: 'whoosh', t: 7.05, vol: 0.7},
  {f: 'boing', t: 7.45, vol: 0.6},
  {f: 'whoosh', t: 11.1, vol: 0.6},
  {f: 'beeps', t: 11.3, vol: 0.8},
  {f: 'ac_on', t: 12.6, vol: 0.55},
  {f: 'wind', t: 12.8, vol: 0.6},
  {f: 'teeth', t: 15.1, vol: 0.55},
  {f: 'wind', t: 15.6, vol: 0.3},
  {f: 'whoosh', t: 18.4, vol: 0.6},
  {f: 'scuffle', t: 22.1, vol: 0.85},
  {f: 'beeps', t: 22.6, vol: 0.55},
  {f: 'break', t: 24.6, vol: 0.95},
  {f: 'crickets', t: 27.6, vol: 0.55},
  {f: 'heat', t: 30.0, vol: 0.25, dur: 11},
  {f: 'whoosh', t: 37.9, vol: 0.5},
  {f: 'faint', t: 40.3, vol: 0.8},
  {f: 'jingle', t: 41.0, vol: 0.7},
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

/* ----------------------------- captions ----------------------------- */
const Caption: React.FC<{frame: number}> = ({frame}) => {
  const {fps} = useVideoConfig();
  const line = [...LINES].reverse().find((l) => frame >= s(l.t) && frame < s(l.t) + ENV[l.id].frames + 8);
  if (!line || line.id === 'd12') return null;
  const local = frame - s(line.t);
  const pop = spring({frame: local, fps, config: {damping: 12, stiffness: 180}});
  const isBob = line.who === 'bob';
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 1560, display: 'flex', justifyContent: 'center', transform: `scale(${0.8 + 0.2 * pop})`, opacity: pop}}>
      <div style={{background: '#ffffff', border: `8px solid ${INK}`, borderRadius: 36, padding: '22px 40px 26px', direction: 'rtl', textAlign: 'center',
                   boxShadow: `10px 10px 0 ${isBob ? '#e04040' : '#f2b71f'}`, maxWidth: 960}}>
        <div style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 38, color: isBob ? '#c03030' : '#b88400', marginBottom: 4}}>{isBob ? 'بوب' : 'دينو'}</div>
        <div style={{fontFamily: 'Noto Naskh Arabic', fontWeight: 700, fontSize: 66, color: INK, lineHeight: 1.3}}>{line.text}</div>
      </div>
    </div>
  );
};

/* ----------------------------- episode ----------------------------- */
export const Mukayyif: React.FC = () => {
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
  else if (t < 11.15) { bobHold = true; bobArmR = t < 6.8 ? 75 : 25; bobEyes = t >= 4.1 && t < 7.0 ? 'happy' : 'normal'; }
  else if (t < 12.6) { bobEyes = 'shock'; bobArmR = 20; }
  if (t >= 12.6 && t < 18.4) { bobEyes = t < 15.2 ? 'shock' : 'normal'; bobArmL = -28; bobArmR = -28; }
  if (t >= 18.4 && t < 22.2) {
    const lunge = spring({frame: frame - s(18.4), fps, config: {damping: 10}});
    bobX = 220 + 130 * lunge; bobArmR = 95; bobEyes = 'angry';
  }
  if (t >= 24.6 && t < 28.2) { bobEyes = 'dizzy'; bobX = 200; }
  if (t >= 28.2 && t < 38) { bobEyes = t < 32.4 ? 'angry' : 'normal'; bobArmL = -30; bobArmR = -30; bobX = 215; }
  if (t >= 38) { bobEyes = 'shock'; bobX = 215; bobArmL = 40; bobArmR = 40; }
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
  if (t >= 7.7 && t < 11.1) dinoEyes = 'sly';
  if (t >= 11.05 && t < 11.7) { const k = Math.sin(((t - 11.05) / 0.65) * Math.PI); dinoX = 860 - 170 * k; }
  if (t >= 11.3 && t < 12.6) { dinoClack = (Math.floor(frame / 3) % 2) * 0.5; dinoEyes = 'sly'; }
  if (t >= 12.6 && t < 18.4) { dinoEyes = 'happy'; dinoRot = -6 + Math.sin(frame / 10) * 2; }
  if (t >= 18.4 && t < 22.2) { dinoEyes = t >= 20.2 ? 'angry' : 'shock'; dinoRot = 6; dinoX = 900; }
  if (t >= 24.6 && t < 28.2) { dinoEyes = 'dizzy'; dinoX = 900; dinoRot = 0; }
  if (t >= 28.2) { dinoX = 880; dinoEyes = t < 34.8 ? 'sly' : t < 38 ? 'closed' : 'shock'; }
  if (t >= 41) dinoEyes = 'happy';
  const dinoPop = t >= 24.6 ? spring({frame: frame - s(24.6), fps, config: {damping: 7}}) : 1;

  // ---- camera ----
  let camScale = 1, camX = 0, camY = 0, originX = 540, originY = 1100;
  const blast = frame - s(12.7);
  if (blast >= 0 && blast < 20) camScale = 1 + 0.06 * Math.sin((blast / 20) * Math.PI);
  if (fight > 0) { camX = (random(`cx${frame}`) - 0.5) * 26 * fight; camY = (random(`cy${frame}`) - 0.5) * 26 * fight; }
  const bk = frame - s(24.6);
  if (bk >= 0 && bk < 25) { const d = 1 - bk / 25; camX += (random(`bx${frame}`) - 0.5) * 40 * d; camY += (random(`by${frame}`) - 0.5) * 40 * d; }
  if (t >= 37.9 && t < 41) {
    const z = spring({frame: frame - s(37.9), fps, config: {damping: 14}});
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
          بوب ودينو <span style={{color: '#e04040'}}>| صراع المكيف</span>
        </div>
      </div>

      <Caption frame={frame} />

      {/* end card */}
      {card > 0.001 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1000, transform: `translateY(${(card - 1) * 1050}px)`,
                     background: '#ffe9a8', borderBottom: `10px solid ${INK}`, direction: 'rtl', textAlign: 'center', paddingTop: 170}}>
          <div style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 150, color: INK, lineHeight: 1.2}}>بوب ودينو</div>
          <div style={{fontFamily: 'Noto Naskh Arabic', fontWeight: 700, fontSize: 64, color: '#7a5a00', marginTop: 40}}>الحلقة الجاية:</div>
          <div style={{fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 92, color: '#d03030', marginTop: 10}}>مين يدفع للفني؟</div>
          <div style={{display: 'inline-block', marginTop: 60, background: '#e04040', color: '#fff', border: `7px solid ${INK}`, borderRadius: 50,
                       padding: '6px 60px 16px', fontFamily: 'Noto Kufi Arabic', fontWeight: 700, fontSize: 64,
                       transform: `scale(${1 + 0.05 * Math.sin(frame / 5)})`}}>تابعونا</div>
        </div>
      )}

      {/* ---- audio ---- */}
      {LINES.map((l) => (
        <Sequence key={l.id} from={s(l.t)} durationInFrames={ENV[l.id].frames + 10} layout="none">
          <Audio src={A(`voice/${l.id}.mp3`)} volume={1} />
        </Sequence>
      ))}
      {SFX.map((x, i) => (
        <Sequence key={i} from={s(x.t)} durationInFrames={x.dur ? s(x.dur) : s(5)} layout="none">
          <Audio src={A(`sfx/${x.f}.mp3`)} volume={(f) => (x.dur ? x.vol * interpolate(f, [0, 10, s(x.dur) - 20, s(x.dur)], [0, 1, 1, 0], {extrapolateRight: 'clamp'}) : x.vol)} />
        </Sequence>
      ))}
      {[[7.0, 20.4], [30.0, 11.0]].map(([st, d], i) => (
        <Sequence key={`bed${i}`} from={s(st)} durationInFrames={s(d)} layout="none">
          <Loop durationInFrames={s(19.5)}>
            <Audio src={A('sfx/bed.mp3')} volume={0.1} />
          </Loop>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

// keep Easing referenced for future tweaks
void Easing;
