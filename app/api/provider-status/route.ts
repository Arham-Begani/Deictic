import { NextResponse } from "next/server";
import type { ProviderStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Reports whether the optional live providers are configured, without ever
 * revealing the key. The lab reads this so a judge can tell the difference
 * between "not configured" and "broken" before running anything.
 */
export async function GET() {
  const configured = Boolean(process.env.OPENAI_API_KEY);
  const status: ProviderStatus = {
    visionConfigured: configured,
    transcriptionConfigured: configured,
    visionModel: configured ? process.env.DEICTIC_VISION_MODEL ?? "gpt-5.4-nano" : null,
    transcriptionModel: configured ? process.env.DEICTIC_TRANSCRIBE_MODEL ?? "gpt-transcribe" : null,
  };
  return NextResponse.json(status, { headers: { "Cache-Control": "no-store" } });
}
