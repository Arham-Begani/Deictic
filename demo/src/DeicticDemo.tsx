import React from "react";
import { AbsoluteFill } from "remotion";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Beat } from "./components/Beat";
import { IntroCard, OutroCard } from "./components/Cards";
import { BEATS, beatFrames, INTRO_FRAMES, OUTRO_FRAMES, TRANSITION_FRAMES } from "./script";
import { COLOR } from "./theme";

/**
 * The 90-second walkthrough. Each beat is real footage of the running app,
 * with captions, section markers, and a slow push-in layered on top.
 */
export const DeicticDemo: React.FC = () => {
  const totalBeatFrames = BEATS.reduce((sum, item) => sum + beatFrames(item), 0);
  let elapsed = 0;

  return (
    <AbsoluteFill style={{ background: COLOR.paper }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={INTRO_FRAMES}>
          <IntroCard />
        </TransitionSeries.Sequence>

        {BEATS.flatMap((item) => {
          const from = elapsed / totalBeatFrames;
          elapsed += beatFrames(item);
          const to = elapsed / totalBeatFrames;

          return [
            <TransitionSeries.Transition
              key={`${item.id}-transition`}
              presentation={fade()}
              timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
            />,
            <TransitionSeries.Sequence key={item.id} durationInFrames={beatFrames(item)}>
              <Beat beat={item} progressFrom={from} progressTo={to} />
            </TransitionSeries.Sequence>,
          ];
        })}

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />
        <TransitionSeries.Sequence durationInFrames={OUTRO_FRAMES}>
          <OutroCard />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
