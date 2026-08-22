import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame } from "remotion";
import { COLOR, grotesk, mono } from "../theme";
import type { Caption } from "../script";

const EASE = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * One caption line. Words rise into place in sequence, which keeps the eye
 * moving without the text ever being unreadable mid-animation.
 */
const CaptionLine: React.FC<{ caption: Caption; durationInFrames: number }> = ({
  caption,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const words = caption.text.split(" ");

  const exit = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  if (caption.chip) {
    const pop = interpolate(frame, [0, 14], [0.86, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    const fade = interpolate(frame, [0, 10], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 18,
          padding: "16px 34px",
          background: COLOR.orange,
          borderRadius: 14,
          color: COLOR.board,
          fontFamily: mono,
          fontSize: 44,
          letterSpacing: "0.01em",
          opacity: fade * exit,
          transform: `scale(${pop})`,
        }}
      >
        {caption.text}
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0 15px",
        opacity: exit,
      }}
    >
      {words.map((word, index) => {
        const start = index * 1.6;
        const opacity = interpolate(frame, [start, start + 9], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const lift = interpolate(frame, [start, start + 13], [16, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        return (
          <span
            key={`${word}-${index}`}
            style={{
              display: "inline-block",
              color: COLOR.ink,
              fontFamily: grotesk,
              fontSize: 41,
              fontWeight: 500,
              letterSpacing: "-0.025em",
              lineHeight: 1.18,
              opacity,
              transform: `translateY(${lift}px)`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export const Captions: React.FC<{ captions: Caption[] }> = ({ captions }) => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 34 }}>
    <div style={{ position: "relative", width: 1560, height: 118 }}>
      {captions.map((caption) => (
        <Sequence
          key={`${caption.from}-${caption.text}`}
          from={caption.from}
          durationInFrames={caption.durationInFrames}
        >
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
            <CaptionLine caption={caption} durationInFrames={caption.durationInFrames} />
          </AbsoluteFill>
        </Sequence>
      ))}
    </div>
  </AbsoluteFill>
);
