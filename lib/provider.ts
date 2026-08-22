import type {
  AnalysisFrame,
  LiveAnalysisResult,
  Reference,
  ResolutionResult,
  VisualTarget,
} from "./types";
import { detectDeicticPhrases, resolveReference as resolveDeterministically } from "./deictic";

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

export type AnalyzeLectureInput = {
  caption: string;
  frames: AnalysisFrame[];
};

export interface VisionLanguageProvider {
  analyzeFrame(input: AnalyzeFrameInput): Promise<AnalyzeFrameOutput>;
  resolveReference(input: ResolveReferenceInput): Promise<ResolutionResult>;
  analyzeLecture(input: AnalyzeLectureInput): Promise<LiveAnalysisResult>;
}

/**
 * The seeded public path is intentionally deterministic and keyless. This adapter
 * preserves the provider seam without pretending that fixture metadata came from
 * a live model call.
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
    return resolveDeterministically(input.reference, input.targets);
  }

  async analyzeLecture(input: AnalyzeLectureInput): Promise<LiveAnalysisResult> {
    return {
      provider: "fixture",
      model: "authored-fixture",
      detectedPhrases: detectDeicticPhrases(input.caption),
      targets: input.frames.flatMap((frame) => this.targets.filter((target) => target.frameId === frame.id)),
      resolutions: [],
    };
  }
}

export class ProviderConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderConfigurationError";
  }
}

type OpenAIResponsePayload = {
  output_text?: unknown;
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
  error?: { message?: string };
};

type ModelTarget = {
  frameIndex: number;
  label: string;
  type: VisualTarget["type"];
  bbox: { x: number; y: number; width: number; height: number };
  confidence: number;
};

type ModelResolution = {
  phrase: string;
  targetIndex: number;
  confidence: number;
  reason: string;
};

type ModelOutput = {
  targets: ModelTarget[];
  resolutions: ModelResolution[];
};

const targetTypes: VisualTarget["type"][] = ["equation", "equation_term", "diagram", "region", "object"];

const analysisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    targets: {
      type: "array",
      maxItems: 32,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          frameIndex: { type: "integer", minimum: 0, maximum: 7 },
          label: { type: "string" },
          type: { type: "string", enum: targetTypes },
          bbox: {
            type: "object",
            additionalProperties: false,
            properties: {
              x: { type: "number", minimum: 0, maximum: 100 },
              y: { type: "number", minimum: 0, maximum: 100 },
              width: { type: "number", exclusiveMinimum: 0, maximum: 100 },
              height: { type: "number", exclusiveMinimum: 0, maximum: 100 },
            },
            required: ["x", "y", "width", "height"],
          },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
        required: ["frameIndex", "label", "type", "bbox", "confidence"],
      },
    },
    resolutions: {
      type: "array",
      maxItems: 32,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          phrase: { type: "string" },
          targetIndex: { type: "integer", minimum: -1, maximum: 31 },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          reason: { type: "string" },
        },
        required: ["phrase", "targetIndex", "confidence", "reason"],
      },
    },
  },
  required: ["targets", "resolutions"],
} as const;

function extractResponseText(payload: OpenAIResponsePayload): string {
  if (typeof payload.output_text === "string") return payload.output_text;
  const chunks = payload.output?.flatMap((item) => item.content ?? [])
    .map((item) => item.text)
    .filter((text): text is string => typeof text === "string");
  if (chunks?.length) return chunks.join("\n");
  throw new Error("The vision provider returned no structured output.");
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value));
}

function normalizeBbox(bbox: ModelTarget["bbox"]) {
  return {
    x: clamp(bbox.x, 0, 100),
    y: clamp(bbox.y, 0, 100),
    width: clamp(bbox.width, 0.5, 100),
    height: clamp(bbox.height, 0.5, 100),
  };
}

function parseModelOutput(text: string): ModelOutput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("The vision provider returned invalid JSON.");
  }
  if (!parsed || typeof parsed !== "object") throw new Error("The vision provider returned an invalid result.");
  const result = parsed as Partial<ModelOutput>;
  if (!Array.isArray(result.targets) || !Array.isArray(result.resolutions)) {
    throw new Error("The vision provider omitted targets or resolutions.");
  }
  return {
    targets: result.targets.filter((target): target is ModelTarget => {
      if (!target || typeof target !== "object") return false;
      const candidate = target as ModelTarget;
      return Number.isInteger(candidate.frameIndex)
        && typeof candidate.label === "string"
        && targetTypes.includes(candidate.type)
        && Number.isFinite(candidate.bbox?.x)
        && Number.isFinite(candidate.bbox?.y)
        && Number.isFinite(candidate.bbox?.width)
        && Number.isFinite(candidate.bbox?.height)
        && Number.isFinite(candidate.confidence);
    }),
    resolutions: result.resolutions.filter((resolution): resolution is ModelResolution => {
      if (!resolution || typeof resolution !== "object") return false;
      const candidate = resolution as ModelResolution;
      return typeof candidate.phrase === "string"
        && Number.isInteger(candidate.targetIndex)
        && Number.isFinite(candidate.confidence)
        && typeof candidate.reason === "string";
    }),
  };
}

export class OpenAIVisionLanguageProvider implements VisionLanguageProvider {
  private readonly model: string;

  constructor(
    private readonly apiKey = process.env.OPENAI_API_KEY,
    model = process.env.DEICTIC_VISION_MODEL ?? "gpt-5.4-nano",
  ) {
    this.model = model;
  }

  private requireApiKey() {
    if (!this.apiKey) {
      throw new ProviderConfigurationError("OPENAI_API_KEY is not configured on the server.");
    }
    return this.apiKey;
  }

  async analyzeFrame(input: AnalyzeFrameInput): Promise<AnalyzeFrameOutput> {
    if (!input.imageUrl) return { targets: [], provider: "external" };
    const result = await this.analyzeLecture({
      caption: "",
      frames: [{ id: input.frameId, timeMs: 0, title: input.frameId, imageDataUrl: input.imageUrl }],
    });
    return { targets: result.targets, provider: "external" };
  }

  async resolveReference(input: ResolveReferenceInput): Promise<ResolutionResult> {
    return resolveDeterministically(input.reference, input.targets);
  }

  async analyzeLecture(input: AnalyzeLectureInput): Promise<LiveAnalysisResult> {
    const apiKey = this.requireApiKey();
    if (input.frames.length === 0) throw new Error("At least one lecture frame is required.");

    const phrases = detectDeicticPhrases(input.caption);
    const frameDescription = input.frames.map((frame, index) => `${index}: ${frame.title} at ${frame.timeMs}ms`).join("\n");
    const prompt = [
      "You are the visual referent extraction component of Deictic, an accessibility tool for STEM lecture captions.",
      "Inspect every attached lecture frame. Find visible STEM equations, equation terms, diagrams, regions, or physical objects that a speaker could point to.",
      "Return only targets that are visibly supported by the frame. Do not invent targets from the caption.",
      "All bounding boxes must be percentages of the full image: x and y are the top-left, width and height are box dimensions.",
      "Resolve each detected deictic phrase to one target index from the global targets array. Use -1 when the visual referent is not confidently identifiable.",
      `Caption: ${input.caption || "(no caption supplied; extract targets only)"}`,
      `Detected deictic phrases: ${phrases.length ? phrases.join(", ") : "(none)"}`,
      `Frames:\n${frameDescription}`,
    ].join("\n\n");

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        store: false,
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            ...input.frames.map((frame) => ({ type: "input_image", image_url: frame.imageDataUrl, detail: "high" })),
          ],
        }],
        text: {
          format: {
            type: "json_schema",
            name: "deictic_visual_analysis",
            strict: true,
            schema: analysisSchema,
          },
        },
      }),
    });

    const payload = await response.json() as OpenAIResponsePayload;
    if (!response.ok) {
      throw new Error(payload.error?.message ?? `Vision provider request failed (${response.status}).`);
    }

    const modelOutput = parseModelOutput(extractResponseText(payload));
    const targetsByModelIndex = new Map<number, VisualTarget>();
    const targets: VisualTarget[] = modelOutput.targets
      .map((target, modelIndex) => ({ target, modelIndex }))
      .filter(({ target }) => target.frameIndex >= 0 && target.frameIndex < input.frames.length)
      .map(({ target, modelIndex }) => {
        const frame = input.frames[target.frameIndex];
        const label = target.label.trim().slice(0, 160) || "Unlabeled visual target";
        const normalizedTarget = {
          id: `live-target-${target.frameIndex}-${modelIndex + 1}`,
          type: target.type,
          label,
          // The model reports what it read off the frame; that text is the
          // surface form for any downstream cross-modal matching.
          surfaceText: label,
          frameId: frame.id,
          frameTimeMs: frame.timeMs,
          bbox: normalizeBbox(target.bbox),
        };
        targetsByModelIndex.set(modelIndex, normalizedTarget);
        return normalizedTarget;
      });
    const resolutions = phrases.map((phrase) => {
      const modelResolution = modelOutput.resolutions.find((candidate) => candidate.phrase.toLocaleLowerCase() === phrase.toLocaleLowerCase())
        ?? modelOutput.resolutions.find((candidate) => candidate.phrase.toLocaleLowerCase().includes(phrase.toLocaleLowerCase()) || phrase.toLocaleLowerCase().includes(candidate.phrase.toLocaleLowerCase()));
      const target = modelResolution && modelResolution.targetIndex >= 0 ? targetsByModelIndex.get(modelResolution.targetIndex) : undefined;
      return {
        phrase,
        frameId: target?.frameId ?? null,
        targetId: target?.id ?? null,
        confidence: clamp(modelResolution?.confidence ?? 0, 0, 1),
        reason: modelResolution?.reason || "The vision provider did not return a confident visual referent.",
      };
    });

    return {
      provider: "openai",
      model: this.model,
      detectedPhrases: phrases,
      targets,
      resolutions,
    };
  }
}
