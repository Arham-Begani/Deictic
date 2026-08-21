import type { AdversarialResult, ProofMetrics } from "@/lib/types";

type ProofPanelProps = {
  metrics: ProofMetrics;
  lastRun: ProofMetrics | null;
  history: ProofMetrics[];
  isVerifying: boolean;
  onRunVerification: () => void;
  adversarialResult: AdversarialResult | null;
  isRunningAdversarial: boolean;
  onRunAdversarial: () => void;
};

export function ProofPanel({ metrics, lastRun, history, isVerifying, onRunVerification, adversarialResult, isRunningAdversarial, onRunAdversarial }: ProofPanelProps) {
  const displayed = lastRun ?? metrics;
  return <>
    <section className="panel proof-panel" aria-labelledby="proof-title">
      <div className="panel-header"><div className="panel-title" id="proof-title"><span className="panel-title-mark" aria-hidden="true" />Verification</div><span className="panel-kicker">replayable proof</span></div>
      <div className="proof-content">
        <div className="proof-metric"><span>Deictic references</span><strong>{displayed.totalDeicticReferences}</strong></div>
        <div className="proof-metric"><span>Baseline unresolved</span><strong className="baseline">{displayed.baselineUnresolved}</strong></div>
        <div className="proof-metric"><span>Deictic unresolved</span><strong className="good">{displayed.deicticUnresolved}</strong></div>
        <div className="proof-metric"><span>Correctly resolved</span><strong className="good">{displayed.correctlyResolved}/{displayed.totalDeicticReferences}</strong></div>
        <div className="proof-actions"><button className="button button-primary" type="button" onClick={onRunVerification} disabled={isVerifying}>{isVerifying ? "Replaying fixture…" : lastRun ? "Run verification again" : "Run verification"}</button><button className="button button-quiet" type="button" onClick={onRunAdversarial} disabled={isRunningAdversarial}>{isRunningAdversarial ? "Testing changed target…" : "Run adversarial test"}</button></div>
        <p className={`proof-status${lastRun ? "" : " pending"}`}>{lastRun ? `Measured by replaying the ${displayed.totalDeicticReferences}-reference fixture in this browser session.` : "Numbers above are calculated from the seeded evaluation fixture. Run verification to replay it."}</p>
        {history.length > 0 ? <div className="proof-history"><div className="proof-history-title">Verification history</div>{history.map((run, index) => <div className="proof-history-row" key={`${index}-${run.correctlyResolved}`}><span>Run {history.length - index}</span><strong>{run.baselineUnresolved} → {run.deicticUnresolved}</strong><span>{run.correctlyResolved}/{run.totalDeicticReferences} correct</span></div>)}</div> : null}
      </div>
    </section>
    <section className="panel adversarial-panel" aria-labelledby="adversarial-title">
      <div className="panel-header"><div className="panel-title" id="adversarial-title"><span className="panel-title-mark" aria-hidden="true" />Adversarial case</div><span className="panel-kicker">anti-hardcode check</span></div>
      <div className="proof-content">
        <p className="adversarial-intro">The referenced −v₀ term moves and changes label. A cached target should fail this check.</p>
        <div className="adversarial-compare"><div className="adversarial-frame"><div className="adversarial-frame-label">Original / 00:30</div><div className="adversarial-slide"><span>v₁ = −v₀</span></div></div><div className="adversarial-frame changed"><div className="adversarial-frame-label">Changed / 00:30</div><div className="adversarial-slide"><span>v₁ = v₀</span></div></div></div>
        <div className={`adversarial-result${adversarialResult ? "" : " pending"}`}>{adversarialResult ? <><strong>Previous target invalidated</strong>{adversarialResult.reason === "target_moved" ? "The old box no longer overlaps the changed target." : "The old target is no longer present."}</> : "Run the adversarial test to compare the previous target with the changed frame."}</div>
      </div>
    </section>
  </>;
}
