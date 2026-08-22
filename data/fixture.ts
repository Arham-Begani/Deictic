import type { AdversarialFixture, LectureFixture, VisualTarget } from "../lib/types";
import { MEASURED_BOXES } from "./measured-boxes";

/**
 * Ground-truth annotation for the seeded mechanics lecture.
 *
 * Every frame carries several plausible targets, not just the correct one, so
 * the resolver has to actually discriminate. `bbox` values were measured from
 * the rendered lecture frames (see `scripts/measure-targets.mjs`) and are
 * re-verified against the live DOM at runtime.
 */
const box = (id: string, fallback: VisualTarget["bbox"]) => MEASURED_BOXES[id] ?? fallback;

const targets: VisualTarget[] = [
  // ---- frame-momentum (15s) : "First, this equation gives us the momentum."
  { id: "target-momentum-equation", type: "equation", label: "p = mv", surfaceText: "p = mv", frameId: "frame-momentum", frameTimeMs: 15000, bbox: box("target-momentum-equation", { x: 31, y: 36, width: 36, height: 17 }) },
  { id: "target-momentum-p", type: "equation_term", label: "p", surfaceText: "p", frameId: "frame-momentum", frameTimeMs: 15000, bbox: box("target-momentum-p", { x: 31, y: 36, width: 7, height: 17 }) },
  { id: "target-momentum-mv", type: "equation_term", label: "mv", surfaceText: "mv", frameId: "frame-momentum", frameTimeMs: 15000, bbox: box("target-momentum-mv", { x: 50, y: 36, width: 17, height: 17 }) },
  { id: "target-momentum-note", type: "region", label: "mass times velocity note", surfaceText: "mass × velocity", frameId: "frame-momentum", frameTimeMs: 15000, bbox: box("target-momentum-note", { x: 13, y: 68, width: 18, height: 5 }) },

  // ---- frame-sign (30s) : "Now this becomes negative."
  { id: "target-sign-equation", type: "equation", label: "v₁ = −v₀", surfaceText: "v₁ = −v₀", frameId: "frame-sign", frameTimeMs: 30000, bbox: box("target-sign-equation", { x: 30, y: 35, width: 42, height: 17 }) },
  { id: "target-sign-v1", type: "equation_term", label: "v₁", surfaceText: "v₁", frameId: "frame-sign", frameTimeMs: 30000, bbox: box("target-sign-v1", { x: 30, y: 35, width: 10, height: 17 }) },
  { id: "target-negative-term", type: "equation_term", label: "−v₀", surfaceText: "−v₀", frameId: "frame-sign", frameTimeMs: 30000, bbox: box("target-negative-term", { x: 53, y: 35, width: 19, height: 17 }) },
  { id: "target-sign-note", type: "region", label: "watch the sign note", surfaceText: "watch the sign", frameId: "frame-sign", frameTimeMs: 30000, bbox: box("target-sign-note", { x: 70, y: 68, width: 18, height: 5 }) },

  // ---- frame-force (45s) : "We can read that line as the force balance."
  { id: "target-force-equation", type: "equation", label: "ΣF = ma", surfaceText: "ΣF = ma", frameId: "frame-force", frameTimeMs: 45000, bbox: box("target-force-equation", { x: 30, y: 36, width: 40, height: 17 }) },
  { id: "target-force-sigma", type: "equation_term", label: "ΣF", surfaceText: "ΣF", frameId: "frame-force", frameTimeMs: 45000, bbox: box("target-force-sigma", { x: 30, y: 36, width: 13, height: 17 }) },
  { id: "target-force-ma", type: "equation_term", label: "ma", surfaceText: "ma", frameId: "frame-force", frameTimeMs: 45000, bbox: box("target-force-ma", { x: 54, y: 36, width: 16, height: 17 }) },
  { id: "target-force-note", type: "region", label: "same reference frame note", surfaceText: "same reference frame", frameId: "frame-force", frameTimeMs: 45000, bbox: box("target-force-note", { x: 13, y: 68, width: 22, height: 5 }) },

  // ---- frame-arrow (60s) : "The arrow here points into the system."
  { id: "target-arrow-axes", type: "region", label: "coordinate axes", surfaceText: "", frameId: "frame-arrow", frameTimeMs: 60000, bbox: box("target-arrow-axes", { x: 19, y: 28, width: 62, height: 58 }) },
  { id: "target-arrow-box", type: "object", label: "system box", surfaceText: "m", frameId: "frame-arrow", frameTimeMs: 60000, bbox: box("target-arrow-box", { x: 55, y: 42, width: 21, height: 28 }) },
  { id: "target-arrow-system", type: "region", label: "force arrow into system", surfaceText: "F →", frameId: "frame-arrow", frameTimeMs: 60000, bbox: box("target-arrow-system", { x: 21, y: 44, width: 28, height: 16 }) },

  // ---- frame-vector (75s) : "This vector is the incoming velocity."
  { id: "target-vector-axes", type: "region", label: "coordinate axes", surfaceText: "", frameId: "frame-vector", frameTimeMs: 75000, bbox: box("target-vector-axes", { x: 19, y: 28, width: 62, height: 58 }) },
  { id: "target-vector-point", type: "object", label: "collision point", surfaceText: "", frameId: "frame-vector", frameTimeMs: 75000, bbox: box("target-vector-point", { x: 58, y: 60, width: 2, height: 3 }) },
  { id: "target-incoming-vector", type: "region", label: "incoming velocity vector", surfaceText: "v incoming", frameId: "frame-vector", frameTimeMs: 75000, bbox: box("target-incoming-vector", { x: 23, y: 34, width: 30, height: 22 }) },

  // ---- frame-delta (90s) : "Notice that term is the final velocity."
  { id: "target-delta-equation", type: "equation", label: "Δv = v₂ − v₁", surfaceText: "Δv = v₂ − v₁", frameId: "frame-delta", frameTimeMs: 90000, bbox: box("target-delta-equation", { x: 26, y: 35, width: 50, height: 17 }) },
  { id: "target-delta-dv", type: "equation_term", label: "Δv", surfaceText: "Δv", frameId: "frame-delta", frameTimeMs: 90000, bbox: box("target-delta-dv", { x: 26, y: 35, width: 12, height: 17 }) },
  { id: "target-v2-term", type: "equation_term", label: "v₂ (final velocity)", surfaceText: "v₂ final", frameId: "frame-delta", frameTimeMs: 90000, bbox: box("target-v2-term", { x: 46, y: 35, width: 10, height: 17 }) },
  { id: "target-v1-term", type: "equation_term", label: "v₁ (initial velocity)", surfaceText: "v₁ initial", frameId: "frame-delta", frameTimeMs: 90000, bbox: box("target-v1-term", { x: 64, y: 35, width: 10, height: 17 }) },

  // ---- frame-acceleration (105s) : "Now divide by this value below the line."
  { id: "target-accel-equation", type: "equation", label: "a = Δv / Δt", surfaceText: "a = Δv / Δt", frameId: "frame-acceleration", frameTimeMs: 105000, bbox: box("target-accel-equation", { x: 30, y: 30, width: 34, height: 26 }) },
  { id: "target-accel-a", type: "equation_term", label: "a", surfaceText: "a", frameId: "frame-acceleration", frameTimeMs: 105000, bbox: box("target-accel-a", { x: 30, y: 38, width: 6, height: 12 }) },
  { id: "target-accel-dv", type: "equation_term", label: "Δv", surfaceText: "Δv", frameId: "frame-acceleration", frameTimeMs: 105000, bbox: box("target-accel-dv", { x: 47, y: 30, width: 14, height: 12 }) },
  { id: "target-delta-t-term", type: "equation_term", label: "Δt", surfaceText: "Δt", frameId: "frame-acceleration", frameTimeMs: 105000, bbox: box("target-delta-t-term", { x: 47, y: 45, width: 13, height: 12 }) },

  // ---- frame-net (120s) : "This diagram shows the whole system."
  { id: "target-net-direction-diagram", type: "diagram", label: "net direction diagram", surfaceText: "", frameId: "frame-net", frameTimeMs: 120000, bbox: box("target-net-direction-diagram", { x: 17, y: 27, width: 66, height: 60 }) },
  { id: "target-net-box", type: "object", label: "system box", surfaceText: "m", frameId: "frame-net", frameTimeMs: 120000, bbox: box("target-net-box", { x: 22, y: 51, width: 14, height: 20 }) },
  { id: "target-net-arrow", type: "region", label: "net direction arrow", surfaceText: "net", frameId: "frame-net", frameTimeMs: 120000, bbox: box("target-net-arrow", { x: 43, y: 36, width: 30, height: 24 }) },

  // ---- frame-summary (135s) : "That result is our final velocity."
  { id: "target-summary-equation", type: "equation", label: "v_final = −v₀", surfaceText: "v_final = −v₀", frameId: "frame-summary", frameTimeMs: 135000, bbox: box("target-summary-equation", { x: 23, y: 35, width: 54, height: 17 }) },
  { id: "target-final-velocity", type: "equation_term", label: "v_final", surfaceText: "v_final", frameId: "frame-summary", frameTimeMs: 135000, bbox: box("target-final-velocity", { x: 23, y: 35, width: 26, height: 17 }) },
  { id: "target-summary-neg", type: "equation_term", label: "−v₀", surfaceText: "−v₀", frameId: "frame-summary", frameTimeMs: 135000, bbox: box("target-summary-neg", { x: 58, y: 35, width: 19, height: 17 }) },

  // ---- frame-signoff (150s) : "And here the sign tells us the motion reverses."
  { id: "target-signoff-equation", type: "equation", label: "v₁ = − v₀", surfaceText: "v₁ = − v₀", frameId: "frame-signoff", frameTimeMs: 150000, bbox: box("target-signoff-equation", { x: 30, y: 35, width: 44, height: 17 }) },
  { id: "target-signoff-v1", type: "equation_term", label: "v₁", surfaceText: "v₁", frameId: "frame-signoff", frameTimeMs: 150000, bbox: box("target-signoff-v1", { x: 30, y: 35, width: 10, height: 17 }) },
  { id: "target-final-sign", type: "equation_term", label: "negative sign", surfaceText: "−", frameId: "frame-signoff", frameTimeMs: 150000, bbox: box("target-final-sign", { x: 53, y: 35, width: 7, height: 17 }) },
  { id: "target-signoff-v0", type: "equation_term", label: "v₀", surfaceText: "v₀", frameId: "frame-signoff", frameTimeMs: 150000, bbox: box("target-signoff-v0", { x: 62, y: 35, width: 12, height: 17 }) },
];

