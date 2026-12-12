import React from 'react';
import {CharState, INK, STROKE, ShemaghPattern, smoothPath} from './common';

// Traced from the user's Bob sheet (variant 2: thobe + red shemagh). Native coords; feet at y≈832, centre x≈810.
const FOOT_X = 810, FOOT_Y = 832;
const FACE = smoothPath([
  [702, 478], [706, 440], [722, 405], [742, 372], [768, 352], [808, 344], [852, 345], [888, 352], [904, 382],
  [908, 430], [910, 468], [916, 486], [900, 497], [820, 503], [742, 500], [704, 494],
]);
const GHUTRA_TOP = smoothPath([
  [708, 340], [726, 300], [770, 276], [812, 268], [856, 271], [896, 292], [918, 330], [905, 356], [850, 342],
  [770, 346], [730, 368],
]);
const DRAPE_L = smoothPath([
  [716, 318], [700, 350], [688, 405], [679, 470], [676, 536], [690, 566], [722, 576], [754, 562], [762, 520],
  [744, 500], [712, 494], [706, 455], [716, 410], [736, 374],
]);
const DRAPE_R = smoothPath([[893, 350], [918, 352], [932, 392], [936, 455], [928, 484], [908, 492], [900, 450], [896, 400]]);
const THOBE = 'M 770 508 L 856 508 L 878 802 L 742 802 Z';

export type BobProps = CharState & {
  outfit?: 'shemagh' | 'ghutra' | 'plain';
  armL?: number; // degrees, 0 = hanging
  armR?: number;
  holdRemote?: boolean;
  sweat?: number; // 0..1
  cold?: number; // 0..1 blue tint
  uid?: string;
  mouth?: 'auto' | 'sad' | 'open' | 'grin' | 'flat';
};

const Arm: React.FC<{sx: number; sy: number; angle: number; side: 1 | -1; children?: React.ReactNode}> = ({sx, sy, angle, side, children}) => (
  <g transform={`rotate(${angle} ${sx} ${sy})`}>
    <path d={`M ${sx} ${sy} L ${sx + 22 * side} ${sy + 50} L ${sx + 30 * side} ${sy + 98}`} stroke={INK} strokeWidth={STROKE} fill="none" />
    {children}
  </g>
);

