import React from "react";
import { Composition } from "remotion";
import "./index.css";
import { DeicticDemo } from "./DeicticDemo";
import { TOTAL_FRAMES } from "./script";
import { FPS, HEIGHT, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="DeicticDemo"
      component={DeicticDemo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
