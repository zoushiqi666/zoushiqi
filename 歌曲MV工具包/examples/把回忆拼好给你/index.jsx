// Remotion 入口：huiyi 带原曲（需要先用 tools/render.mjs 把原曲裁到 public/music.wav），huiyi-silent 无声，huiyi-cover 封面
import React from 'react';
import { AbsoluteFill, Composition, Html5Audio, registerRoot, staticFile } from 'remotion';
import { CanvasLayer } from '../../lib/core/CanvasLayer.jsx';
import * as MV from './mv.js';

const frames = Math.round(MV.DURATION * MV.FPS);
const Silent = () => <AbsoluteFill><CanvasLayer draw={MV.drawMV} /></AbsoluteFill>;
const WithMusic = () => (
  <AbsoluteFill>
    <CanvasLayer draw={MV.drawMV} />
    <Html5Audio src={staticFile('music.wav')} volume={MV.MUSIC_VOL} />
  </AbsoluteFill>
);
const Cover = () => <AbsoluteFill><CanvasLayer draw={MV.drawCover} /></AbsoluteFill>;

const Root = () => (
  <>
    <Composition id="huiyi" component={WithMusic} width={MV.W} height={MV.H} fps={MV.FPS} durationInFrames={frames} />
    <Composition id="huiyi-silent" component={Silent} width={MV.W} height={MV.H} fps={MV.FPS} durationInFrames={frames} />
    <Composition id="huiyi-cover" component={Cover} width={MV.W} height={MV.H} fps={MV.FPS} durationInFrames={1} />
  </>
);
registerRoot(Root);
