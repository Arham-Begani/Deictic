import { describe, expect, it, vi } from "vitest";
import { adversarialFixture, lectureFixture } from "../data/fixture";
import { energyFixture } from "../data/energy-fixture";
import {
  calculateProofMetrics,
  checkGeometry,
  detectDeicticPhrases,
  intersectionOverUnion,
  resolveFixture,
  resolveNaive,
  resolveReference,
  runAdversarialVerification,
  visibleCandidates,
} from "./deictic";
import { boardTokens, speechTokens, stem } from "./lexicon";
import { OpenAIVisionLanguageProvider, ProviderConfigurationError } from "./provider";

const FIXTURES = [lectureFixture, energyFixture];

const captionFor = (fixture: typeof lectureFixture, referenceId: string) =>
  fixture.captions.find((caption) => caption.references.includes(referenceId))?.text ?? "";

describe("deictic phrase detection", () => {
  it("detects visual-reference phrases without treating ordinary pronouns as references", () => {
    expect(detectDeicticPhrases("Now this becomes negative.")).toEqual(["this"]);
    expect(detectDeicticPhrases("The velocity is negative.")).toEqual([]);
  });

  it("collapses overlapping matches to the longest phrase", () => {
    // "this equation" must not also report a bare "this".
    expect(detectDeicticPhrases("First, this equation gives us the momentum.")).toEqual(["this equation"]);
    expect(detectDeicticPhrases("Divide this value by that term.")).toEqual(["this value", "that term"]);
  });

  it("does not match a deictic phrase inside a longer word", () => {
    expect(detectDeicticPhrases("There is no adherence here.")).toEqual(["there", "here"]);
    expect(detectDeicticPhrases("Thistle grows thereabouts.")).toEqual([]);
  });
});

describe("cross-modal lexicon", () => {
  it("expands board glyphs into the words a lecturer would speak", () => {
    // "gives"/"is" are filler and get dropped; `v` carries both velocity and speed.
    expect([...boardTokens("p = mv")].sort()).toEqual(["equal", "mass", "momentum", "speed", "velocity"]);
    expect(boardTokens("−v₀")).toContain("negative");
    expect(boardTokens("ΣF = ma")).toContain("force");
  });

  it("treats Greek operators as symbols rather than variable letters", () => {
    expect(boardTokens("Δt")).toContain("change");
    expect(boardTokens("Δt")).toContain("time");
  });

  it("does not letter-expand real words", () => {
    // "load" contains an `a`; it must not emit "acceleration".
    expect(boardTokens("I_load")).toContain("load");
    expect(boardTokens("I_load")).not.toContain("acceleration");
  });

  it("stems only where the suffix is real", () => {
    expect(stem("reverses")).toBe(stem("reversed"));
    expect(stem("mass")).toBe("mass");
  });

  it("drops filler words from speech", () => {
    expect(speechTokens("Now this becomes negative.")).toEqual(new Set(["becom", "negative"]));
  });
});

