import React from 'react';
import {CharState, INK, PAPER, STROKE, smoothPath} from './common';

// Traced from the user's Dino sheet (variant 1). Native coords; feet at y≈612, centre x≈650.
const BODY = smoothPath([
  [430, 78], [414, 95], [406, 125], [408, 155], [425, 178], [442, 190], [462, 187], [480, 192], [497, 186],
  [512, 191], [527, 208], [530, 228], [516, 262], [502, 300], [495, 345], [496, 392], [506, 432], [522, 470],
  [545, 505], [580, 535], [620, 557], [668, 570], [720, 571], [778, 575], [835, 566], [868, 556], [876, 546],
  [862, 537], [800, 514], [740, 494], [700, 476], [672, 457], [662, 425], [652, 388], [642, 358], [630, 333],
  [636, 300], [640, 262], [635, 220], [620, 186], [600, 156], [583, 130], [565, 112], [543, 98], [515, 80],
  [478, 72], [445, 72],
]);
const FOOT_X = 650, FOOT_Y = 612;
const HINGE = [485, 163];
const UPPER = [412, 128];

export type DinoProps = CharState & {cap?: 'yellow' | 'redyellow' | 'none'; holdRemote?: boolean; cold?: number};

export const Dino: React.FC<DinoProps> = ({
  x, y, scale = 1, rot = 0, squash = 1, flip = false, talk = 0, eyes = 'normal', shiver = 0, opacity = 1,
  cap = 'yellow', holdRemote = false, cold = 0,
}) => {
  // lower jaw rotates around hinge
  const ang = (talk * 24 * Math.PI) / 180;
  const vx = UPPER[0] - HINGE[0], vy = UPPER[1] - HINGE[1];
  const lx = HINGE[0] + vx * Math.cos(ang) - vy * Math.sin(ang);
  const ly = HINGE[1] + vx * Math.sin(ang) + vy * Math.cos(ang);
  const sx = Math.sqrt(squash) * (flip ? -1 : 1), sy = 1 / Math.sqrt(squash);
  const W = 560, H = 640;
  const bodyFill = cold > 0 ? `rgb(${250 - 60 * cold},${250 - 20 * cold},255)` : '#ffffff';
  return (
    <svg
      width={W * scale} height={H * scale} viewBox={`370 -10 ${W} ${H}`}
      style={{position: 'absolute', left: x - (FOOT_X - 370) * scale + shiver, top: y - (FOOT_Y + 10) * scale, opacity, overflow: 'visible'}}
    >
      <g transform={`rotate(${rot} ${FOOT_X} ${FOOT_Y}) translate(${FOOT_X} ${FOOT_Y}) scale(${sx} ${sy}) translate(${-FOOT_X} ${-FOOT_Y})`}
         strokeLinecap="round" strokeLinejoin="round">
        {/* legs + spikes */}
        <path d="M 575 575 L 612 537 M 703 612 L 725 563" stroke={INK} strokeWidth={STROKE} fill="none" />
        <path d={BODY} fill={bodyFill} stroke={INK} strokeWidth={STROKE} />
        <path d="M 480 267 L 517 297 M 462 350 L 508 368" stroke={INK} strokeWidth={STROKE} fill="none" />
        {/* mouth */}
        {talk > 0.04 ? (
          <path d={`M ${HINGE[0]} ${HINGE[1]} L ${UPPER[0]} ${UPPER[1]} L ${lx} ${ly} Z`} fill="#3a1414" stroke={INK} strokeWidth={STROKE - 2} />
        ) : (
          <path d={`M ${UPPER[0]} ${UPPER[1]} L ${HINGE[0]} ${HINGE[1]}`} stroke={INK} strokeWidth={STROKE} fill="none" />
        )}
        {holdRemote && (
          <g transform={`rotate(${-20 + talk * 10} 420 140)`}>
            <rect x={360} y={118} width={70} height={28} rx={8} fill="#d9d9d9" stroke={INK} strokeWidth={6} />
            <circle cx={378} cy={132} r={5} fill="#e04040" />
          </g>
        )}
        {/* eye */}
        <DinoEye eyes={eyes} />
        {/* cap */}
        {cap !== 'none' && (
          <g>
            <path d="M 424 81 C 424 48, 520 34, 541 98 Z" fill="#ffffff" stroke={INK} strokeWidth={STROKE - 1} />
            {[[440, 74], [457, 60], [470, 50], [484, 71], [497, 52], [503, 76], [516, 66], [522, 86], [478, 62], [450, 72]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={6} fill={cap === 'redyellow' && i % 2 ? '#e04040' : '#f2b71f'} />
            ))}
            <path d="M 416 78 L 546 100" stroke={INK} strokeWidth={STROKE} />
          </g>
        )}
      </g>
    </svg>
  );
};

const DinoEye: React.FC<{eyes: string}> = ({eyes}) => {
  const ex = 494, ey = 104;
  switch (eyes) {
    case 'closed':
      return <path d={`M ${ex - 11} ${ey} L ${ex + 11} ${ey}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />;
    case 'happy':
      return <path d={`M ${ex - 12} ${ey + 4} L ${ex} ${ey - 8} L ${ex + 12} ${ey + 4}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    case 'shock':
      return <g><circle cx={ex} cy={ey} r={16} fill="#fff" stroke={INK} strokeWidth={5} /><circle cx={ex} cy={ey} r={6} fill={INK} /></g>;
    case 'angry':
      return <g><circle cx={ex} cy={ey + 2} r={9} fill={INK} /><path d={`M ${ex - 18} ${ey - 22} L ${ex + 14} ${ey - 10}`} stroke={INK} strokeWidth={7} strokeLinecap="round" /></g>;
    case 'sly':
      return <g><circle cx={ex + 3} cy={ey + 2} r={8} fill={INK} /><path d={`M ${ex - 16} ${ey - 6} L ${ex + 16} ${ey - 10}`} stroke={INK} strokeWidth={6} strokeLinecap="round" /></g>;
    case 'dizzy':
      return <path d={`M ${ex - 10} ${ey - 10} L ${ex + 10} ${ey + 10} M ${ex + 10} ${ey - 10} L ${ex - 10} ${ey + 10}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />;
    default:
      return <circle cx={ex} cy={ey} r={9} fill={INK} />;
  }
};

export const DINO_HEAD_OFFSET = {x: -170, y: -490}; // head position relative to feet (scale 1), for effects
export {PAPER};
