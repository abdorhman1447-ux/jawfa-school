import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Bob} from './characters/Bob';
import {Dino} from './characters/Dino';
import {PAPER} from './characters/common';

export const CharTest: React.FC = () => (
  <AbsoluteFill style={{background: PAPER}}>
    <Bob x={170} y={700} />
    <Bob x={470} y={700} eyes="happy" talk={0.8} armR={60} holdRemote sweat={1} />
    <Bob x={800} y={700} eyes="shock" cold={1} outfit="ghutra" />
    <Dino x={300} y={1500} />
    <Dino x={780} y={1500} talk={1} eyes="angry" holdRemote cap="redyellow" />
  </AbsoluteFill>
);
