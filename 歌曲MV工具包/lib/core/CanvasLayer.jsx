// Remotion 组件：每一帧调用 draw(ctx, 秒) 在画布上画一遍
// 以后做歌曲动画时，镜头就是一个个 <CanvasLayer draw={...} />
import React, { useLayoutEffect, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export const CanvasLayer = ({ draw }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const ctx = ref.current.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    draw(ctx, frame / fps);
  }, [frame, fps, width, height, draw]);
  return <canvas ref={ref} width={width} height={height} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />;
};
