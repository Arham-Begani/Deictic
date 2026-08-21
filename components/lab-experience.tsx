"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { energyFixture } from "@/data/energy-fixture";
import { calculateProofMetrics, detectCaptionReferences, detectDeicticPhrases, resolveFixture } from "@/lib/deictic";
import type { AnalysisFrame, Caption, LectureFixture, LiveAnalysisResult, LiveTranscriptionResult, ProofMetrics, Reference, ResolutionResult, TranscriptSegment, VisualTarget } from "@/lib/types";
import { LectureFrame } from "@/components/lecture-frame";
import { LiveFrame } from "@/components/live-frame";
import { formatTime, ReferenceInspector } from "@/components/reference-inspector";

type LabMode = "energy" | "upload";
type ProcessStatus = "idle" | "processing" | "ready" | "error";
type DiagnosticLevel = "pass" | "warn" | "error";

type CustomDiagnostic = {
  level: DiagnosticLevel;
  title: string;
  detail: string;
};

function findActiveCaption(fixture: LectureFixture, timeMs: number) {
  return fixture.captions.find((caption) => timeMs >= caption.startMs && timeMs <= caption.endMs) ?? fixture.captions.reduce((nearest, caption) => Math.abs(caption.startMs - timeMs) < Math.abs(nearest.startMs - timeMs) ? caption : nearest, fixture.captions[0]);
}

function findNearestFrame(fixture: LectureFixture, timeMs: number) {
  return fixture.frames.reduce((nearest, frame) => Math.abs(frame.timeMs - timeMs) < Math.abs(nearest.timeMs - timeMs) ? frame : nearest, fixture.frames[0]);
}

function renderResolvedCaption(fixture: LectureFixture, caption: Caption, resolutions: Map<string, ResolutionResult>, onReferenceClick: (reference: Reference) => void) {
  const reference = detectCaptionReferences(caption, fixture.references)[0];
  if (!reference) return caption.text;
  const resolution = resolutions.get(reference.id);
  const phraseStart = caption.text.toLocaleLowerCase().indexOf(reference.phrase.toLocaleLowerCase());
  if (phraseStart < 0 || !resolution?.targetId) return caption.text;
  const target = fixture.targets.find((candidate) => candidate.id === resolution.targetId);
  const phraseEnd = phraseStart + reference.phrase.length;
  return <>{caption.text.slice(0, phraseStart)}<button type="button" className="caption-reference" onClick={() => onReferenceClick(reference)} aria-label={`Resolve ${reference.phrase} to ${target?.label ?? "target"}`}>{reference.phrase.toLocaleUpperCase()} → {target?.label ?? "target"}</button>{caption.text.slice(phraseEnd)}</>;
}

function readVideoMetadata(url: string) {
  return new Promise<number>((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => resolve(Number.isFinite(video.duration) ? video.duration * 1000 : 0);
    video.onerror = () => reject(new Error("The browser could not read this video metadata."));
    video.src = url;
  });
}

function wait(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

async function extractVideoFrames(url: string, durationMs: number): Promise<AnalysisFrame[]> {
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = url;
  video.load();
  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("The browser could not decode this video for frame extraction."));
  });
  if (!video.videoWidth || !video.videoHeight) throw new Error("The video has no readable visual track.");
  const canvas = document.createElement("canvas");
  const width = Math.min(960, video.videoWidth);
  const height = Math.max(1, Math.round(video.videoHeight * (width / video.videoWidth)));
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser could not create a frame extraction canvas.");
  const durationSeconds = durationMs / 1000;
  const sampleFractions = [0.12, 0.32, 0.52, 0.72, 0.9];
  const frames: AnalysisFrame[] = [];
  for (const [index, fraction] of sampleFractions.entries()) {
    const timeSeconds = Math.max(0, Math.min(Math.max(0, durationSeconds - 0.08), durationSeconds * fraction));
    await new Promise<void>((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error("The browser could not seek to a representative video frame."));
      video.currentTime = timeSeconds;
    });
    context.drawImage(video, 0, 0, width, height);
    frames.push({
      id: `upload-frame-${index + 1}`,
      timeMs: Math.round(timeSeconds * 1000),
      title: `Extracted frame ${index + 1}`,
      imageDataUrl: canvas.toDataURL("image/jpeg", 0.72),
    });
  }
  return frames;
}