const targetIdsFor = (frameId: string) => targets.filter((target) => target.frameId === frameId).map((target) => target.id);

export const lectureFixture: LectureFixture = {
  id: "momentum-signs-01",
  title: "Momentum, signs, and reference frames",
  subtitle: "A seeded mechanics lecture with ten deliberate visual references and competing targets in every frame",
  durationMs: 162000,
  frames: [
    { id: "frame-title", timeMs: 0, title: "Momentum, signs, and reference frames", eyebrow: "MECHANICS / 01", kind: "momentum", targetIds: [] },
    { id: "frame-momentum", timeMs: 15000, title: "Momentum", eyebrow: "CONSERVATION", kind: "momentum", targetIds: targetIdsFor("frame-momentum") },
    { id: "frame-sign", timeMs: 30000, title: "A sign change", eyebrow: "REFERENCE FRAME", kind: "sign", targetIds: targetIdsFor("frame-sign") },
    { id: "frame-force", timeMs: 45000, title: "Force balance", eyebrow: "NEWTON'S SECOND LAW", kind: "force", targetIds: targetIdsFor("frame-force") },
    { id: "frame-arrow", timeMs: 60000, title: "Reading the diagram", eyebrow: "FREE-BODY DIAGRAM", kind: "arrow", targetIds: targetIdsFor("frame-arrow") },
    { id: "frame-vector", timeMs: 75000, title: "Velocity vectors", eyebrow: "DIRECTION", kind: "vector", targetIds: targetIdsFor("frame-vector") },
    { id: "frame-delta", timeMs: 90000, title: "Change in velocity", eyebrow: "DELTA NOTATION", kind: "delta", targetIds: targetIdsFor("frame-delta") },
    { id: "frame-acceleration", timeMs: 105000, title: "Acceleration", eyebrow: "RATE OF CHANGE", kind: "acceleration", targetIds: targetIdsFor("frame-acceleration") },
    { id: "frame-net", timeMs: 120000, title: "Net direction", eyebrow: "SYNTHESIS", kind: "net", targetIds: targetIdsFor("frame-net") },
    { id: "frame-summary", timeMs: 135000, title: "The result", eyebrow: "CHECK YOUR SIGN", kind: "summary", targetIds: targetIdsFor("frame-summary") },
    { id: "frame-signoff", timeMs: 150000, title: "Read the sign", eyebrow: "TAKEAWAY", kind: "signoff", targetIds: targetIdsFor("frame-signoff") },
  ],
  captions: [
    { id: "caption-01", startMs: 11000, endMs: 19000, text: "First, this equation gives us the momentum.", references: ["reference-01"] },
    { id: "caption-02", startMs: 26000, endMs: 34000, text: "Now this becomes negative.", references: ["reference-02"] },
    { id: "caption-03", startMs: 41000, endMs: 49000, text: "We can read that line as the force balance.", references: ["reference-03"] },
    { id: "caption-04", startMs: 56000, endMs: 64000, text: "The arrow here points into the system.", references: ["reference-04"] },
    { id: "caption-05", startMs: 71000, endMs: 79000, text: "This vector is the incoming velocity.", references: ["reference-05"] },
    { id: "caption-06", startMs: 86000, endMs: 94000, text: "Notice that term is the final velocity.", references: ["reference-06"] },
    { id: "caption-07", startMs: 101000, endMs: 109000, text: "Now divide by this value below the line.", references: ["reference-07"] },
    { id: "caption-08", startMs: 116000, endMs: 124000, text: "This diagram shows the whole system.", references: ["reference-08"] },
    { id: "caption-09", startMs: 131000, endMs: 139000, text: "That result is our final velocity.", references: ["reference-09"] },
    { id: "caption-10", startMs: 146000, endMs: 154000, text: "And here the sign tells us the motion reverses.", references: ["reference-10"] },
  ],
  references: [],
  targets,
};

