export type TargetType =
  | "equation"
  | "equation_term"
  | "diagram"
  | "region"
  | "object";

export type VisualKind =
  | "momentum"
  | "sign"
  | "force"
  | "arrow"
  | "vector"
  | "delta"
  | "acceleration"
  | "net"
  | "summary"
  | "signoff"
  | "circuit"
  | "voltage"
  | "current"
  | "power"
  | "transfer"
  | "load";

export type BBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type VisualTarget = {
  id: string;
  type: TargetType;
  label: string;
  /**
   * The glyphs actually rendered on the board for this target. Resolution
   * expands this into spoken vocabulary; it is not a description of the answer.
   */
  surfaceText: string;
  frameId: string;
  frameTimeMs: number;
  /**
   * Authored ground-truth annotation, in percentages of the frame. At runtime the
   * viewer measures the real rendered element and verifies it agrees with this.
   */
  bbox: BBox;
};

export type Caption = {
  id: string;
  startMs: number;
  endMs: number;
  text: string;
  references: string[];
};

export type Reference = {
  id: string;
  phrase: string;
  startMs: number;
  endMs: number;
  /** Ground truth. Never read by the resolver; only used to grade it. */
  targetId: string;
  targetType: TargetType;
  targetLabel: string;
  frameTimeMs: number;
  groundTruthBBox: BBox;
};

export type LectureFrame = {
  id: string;
  timeMs: number;
  title: string;
  eyebrow: string;
  kind: VisualKind;
  targetIds: string[];
};

export type LectureFixture = {
  id: string;
  title: string;
  subtitle: string;
  durationMs: number;
  frames: LectureFrame[];
  captions: Caption[];
  references: Reference[];
  targets: VisualTarget[];
};

/** Per-signal contribution to a candidate's score. Surfaced in the inspector. */
export type ScoreBreakdown = {
  temporal: number;
  phraseType: number;
  lexical: number;
  spatial: number;
  prominence: number;
  total: number;
};

export type Candidate = {
  targetId: string;
  targetLabel: string;
  targetType: TargetType;
  breakdown: ScoreBreakdown;
  /** Board words that matched the spoken caption, for inspection. */
  matchedTokens: string[];
};

export type ResolutionResult = {
  referenceId: string;
  detected: boolean;
  targetId: string | null;
  confidence: number;
  score: number;
  /** Score separation from the runner-up. Low margin means low confidence. */
  margin: number;
  /** Every target the resolver weighed, ranked. */
  candidates: Candidate[];
  reason: string;
};

export type ProofMetrics = {
  totalDeicticReferences: number;
  /** Targets the resolver had to choose between, summed across references. */
  candidatesConsidered: number;
  /** Wrong-or-absent candidates the resolver had to reject. */
  distractorsRejected: number;
  /** Caption-only: every visual reference stays unresolved. */
  baselineUnresolved: number;
  /** Naive heuristic (pick the most prominent nearby target). */
  naiveUnresolved: number;
  deicticUnresolved: number;
  correctlyResolved: number;
  accuracy: number;
};

export type GeometryCheck = {
  targetId: string;
  label: string;
  iou: number;
  agrees: boolean;
};

export type AnalysisFrame = {
  id: string;
  timeMs: number;
  title: string;
  imageDataUrl: string;
};

export type LiveReferenceResolution = {
  phrase: string;
  frameId: string | null;
  targetId: string | null;
  confidence: number;
  reason: string;
};

export type LiveAnalysisResult = {
  provider: "openai" | "fixture";
  model: string;
  detectedPhrases: string[];
  targets: VisualTarget[];
  resolutions: LiveReferenceResolution[];
};

export type TranscriptSegment = {
  id: number;
  startMs: number;
  endMs: number;
  text: string;
};

export type LiveTranscriptionResult = {
  provider: "openai";
  model: string;
  text: string;
  segments: TranscriptSegment[];
};

export type ProviderStatus = {
  visionConfigured: boolean;
  transcriptionConfigured: boolean;
  visionModel: string | null;
  transcriptionModel: string | null;
};

export type AdversarialFixture = {
  id: string;
  label: string;
  description: string;
  referenceId: string;
  originalFrame: LectureFrame;
  changedFrame: LectureFrame;
  originalTarget: VisualTarget;
  changedTargets: VisualTarget[];
};

export type AdversarialResult = {
  status: "invalidated" | "still_valid";
  reason: "target_moved" | "target_removed" | "target_relabelled" | "target_unchanged";
  previousTargetId: string;
  previousTargetLabel: string;
  currentTargetLabel: string | null;
  iou: number;
  /** What the resolver picks after the change, re-run from scratch. */
  rerunTargetId: string | null;
  rerunTargetLabel: string | null;
};