async function captureVideoAudio(url: string): Promise<Blob> {
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.volume = 0;
  video.playsInline = true;
  video.src = url;
  video.load();
  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("The browser could not decode this video for audio capture."));
  });
  const captureStream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
  if (!captureStream) throw new Error("This browser cannot capture a local video's audio track.");
  const stream = captureStream.call(video);
  const audioTracks = stream.getAudioTracks();
  if (audioTracks.length === 0) throw new Error("This video has no readable audio track.");
  const audioStream = new MediaStream(audioTracks);
  const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((candidate) => MediaRecorder.isTypeSupported(candidate));
  const recorder = new MediaRecorder(audioStream, mimeType ? { mimeType } : undefined);
  const chunks: BlobPart[] = [];
  return new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
    recorder.onerror = () => reject(new Error("The browser could not capture the video's audio track."));
    recorder.onstop = () => {
      audioStream.getTracks().forEach((track) => track.stop());
      resolve(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
    };
    video.onended = () => { if (recorder.state === "recording") recorder.stop(); };
    recorder.start();
    video.play().catch(() => reject(new Error("The browser blocked local audio capture. Press play and try again.")));
  });
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DiagnosticRow({ diagnostic }: { diagnostic: CustomDiagnostic }) {
  return <div className={`diagnostic-row diagnostic-${diagnostic.level}`}><span className="diagnostic-icon" aria-hidden="true">{diagnostic.level === "pass" ? "✓" : diagnostic.level === "warn" ? "!" : "×"}</span><div><strong>{diagnostic.title}</strong><span>{diagnostic.detail}</span></div></div>;
}

function renderLiveResolvedCaption(caption: string, analysis: LiveAnalysisResult, onReferenceClick: (targetId: string, frameTimeMs: number) => void) {
  const resolution = analysis.resolutions.find((candidate) => candidate.targetId);
  if (!resolution?.targetId) return caption;
  const target = analysis.targets.find((candidate) => candidate.id === resolution.targetId);
  const phraseStart = caption.toLocaleLowerCase().indexOf(resolution.phrase.toLocaleLowerCase());
  if (!target || phraseStart < 0) return caption;
  const phraseEnd = phraseStart + resolution.phrase.length;
  return <>{caption.slice(0, phraseStart)}<button type="button" className="caption-reference" onClick={() => onReferenceClick(target.id, target.frameTimeMs)} aria-label={`Resolve ${resolution.phrase} to ${target.label}`}>{resolution.phrase.toLocaleUpperCase()} → {target.label}</button>{caption.slice(phraseEnd)}</>;
}

