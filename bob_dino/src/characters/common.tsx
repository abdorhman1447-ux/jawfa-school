import React from 'react';

export const INK = '#1a1a1a';
export const PAPER = '#faf9f5';
export const STROKE = 9;

/** Smooth closed/open path through points (Catmull-Rom -> cubic Bezier), for a hand-drawn look. */
export const smoothPath = (pts: number[][], closed = true, tension = 0.5): string => {
  const n = pts.length;
  const get = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension * 2;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension * 2;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension * 2;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension * 2;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0]} ${p2[1]}`;
  }
  return closed ? d + ' Z' : d;
};

/** Red diamond shemagh pattern. */
export const ShemaghPattern: React.FC<{id: string}> = ({id}) => (
  <pattern id={id} width={34} height={34} patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
    <rect width={34} height={34} fill="#ffffff" />
    <rect x={10} y={10} width={13} height={13} fill="#e04040" transform="rotate(45 16.5 16.5)" />
  </pattern>
);

export type Eyes = 'normal' | 'happy' | 'shock' | 'angry' | 'dizzy' | 'closed' | 'sly' | 'star';

export type CharState = {
  x: number; // feet centre, in scene px
  y: number; // floor line
  scale?: number;
  rot?: number; // degrees, around feet
  squash?: number; // 1 = none; >1 squashed (wider, shorter)
  flip?: boolean; // face the other way
  talk?: number; // 0..1 mouth openness
  eyes?: Eyes;
  shiver?: number; // px
  opacity?: number;
};
