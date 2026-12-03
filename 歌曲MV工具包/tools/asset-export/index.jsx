// 图片素材导出用的 Remotion 入口：每个素材一个单帧合成（背景透明）
import React from 'react';
import { AbsoluteFill, Composition, registerRoot } from 'remotion';
import { CanvasLayer } from '../../lib/core/CanvasLayer.jsx';
import { ASSETS } from './list.js';

const Still = ({ i }) => <AbsoluteFill><CanvasLayer draw={ASSETS[i][4]} /></AbsoluteFill>;
const Root = () => (
  <>
    {ASSETS.map(([id, , w, h], i) => (
      <Composition key={id} id={id} component={Still} defaultProps={{ i }} width={w} height={h} fps={1} durationInFrames={1} />
    ))}
  </>
);
registerRoot(Root);
