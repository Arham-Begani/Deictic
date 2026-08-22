import type { AdversarialResult, GeometryCheck, ProofMetrics } from "@/lib/types";

type ProofPanelProps = {
  metrics: ProofMetrics;
  lastRun: ProofMetrics | null;
  history: ProofMetrics[];
  isVerifying: boolean;
  onRunVerification: () => void;
  adversarialResult: AdversarialResult | null;
  isRunningAdversarial: boolean;
  onRunAdversarial: () => void;
  geometry: GeometryCheck[];
};

const REASON_TEXT: Record<AdversarialResult["reason"], string> = {
  target_moved: "The old box no longer overlaps the changed target.",
  target_removed: "The old target is no longer present in the frame.",
  target_relabelled: "The box survived but the content under it changed.",
  target_unchanged: "The target is unchanged, so the previous reference still holds.",
};

export function ProofPanel({
  metrics,
  lastRun,
  history,
  isVerifying,
  onRunVerification,
  adversarialResult,
  isRunningAdversarial,
  onRunAdversarial,
  geometry,
}: ProofPanelProps) {
  const displayed = lastRun ?? metrics;
  const agreeing = geometry.filter((check) => check.agrees).length;
  const meanIou = geometry.length === 0 ? 0 : geometry.reduce((sum, check) => sum + check.iou, 0) / geometry.length;

  return (
    <>
      <section className="panel proof-panel" aria-labelledby="proof-title">
        <div className="panel-header">
          <div className="panel-title" id="proof-title"><span className="panel-title-mark" aria-hidden="true" />Verification</div>
          <span className="panel-kicker">replayable proof</span>
        </div>
        <div className="proof-content">
          <div className="proof-metric"><span>Deictic references</span><strong>{displayed.totalDeicticReferences}</strong></div>
          <div className="proof-metric"><span>Candidate targets weighed</span><strong>{displayed.candidatesConsidered}</strong></div>
          <div className="proof-metric"><span>Distractors rejected</span><strong>{displayed.distractorsRejected}</strong></div>

          <div className="proof-divider" role="presentation" />

          <div className="proof-metric"><span>Unresolved — plain captions</span><strong className="baseline">{displayed.baselineUnresolved}</strong></div>
          <div className="proof-metric"><span>Wrong — naive “biggest nearby”</span><strong className="baseline">{displayed.naiveUnresolved}</strong></div>
          <div className="proof-metric"><span>Unresolved — Deictic</span><strong className="good">{displayed.deicticUnresolved}</strong></div>
          <div className="proof-metric"><span>Correctly resolved</span><strong className="good">{displayed.correctlyResolved}/{displayed.totalDeicticReferences}</strong></div>

          <div className="proof-actions">
            <button className="button button-primary" type="button" onClick={onRunVerification} disabled={isVerifying}>
              {isVerifying ? "Replaying fixture…" : lastRun ? "Run verification again" : "Run verification"}
            </button>
            <button className="button button-quiet" type="button" onClick={onRunAdversarial} disabled={isRunningAdversarial}>
              {isRunningAdversarial ? "Testing changed target…" : "Run adversarial test"}
            </button>
          </div>

          <p className={`proof-status${lastRun ? "" : " pending"}`}>
            {lastRun
              ? `Measured by re-running the resolver over ${displayed.candidatesConsidered} candidate targets in this browser session.`
              : "Every number above is recalculated from the fixture at render time. Run verification to replay it."}
          </p>

          {geometry.length > 0 ? (
            <div className="geometry-check">
              <div className="geometry-check-title">Geometry agreement</div>
              <p>
                {agreeing}/{geometry.length} target boxes measured from the live DOM match the annotation
                (mean IoU {meanIou.toFixed(2)}). The highlight is a measurement, not a drawing.
              </p>
            </div>
          ) : null}

          {history.length > 0 ? (
            <div className="proof-history">
              <div className="proof-history-title">Verification history</div>
              {history.map((run, index) => (
                <div className="proof-history-row" key={`${index}-${run.correctlyResolved}-${run.candidatesConsidered}`}>
                  <span>Run {history.length - index}</span>
                  <strong>{run.baselineUnresolved} → {run.deicticUnresolved}</strong>
                  <span>{run.correctlyResolved}/{run.totalDeicticReferences} correct</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="panel adversarial-panel" aria-labelledby="adversarial-title">
        <div className="panel-header">
          <div className="panel-title" id="adversarial-title"><span className="panel-title-mark" aria-hidden="true" />Adversarial case</div>
          <span className="panel-kicker">anti-hardcode check</span>
        </div>
        <div className="proof-content">
          <p className="adversarial-intro">
            The referenced −v₀ term is replaced by a plain v₀ somewhere else on the board. A cached answer would survive
            this. Re-resolving cannot.
          </p>
          <div className="adversarial-compare">
            <div className="adversarial-frame">
              <div className="adversarial-frame-label">Original / 00:30</div>
              <div className="adversarial-slide"><span>v₁ = −v₀</span></div>
            </div>
            <div className="adversarial-frame changed">
              <div className="adversarial-frame-label">Changed / 00:30</div>
              <div className="adversarial-slide"><span>v₁ = v₀</span></div>
            </div>
          </div>
          <div className={`adversarial-result${adversarialResult ? "" : " pending"}`}>
            {adversarialResult ? (
              <>
                <strong>
                  {adversarialResult.status === "invalidated" ? "Previous target invalidated" : "Previous target still valid"}
                </strong>
                {REASON_TEXT[adversarialResult.reason]}
                <span className="mono adversarial-detail">
                  IoU with old box {adversarialResult.iou.toFixed(2)} · re-resolved to{" "}
                  {adversarialResult.rerunTargetLabel ?? "no confident target"}
                </span>
              </>
            ) : (
              "Run the adversarial test to re-resolve the reference against the changed frame."
            )}
          </div>
        </div>
      </section>
    </>
  );
}