export function LabExperience() {
  const [mode, setMode] = useState<LabMode>("energy");
  const [energyTimeMs, setEnergyTimeMs] = useState(24000);
  const [energyHighlightedTargetId, setEnergyHighlightedTargetId] = useState<string | null>("energy-voltage-equation");
  const [energyLastRun, setEnergyLastRun] = useState<ProofMetrics | null>(null);
  const [energyRunCount, setEnergyRunCount] = useState(0);
  const [energyIsRunning, setEnergyIsRunning] = useState(false);
  const [mediaName, setMediaName] = useState<string | null>(null);
  const [mediaSize, setMediaSize] = useState<number | null>(null);
  const [mediaDurationMs, setMediaDurationMs] = useState<number | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [processStatus, setProcessStatus] = useState<ProcessStatus>("idle");
  const [processStep, setProcessStep] = useState("Choose a short local video to begin.");
  const [processError, setProcessError] = useState<string | null>(null);
  const [customCaption, setCustomCaption] = useState("Now this becomes negative.");
  const [customDiagnostics, setCustomDiagnostics] = useState<CustomDiagnostic[] | null>(null);
  const [isAnalyzingCaption, setIsAnalyzingCaption] = useState(false);
  const [uploadFrames, setUploadFrames] = useState<AnalysisFrame[]>([]);
  const [uploadAnalysis, setUploadAnalysis] = useState<LiveAnalysisResult | null>(null);
  const [uploadTimeMs, setUploadTimeMs] = useState(0);
  const [uploadHighlightedTargetId, setUploadHighlightedTargetId] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<LiveTranscriptionResult | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const processRequestId = useRef(0);

  const energyMetrics = useMemo(() => calculateProofMetrics(energyFixture), []);
  const energyResolutions = useMemo(() => new Map(resolveFixture(energyFixture).map((result) => [result.referenceId, result])), []);
  const energyCaption = findActiveCaption(energyFixture, energyTimeMs);
  const energyReferences = detectCaptionReferences(energyCaption, energyFixture.references);
  const energyReference = energyFixture.references.find((reference) => reference.id === energyReferences[0]?.id) ?? null;
  const energyResolution = energyReference ? energyResolutions.get(energyReference.id) ?? null : null;
  const energyTarget = energyResolution?.targetId ? energyFixture.targets.find((target) => target.id === energyResolution.targetId) ?? null : null;
  const energyFrame = findNearestFrame(energyFixture, energyTimeMs);

  useEffect(() => () => {
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
  }, [mediaUrl]);

  const selectEnergyReference = (reference: Reference) => {
    const resolution = energyResolutions.get(reference.id);
    setEnergyTimeMs(reference.frameTimeMs);
    setEnergyHighlightedTargetId(resolution?.targetId ?? null);
  };

  const selectEnergyCaption = (caption: Caption) => {
    const reference = energyFixture.references.find((item) => caption.references.includes(item.id));
    setEnergyTimeMs((caption.startMs + caption.endMs) / 2);
    if (reference) selectEnergyReference(reference);
  };

  const runEnergyVerification = () => {
    setEnergyIsRunning(true);
    window.setTimeout(() => {
      setEnergyLastRun(calculateProofMetrics(energyFixture));
      setEnergyRunCount((count) => count + 1);
      setEnergyIsRunning(false);
    }, 380);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const requestId = processRequestId.current + 1;
    processRequestId.current = requestId;
    setMediaName(file.name);
    setMediaSize(file.size);
    setMediaDurationMs(null);
    setMediaUrl(null);
    setCustomDiagnostics(null);
    setUploadFrames([]);
    setUploadAnalysis(null);
    setUploadTimeMs(0);
    setUploadHighlightedTargetId(null);
    setTranscription(null);
    setProcessError(null);
    if (!file.type.startsWith("video/")) {
      setProcessStatus("error");
      setProcessStep("Upload rejected.");
      setProcessError("Choose a video file such as MP4 or WebM. This sandbox does not accept audio-only or document files.");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setProcessStatus("error");
      setProcessStep("Upload rejected.");
      setProcessError("Keep the local video under 100 MB so the browser can process it without an upload service.");
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setMediaUrl(nextUrl);
    setProcessStatus("processing");
    setProcessStep("Validating local video…");
    await wait(220);
    if (requestId !== processRequestId.current) return;
    try {
      setProcessStep("Reading duration and browser metadata…");
      const duration = await readVideoMetadata(nextUrl);
      if (requestId !== processRequestId.current) return;
      if (duration <= 0) throw new Error("The browser returned no usable video duration.");
      if (duration > 10 * 60 * 1000) throw new Error("Keep custom videos under 10 minutes for this local sandbox.");
      setMediaDurationMs(duration);
      await wait(220);
      if (requestId !== processRequestId.current) return;
      setProcessStep("Extracting representative frames locally…");
      const frames = await extractVideoFrames(nextUrl, duration);
      if (requestId !== processRequestId.current) return;
      setUploadFrames(frames);
      setUploadTimeMs(frames[0]?.timeMs ?? 0);
      setProcessStatus("ready");
      setProcessStep("Frames ready. Run live visual analysis when your server provider is configured.");
    } catch (error) {
      if (requestId !== processRequestId.current) return;
      setMediaDurationMs(null);
      setProcessStatus("error");
      setProcessStep("Could not extract video frames.");
      setProcessError(error instanceof Error ? error.message : "The browser could not process this file.");
    }
  };

  const transcribeVideo = async () => {
    if (!mediaUrl || processStatus !== "ready") {
      setCustomDiagnostics([{ level: "error", title: "No ready video", detail: "Upload and process a video before capturing its audio." }]);
      return;
    }
    setIsTranscribing(true);
    setCustomDiagnostics(null);
    try {
      const audio = await captureVideoAudio(mediaUrl);
      const form = new FormData();
      form.append("audio", audio, "lecture-audio.webm");
      const response = await fetch("/api/transcribe", { method: "POST", body: form });
      const payload = await response.json() as LiveTranscriptionResult & { error?: string; detail?: string };
      if (!response.ok) throw new Error(payload.detail || payload.error || "The transcription provider rejected the request.");
      setTranscription(payload);
      setCustomCaption(payload.text);
      setCustomDiagnostics([
        { level: "pass", title: "Timestamped transcript returned", detail: `${payload.provider} / ${payload.model} · ${payload.segments.length} segment${payload.segments.length === 1 ? "" : "s"}` },
        { level: "pass", title: "Caption editor updated", detail: "Review the transcript, then run Analyze caption to resolve visual references against the extracted frames." },
      ]);
    } catch (error) {
      setCustomDiagnostics([{ level: "error", title: "Live transcription unavailable", detail: error instanceof Error ? error.message : "The server-side transcription request failed." }]);
    } finally {
      setIsTranscribing(false);
    }
  };

  const legacyAnalyzeCustomCaption = () => {
    setIsAnalyzingCaption(true);
    setCustomDiagnostics(null);
    window.setTimeout(() => {
      const phrases = detectDeicticPhrases(customCaption);
      const diagnostics: CustomDiagnostic[] = [];
      if (customCaption.trim().length === 0) {
        diagnostics.push({ level: "error", title: "Caption is empty", detail: "Add a caption sentence before running deictic detection." });
      } else if (phrases.length === 0) {
        diagnostics.push({ level: "warn", title: "No deictic phrase detected", detail: "The detector found no visual-reference phrase in this caption." });
      } else {
        diagnostics.push({ level: "pass", title: `${phrases.length} deictic phrase${phrases.length === 1 ? "" : "s"} detected`, detail: phrases.map((phrase) => `“${phrase}”`).join(", ") });
      }
      if (processStatus === "ready" && mediaDurationMs) {
        diagnostics.push({ level: "pass", title: "Local media is readable", detail: `${mediaName ?? "Video"} · ${formatTime(mediaDurationMs)}` });
      } else {
        diagnostics.push({ level: "error", title: "No processed video target space", detail: "Upload and process a video before attempting visual reference resolution." });
      }
      if (phrases.length > 0) {
        diagnostics.push({ level: "warn", title: "Legacy analysis path unused", detail: "The active upload path uses the server-side provider and never substitutes a fixture result." });
      }
      setCustomDiagnostics(diagnostics);
      setIsAnalyzingCaption(false);
    }, 360);
  };

  const analyzeCustomCaptionLive = async () => {
    setIsAnalyzingCaption(true);
    setCustomDiagnostics(null);
    setUploadAnalysis(null);
    setUploadHighlightedTargetId(null);
    const phrases = detectDeicticPhrases(customCaption);
    const diagnostics: CustomDiagnostic[] = [];
    if (customCaption.trim().length === 0) {
      diagnostics.push({ level: "error", title: "Caption is empty", detail: "Add a caption sentence before running deictic detection." });
      setCustomDiagnostics(diagnostics);
      setIsAnalyzingCaption(false);
      return;
    }
    if (phrases.length === 0) {
      diagnostics.push({ level: "warn", title: "No deictic phrase detected", detail: "The detector found no visual-reference phrase in this caption. The provider will still inventory visible STEM targets." });
    } else {
      diagnostics.push({ level: "pass", title: `${phrases.length} deictic phrase${phrases.length === 1 ? "" : "s"} detected`, detail: phrases.map((phrase) => `\"${phrase}\"`).join(", ") });
    }
    if (processStatus !== "ready" || !mediaDurationMs || uploadFrames.length === 0) {
      diagnostics.push({ level: "error", title: "No extracted video frames", detail: "Upload and process a video before attempting visual reference resolution." });
      setCustomDiagnostics(diagnostics);
      setIsAnalyzingCaption(false);
      return;
    }
    diagnostics.push({ level: "pass", title: "Local media is readable", detail: `${mediaName ?? "Video"} Â· ${formatTime(mediaDurationMs)} Â· ${uploadFrames.length} representative frames` });
    try {
      const response = await fetch("/api/analyze-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption: customCaption, frames: uploadFrames }),
      });
      const payload = await response.json() as LiveAnalysisResult & { error?: string; detail?: string };
      if (!response.ok) throw new Error(payload.detail || payload.error || "The live vision provider rejected the request.");
      setUploadAnalysis(payload);
      const firstResolution = payload.resolutions.find((resolution) => resolution.targetId);
      if (firstResolution?.targetId) {
        setUploadHighlightedTargetId(firstResolution.targetId);
        const target = payload.targets.find((candidate) => candidate.id === firstResolution.targetId);
        if (target) setUploadTimeMs(target.frameTimeMs);
      }
      diagnostics.push({ level: "pass", title: `Live visual analysis returned ${payload.targets.length} target${payload.targets.length === 1 ? "" : "s"}`, detail: `${payload.provider} / ${payload.model}. Target boxes came from the server-side vision response.` });
      if (phrases.length > 0) {
        const resolved = payload.resolutions.filter((resolution) => resolution.targetId).length;
        diagnostics.push({ level: resolved === phrases.length ? "pass" : "warn", title: `${resolved}/${phrases.length} phrase${phrases.length === 1 ? "" : "s"} linked`, detail: "Unlinked phrases remain explicit rather than being assigned a guessed target." });
      }
    } catch (error) {
      diagnostics.push({ level: "error", title: "Live visual analysis unavailable", detail: error instanceof Error ? error.message : "The server-side vision request failed." });
    } finally {
      setCustomDiagnostics(diagnostics);
      setIsAnalyzingCaption(false);
    }
  };

  return <main className="lab-main">
    <section className="lab-intro" aria-labelledby="lab-title"><div><div className="eyebrow">Extension lab / bounded P2 features</div><h1 id="lab-title" className="display">Test the edges without hiding the boundary.</h1><p>Explore a second STEM domain and a real upload analysis path. Frames are extracted in the browser; the server-side vision provider returns structured targets only when configured.</p></div><span className="lab-boundary-chip">Frames stay local until analysis</span></section>
    <section className="lab-switcher panel" aria-label="Lab mode selector"><button type="button" className={mode === "energy" ? "is-active" : ""} onClick={() => setMode("energy")}>Energy domain <small>seeded + resolved</small></button><button type="button" className={mode === "upload" ? "is-active" : ""} onClick={() => setMode("upload")}>Custom video <small>local sandbox</small></button></section>

    {mode === "energy" ? <div className="lab-grid">
      <div className="lab-primary-column">
        <section className="panel frame-panel" aria-labelledby="energy-frame-title"><div className="panel-header"><div className="panel-title" id="energy-frame-title"><span className="panel-title-mark" aria-hidden="true" />Energy lecture frame</div><span className="panel-kicker">second seeded domain</span></div><LectureFrame frame={energyFrame} targets={energyFixture.targets} highlightedTargetId={energyHighlightedTargetId} /></section>
        <section className="panel lab-transcript" aria-labelledby="energy-transcript-title"><div className="panel-header"><div className="panel-title" id="energy-transcript-title"><span className="panel-title-mark" aria-hidden="true" />Energy transcript</div><span className="panel-kicker">{energyFixture.references.length} references indexed</span></div><div className="timeline-controls"><input className="scrubber" type="range" min="0" max={energyFixture.durationMs} step="500" value={energyTimeMs} onChange={(event) => { setEnergyTimeMs(Number(event.target.value)); setEnergyHighlightedTargetId(null); }} aria-label="Energy lecture timeline" /><span className="timecode mono">{formatTime(energyTimeMs)} / {formatTime(energyFixture.durationMs)}</span></div><div className="timeline-track lab-timeline-track" aria-label="Energy caption timeline">{energyFixture.captions.map((caption) => <button key={caption.id} type="button" className={`timeline-button${caption.id === energyCaption.id ? " is-active" : ""}`} style={{ left: `${(caption.startMs / energyFixture.durationMs) * 100}%` }} onClick={() => selectEnergyCaption(caption)}><span className="mono">{formatTime(caption.startMs)}</span><br />{caption.text}</button>)}</div><div className="caption-comparison"><div className="caption-card"><div className="caption-card-label"><span>Normal caption</span><span>speech only</span></div><p className="caption-text">“{energyCaption.text}”</p></div><div className="caption-card resolved"><div className="caption-card-label"><span>Deictic caption</span><span>reference linked</span></div><p className="caption-text">“{renderResolvedCaption(energyFixture, energyCaption, energyResolutions, selectEnergyReference)}”</p></div></div></section>
      </div>
      <aside className="lab-side-column"><ReferenceInspector reference={energyReference} resolution={energyResolution} target={energyTarget} /><section className="panel lab-proof" aria-labelledby="energy-proof-title"><div className="panel-header"><div className="panel-title" id="energy-proof-title"><span className="panel-title-mark" aria-hidden="true" />Energy verification</div><span className="panel-kicker">same proof engine</span></div><div className="proof-content"><div className="proof-metric"><span>References</span><strong>{(energyLastRun ?? energyMetrics).totalDeicticReferences}</strong></div><div className="proof-metric"><span>Baseline unresolved</span><strong className="baseline">{(energyLastRun ?? energyMetrics).baselineUnresolved}</strong></div><div className="proof-metric"><span>Deictic unresolved</span><strong className="good">{(energyLastRun ?? energyMetrics).deicticUnresolved}</strong></div><div className="proof-metric"><span>Correctly resolved</span><strong className="good">{(energyLastRun ?? energyMetrics).correctlyResolved}/{(energyLastRun ?? energyMetrics).totalDeicticReferences}</strong></div><button className="button button-primary lab-full-button" type="button" onClick={runEnergyVerification} disabled={energyIsRunning}>{energyIsRunning ? "Replaying energy fixture…" : energyRunCount > 0 ? `Run again (${energyRunCount} completed)` : "Run energy verification"}</button><p className="proof-status pending">Includes an `object` target for the battery source, plus equation, region, diagram, and term targets.</p></div></section><section className="panel diagnostics-panel" aria-labelledby="energy-diagnostics-title"><div className="panel-header"><div className="panel-title" id="energy-diagnostics-title"><span className="panel-title-mark" aria-hidden="true" />Resolution diagnostics</div><span className="panel-kicker">target health</span></div><div className="diagnostics-content">{energyFixture.references.map((reference) => { const resolution = energyResolutions.get(reference.id); const target = resolution?.targetId ? energyFixture.targets.find((candidate) => candidate.id === resolution.targetId) : null; const valid = target?.id === reference.targetId && target.frameTimeMs === reference.frameTimeMs; return <DiagnosticRow key={reference.id} diagnostic={valid ? { level: "pass", title: `${reference.phrase} → ${target?.label ?? "target"}`, detail: `${target?.type.replace("_", " ")} · ${formatTime(reference.frameTimeMs)} · ${Math.round((resolution?.confidence ?? 0) * 100)}% internal score` } : { level: "error", title: `${reference.phrase} unresolved`, detail: resolution?.reason ?? "No target returned." }} />; })}</div></section></aside>
    </div> : <CustomVideoSandbox mediaName={mediaName} mediaSize={mediaSize} mediaDurationMs={mediaDurationMs} mediaUrl={mediaUrl} processStatus={processStatus} processStep={processStep} processError={processError} customCaption={customCaption} setCustomCaption={setCustomCaption} customDiagnostics={customDiagnostics} isAnalyzingCaption={isAnalyzingCaption} uploadFrames={uploadFrames} uploadAnalysis={uploadAnalysis} uploadTimeMs={uploadTimeMs} uploadHighlightedTargetId={uploadHighlightedTargetId} setUploadTimeMs={setUploadTimeMs} setUploadHighlightedTargetId={setUploadHighlightedTargetId} transcription={transcription} isTranscribing={isTranscribing} onTranscribe={transcribeVideo} onFileChange={handleFileChange} onAnalyzeCaption={analyzeCustomCaptionLive} />}
  </main>;
}

