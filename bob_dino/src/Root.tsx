import React from 'react';
import {Composition} from 'remotion';
import {CharTest} from './CharTest';
import {Mukayyif, FPS, DURATION_S} from './episodes/Mukayyif';
import {MukayyifSilent, FPS_S, DURATION_SILENT_S} from './episodes/MukayyifSilent';
import {Ghanima, G_FPS, G_DURATION_S} from './episodes/Ghanima';
import {FinjanEpisode, FJ_FPS, FJ_DURATION_S} from './episodes/Finjan';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Mukayyif" component={Mukayyif} durationInFrames={Math.round(DURATION_S * FPS)} fps={FPS} width={1080} height={1920} />
      <Composition id="MukayyifSilent" component={MukayyifSilent} durationInFrames={Math.round(DURATION_SILENT_S * FPS_S)} fps={FPS_S} width={1080} height={1920} />
      <Composition id="Ghanima" component={Ghanima} durationInFrames={Math.round(G_DURATION_S * G_FPS)} fps={G_FPS} width={1080} height={1920} />
      <Composition id="Finjan" component={FinjanEpisode} durationInFrames={Math.round(FJ_DURATION_S * FJ_FPS)} fps={FJ_FPS} width={1080} height={1920} />
      <Composition id="CharTest" component={CharTest} durationInFrames={1} fps={30} width={1080} height={1920} />
    </>
  );
};
