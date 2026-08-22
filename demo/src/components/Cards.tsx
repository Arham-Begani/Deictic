import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COLOR, grotesk, mono, sans } from "../theme";
import { ENERGY_METRICS, METRICS } from "../script";

const EASE = Easing.bezier(0.16, 1, 0.3, 1);

const useReveal = (start: number, distance = 26) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [start, start + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const lift = interpolate(frame, [start, start + 22], [distance, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return { opacity, transform: `translateY(${lift}px)` };
};

/** A number that counts up, so the proof reads as something being computed. */
const CountUp: React.FC<{ value: number; start: number; color: string }> = ({ value, start, color }) => {
  const frame = useCurrentFrame();
  const shown = Math.round(
    interpolate(frame, [start, start + 26], [0, value], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    }),
  );
  return <span style={{ color }}>{shown}</span>;
};

export const IntroCard: React.FC = () => {
  const frame = useCurrentFrame();
  const brand = useReveal(4);
  const line1 = useReveal(16);
  const line2 = useReveal(30);
  const rule = interpolate(frame, [36, 62], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const sub = useReveal(62);

  return (
    <AbsoluteFill style={{ background: COLOR.paper }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1200px 700px at 82% -6%, ${COLOR.tealSoft} 0%, rgba(223,244,237,0) 60%), radial-gradient(820px 560px at 2% 110%, ${COLOR.orangeSoft} 0%, rgba(255,240,229,0) 58%)`,
        }}
      />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 210, paddingRight: 210 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 15, marginBottom: 40, ...brand }}>
          <span
            style={{
              display: "grid",
              placeItems: "center",
              width: 52,
              height: 52,
              background: COLOR.teal,
              borderRadius: 13,
              color: COLOR.white,
              fontFamily: grotesk,
              fontSize: 29,
              fontWeight: 700,
            }}
          >
            D
          </span>
          <span style={{ color: COLOR.ink, fontFamily: grotesk, fontSize: 36, fontWeight: 700, letterSpacing: "-0.04em" }}>
            Deictic
          </span>
        </div>

        <h1
          style={{
            margin: 0,
            color: COLOR.ink,
            fontFamily: grotesk,
            fontSize: 88,
            fontWeight: 700,
            letterSpacing: "-0.055em",
            lineHeight: 1.03,
          }}
        >
          <span style={{ display: "block", ...line1 }}>Captions tell you what was said.</span>
          <span style={{ display: "block", marginTop: 8, color: COLOR.inkSoft, ...line2 }}>
            They don’t tell you what <em style={{ color: COLOR.orange, fontStyle: "italic" }}>this</em> means.
          </span>
        </h1>

        <div
          style={{
            width: 1500 * rule,
            height: 2,
            margin: "48px 0 34px",
            background: COLOR.line,
          }}
        />

        <p
          style={{
            margin: 0,
            maxWidth: 1120,
            color: COLOR.inkSoft,
            fontFamily: sans,
            fontSize: 30,
            lineHeight: 1.55,
            ...sub,
          }}
        >
          A visual reference layer for deaf STEM learners — resolving “this”, “that”, and “here” to the exact
          equation, term, or region on the board.
        </p>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const OutroCard: React.FC = () => {
  const frame = useCurrentFrame();
  const heading = useReveal(4);
  const stats = useReveal(22);
  const refusal = useReveal(74);
  const link = useReveal(96);

  const rows = [
    // Light, not COLOR.ink: this card sits on a dark ground.
    { label: "Candidate targets weighed", value: METRICS.candidatesConsidered, color: COLOR.paper, start: 30 },
    { label: "Unresolved — plain captions", value: METRICS.baselineUnresolved, color: COLOR.red, start: 38 },
    { label: "Wrong — naive heuristic", value: METRICS.naiveUnresolved, color: COLOR.orange, start: 46 },
    { label: "Unresolved — Deictic", value: METRICS.deicticUnresolved, color: COLOR.green, start: 54 },
  ];

  const barWidth = interpolate(frame, [30, 58], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ background: COLOR.boardDeep }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1100px 660px at 84% 0%, rgba(12,136,123,0.28) 0%, rgba(15,28,31,0) 62%), radial-gradient(760px 520px at 6% 104%, rgba(239,138,85,0.2) 0%, rgba(15,28,31,0) 58%)`,
        }}
      />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 210, paddingRight: 210 }}>
        <h2
          style={{
            margin: "0 0 44px",
            color: COLOR.paper,
            fontFamily: grotesk,
            fontSize: 64,
            fontWeight: 700,
            letterSpacing: "-0.05em",
            lineHeight: 1.06,
            ...heading,
          }}
        >
          Deictic reconstructs the visual context<br />ordinary STEM captions leave implicit.
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 15, maxWidth: 1180, ...stats }}>
          {rows.map((row) => (
            <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <span
                style={{
                  flex: 1,
                  color: "#9db6b1",
                  fontFamily: sans,
                  fontSize: 27,
                }}
              >
                {row.label}
              </span>
              <span
                style={{
                  width: 240 * barWidth,
                  height: 3,
                  background: row.color,
                  borderRadius: 2,
                  opacity: 0.5,
                }}
              />
              <span
                style={{
                  minWidth: 84,
                  fontFamily: grotesk,
                  fontSize: 48,
                  fontWeight: 700,
                  letterSpacing: "-0.04em",
                  textAlign: "right",
                }}
              >
                <CountUp value={row.value} start={row.start} color={row.color} />
              </span>
            </div>
          ))}
        </div>

        <p
          style={{
            margin: "46px 0 0",
            maxWidth: 1180,
            color: "#7f9a95",
            fontFamily: sans,
            fontSize: 25,
            lineHeight: 1.55,
            ...refusal,
          }}
        >
          Verified on two seeded STEM domains ({METRICS.totalDeicticReferences} and{" "}
          {ENERGY_METRICS.totalDeicticReferences} references). Deictic does not replace an interpreter, and does not
          claim to solve every accessibility problem in STEM education.
        </p>

        <div style={{ marginTop: 34, ...link }}>
          <span
            style={{
              padding: "13px 26px",
              background: COLOR.teal,
              borderRadius: 11,
              color: COLOR.white,
              fontFamily: mono,
              fontSize: 28,
            }}
          >
            deictic.vercel.app
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
