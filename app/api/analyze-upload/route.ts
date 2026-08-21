import { NextResponse } from "next/server";
import { OpenAIVisionLanguageProvider, ProviderConfigurationError } from "@/lib/provider";
import type { AnalysisFrame } from "@/lib/types";

export const runtime = "nodejs";

function isAnalysisFrame(value: unknown): value is AnalysisFrame {
  if (!value || typeof value !== "object") return false;
  const frame = value as Partial<AnalysisFrame>;
  return typeof frame.id === "string"
    && frame.id.length <= 80
    && typeof frame.title === "string"
    && frame.title.length <= 200
    && typeof frame.timeMs === "number"
    && Number.isFinite(frame.timeMs)
    && typeof frame.imageDataUrl === "string"
    && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(frame.imageDataUrl)
    && frame.imageDataUrl.length <= 1_600_000;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { caption?: unknown; frames?: unknown };
    if (typeof body.caption !== "string" || body.caption.length > 4_000) {
      return NextResponse.json({ error: "Caption must be a string under 4,000 characters." }, { status: 422 });
    }
    if (!Array.isArray(body.frames) || body.frames.length === 0 || body.frames.length > 8 || !body.frames.every(isAnalysisFrame)) {
      return NextResponse.json({ error: "Send between one and eight browser-extracted image frames." }, { status: 422 });
    }

    const provider = new OpenAIVisionLanguageProvider();
    const result = await provider.analyzeLecture({ caption: body.caption, frames: body.frames });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ProviderConfigurationError) {
      return NextResponse.json({
        error: "Live vision analysis is not configured for this deployment.",
        code: "provider_not_configured",
        detail: error.message,
      }, { status: 503 });
    }
    const detail = error instanceof Error ? error.message : "The live analysis request failed.";
    return NextResponse.json({ error: "Live vision analysis failed.", detail }, { status: 502 });
  }
}
