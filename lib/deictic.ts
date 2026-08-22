import { boardTokens, overlap, speechTokens } from "./lexicon";
import type {
  AdversarialFixture,
  AdversarialResult,
  BBox,
  Candidate,
  Caption,
  GeometryCheck,
  LectureFixture,
  ProofMetrics,
  Reference,
  ResolutionResult,
  ScoreBreakdown,
  VisualTarget,
} from "./types";

/**
 * Phrases that require visual context to interpret. Ordered longest-first so the
 * matcher can prefer the most specific phrase and discard the substrings it
 * contains ("this equation" must not also report a bare "this").
 */
const DEICTIC_PHRASES = [
  "this equation", "that equation",
  "this component", "that component",
  "this diagram", "that diagram",
  "this vector", "that vector",
  "this result", "that result",
  "this value", "that value",
  "this term", "that term",
  "this line", "that line",
  "this node", "that node",
  "this", "that", "here", "there",
] as const;

/**
 * Head noun of a deictic phrase -> target types it points at, best first.
 * Ranked rather than flat: "that line" strongly implies an equation and only
 * weakly implies some other region.
 */
const PHRASE_TYPE_RANKING: Record<string, VisualTarget["type"][]> = {
  equation: ["equation", "equation_term"],
  term: ["equation_term", "equation"],
  value: ["equation_term", "equation"],
  result: ["equation_term", "equation"],
  line: ["equation", "region"],
  diagram: ["diagram", "region"],
  vector: ["region", "object"],
  component: ["object", "region"],
  node: ["region", "object"],
};

/** Bare deixis carries no head noun, so it only weakly prefers pointable things. */
const BARE_DEIXIS_RANKING: VisualTarget["type"][] = ["equation_term", "region", "object"];

/** Spoken cues that constrain where in the frame the referent sits. */
const SPATIAL_CUES: Array<{ words: string[]; axis: "y" | "x"; prefer: "low" | "high" }> = [
  { words: ["below", "under", "beneath", "bottom", "denominator", "divide", "divided"], axis: "y", prefer: "high" },
  { words: ["above", "over", "top", "numerator", "upper"], axis: "y", prefer: "low" },
  { words: ["left"], axis: "x", prefer: "low" },
  { words: ["right"], axis: "x", prefer: "high" },
];

const WEIGHTS = {
  temporalMax: 42,
  temporalFalloffMsPerPoint: 1800,
  phraseTypePrimary: 34,
  phraseTypeSecondary: 16,
  bareDeixis: [10, 6, 4],
  lexicalPerMatch: 12,
  lexicalMax: 24,
  spatial: 14,
  prominenceMax: 8,
  /** Targets outside this window are not considered visible for the reference. */
  visibilityWindowMs: 8000,
} as const;

const normalize = (value: string) => value.toLocaleLowerCase().replace(/[“”]/g, "").trim();

/**
 * Detect visual-reference phrases. Overlapping matches collapse to the longest
 * one, so "this equation" yields one reference rather than two.
 */
export function detectDeicticPhrases(text: string): string[] {
  const normalized = normalize(text);
  const claimed: Array<[number, number]> = [];
  const found: Array<{ phrase: string; index: number }> = [];

  for (const phrase of DEICTIC_PHRASES) {
    const pattern = new RegExp(`\\b${phrase.replace(/ /g, "\\s+")}\\b`, "gi");
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(normalized)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = claimed.some(([claimedStart, claimedEnd]) => start < claimedEnd && end > claimedStart);
      if (overlaps) continue;
      claimed.push([start, end]);
      found.push({ phrase, index: start });
    }
  }

  return found.sort((a, b) => a.index - b.index).map((entry) => entry.phrase);
}

export function detectCaptionReferences(caption: Caption, references: Reference[]): Reference[] {
  const detected = detectDeicticPhrases(caption.text);
  return references.filter(
    (reference) =>
      caption.references.includes(reference.id) &&
      detected.some((phrase) => phrase === normalize(reference.phrase)),
  );
}

/** Targets close enough in time that the lecturer could be pointing at them. */
export function visibleCandidates(reference: Reference, targets: VisualTarget[]): VisualTarget[] {
  return targets.filter(
    (target) =>
      target.frameTimeMs >= reference.startMs - WEIGHTS.visibilityWindowMs &&
      target.frameTimeMs <= reference.endMs + WEIGHTS.visibilityWindowMs,
  );
}

function temporalScore(reference: Reference, target: VisualTarget): number {
  const referenceTime = (reference.startMs + reference.endMs) / 2;
  const distance = Math.abs(referenceTime - target.frameTimeMs);
  return Math.max(0, WEIGHTS.temporalMax - distance / WEIGHTS.temporalFalloffMsPerPoint);
}

function phraseTypeScore(reference: Reference, target: VisualTarget): number {
  const phrase = normalize(reference.phrase);
  const headNoun = phrase.split(/\s+/).at(-1) ?? phrase;
  const ranking = PHRASE_TYPE_RANKING[headNoun];

  if (!ranking) {
    const rank = BARE_DEIXIS_RANKING.indexOf(target.type);
    return rank < 0 ? 0 : WEIGHTS.bareDeixis[rank];
  }
  const rank = ranking.indexOf(target.type);
  if (rank === 0) return WEIGHTS.phraseTypePrimary;
  if (rank === 1) return WEIGHTS.phraseTypeSecondary;
  return 0;
}