describe("reference resolution", () => {
  it("weighs several competing targets, not just one", () => {
    for (const fixture of FIXTURES) {
      for (const reference of fixture.references) {
        expect(
          visibleCandidates(reference, fixture.targets).length,
          `${reference.id} must face distractors`,
        ).toBeGreaterThan(1);
      }
    }
  });

  it("resolves the seeded sign reference to the exact term over its distractors", () => {
    const reference = lectureFixture.references.find((item) => item.id === "reference-02")!;
    const resolution = resolveReference(reference, lectureFixture.targets, captionFor(lectureFixture, "reference-02"));
    expect(resolution.targetId).toBe("target-negative-term");
    // The whole equation and the v1 term were both available and rejected.
    expect(resolution.candidates.map((candidate) => candidate.targetId)).toEqual(
      expect.arrayContaining(["target-sign-equation", "target-sign-v1"]),
    );
    expect(resolution.margin).toBeGreaterThan(0);
  });

  it("uses the spoken word to separate two same-typed terms in one frame", () => {
    // "final velocity" must pick v2, not the equally-typed, equally-sized v1.
    const reference = lectureFixture.references.find((item) => item.id === "reference-06")!;
    const resolution = resolveReference(reference, lectureFixture.targets, captionFor(lectureFixture, "reference-06"));
    expect(resolution.targetId).toBe("target-v2-term");
    const chosen = resolution.candidates.find((candidate) => candidate.targetId === "target-v2-term")!;
    const rejected = resolution.candidates.find((candidate) => candidate.targetId === "target-v1-term")!;
    expect(chosen.breakdown.lexical).toBeGreaterThan(rejected.breakdown.lexical);
    expect(chosen.matchedTokens).toContain("final");
  });

  it("uses a spatial cue to pick the denominator", () => {
    const reference = lectureFixture.references.find((item) => item.id === "reference-07")!;
    const resolution = resolveReference(reference, lectureFixture.targets, captionFor(lectureFixture, "reference-07"));
    expect(resolution.targetId).toBe("target-delta-t-term");
    const chosen = resolution.candidates.find((candidate) => candidate.targetId === "target-delta-t-term")!;
    const numerator = resolution.candidates.find((candidate) => candidate.targetId === "target-accel-dv")!;
    expect(chosen.breakdown.spatial).toBeGreaterThan(numerator.breakdown.spatial);
  });

  it("removing the correct target changes the answer instead of keeping it", () => {
    const reference = lectureFixture.references.find((item) => item.id === "reference-02")!;
    const withoutTarget = lectureFixture.targets.filter((target) => target.id !== "target-negative-term");
    const resolution = resolveReference(reference, withoutTarget, captionFor(lectureFixture, "reference-02"));
    expect(resolution.targetId).not.toBe("target-negative-term");
  });

  it("reports low confidence when the runner-up is close", () => {
    const reference = lectureFixture.references.find((item) => item.id === "reference-03")!;
    const wide = resolveReference(reference, lectureFixture.targets, captionFor(lectureFixture, "reference-03"));
    const blind = resolveReference(reference, lectureFixture.targets, "");
    // Without the caption there is less evidence, so confidence must not rise.
    expect(blind.confidence).toBeLessThanOrEqual(wide.confidence);
  });
});

describe("proof metrics", () => {
  it("calculates mechanics metrics from the fixture rather than constants", () => {
    const metrics = calculateProofMetrics(lectureFixture);
    expect(metrics.totalDeicticReferences).toBe(10);
    expect(metrics.baselineUnresolved).toBe(10);
    expect(metrics.deicticUnresolved).toBe(0);
    expect(metrics.correctlyResolved).toBe(10);
    expect(metrics.candidatesConsidered).toBeGreaterThan(metrics.totalDeicticReferences * 2);
    expect(metrics.distractorsRejected).toBeGreaterThan(0);
  });

  it("shows the naive heuristic failing where Deictic does not", () => {
    // If a "pick the biggest nearby target" baseline scored as well as the
    // resolver, the fixture would not be testing anything.
    for (const fixture of FIXTURES) {
      const metrics = calculateProofMetrics(fixture);
      expect(metrics.naiveUnresolved).toBeGreaterThan(metrics.deicticUnresolved);
    }
  });

  it("runs the same proof engine for the second energy domain and its object target", () => {
    const metrics = calculateProofMetrics(energyFixture);
    expect(energyFixture.targets.some((target) => target.type === "object")).toBe(true);
    expect(metrics.totalDeicticReferences).toBe(6);
    expect(metrics.deicticUnresolved).toBe(0);
    expect(metrics.correctlyResolved).toBe(6);
  });

  it("degrades honestly when the visual targets are taken away", () => {
    const metrics = calculateProofMetrics(lectureFixture, []);
    expect(metrics.correctlyResolved).toBe(0);
    expect(metrics.deicticUnresolved).toBe(10);
  });

  it("keeps every ground-truth reference pointed at a real target", () => {
    for (const fixture of FIXTURES) {
      const ids = new Set(fixture.targets.map((target) => target.id));
      for (const reference of fixture.references) {
        expect(ids.has(reference.targetId), `${reference.id}`).toBe(true);
      }
      for (const resolution of resolveFixture(fixture)) {
        expect(resolution.targetId).not.toBeNull();
      }
    }
  });
});

describe("geometry", () => {
  it("agrees with itself and disagrees with a moved box", () => {
    const target = lectureFixture.targets[0];
    const exact = checkGeometry([target], new Map([[target.id, target.bbox]]));
    expect(exact[0].agrees).toBe(true);
    expect(exact[0].iou).toBeCloseTo(1, 5);

    const moved = checkGeometry([target], new Map([[target.id, { ...target.bbox, x: target.bbox.x + 40 }]]));
    expect(moved[0].agrees).toBe(false);
  });

  it("scores no overlap as zero", () => {
    expect(intersectionOverUnion({ x: 0, y: 0, width: 10, height: 10 }, { x: 50, y: 50, width: 10, height: 10 })).toBe(0);
  });
});

