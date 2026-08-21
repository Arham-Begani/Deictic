import { describe, expect, it, vi } from "vitest";
import { adversarialFixture, lectureFixture } from "../data/fixture";
import { energyFixture } from "../data/energy-fixture";
import {
  calculateProofMetrics,
  detectDeicticPhrases,
  resolveReference,
  runAdversarialVerification,
} from "./deictic";
import { OpenAIVisionLanguageProvider, ProviderConfigurationError } from "./provider";

describe("deictic reference pipeline", () => {
  it("detects visual-reference phrases without treating ordinary pronouns as references", () => {
    expect(detectDeicticPhrases("Now this becomes negative.")).toContain("this");
    expect(detectDeicticPhrases("The velocity is negative.")).toEqual([]);
  });

  it("resolves the seeded sign reference to the exact term", () => {
    const reference = lectureFixture.references.find((item) => item.id === "reference-02")!;
    const resolution = resolveReference(reference, lectureFixture.targets);
    expect(resolution.targetId).toBe("target-negative-term");
    expect(resolution.detected).toBe(true);
  });

  it("calculates proof metrics from the fixture rather than constants", () => {
    const metrics = calculateProofMetrics(lectureFixture);
    expect(metrics.totalDeicticReferences).toBe(10);
    expect(metrics.baselineUnresolved).toBe(10);
    expect(metrics.deicticUnresolved).toBe(0);
    expect(metrics.correctlyResolved).toBe(10);
  });

  it("invalidates a previous target when the adversarial target moves and changes", () => {
    const result = runAdversarialVerification(adversarialFixture);
    expect(result.status).toBe("invalidated");
    expect(result.reason).toBe("target_moved");
    expect(result.currentTargetLabel).toBe("v₀");
  });

  it("runs the same proof engine for the second energy domain and its object target", () => {
    const metrics = calculateProofMetrics(energyFixture);
    expect(energyFixture.targets.some((target) => target.type === "object")).toBe(true);
    expect(metrics.totalDeicticReferences).toBe(6);
    expect(metrics.deicticUnresolved).toBe(0);
    expect(metrics.correctlyResolved).toBe(6);
  });

  it("fails live analysis explicitly when the server provider is not configured", async () => {
    const provider = new OpenAIVisionLanguageProvider("");
    await expect(provider.analyzeLecture({ caption: "Now this changes.", frames: [] })).rejects.toBeInstanceOf(ProviderConfigurationError);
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
      const result = await provider.analyzeLecture({ caption: "Now this changes.", frames: [{ id: "frame-1", timeMs: 1200, title: "Acceleration", imageDataUrl: "data:image/jpeg;base64,AA==" }] });
      expect(result.provider).toBe("openai");
      expect(result.targets[0]).toMatchObject({ id: "live-target-0-1", frameId: "frame-1", frameTimeMs: 1200, label: "a = Δv / Δt" });
      expect(result.resolutions[0]).toMatchObject({ phrase: "this", targetId: "live-target-0-1", frameId: "frame-1" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