function CustomVideoSandbox(props: CustomVideoSandboxProps) {
  return <>
    <LegacyCustomVideoSandbox {...props} />
    <LiveUploadAnalysis frames={props.uploadFrames} analysis={props.uploadAnalysis} timeMs={props.uploadTimeMs} highlightedTargetId={props.uploadHighlightedTargetId} setTimeMs={props.setUploadTimeMs} setHighlightedTargetId={props.setUploadHighlightedTargetId} caption={props.customCaption} transcription={props.transcription} isTranscribing={props.isTranscribing} onTranscribe={props.onTranscribe} />
  </>;
}

type LiveUploadAnalysisProps = {
  frames: AnalysisFrame[];
  analysis: LiveAnalysisResult | null;
  timeMs: number;
  highlightedTargetId: string | null;
  setTimeMs: (value: number) => void;
  setHighlightedTargetId: (value: string | null) => void;
  caption: string;
  transcription: LiveTranscriptionResult | null;
  isTranscribing: boolean;
  onTranscribe: () => void | Promise<void>;
};

function LiveUploadAnalysis({ frames, analysis, timeMs, highlightedTargetId, setTimeMs, setHighlightedTargetId, caption, transcription, isTranscribing, onTranscribe }: LiveUploadAnalysisProps) {
  const selectedFrame = frames.reduce<AnalysisFrame | null>((nearest, frame) => !nearest || Math.abs(frame.timeMs - timeMs) < Math.abs(nearest.timeMs - timeMs) ? frame : nearest, null);
  const selectReference = (targetId: string, frameTimeMs: number) => {
    setTimeMs(frameTimeMs);
    setHighlightedTargetId(targetId);
  };
  return <section className="panel live-analysis-panel" aria-labelledby="live-analysis-title"><div className="panel-header"><div className="panel-title" id="live-analysis-title"><span className="panel-title-mark" aria-hidden="true" />Live visual analysis</div><span className="panel-kicker">server provider / structured boxes</span></div><div className="live-transcription-bar"><div><strong>Speech → timestamped captions</strong><span>{transcription ? `${transcription.segments.length} timestamped segment${transcription.segments.length === 1 ? "" : "s"} loaded` : "Capture the video's audio track and transcribe it on the server."}</span></div><button className="button button-secondary" type="button" onClick={onTranscribe} disabled={isTranscribing}>{isTranscribing ? "Transcribing audio…" : transcription ? "Transcribe again" : "Transcribe video audio"}</button></div>{transcription ? <div className="transcript-segments">{transcription.segments.map((segment: TranscriptSegment) => <div key={segment.id}><span className="mono">{formatTime(segment.startMs)}</span><span>{segment.text}</span></div>)}</div> : null}{analysis ? <div className="live-analysis-content"><div className="live-provider-note"><span className="process-state-dot" aria-hidden="true" /><span><strong>{analysis.provider} / {analysis.model}</strong> returned {analysis.targets.length} visible target{analysis.targets.length === 1 ? "" : "s"} from {frames.length} extracted frames.</span></div><LiveFrame frame={selectedFrame} targets={analysis.targets} highlightedTargetId={highlightedTargetId} /><div className="live-frame-timeline" aria-label="Extracted frame timeline">{frames.map((frame) => <button key={frame.id} type="button" className={frame.id === selectedFrame?.id ? "is-active" : ""} onClick={() => { setTimeMs(frame.timeMs); setHighlightedTargetId(null); }}><span className="mono">{formatTime(frame.timeMs)}</span><span>{frame.title}</span></button>)}</div><div className="caption-comparison"><div className="caption-card"><div className="caption-card-label"><span>Entered caption</span><span>phrase detector</span></div><p className="caption-text">“{caption}”</p></div><div className="caption-card resolved"><div className="caption-card-label"><span>Resolved caption</span><span>click target</span></div><p className="caption-text">“{renderLiveResolvedCaption(caption, analysis, selectReference)}”</p></div></div><div className="live-resolution-list">{analysis.resolutions.length ? analysis.resolutions.map((resolution) => { const target = resolution.targetId ? analysis.targets.find((candidate) => candidate.id === resolution.targetId) : null; return <button key={`${resolution.phrase}-${resolution.targetId ?? "none"}`} type="button" className={`live-resolution-row${target?.id === highlightedTargetId ? " is-selected" : ""}`} onClick={() => target ? selectReference(target.id, target.frameTimeMs) : undefined} disabled={!target}><span className="mono">{resolution.phrase}</span><strong>{target?.label ?? "No confident target"}</strong><span>{Math.round(resolution.confidence * 100)}% · {resolution.reason}</span></button>; }) : <p className="custom-analysis-empty">No deictic phrases were detected in the entered caption.</p>}</div></div> : <div className="live-analysis-empty">{frames.length ? `${frames.length} representative frames are ready. Run “Analyze caption” to send them to the configured server-side vision provider.` : "Upload a video first. The browser will extract a small representative frame set before any live analysis request."}</div>}</section>;
}

