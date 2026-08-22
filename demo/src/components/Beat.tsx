import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COLOR, grotesk, mono, STAGE } from "../theme";
import { Captions } from "./Captions";
import { Camera, cropFor, lerpCrop, type Crop } from "./Camera";
import { capturedBeat } from "../shots";
import type { Beat as BeatData } from "../script";

const EASE = Easing.bezier(0.16, 1, 0.3, 1);
/** How long the camera takes to travel to a new target. */
const MOVE_FRAMES = 26;
/** How long a state change cross-fades. */
const FADE_FRAMES = 12;
const STAGE_ASPECT = STAGE.width / STAGE.height;

/** Section marker: which step of the walkthrough this is. */
const SectionChip: React.FC<{ index: string; label: string }> = ({ index, label }) => {
  const frame = useCurrentFrame();
  const slide = interpolate(frame, [0, 18], [-22, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const opacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 24,
        left: STAGE.x,
        display: "flex",
        alignItems: "center",
        gap: 13,
        opacity,
        transform: `translateX(${slide}px)`,
      }}
    >
      <span
        style={{
          padding: "4px 10px",
          background: COLOR.ink,
          borderRadius: 7,
          color: COLOR.paper,
          fontFamily: mono,
          fontSize: 18,
        }}
      >
        {index}
      </span>
      <span
        style={{
          color: COLOR.ink,
          fontFamily: grotesk,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: "-0.03em",
        }}
      >
        {label}
      </span>
    </div>
  );
};

const Progress: React.FC<{ value: number }> = ({ value }) => (
  <div style={{ position: "absolute", right: 0, bottom: 0, left: 0, height: 5, background: COLOR.line }}>
    <div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: "100%", background: COLOR.teal }} />
  </div>
);

export const Beat: React.FC<{ beat: BeatData; progressFrom: number; progressTo: number }> = ({
  beat,
  progressFrom,
  progressTo,
}) => {
  const frame = useCurrentFrame();
  const captured = capturedBeat(beat.id);
  const page = captured.pageSize;
  const stage = { width: STAGE.width, height: STAGE.height };

  const crops: Crop[] = captured.shots.map((shot) => cropFor(shot.rect, page, STAGE_ASPECT, { margin: 1.08 }));

  // Locate the current shot and how far into it we are.
  let index = 0;
  let elapsed = 0;
  for (let i = 0; i < captured.shots.length; i += 1) {
    const length = captured.shots[i].durationInFrames;
    if (frame < elapsed + length || i === captured.shots.length - 1) {
      index = i;
      break;
    }
    elapsed += length;
  }
  const local = frame - elapsed;
  const shot = captured.shots[index];
  const previous = index > 0 ? captured.shots[index - 1] : null;

  // Ease the camera from the previous target, then drift gently inward so a
  // still frame never feels frozen.
  const travel = index === 0 ? 1 : interpolate(local, [0, MOVE_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const arrived = lerpCrop(index === 0 ? crops[0] : crops[index - 1], crops[index], travel);
  const drift = interpolate(local, [0, shot.durationInFrames], [1.035, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const crop: Crop = {
    x: arrived.x + (arrived.width * (drift - 1)) / -2,
    y: arrived.y + ((arrived.width / STAGE_ASPECT) * (drift - 1)) / -2,
    width: arrived.width * drift,
  };

  const changedState = previous !== null && previous.image !== shot.image;
  const fade = changedState
    ? interpolate(local, [0, FADE_FRAMES], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE,
      })
    : 1;

  const entry = interpolate(frame, [0, 16], [0.986, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const total = captured.shots.reduce((sum, item) => sum + item.durationInFrames, 0);
  const progress = interpolate(frame, [0, total], [progressFrom, progressTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: COLOR.paper }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1100px 620px at 78% -8%, ${COLOR.tealSoft} 0%, rgba(223,244,237,0) 62%), radial-gradient(760px 520px at 4% 108%, ${COLOR.orangeSoft} 0%, rgba(255,240,229,0) 60%)`,
        }}
      />

      <SectionChip index={beat.index} label={beat.label} />

      <div
        style={{
          position: "absolute",
          top: STAGE.y,
          left: STAGE.x,
          width: STAGE.width,
          height: STAGE.height,
          borderRadius: 16,
          overflow: "hidden",
          border: `1px solid ${COLOR.line}`,
          boxShadow: "0 30px 70px rgba(24,52,48,0.16)",
          background: COLOR.white,
          transform: `scale(${entry})`,
        }}
      >
        {/* During a state change the previous image stays underneath so the
            cross-fade never reveals the empty stage. */}
        {changedState && fade < 1 ? (
          <Camera image={previous.image} page={page} crop={crop} stage={stage} />
        ) : null}
        <Camera image={shot.image} page={page} crop={crop} stage={stage} opacity={fade} />
      </div>

      <Captions captions={beat.captions} />
      <Progress value={progress} />
    </AbsoluteFill>
  );
};