/**
 * Cross-modal match: expand the glyphs visible on the board into spoken
 * vocabulary and count how much of it the caption actually says. This is the
 * signal that separates two same-typed terms inside a single frame.
 */
function lexicalMatch(captionText: string, reference: Reference, target: VisualTarget) {
  const spokenWithoutPhrase = captionText.replace(new RegExp(reference.phrase, "gi"), " ");
  const spoken = speechTokens(spokenWithoutPhrase);
  const board = boardTokens(target.surfaceText);
  // The human-authored label describes the visual and counts at half weight.
  const labelTokens = speechTokens(target.label);
  const surfaceMatches = overlap(spoken, board);
  const labelMatches = overlap(spoken, labelTokens).filter((token) => !surfaceMatches.includes(token));
  const raw = surfaceMatches.length * WEIGHTS.lexicalPerMatch + labelMatches.length * (WEIGHTS.lexicalPerMatch / 2);
  return {
    score: Math.min(WEIGHTS.lexicalMax, raw),
    matchedTokens: [...surfaceMatches, ...labelMatches],
  };
}

/**
 * Spatial constraint: "divide by this value below the line" restricts the
 * referent to the lower part of the frame, relative to the other candidates.
 */
function spatialScore(captionText: string, target: VisualTarget, peers: VisualTarget[]): number {
  if (peers.length < 2) return 0;
  const spoken = speechTokens(captionText);
  const cue = SPATIAL_CUES.find((candidate) => candidate.words.some((word) => spoken.has(word)));
  if (!cue) return 0;

  const centre = (box: BBox) => (cue.axis === "y" ? box.y + box.height / 2 : box.x + box.width / 2);
  const values = peers.map((peer) => centre(peer.bbox));
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  if (maximum - minimum < 1) return 0;

  const position = (centre(target.bbox) - minimum) / (maximum - minimum);
  const alignment = cue.prefer === "high" ? position : 1 - position;
  return alignment * WEIGHTS.spatial;
}

/** Bigger things are easier to point at, but only mildly so. */
function prominenceScore(target: VisualTarget): number {
  const area = Math.max(0, target.bbox.width) * Math.max(0, target.bbox.height);
  return Math.min(WEIGHTS.prominenceMax, Math.sqrt(area) / 2.2);
}

export function scoreCandidate(
  reference: Reference,
  target: VisualTarget,
  captionText: string,
  peers: VisualTarget[],
): { breakdown: ScoreBreakdown; matchedTokens: string[] } {
  const temporal = temporalScore(reference, target);
  const phraseType = phraseTypeScore(reference, target);
  const lexical = lexicalMatch(captionText, reference, target);
  const spatial = spatialScore(captionText, target, peers);
  const prominence = prominenceScore(target);
  const round = (value: number) => Math.round(value * 10) / 10;

  return {
    breakdown: {
      temporal: round(temporal),
      phraseType: round(phraseType),
      lexical: round(lexical.score),
      spatial: round(spatial),
      prominence: round(prominence),
      total: round(temporal + phraseType + lexical.score + spatial + prominence),
    },
    matchedTokens: lexical.matchedTokens,
  };
}

export function resolveReference(
  reference: Reference,
  targets: VisualTarget[],
  captionText = "",
): ResolutionResult {
  const peers = visibleCandidates(reference, targets);

  if (peers.length === 0) {
    return {
      referenceId: reference.id,
      detected: true,
      targetId: null,
      confidence: 0,
      score: 0,
      margin: 0,
      candidates: [],
      reason: "No visual target was available near this timestamp.",
    };
  }

  const candidates: Candidate[] = peers
    .map((target) => {
      const { breakdown, matchedTokens } = scoreCandidate(reference, target, captionText, peers);
      return { targetId: target.id, targetLabel: target.label, targetType: target.type, breakdown, matchedTokens };
    })
    .sort((a, b) => b.breakdown.total - a.breakdown.total);

  const best = candidates[0];
  const margin = best.breakdown.total - (candidates[1]?.breakdown.total ?? 0);
  // Confidence tracks separation from the runner-up, not raw score. A single
  // uncontested candidate is not evidence of a good decision.
  const confidence = candidates.length === 1
    ? 0.6
    : Math.max(0, Math.min(0.97, 0.55 + margin / 60));

  const quoted = best.matchedTokens.map((token) => `"${token}"`).join(", ");
  const signals = [
    best.breakdown.phraseType > 0 ? "phrase type" : null,
    best.breakdown.lexical > 0 ? `spoken words ${quoted}` : null,
    best.breakdown.spatial > 0.5 ? "spatial cue" : null,
    "timestamp proximity",
  ].filter(Boolean);

  const otherCount = candidates.length - 1;
  return {
    referenceId: reference.id,
    detected: true,
    targetId: best.targetId,
    confidence,
    score: best.breakdown.total,
    margin: Math.round(margin * 10) / 10,
    candidates,
    reason: otherCount === 0
      ? `Only one target was visible near this timestamp (${Math.round(best.breakdown.total)} score).`
      : `Chose ${best.targetLabel} over ${otherCount} other visible target${otherCount === 1 ? "" : "s"} using ${signals.join(", ")} (${Math.round(best.breakdown.total)} vs ${Math.round(candidates[1].breakdown.total)}).`,
  };
}

