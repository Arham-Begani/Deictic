import { describe, expect, it } from "vitest";
import { adversarialFixture, lectureFixture } from "../data/fixture";
import { energyFixture } from "../data/energy-fixture";
import {
  calculateProofMetrics,
  detectDeicticPhrases,
  resolveReference,
  runAdversarialVerification,
} from "./deictic";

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
});