export const Bob: React.FC<BobProps> = ({
  x, y, scale = 1, rot = 0, squash = 1, flip = false, talk = 0, eyes = 'normal', shiver = 0, opacity = 1,
  outfit = 'shemagh', armL = 0, armR = 0, holdRemote = false, sweat = 0, cold = 0, uid = 'bob', mouth = 'auto',
}) => {
  const sx = Math.sqrt(squash) * (flip ? -1 : 1), sy = 1 / Math.sqrt(squash);
  const W = 360, H = 640;
  const pat = `${uid}-shm`;
  const cloth = outfit === 'shemagh' ? `url(#${pat})` : '#ffffff';
  const face = cold > 0 ? `rgb(${250 - 70 * cold},${249 - 25 * cold},255)` : '#fbf8f1';
  const ex1 = 830, ex2 = 873, ey = 392;
  return (
    <svg
      width={W * scale} height={H * scale} viewBox={`630 210 ${W} ${H}`}
      style={{position: 'absolute', left: x - (FOOT_X - 630) * scale + shiver, top: y - (FOOT_Y - 210) * scale, opacity, overflow: 'visible'}}
    >
      <defs><ShemaghPattern id={pat} /></defs>
      <g transform={`rotate(${rot} ${FOOT_X} ${FOOT_Y}) translate(${FOOT_X} ${FOOT_Y}) scale(${sx} ${sy}) translate(${-FOOT_X} ${-FOOT_Y})`}
         strokeLinecap="round" strokeLinejoin="round">
        {/* legs */}
        <path d="M 790 802 L 788 832 L 822 832 M 827 802 L 829 830 L 866 830" stroke={INK} strokeWidth={STROKE} fill="none" />
        {outfit !== 'plain' && <path d={DRAPE_L} fill={cloth} stroke={INK} strokeWidth={STROKE} />}
        {/* thobe */}
        <path d={THOBE} fill="#ffffff" stroke={INK} strokeWidth={STROKE} />
        <path d="M 810 512 L 810 572" stroke={INK} strokeWidth={6} />
        <circle cx={819} cy={524} r={4} fill={INK} /><circle cx={819} cy={546} r={4} fill={INK} />
        {/* arms */}
        <Arm sx={780} sy={530} angle={armL} side={-1} />
        <Arm sx={840} sy={532} angle={-armR} side={1}>
          {holdRemote && (
            <g transform={`translate(${840 + 30} ${532 + 98})`}>
              <rect x={-14} y={-6} width={28} height={58} rx={7} fill="#d9d9d9" stroke={INK} strokeWidth={6} />
              <circle cx={0} cy={8} r={5} fill="#e04040" />
            </g>
          )}
        </Arm>
        {/* face */}
        <path d={FACE} fill={face} stroke={INK} strokeWidth={STROKE} />
        {outfit !== 'plain' && <path d={DRAPE_R} fill={cloth} stroke={INK} strokeWidth={STROKE} />}
        {outfit !== 'plain' && (
          <g>
            <path d={GHUTRA_TOP} fill={cloth} stroke={INK} strokeWidth={STROKE} />
            <path d="M 716 296 C 770 280, 860 278, 912 290" stroke={INK} strokeWidth={STROKE + 2} fill="none" />
            <path d="M 708 312 C 770 300, 860 298, 922 308" stroke={INK} strokeWidth={STROKE + 2} fill="none" />
          </g>
        )}
        {outfit === 'plain' && <path d="M 708 450 C 700 380, 740 330, 810 330 C 880 330, 912 380, 908 450" fill="none" stroke="none" />}
        {/* eyes */}
        {eyes === 'star' ? (
          <g>
            {[ex1, ex2].map((cx) => <path key={cx} d={`M ${cx} ${ey - 17} L ${cx + 5} ${ey - 5} L ${cx + 17} ${ey - 4} L ${cx + 8} ${ey + 4} L ${cx + 11} ${ey + 16} L ${cx} ${ey + 9} L ${cx - 11} ${ey + 16} L ${cx - 8} ${ey + 4} L ${cx - 17} ${ey - 4} L ${cx - 5} ${ey - 5} Z`} fill="#ffc531" stroke={INK} strokeWidth={4} />)}
          </g>
        ) : eyes === 'happy' ? (
          <path d={`M ${ex1 - 12} ${ey + 6} L ${ex1} ${ey - 6} L ${ex1 + 12} ${ey + 6} M ${ex2 - 12} ${ey + 6} L ${ex2} ${ey - 6} L ${ex2 + 12} ${ey + 6}`} stroke={INK} strokeWidth={7} fill="none" />
        ) : eyes === 'closed' ? (
          <path d={`M ${ex1 - 10} ${ey} L ${ex1 + 10} ${ey} M ${ex2 - 10} ${ey} L ${ex2 + 10} ${ey}`} stroke={INK} strokeWidth={7} />
        ) : eyes === 'dizzy' ? (
          <path d={`M ${ex1 - 9} ${ey - 9} L ${ex1 + 9} ${ey + 9} M ${ex1 + 9} ${ey - 9} L ${ex1 - 9} ${ey + 9} M ${ex2 - 9} ${ey - 9} L ${ex2 + 9} ${ey + 9} M ${ex2 + 9} ${ey - 9} L ${ex2 - 9} ${ey + 9}`} stroke={INK} strokeWidth={6} />
        ) : eyes === 'shock' ? (
          <g>
            <circle cx={ex1} cy={ey} r={15} fill="#fff" stroke={INK} strokeWidth={5} /><circle cx={ex1} cy={ey} r={5} fill={INK} />
            <circle cx={ex2} cy={ey} r={15} fill="#fff" stroke={INK} strokeWidth={5} /><circle cx={ex2} cy={ey} r={5} fill={INK} />
          </g>
        ) : (
          <g>
            <circle cx={ex1} cy={ey} r={10} fill={INK} /><circle cx={ex2} cy={ey} r={10} fill={INK} />
            {eyes === 'angry' && <path d={`M ${ex1 - 16} ${ey - 26} L ${ex1 + 12} ${ey - 16} M ${ex2 + 16} ${ey - 26} L ${ex2 - 12} ${ey - 16}`} stroke={INK} strokeWidth={7} />}
            {eyes === 'sly' && <path d={`M ${ex1 - 14} ${ey - 8} L ${ex1 + 14} ${ey - 8} M ${ex2 - 14} ${ey - 8} L ${ex2 + 14} ${ey - 8}`} stroke={INK} strokeWidth={6} />}
          </g>
        )}
        {/* mouth */}
        {mouth === 'sad' ? (
          <path d="M 832 458 Q 853 440 876 458" stroke={INK} strokeWidth={7} fill="none" />
        ) : mouth === 'flat' ? (
          <path d="M 836 452 L 870 452" stroke={INK} strokeWidth={7} />
        ) : mouth === 'open' ? (
          <ellipse cx={853} cy={456} rx={15} ry={19} fill="#3a1414" stroke={INK} strokeWidth={5} />
        ) : mouth === 'grin' ? (
          <path d="M 826 440 Q 853 478 882 442 Z" fill="#3a1414" stroke={INK} strokeWidth={6} />
        ) : talk > 0.05 ? (
          <ellipse cx={853} cy={452} rx={16 + talk * 6} ry={4 + talk * 16} fill="#3a1414" stroke={INK} strokeWidth={5} />
        ) : eyes === 'shock' || eyes === 'dizzy' ? (
          <ellipse cx={853} cy={455} rx={10} ry={12} fill="#3a1414" stroke={INK} strokeWidth={5} />
        ) : eyes === 'angry' || cold > 0.3 ? (
          <path d="M 832 456 L 840 448 L 848 456 L 856 448 L 864 456 L 872 448" stroke={INK} strokeWidth={5} fill="none" />
        ) : (
          <path d="M 830 445 Q 853 465 878 447" stroke={INK} strokeWidth={7} fill="none" />
        )}
        {/* sweat */}
        {sweat > 0.05 && (
          <g opacity={sweat}>
            <path d="M 918 380 C 908 400, 912 414, 922 414 C 932 414, 934 400, 918 380 Z" fill="#7cc6ff" stroke={INK} strokeWidth={4} />
            <path d="M 702 420 C 694 436, 698 448, 706 448 C 714 448, 716 436, 702 420 Z" fill="#7cc6ff" stroke={INK} strokeWidth={4} />
          </g>
        )}
      </g>
    </svg>
  );
};