type CustomVideoSandboxProps = {
  mediaName: string | null;
  mediaSize: number | null;
  mediaDurationMs: number | null;
  mediaUrl: string | null;
  processStatus: ProcessStatus;
  processStep: string;
  processError: string | null;
  customCaption: string;
  setCustomCaption: (value: string) => void;
  customDiagnostics: CustomDiagnostic[] | null;
  isAnalyzingCaption: boolean;
  uploadFrames: AnalysisFrame[];
  uploadAnalysis: LiveAnalysisResult | null;
  uploadTimeMs: number;
  uploadHighlightedTargetId: string | null;
  setUploadTimeMs: (value: number) => void;
  setUploadHighlightedTargetId: (value: string | null) => void;
  transcription: LiveTranscriptionResult | null;
  isTranscribing: boolean;
  onTranscribe: () => void | Promise<void>;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyzeCaption: () => void | Promise<void>;
};

function LegacyCustomVideoSandbox({ mediaName, mediaSize, mediaDurationMs, mediaUrl, processStatus, processStep, processError, customCaption, setCustomCaption, customDiagnostics, isAnalyzingCaption, onFileChange, onAnalyzeCaption }: CustomVideoSandboxProps) {
  return <div className="custom-lab-grid"><section className="panel custom-upload-panel" aria-labelledby="custom-upload-title"><div className="panel-header"><div className="panel-title" id="custom-upload-title"><span className="panel-title-mark" aria-hidden="true" />Custom short video</div><span className="panel-kicker">browser-local processing</span></div><div className="custom-upload-content"><label className="upload-dropzone" htmlFor="custom-video-input"><span className="upload-icon" aria-hidden="true">↑</span><strong>{mediaName ? "Choose a different video" : "Choose a video file"}</strong><span>MP4, WebM, or another browser-supported video · max 100 MB · max 10 minutes</span><input id="custom-video-input" type="file" accept="video/*" onChange={onFileChange} /></label><div className={`process-state process-${processStatus}`}><span className="process-state-dot" aria-hidden="true" /><div><strong>{processStep}</strong><span>{processStatus === "ready" && mediaName ? `${mediaName} · ${formatBytes(mediaSize ?? 0)}${mediaDurationMs ? ` · ${formatTime(mediaDurationMs)}` : ""}` : "Metadata-only. No file is uploaded to a server."}</span></div></div>{processError ? <div className="diagnostic-row diagnostic-error"><span className="diagnostic-icon" aria-hidden="true">×</span><div><strong>Processing error</strong><span>{processError}</span></div></div> : null}{mediaUrl && processStatus !== "error" ? <video className="custom-video-preview" controls preload="metadata" src={mediaUrl}><track kind="captions" /></video> : <div className="custom-video-empty">Your local lecture preview will appear here after a valid video is selected.</div>}</div></section><section className="panel custom-analysis-panel" aria-labelledby="custom-analysis-title"><div className="panel-header"><div className="panel-title" id="custom-analysis-title"><span className="panel-title-mark" aria-hidden="true" />Custom caption analysis</div><span className="panel-kicker">real detector / honest boundary</span></div><div className="custom-analysis-content"><label className="field-label" htmlFor="custom-caption">Caption sentence</label><textarea id="custom-caption" value={customCaption} onChange={(event) => setCustomCaption(event.target.value)} rows={4} placeholder="Type a caption containing this, that, here…" /><p className="field-help">The phrase detector runs locally against your text. Target resolution stays blocked until visual targets are annotated or extracted.</p><button className="button button-primary lab-full-button" type="button" onClick={onAnalyzeCaption} disabled={isAnalyzingCaption}>{isAnalyzingCaption ? "Analyzing caption…" : "Analyze caption"}</button>{customDiagnostics ? <div className="diagnostics-list">{customDiagnostics.map((diagnostic, index) => <DiagnosticRow key={`${diagnostic.title}-${index}`} diagnostic={diagnostic} />)}</div> : <div className="custom-analysis-empty">Run the analysis to see detected references, media readiness, and any honest blockers.</div>}</div></section></div>;
}
