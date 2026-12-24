// Remotion 入口：mv 带音乐（先用 tools/render.mjs render 裁好 public/music.wav），mv-silent 无声（检查用），mv-cover 封面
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

registerRoot(() => (
  <>
    <Composition id="mv" component={WithMusic} width={MV.W} height={MV.H} fps={MV.FPS} durationInFrames={frames} />
    <Composition id="mv-silent" component={Silent} width={MV.W} height={MV.H} fps={MV.FPS} durationInFrames={frames} />
    <Composition id="mv-cover" component={Cover} width={MV.W} height={MV.H} fps={MV.FPS} durationInFrames={1} />
  </>
));
