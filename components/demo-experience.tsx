"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adversarialFixture, lectureFixture } from "@/data/fixture";
import {
  calculateProofMetrics,
  checkGeometry,
  detectCaptionReferences,
  resolveFixture,
  runAdversarialVerification,
} from "@/lib/deictic";
import type { AdversarialResult, BBox, Caption, GeometryCheck, ProofMetrics, Reference, ResolutionResult } from "@/lib/types";
import { LectureFrame } from "@/components/lecture-frame";
import { formatTime, ReferenceInspector } from "@/components/reference-inspector";
import { ProofPanel } from "@/components/proof-panel";

function PlayIcon({ playing }: { playing: boolean }) {
  return playing
    ? <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M3 2.5h3v9H3zM8 2.5h3v9H8z" fill="currentColor" /></svg>
    : <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M4 2.4 11 7l-7 4.6V2.4Z" fill="currentColor" /></svg>;
}

function findActiveCaption(captions: Caption[], timeMs: number) {
  return (
    captions.find((caption) => timeMs >= caption.startMs && timeMs <= caption.endMs) ??
    captions.reduce((nearest, caption) =>
      Math.abs(caption.startMs - timeMs) < Math.abs(nearest.startMs - timeMs) ? caption : nearest, captions[0])
  );
}

function findNearestFrame(timeMs: number) {
  return lectureFixture.frames.reduce((nearest, frame) =>
    Math.abs(frame.timeMs - timeMs) < Math.abs(nearest.timeMs - timeMs) ? frame : nearest, lectureFixture.frames[0]);
}

function ResolvedCaption({
  caption,
  resolutions,
  onReferenceClick,
}: {
  caption: Caption;
  resolutions: Map<string, ResolutionResult>;
  onReferenceClick: (reference: Reference) => void;
}) {
  const detected = detectCaptionReferences(caption, lectureFixture.references);
  const reference = detected[0];
  const resolution = reference ? resolutions.get(reference.id) : undefined;
  if (!reference || !resolution?.targetId) return <>{caption.text}</>;

  const phraseStart = caption.text.toLocaleLowerCase().indexOf(reference.phrase.toLocaleLowerCase());
  if (phraseStart < 0) return <>{caption.text}</>;
  const phraseEnd = phraseStart + reference.phrase.length;
  const target = lectureFixture.targets.find((candidate) => candidate.id === resolution.targetId);
  const label = target?.label ?? "unresolved target";

  return (
    <>
      {caption.text.slice(0, phraseStart)}
      <button
        type="button"
        className="caption-reference"
        onClick={() => onReferenceClick(reference)}
        aria-label={`Resolve ${reference.phrase} to ${label}`}
      >
        {reference.phrase.toLocaleUpperCase()} → {label}
      </button>
      {caption.text.slice(phraseEnd)}
    </>
  );
}

