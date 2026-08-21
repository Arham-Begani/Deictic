import type { Reference, ResolutionResult, VisualTarget } from "./types";
import { resolveReference } from "./deictic";

export type AnalyzeFrameInput = {
  frameId: string;
  imageUrl?: string;
};

export type AnalyzeFrameOutput = {
  targets: VisualTarget[];
  provider: "fixture" | "external";
};

export type ResolveReferenceInput = {
  reference: Reference;
  targets: VisualTarget[];
};

export interface VisionLanguageProvider {
  analyzeFrame(input: AnalyzeFrameInput): Promise<AnalyzeFrameOutput>;
  resolveReference(input: ResolveReferenceInput): Promise<ResolutionResult>;
}

/**
 * The seeded public path is intentionally deterministic and keyless. This adapter
 * preserves the server-side seam for a future vision-language provider without
 * pretending that fixture metadata came from a live model call.
 */
export class FixtureVisionLanguageProvider implements VisionLanguageProvider {
  constructor(private readonly targets: VisualTarget[]) {}

  async analyzeFrame(input: AnalyzeFrameInput): Promise<AnalyzeFrameOutput> {
    return {
      targets: this.targets.filter((target) => target.frameId === input.frameId),
      provider: "fixture",
    };
  }

  async resolveReference(input: ResolveReferenceInput): Promise<ResolutionResult> {
    return resolveReference(input.reference, input.targets);
  }
}
