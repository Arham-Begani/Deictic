"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { energyFixture } from "@/data/energy-fixture";
import { calculateProofMetrics, detectCaptionReferences, detectDeicticPhrases, resolveFixture } from "@/lib/deictic";
import type { Caption, LectureFixture, ProofMetrics, Reference, ResolutionResult, VisualTarget } from "@/lib/types";
import { LectureFrame } from "@/components/lecture-frame";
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

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DiagnosticRow({ diagnostic }: { diagnostic: CustomDiagnostic }) {
  return <div className={`diagnostic-row diagnostic-${diagnostic.level}`}><span className="diagnostic-icon" aria-hidden="true">{diagnostic.level === "pass" ? "✓" : diagnostic.level === "warn" ? "!" : "×"}</span><div><strong>{diagnostic.title}</strong><span>{diagnostic.detail}</span></div></div>;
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
      setProcessStep("Preparing a local frame timeline…");
      await wait(260);
      if (requestId !== processRequestId.current) return;
      setProcessStatus("ready");
      setProcessStep("Ready for manual reference review.");
    } catch (error) {
      if (requestId !== processRequestId.current) return;
      setMediaDurationMs(null);
      setProcessStatus("error");
      setProcessStep("Could not process video metadata.");
      setProcessError(error instanceof Error ? error.message : "The browser could not process this file.");
    }
  };

  const analyzeCustomCaption = () => {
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
        diagnostics.push({ level: "warn", title: "Automatic visual resolution is unavailable for uploads", detail: "This P2 sandbox detects speech references, but does not claim live transcription or vision-model target extraction." });
      }
      setCustomDiagnostics(diagnostics);
      setIsAnalyzingCaption(false);
    }, 360);
  };

  return <main className="lab-main">
    <section className="lab-intro" aria-labelledby="lab-title"><div><div className="eyebrow">Extension lab / bounded P2 features</div><h1 id="lab-title" className="display">Test the edges without hiding the boundary.</h1><p>Explore a second STEM domain and a local custom-video sandbox. Seeded fixtures use the full resolver; uploaded media is processed for browser metadata and caption diagnostics only.</p></div><span className="lab-boundary-chip">No upload leaves your browser</span></section>
    <section className="lab-switcher panel" aria-label="Lab mode selector"><button type="button" className={mode === "energy" ? "is-active" : ""} onClick={() => setMode("energy")}>Energy domain <small>seeded + resolved</small></button><button type="button" className={mode === "upload" ? "is-active" : ""} onClick={() => setMode("upload")}>Custom video <small>local sandbox</small></button></section>

    {mode === "energy" ? <div className="lab-grid">
      <div className="lab-primary-column">
        <section className="panel frame-panel" aria-labelledby="energy-frame-title"><div className="panel-header"><div className="panel-title" id="energy-frame-title"><span className="panel-title-mark" aria-hidden="true" />Energy lecture frame</div><span className="panel-kicker">second seeded domain</span></div><LectureFrame frame={energyFrame} targets={energyFixture.targets} highlightedTargetId={energyHighlightedTargetId} /></section>
        <section className="panel lab-transcript" aria-labelledby="energy-transcript-title"><div className="panel-header"><div className="panel-title" id="energy-transcript-title"><span className="panel-title-mark" aria-hidden="true" />Energy transcript</div><span className="panel-kicker">{energyFixture.references.length} references indexed</span></div><div className="timeline-controls"><input className="scrubber" type="range" min="0" max={energyFixture.durationMs} step="500" value={energyTimeMs} onChange={(event) => { setEnergyTimeMs(Number(event.target.value)); setEnergyHighlightedTargetId(null); }} aria-label="Energy lecture timeline" /><span className="timecode mono">{formatTime(energyTimeMs)} / {formatTime(energyFixture.durationMs)}</span></div><div className="timeline-track lab-timeline-track" aria-label="Energy caption timeline">{energyFixture.captions.map((caption) => <button key={caption.id} type="button" className={`timeline-button${caption.id === energyCaption.id ? " is-active" : ""}`} style={{ left: `${(caption.startMs / energyFixture.durationMs) * 100}%` }} onClick={() => selectEnergyCaption(caption)}><span className="mono">{formatTime(caption.startMs)}</span><br />{caption.text}</button>)}</div><div className="caption-comparison"><div className="caption-card"><div className="caption-card-label"><span>Normal caption</span><span>speech only</span></div><p className="caption-text">“{energyCaption.text}”</p></div><div className="caption-card resolved"><div className="caption-card-label"><span>Deictic caption</span><span>reference linked</span></div><p className="caption-text">“{renderResolvedCaption(energyFixture, energyCaption, energyResolutions, selectEnergyReference)}”</p></div></div></section>
      </div>
      <aside className="lab-side-column"><ReferenceInspector reference={energyReference} resolution={energyResolution} target={energyTarget} /><section className="panel lab-proof" aria-labelledby="energy-proof-title"><div className="panel-header"><div className="panel-title" id="energy-proof-title"><span className="panel-title-mark" aria-hidden="true" />Energy verification</div><span className="panel-kicker">same proof engine</span></div><div className="proof-content"><div className="proof-metric"><span>References</span><strong>{(energyLastRun ?? energyMetrics).totalDeicticReferences}</strong></div><div className="proof-metric"><span>Baseline unresolved</span><strong className="baseline">{(energyLastRun ?? energyMetrics).baselineUnresolved}</strong></div><div className="proof-metric"><span>Deictic unresolved</span><strong className="good">{(energyLastRun ?? energyMetrics).deicticUnresolved}</strong></div><div className="proof-metric"><span>Correctly resolved</span><strong className="good">{(energyLastRun ?? energyMetrics).correctlyResolved}/{(energyLastRun ?? energyMetrics).totalDeicticReferences}</strong></div><button className="button button-primary lab-full-button" type="button" onClick={runEnergyVerification} disabled={energyIsRunning}>{energyIsRunning ? "Replaying energy fixture…" : energyRunCount > 0 ? `Run again (${energyRunCount} completed)` : "Run energy verification"}</button><p className="proof-status pending">Includes an `object` target for the battery source, plus equation, region, diagram, and term targets.</p></div></section><section className="panel diagnostics-panel" aria-labelledby="energy-diagnostics-title"><div className="panel-header"><div className="panel-title" id="energy-diagnostics-title"><span className="panel-title-mark" aria-hidden="true" />Resolution diagnostics</div><span className="panel-kicker">target health</span></div><div className="diagnostics-content">{energyFixture.references.map((reference) => { const resolution = energyResolutions.get(reference.id); const target = resolution?.targetId ? energyFixture.targets.find((candidate) => candidate.id === resolution.targetId) : null; const valid = target?.id === reference.targetId && target.frameTimeMs === reference.frameTimeMs; return <DiagnosticRow key={reference.id} diagnostic={valid ? { level: "pass", title: `${reference.phrase} → ${target?.label ?? "target"}`, detail: `${target?.type.replace("_", " ")} · ${formatTime(reference.frameTimeMs)} · ${Math.round((resolution?.confidence ?? 0) * 100)}% internal score` } : { level: "error", title: `${reference.phrase} unresolved`, detail: resolution?.reason ?? "No target returned." }} />; })}</div></section></aside>
    </div> : <CustomVideoSandbox mediaName={mediaName} mediaSize={mediaSize} mediaDurationMs={mediaDurationMs} mediaUrl={mediaUrl} processStatus={processStatus} processStep={processStep} processError={processError} customCaption={customCaption} setCustomCaption={setCustomCaption} customDiagnostics={customDiagnostics} isAnalyzingCaption={isAnalyzingCaption} onFileChange={handleFileChange} onAnalyzeCaption={analyzeCustomCaption} />}
  </main>;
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
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyzeCaption: () => void;
};