const targetById = new Map(targets.map((target) => [target.id, target]));

const reference = (
  id: string,
  phrase: string,
  startMs: number,
  endMs: number,
  targetId: string,
) => {
  const target = targetById.get(targetId);
  if (!target) throw new Error(`Fixture reference ${id} points at unknown target ${targetId}.`);
  return {
    id,
    phrase,
    startMs,
    endMs,
    targetId,
    targetType: target.type,
    targetLabel: target.label,
    frameTimeMs: target.frameTimeMs,
    groundTruthBBox: target.bbox,
  };
};

lectureFixture.references = [
  reference("reference-01", "this equation", 11000, 19000, "target-momentum-equation"),
  reference("reference-02", "this", 26000, 34000, "target-negative-term"),
  reference("reference-03", "that line", 41000, 49000, "target-force-equation"),
  reference("reference-04", "here", 56000, 64000, "target-arrow-system"),
  reference("reference-05", "this vector", 71000, 79000, "target-incoming-vector"),
  reference("reference-06", "that term", 86000, 94000, "target-v2-term"),
  reference("reference-07", "this value", 101000, 109000, "target-delta-t-term"),
  reference("reference-08", "this diagram", 116000, 124000, "target-net-direction-diagram"),
  reference("reference-09", "that result", 131000, 139000, "target-final-velocity"),
  reference("reference-10", "here", 146000, 154000, "target-final-sign"),
];

const signTarget = targetById.get("target-negative-term")!;

/**
 * The anti-hardcode case. The −v₀ term is replaced by a plain v₀ that sits
 * somewhere else on the board. A system that cached the previous answer would
 * still report the old box; a system that re-resolves cannot.
 */
export const adversarialFixture: AdversarialFixture = {
  id: "adversarial-sign-target-moved",
  label: "Target moved and relabelled",
  description: "The −v₀ term is replaced by a v₀ term in a different board position. The previous box must not survive.",
  referenceId: "reference-02",
  originalFrame: lectureFixture.frames.find((frame) => frame.id === "frame-sign")!,
  changedFrame: {
    id: "frame-sign-changed",
    timeMs: 30000,
    title: "A changed sign",
    eyebrow: "ADVERSARIAL FRAME",
    kind: "sign",
    targetIds: ["target-negative-term", "target-sign-v1"],
  },
  originalTarget: signTarget,
  changedTargets: [
    { ...signTarget, frameId: "frame-sign-changed", label: "v₀", surfaceText: "v₀", bbox: { x: 25, y: 59, width: 17, height: 16 } },
    { ...targetById.get("target-sign-v1")!, frameId: "frame-sign-changed" },
  ],
};

export { targetById };