export function DemoExperience() {
  const [currentTimeMs, setCurrentTimeMs] = useState(30000);
  const [isPlaying, setIsPlaying] = useState(false);
  const [highlightedTargetId, setHighlightedTargetId] = useState<string | null>("target-negative-term");
  const [lastRun, setLastRun] = useState<ProofMetrics | null>(null);
  const [verificationHistory, setVerificationHistory] = useState<ProofMetrics[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [adversarialResult, setAdversarialResult] = useState<AdversarialResult | null>(null);
  const [isRunningAdversarial, setIsRunningAdversarial] = useState(false);
  const [geometry, setGeometry] = useState<GeometryCheck[]>([]);

  const fixtureMetrics = useMemo(() => calculateProofMetrics(lectureFixture), []);
  const resolutions = useMemo(
    () => new Map(resolveFixture(lectureFixture).map((result) => [result.referenceId, result])),
    [],
  );

  const currentCaption = findActiveCaption(lectureFixture.captions, currentTimeMs);
  const currentReference = detectCaptionReferences(currentCaption, lectureFixture.references)[0] ?? null;
  const currentResolution = currentReference ? resolutions.get(currentReference.id) ?? null : null;
  const inspectorTarget = currentResolution?.targetId
    ? lectureFixture.targets.find((target) => target.id === currentResolution.targetId) ?? null
    : null;
  const frame = findNearestFrame(currentTimeMs);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentTimeMs((time) => {
        const next = time + 500;
        if (next >= lectureFixture.durationMs) setIsPlaying(false);
        return Math.min(next, lectureFixture.durationMs);
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  // Compare the boxes the browser actually rendered against the annotation.
  const handleMeasure = useCallback((boxes: Map<string, BBox>) => {
    const frameTargets = lectureFixture.targets.filter((target) => boxes.has(target.id));
    if (frameTargets.length === 0) return;
    setGeometry((previous) => {
      const merged = new Map(previous.map((check) => [check.targetId, check]));
      for (const check of checkGeometry(frameTargets, boxes)) merged.set(check.targetId, check);
      return [...merged.values()];
    });
  }, []);

  const selectReference = (reference: Reference) => {
    const resolution = resolutions.get(reference.id);
    setCurrentTimeMs(reference.frameTimeMs);
    setHighlightedTargetId(resolution?.targetId ?? null);
  };

  const selectCaption = (caption: Caption) => {
    const reference = lectureFixture.references.find((item) => caption.references.includes(item.id));
    setCurrentTimeMs((caption.startMs + caption.endMs) / 2);
    if (reference) selectReference(reference);
  };

  const runVerification = () => {
    setIsVerifying(true);
    window.setTimeout(() => {
      const result = calculateProofMetrics(lectureFixture);
      setLastRun(result);
      setVerificationHistory((history) => [result, ...history].slice(0, 4));
      setIsVerifying(false);
    }, 420);
  };

  const runAdversarial = () => {
    setIsRunningAdversarial(true);
    window.setTimeout(() => {
      const reference = lectureFixture.references.find((item) => item.id === adversarialFixture.referenceId);
      const caption = lectureFixture.captions.find((item) => item.references.includes(adversarialFixture.referenceId));
      setAdversarialResult(runAdversarialVerification(adversarialFixture, reference, caption?.text ?? ""));
      setIsRunningAdversarial(false);
    }, 420);
  };

  return (
    <main>
      <section className="demo-intro" aria-labelledby="demo-title">
        <div>
          <div className="eyebrow">Public fixture / proof-first demo</div>
          <h1 id="demo-title" className="display">Make the missing referent visible.</h1>
          <p>
            {lectureFixture.subtitle}. Start with the highlighted <span className="mono">this</span> in the caption, then
            click it to trace the exact target the resolver chose — and the ones it rejected.
          </p>
        </div>
        <div className="fixture-meta">
          <span className="live-chip">Ready</span>
          <span className="mono">{lectureFixture.title}</span>
        </div>
      </section>

      <div className="demo-layout">
        <div className="demo-main-column">
          <section className="panel frame-panel" aria-labelledby="lecture-title">
            <div className="panel-header">
              <div className="panel-title" id="lecture-title"><span className="panel-title-mark" aria-hidden="true" />Lecture frame</div>
              <span className="panel-kicker">visual target layer</span>
            </div>
            <LectureFrame
              frame={frame}
              targets={lectureFixture.targets}
              highlightedTargetId={highlightedTargetId}
              onMeasure={handleMeasure}
              onSelectTarget={setHighlightedTargetId}
            />
          </section>

          <section className="panel timeline-panel" aria-labelledby="transcript-title">
            <div className="panel-header">
              <div className="panel-title" id="transcript-title"><span className="panel-title-mark" aria-hidden="true" />Transcript + timeline</div>
              <span className="panel-kicker">{lectureFixture.references.length} references indexed</span>
            </div>
            <div className="timeline-controls">
              <button
                className="play-button"
                type="button"
                onClick={() => setIsPlaying((playing) => !playing)}
                aria-label={isPlaying ? "Pause lecture" : "Play lecture"}
              >
                <PlayIcon playing={isPlaying} />
              </button>
              <input
                className="scrubber"
                type="range"
                min="0"
                max={lectureFixture.durationMs}
                step="500"
                value={currentTimeMs}
                onChange={(event) => { setCurrentTimeMs(Number(event.target.value)); setHighlightedTargetId(null); }}
                aria-label="Lecture timeline"
              />
              <span className="timecode mono">{formatTime(currentTimeMs)} / {formatTime(lectureFixture.durationMs)}</span>
            </div>
            <div className="timeline-track" aria-label="Caption timeline">
              {lectureFixture.captions.map((caption) => (
                <button
                  key={caption.id}
                  type="button"
                  className={`timeline-button${caption.id === currentCaption.id ? " is-active" : ""}`}
                  style={{ left: `${(caption.startMs / lectureFixture.durationMs) * 100}%` }}
                  onClick={() => selectCaption(caption)}
                >
                  <span className="mono">{formatTime(caption.startMs)}</span><br />{caption.text}
                </button>
              ))}
            </div>
            <div className="caption-comparison">
              <div className="caption-card">
                <div className="caption-card-label"><span>Normal caption</span><span>speech only</span></div>
                <p className="caption-text">“{currentCaption.text}”</p>
              </div>
              <div className="caption-card resolved">
                <div className="caption-card-label"><span>Deictic caption</span><span>reference linked</span></div>
                <p className="caption-text">
                  “<ResolvedCaption caption={currentCaption} resolutions={resolutions} onReferenceClick={selectReference} />”
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="demo-side-column" aria-label="Reference and proof panels">
          <ReferenceInspector
            reference={currentReference}
            resolution={currentResolution}
            target={inspectorTarget}
            onSelectCandidate={setHighlightedTargetId}
          />
          <ProofPanel
            metrics={fixtureMetrics}
            lastRun={lastRun}
            history={verificationHistory}
            isVerifying={isVerifying}
            onRunVerification={runVerification}
            adversarialResult={adversarialResult}
            isRunningAdversarial={isRunningAdversarial}
            onRunAdversarial={runAdversarial}
            geometry={geometry}
          />
        </aside>
      </div>
    </main>
  );
}
