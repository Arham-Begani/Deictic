import { calculateProofMetrics } from "../../lib/deictic";
import { lectureFixture } from "../../data/fixture";
import { energyFixture } from "../../data/energy-fixture";
import { beatDuration } from "./shots";

/**
 * The video's numbers come from the same resolver the app runs. If the fixture
 * changes, the video changes with it — nothing here is transcribed by hand.
 */
export const METRICS = calculateProofMetrics(lectureFixture);
export const ENERGY_METRICS = calculateProofMetrics(energyFixture);

export type Caption = {
  /** Frames from the start of the beat. */
  from: number;
  durationInFrames: number;
  text: string;
  /** Rendered as a monospace reference chip rather than prose. */
  chip?: boolean;
};

export type Beat = {
  /** Matches a beat id in the capture manifest. */
  id: string;
  index: string;
  label: string;
  captions: Caption[];
};

const line = (from: number, durationInFrames: number, text: string, chip = false): Caption => ({
  from,
  durationInFrames,
  text,
  chip,
});

/**
 * Caption timings are aligned to the shot boundaries recorded by the capture
 * step, so a line lands while the camera is looking at the thing it describes.
 */
export const BEATS: Beat[] = [
  {
    id: "01-problem",
    index: "01",
    label: "The barrier",
    captions: [
      line(4, 132, "A lecturer says: “Now this becomes negative.”"),
      line(144, 76, "A hearing learner sees what the lecturer points at."),
      line(224, 74, "A caption-only learner receives only the word."),
    ],
  },
  {
    id: "02-resolve",
    index: "02",
    label: "Resolution",
    captions: [
      line(4, 102, "Deictic rewrites the caption with the actual referent."),
      line(112, 104, "THIS → −v₀", true),
      line(222, 136, "Click it, and the exact term lights up on the board."),
    ],
  },
  {
    id: "03-inspect",
    index: "03",
    label: "The reasoning",
    captions: [
      line(4, 142, "It had four candidates to choose between."),
      line(152, 106, "The equation, both of its terms, and a chalk note."),
      line(264, 124, "Only −v₀ carries the sign the caption said out loud."),
    ],
  },
  {
    id: "04-second-example",
    index: "04",
    label: "A different cue",
    captions: [
      line(4, 122, "“Now divide by this value below the line.”"),
      line(132, 126, "“Below the line” is a spatial constraint, not decoration."),
      line(264, 134, "It resolves to Δt — the denominator, not the numerator."),
    ],
  },
  {
    id: "05-proof",
    index: "05",
    label: "The proof",
    captions: [
      line(4, 112, "Every number is recalculated from the fixture, live."),
      line(122, 146, `Plain captions leave ${METRICS.baselineUnresolved} unresolved. Deictic leaves ${METRICS.deicticUnresolved}.`),
    ],
  },
  {
    id: "06-adversarial",
    index: "06",
    label: "Anti-hardcode check",
    captions: [
      line(4, 122, "Now move the referenced term and re-run."),
      line(132, 146, "A cached answer would survive this. Re-resolving cannot."),
    ],
  },
  {
    id: "07-lab",
    index: "07",
    label: "Second domain",
    captions: [
      line(4, 122, "Same resolver, a different subject."),
      line(132, 136, `Energy transfer: ${ENERGY_METRICS.candidatesConsidered} candidates, ${ENERGY_METRICS.correctlyResolved}/${ENERGY_METRICS.totalDeicticReferences} resolved.`),
    ],
  },
];

export const INTRO_FRAMES = 180;
export const OUTRO_FRAMES = 220;
export const TRANSITION_FRAMES = 14;

export const beatFrames = (item: Beat) => beatDuration(item.id);

export const TOTAL_FRAMES =
  INTRO_FRAMES +
  OUTRO_FRAMES +
  BEATS.reduce((sum, item) => sum + beatFrames(item), 0) -
  TRANSITION_FRAMES * (BEATS.length + 1);