/**
 * The naive comparison a hardcoded demo would silently pass: assume the
 * lecturer means whatever is biggest and nearest. Reported alongside the real
 * resolver so the distractors are shown to matter.
 */
export function resolveNaive(reference: Reference, targets: VisualTarget[]): string | null {
  const peers = visibleCandidates(reference, targets);
  if (peers.length === 0) return null;
  return peers.reduce((best, target) =>
    target.bbox.width * target.bbox.height > best.bbox.width * best.bbox.height ? target : best,
  ).id;
}

function captionTextFor(fixture: LectureFixture, reference: Reference): string {
  return fixture.captions.find((caption) => caption.references.includes(reference.id))?.text ?? "";
}

export function resolveFixture(fixture: LectureFixture, targets = fixture.targets): ResolutionResult[] {
  return fixture.references.map((reference) =>
    resolveReference(reference, targets, captionTextFor(fixture, reference)),
  );
}

export function calculateProofMetrics(fixture: LectureFixture, targets = fixture.targets): ProofMetrics {
  const detectedReferences = fixture.captions.flatMap((caption) =>
    detectCaptionReferences(caption, fixture.references),
  );
  const resolutions = new Map(
    resolveFixture(fixture, targets).map((resolution) => [resolution.referenceId, resolution]),
  );

  let correctlyResolved = 0;
  let naiveCorrect = 0;
  let candidatesConsidered = 0;

  for (const reference of detectedReferences) {
    const resolution = resolutions.get(reference.id);
    candidatesConsidered += resolution?.candidates.length ?? 0;
    if (resolution?.targetId === reference.targetId) correctlyResolved += 1;
    if (resolveNaive(reference, targets) === reference.targetId) naiveCorrect += 1;
  }

  const totalDeicticReferences = detectedReferences.length;
  return {
    totalDeicticReferences,
    candidatesConsidered,
    distractorsRejected: candidatesConsidered - totalDeicticReferences,
    baselineUnresolved: totalDeicticReferences,
    naiveUnresolved: totalDeicticReferences - naiveCorrect,
    deicticUnresolved: totalDeicticReferences - correctlyResolved,
    correctlyResolved,
    accuracy: totalDeicticReferences === 0 ? 0 : correctlyResolved / totalDeicticReferences,
  };
}

export function intersectionOverUnion(a: BBox, b: BBox): number {
  const left = Math.max(a.x, b.x);
  const top = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  const intersection = Math.max(0, right - left) * Math.max(0, bottom - top);
  const union = a.width * a.height + b.width * b.height - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Compare boxes measured from the live DOM against the authored annotation.
 * This is what makes the highlight a measurement rather than a drawing.
 */
export function checkGeometry(
  targets: VisualTarget[],
  measured: Map<string, BBox>,
  tolerance = 0.5,
): GeometryCheck[] {
  return targets.flatMap((target) => {
    const box = measured.get(target.id);
    if (!box) return [];
    const iou = intersectionOverUnion(target.bbox, box);
    return [{ targetId: target.id, label: target.label, iou, agrees: iou >= tolerance }];
  });
}

export function runAdversarialVerification(
  fixture: AdversarialFixture,
  reference?: Reference,
  captionText = "",
): AdversarialResult {
  const current = fixture.changedTargets.find((target) => target.id === fixture.originalTarget.id);
  // Re-run resolution from scratch against the changed frame rather than
  // trusting the previously cached answer.
  const rerun = reference ? resolveReference(reference, fixture.changedTargets, captionText) : null;
  const rerunTarget = rerun?.targetId
    ? fixture.changedTargets.find((target) => target.id === rerun.targetId) ?? null
    : null;

  const base = {
    previousTargetId: fixture.originalTarget.id,
    previousTargetLabel: fixture.originalTarget.label,
    rerunTargetId: rerunTarget?.id ?? null,
    rerunTargetLabel: rerunTarget?.label ?? null,
  };

  if (!current) {
    return { ...base, status: "invalidated", reason: "target_removed", currentTargetLabel: null, iou: 0 };
  }

  const iou = intersectionOverUnion(fixture.originalTarget.bbox, current.bbox);
  if (iou < 0.5) {
    return { ...base, status: "invalidated", reason: "target_moved", currentTargetLabel: current.label, iou };
  }
  if (current.label !== fixture.originalTarget.label) {
    return { ...base, status: "invalidated", reason: "target_relabelled", currentTargetLabel: current.label, iou };
  }
  return { ...base, status: "still_valid", reason: "target_unchanged", currentTargetLabel: current.label, iou };
}