function CustomVideoSandbox({ mediaName, mediaSize, mediaDurationMs, mediaUrl, processStatus, processStep, processError, customCaption, setCustomCaption, customDiagnostics, isAnalyzingCaption, onFileChange, onAnalyzeCaption }: CustomVideoSandboxProps) {
  return <div className="custom-lab-grid"><section className="panel custom-upload-panel" aria-labelledby="custom-upload-title"><div className="panel-header"><div className="panel-title" id="custom-upload-title"><span className="panel-title-mark" aria-hidden="true" />Custom short video</div><span className="panel-kicker">browser-local processing</span></div><div className="custom-upload-content"><label className="upload-dropzone" htmlFor="custom-video-input"><span className="upload-icon" aria-hidden="true">↑</span><strong>{mediaName ? "Choose a different video" : "Choose a video file"}</strong><span>MP4, WebM, or another browser-supported video · max 100 MB · max 10 minutes</span><input id="custom-video-input" type="file" accept="video/*" onChange={onFileChange} /></label><div className={`process-state process-${processStatus}`}><span className="process-state-dot" aria-hidden="true" /><div><strong>{processStep}</strong><span>{processStatus === "ready" && mediaName ? `${mediaName} · ${formatBytes(mediaSize ?? 0)}${mediaDurationMs ? ` · ${formatTime(mediaDurationMs)}` : ""}` : "Metadata-only. No file is uploaded to a server."}</span></div></div>{processError ? <div className="diagnostic-row diagnostic-error"><span className="diagnostic-icon" aria-hidden="true">×</span><div><strong>Processing error</strong><span>{processError}</span></div></div> : null}{mediaUrl && processStatus !== "error" ? <video className="custom-video-preview" controls preload="metadata" src={mediaUrl}><track kind="captions" /></video> : <div className="custom-video-empty">Your local lecture preview will appear here after a valid video is selected.</div>}</div></section><section className="panel custom-analysis-panel" aria-labelledby="custom-analysis-title"><div className="panel-header"><div className="panel-title" id="custom-analysis-title"><span className="panel-title-mark" aria-hidden="true" />Custom caption analysis</div><span className="panel-kicker">real detector / honest boundary</span></div><div className="custom-analysis-content"><label className="field-label" htmlFor="custom-caption">Caption sentence</label><textarea id="custom-caption" value={customCaption} onChange={(event) => setCustomCaption(event.target.value)} rows={4} placeholder="Type a caption containing this, that, here…" /><p className="field-help">The phrase detector runs locally against your text. Target resolution stays blocked until visual targets are annotated or extracted.</p><button className="button button-primary lab-full-button" type="button" onClick={onAnalyzeCaption} disabled={isAnalyzingCaption}>{isAnalyzingCaption ? "Analyzing caption…" : "Analyze caption"}</button>{customDiagnostics ? <div className="diagnostics-list">{customDiagnostics.map((diagnostic, index) => <DiagnosticRow key={`${diagnostic.title}-${index}`} diagnostic={diagnostic} />)}</div> : <div className="custom-analysis-empty">Run the analysis to see detected references, media readiness, and any honest blockers.</div>}</div></section></div>;
}
