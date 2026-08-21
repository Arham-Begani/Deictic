import type {
  AdversarialFixture,
  AdversarialResult,
  Caption,
  LectureFixture,
  ProofMetrics,
  Reference,
  ResolutionResult,
  VisualTarget,
} from "./types";

const DEICTIC_PHRASES = [
  "this equation",
  "that equation",
  "this component",
  "that component",
  "this node",
  "that node",
  "this term",
  "that term",
  "this vector",
  "that vector",
  "this value",
  "that value",
  "this diagram",
  "that diagram",
  "that line",
  "this line",
  "that result",
  "this result",
  "here",
  "there",
  "this",
  "that",
] as const;

const phraseTypeHints: Record<string, VisualTarget["type"][]> = {
  equation: ["equation"],
  component: ["object"],
  node: ["region", "object"],
  term: ["equation_term"],
  vector: ["region", "object"],
  value: ["equation_term"],
  diagram: ["diagram"],
  line: ["equation", "region"],
  result: ["equation_term", "equation"],
};

const normalize = (value: string) => value.toLocaleLowerCase().replace(/[“”]/g, "").trim();

export function detectDeicticPhrases(text: string): string[] {
  const normalized = normalize(text);
  return DEICTIC_PHRASES.filter((phrase) =>
    new RegExp(`\\b${phrase.replace(" ", "\\s+")}\\b`, "i").test(normalized),
  );
}

export function detectCaptionReferences(caption: Caption, references: Reference[]): Reference[] {
  const detected = detectDeicticPhrases(caption.text);
  return references.filter(
    (reference) =>
      caption.references.includes(reference.id) &&
      detected.some((phrase) => phrase === normalize(reference.phrase)),
  );
}

function phraseHintScore(reference: Reference, target: VisualTarget): number {
  const phrase = normalize(reference.phrase);
  const typeWord = phrase.split(" ").at(-1) ?? phrase;
  const hints = phraseTypeHints[typeWord] ?? [];
  if (hints.includes(target.type)) return 34;
  if (phrase === "this" || phrase === "that" || phrase === "here" || phrase === "there") {
    return target.type === "equation_term" || target.type === "region" ? 10 : 0;
  }
  return 0;
}

function temporalScore(reference: Reference, target: VisualTarget): number {
  const referenceTime = (reference.startMs + reference.endMs) / 2;
  const distance = Math.abs(referenceTime - target.frameTimeMs);
  return Math.max(0, 42 - distance / 1800);
}

function prominenceScore(target: VisualTarget): number {
  const area = target.bbox.width * target.bbox.height;
  return Math.min(10, area / 100);
}

export function scoreTarget(reference: Reference, target: VisualTarget): number {
  return temporalScore(reference, target) + phraseHintScore(reference, target) + prominenceScore(target);
}

export function resolveReference(reference: Reference, targets: VisualTarget[]): ResolutionResult {
  const candidates = targets
    .filter((target) => target.frameTimeMs >= reference.startMs - 8000 && target.frameTimeMs <= reference.endMs + 8000)
    .map((target) => ({ target, score: scoreTarget(reference, target) }))
    .sort((a, b) => b.score - a.score);

  const best = candidates[0];
  if (!best) {
    return {
      referenceId: reference.id,
      detected: true,
      targetId: null,
      confidence: 0,
      score: 0,
      reason: "No visual target was available near this timestamp.",
    };
  }

  const runnerUp = candidates[1]?.score ?? 0;
  const separation = best.score - runnerUp;
  const confidence = Math.max(0, Math.min(0.99, 0.74 + separation / 120));

  return {
    referenceId: reference.id,
    detected: true,
    targetId: best.target.id,
    confidence,
    score: best.score,
    reason: `Selected by temporal proximity, phrase type, and visible target metadata (${Math.round(best.score)} score).`,
  };
}

export function resolveFixture(fixture: LectureFixture): ResolutionResult[] {
  return fixture.references.map((reference) => resolveReference(reference, fixture.targets));
}

export function calculateProofMetrics(fixture: LectureFixture): ProofMetrics {
  const detectedReferences = fixture.captions.flatMap((caption) => detectCaptionReferences(caption, fixture.references));
  const resolutions = resolveFixture(fixture);
  const resolutionById = new Map(resolutions.map((resolution) => [resolution.referenceId, resolution]));
  const correctlyResolved = detectedReferences.filter((reference) => {
    const resolution = resolutionById.get(reference.id);
    if (!resolution?.targetId) return false;
    const target = fixture.targets.find((candidate) => candidate.id === resolution.targetId);
    return target?.id === reference.targetId && target.frameTimeMs === reference.frameTimeMs;
  }).length;

  const totalDeicticReferences = detectedReferences.length;
  return {
    totalDeicticReferences,
    baselineUnresolved: totalDeicticReferences,
    deicticUnresolved: totalDeicticReferences - correctlyResolved,
    correctlyResolved,
    accuracy: totalDeicticReferences === 0 ? 0 : correctlyResolved / totalDeicticReferences,
  };
}

function intersectionOverUnion(a: VisualTarget["bbox"], b: VisualTarget["bbox"]): number {
  const left = Math.max(a.x, b.x);
  const top = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  const intersection = Math.max(0, right - left) * Math.max(0, bottom - top);
  const union = a.width * a.height + b.width * b.height - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function runAdversarialVerification(fixture: AdversarialFixture): AdversarialResult {
  const current = fixture.changedTargets.find((target) => target.id === fixture.originalTarget.id);
  if (!current) {
    return {
      status: "invalidated",
      reason: "target_removed",
      previousTargetId: fixture.originalTarget.id,
      previousTargetLabel: fixture.originalTarget.label,
      currentTargetLabel: null,
    };
  }

  if (intersectionOverUnion(fixture.originalTarget.bbox, current.bbox) < 0.5 || current.label !== fixture.originalTarget.label) {
    return {
      status: "invalidated",
      reason: "target_moved",
      previousTargetId: fixture.originalTarget.id,
      previousTargetLabel: fixture.originalTarget.label,
      currentTargetLabel: current.label,
    };
  }

  return {
    status: "still_valid",
    reason: "target_unchanged",
    previousTargetId: fixture.originalTarget.id,
    previousTargetLabel: fixture.originalTarget.label,
    currentTargetLabel: current.label,
  };
}
