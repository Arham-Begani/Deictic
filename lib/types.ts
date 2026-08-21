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
  | "summary";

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
  frameId: string;
  frameTimeMs: number;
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
  targetId: string;
  targetType: TargetType;
  targetLabel: string;
  frameTimeMs: number;
  groundTruthBBox: BBox;
  confidenceHint?: number;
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

export type ResolutionResult = {
  referenceId: string;
  detected: boolean;
  targetId: string | null;
  confidence: number;
  score: number;
  reason: string;
};

export type ProofMetrics = {
  totalDeicticReferences: number;
  baselineUnresolved: number;
  deicticUnresolved: number;
  correctlyResolved: number;
  accuracy: number;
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
  reason: "target_moved" | "target_removed" | "target_unchanged";
  previousTargetId: string;
  previousTargetLabel: string;
  currentTargetLabel: string | null;
};
