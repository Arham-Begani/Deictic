import { NextResponse } from "next/server";
import { ProviderConfigurationError } from "@/lib/provider";
import type { LiveTranscriptionResult, TranscriptSegment } from "@/lib/types";

export const runtime = "nodejs";

type OpenAITranscriptionPayload = {
  text?: unknown;
  segments?: Array<{ id?: unknown; start?: unknown; end?: unknown; text?: unknown }>;
  error?: { message?: string };
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new ProviderConfigurationError("OPENAI_API_KEY is not configured on the server.");
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: "Send a valid multipart form with an `audio` file." }, { status: 422 });
    }
    const audio = form.get("audio");
    if (!(audio instanceof File)) {
      return NextResponse.json({ error: "Send a captured audio file in the `audio` field." }, { status: 422 });
    }
    if (audio.size === 0 || audio.size > 25 * 1024 * 1024) {
      return NextResponse.json({ error: "Keep captured audio between 1 byte and 25 MB." }, { status: 422 });
    }

    const upstreamForm = new FormData();
    upstreamForm.append("file", audio, audio.name || "lecture-audio.webm");
    upstreamForm.append("model", process.env.DEICTIC_TRANSCRIBE_MODEL ?? "gpt-transcribe");
    upstreamForm.append("response_format", "verbose_json");
    upstreamForm.append("timestamp_granularities[]", "segment");
    upstreamForm.append("language", "en");
    const upstream = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstreamForm,
    });
    const payload = await upstream.json() as OpenAITranscriptionPayload;
    if (!upstream.ok) throw new Error(payload.error?.message ?? `Transcription provider request failed (${upstream.status}).`);
    if (typeof payload.text !== "string") throw new Error("The transcription provider returned no transcript text.");
    const segments: TranscriptSegment[] = (payload.segments ?? []).flatMap((segment, index) => {
      if (typeof segment.start !== "number" || typeof segment.end !== "number" || typeof segment.text !== "string") return [];
      return [{
        id: typeof segment.id === "number" ? segment.id : index,
        startMs: Math.max(0, Math.round(segment.start * 1000)),
        endMs: Math.max(0, Math.round(segment.end * 1000)),
        text: segment.text.trim(),
      }];
    });
    const result: LiveTranscriptionResult = {
      provider: "openai",
      model: process.env.DEICTIC_TRANSCRIBE_MODEL ?? "gpt-transcribe",
      text: payload.text,
      segments,
    };
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ProviderConfigurationError) {
      return NextResponse.json({ error: "Live transcription is not configured for this deployment.", code: "provider_not_configured", detail: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Live transcription failed.", detail: error instanceof Error ? error.message : "The transcription request failed." }, { status: 502 });
  }
}
