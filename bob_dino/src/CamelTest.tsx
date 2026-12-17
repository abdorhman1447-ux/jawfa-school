import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Camel} from './characters/Camel';
export const CamelTest: React.FC = () => (
  <AbsoluteFill style={{background: '#f3dcb0'}}>
    <svg width={1080} height={1920}>
      <Camel x={560} y={700} s={0.9} saddle uid="a" />
      <Camel x={560} y={1250} s={0.9} kneel={0.5} neck={-30} lips={1} uid="b" />
      <Camel x={300} y={1800} s={0.9} kneel={1} chew={1} eyes="happy" uid="c" />
      <Camel x={850} y={1800} s={0.42} head={1.6} body="#f0d6a6" shade="#d2ad74" uid="d" />
    </svg>
  </AbsoluteFill>
);