describe("adversarial case", () => {
  it("invalidates a previous target when the adversarial target moves and changes", () => {
    const reference = lectureFixture.references.find((item) => item.id === adversarialFixture.referenceId)!;
    const result = runAdversarialVerification(adversarialFixture, reference, captionFor(lectureFixture, reference.id));
    expect(result.status).toBe("invalidated");
    expect(result.reason).toBe("target_moved");
    expect(result.currentTargetLabel).toBe("v₀");
    expect(result.iou).toBeLessThan(0.5);
  });

  it("re-resolves against the changed frame instead of reusing the cached answer", () => {
    const reference = lectureFixture.references.find((item) => item.id === adversarialFixture.referenceId)!;
    const result = runAdversarialVerification(adversarialFixture, reference, captionFor(lectureFixture, reference.id));
    // The re-run must produce the changed frame's label, never the stale one.
    expect(result.rerunTargetLabel).not.toBe(result.previousTargetLabel);
  });

  it("reports still_valid when nothing actually changed", () => {
    const unchanged = {
      ...adversarialFixture,
      changedTargets: [adversarialFixture.originalTarget],
    };
    expect(runAdversarialVerification(unchanged).status).toBe("still_valid");
  });
});

describe("naive baseline", () => {
  it("picks the largest nearby target, which is often wrong", () => {
    const reference = lectureFixture.references.find((item) => item.id === "reference-02")!;
    expect(resolveNaive(reference, lectureFixture.targets)).toBe("target-sign-equation");
    expect(resolveNaive(reference, lectureFixture.targets)).not.toBe(reference.targetId);
  });
});

describe("live provider boundary", () => {
  it("fails live analysis explicitly when the server provider is not configured", async () => {
    const provider = new OpenAIVisionLanguageProvider("");
    await expect(provider.analyzeLecture({ caption: "Now this changes.", frames: [] })).rejects.toBeInstanceOf(
      ProviderConfigurationError,
    );
  });

  it("maps structured live provider output to normalized clickable targets", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
      output_text: JSON.stringify({
        targets: [{ frameIndex: 0, label: "a = Δv / Δt", type: "equation", bbox: { x: 12, y: 20, width: 50, height: 24 }, confidence: 0.88 }],
        resolutions: [{ phrase: "this", targetIndex: 0, confidence: 0.81, reason: "The phrase aligns with the visible equation." }],
      }),
    }), { status: 200, headers: { "Content-Type": "application/json" } })) as typeof fetch;
    try {
      const provider = new OpenAIVisionLanguageProvider("test-key", "test-model");
      const result = await provider.analyzeLecture({
        caption: "Now this changes.",
        frames: [{ id: "frame-1", timeMs: 1200, title: "Acceleration", imageDataUrl: "data:image/jpeg;base64,AA==" }],
      });
      expect(result.provider).toBe("openai");
      expect(result.targets[0]).toMatchObject({ id: "live-target-0-1", frameId: "frame-1", frameTimeMs: 1200, label: "a = Δv / Δt" });
      expect(result.resolutions[0]).toMatchObject({ phrase: "this", targetId: "live-target-0-1", frameId: "frame-1" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("leaves a phrase unresolved rather than guessing when the model declines", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
      output_text: JSON.stringify({
        targets: [{ frameIndex: 0, label: "p = mv", type: "equation", bbox: { x: 10, y: 10, width: 20, height: 10 }, confidence: 0.5 }],
        resolutions: [{ phrase: "this", targetIndex: -1, confidence: 0.1, reason: "Not visible in the frame." }],
      }),
    }), { status: 200, headers: { "Content-Type": "application/json" } })) as typeof fetch;
    try {
      const provider = new OpenAIVisionLanguageProvider("test-key", "test-model");
      const result = await provider.analyzeLecture({
        caption: "Now this changes.",
        frames: [{ id: "frame-1", timeMs: 0, title: "Frame", imageDataUrl: "data:image/jpeg;base64,AA==" }],
      });
      expect(result.resolutions[0].targetId).toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
