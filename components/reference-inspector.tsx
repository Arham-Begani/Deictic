import type { Reference, ResolutionResult, VisualTarget } from "@/lib/types";

type ReferenceInspectorProps = {
  reference: Reference | null;
  resolution: ResolutionResult | null;
  target: VisualTarget | null;
  onSelectCandidate?: (targetId: string) => void;
};

const readableType = (type: VisualTarget["type"]) => type.replace("_", " ");

const SIGNALS = [
  { key: "temporal", label: "time" },
  { key: "phraseType", label: "phrase type" },
  { key: "lexical", label: "spoken words" },
  { key: "spatial", label: "position" },
  { key: "prominence", label: "size" },
] as const;

export function ReferenceInspector({ reference, resolution, target, onSelectCandidate }: ReferenceInspectorProps) {
  const empty = !reference || !resolution || !target;

  return (
    <section className="panel inspector-panel" aria-labelledby="inspector-title">
      <div className="panel-header">
        <div className="panel-title" id="inspector-title"><span className="panel-title-mark" aria-hidden="true" />Reference inspector</div>
        <span className="panel-kicker">why this target</span>
      </div>
      <div className="inspector-content">
        {empty ? (
          <p className="inspector-empty">Select a highlighted phrase in the caption to inspect its visual referent, the competing targets, and the signals that separated them.</p>
        ) : (
          <>
            <div className="inspector-phrase">“{reference.phrase}”</div>
            <div className="inspector-target">
              <span className="target-swatch" aria-hidden="true" />
              <div>
                <div className="inspector-target-label">{target.label}</div>
                <div className="inspector-target-type">{readableType(target.type)} · {target.id}</div>
              </div>
            </div>

            <div className="inspector-grid">
              <div className="inspector-field"><span>Source timestamp</span><strong className="mono">{formatTime(reference.startMs)}–{formatTime(reference.endMs)}</strong></div>
              <div className="inspector-field"><span>Target frame</span><strong className="mono">{formatTime(target.frameTimeMs)}</strong></div>
              <div className="inspector-field"><span>Internal score</span><strong>{Math.round(resolution.confidence * 100)}%</strong></div>
              <div className="inspector-field"><span>Margin over runner-up</span><strong className="mono">+{resolution.margin}</strong></div>
            </div>

            {resolution.candidates.length > 1 ? (
              <div className="candidate-table">
                <div className="candidate-table-title">
                  Ranked candidates
                  <span>{resolution.candidates.length} visible at this timestamp</span>
                </div>
                {resolution.candidates.map((candidate, index) => {
                  const chosen = candidate.targetId === resolution.targetId;
                  return (
                    <button
                      key={candidate.targetId}
                      type="button"
                      className={`candidate-row${chosen ? " is-chosen" : ""}`}
                      onClick={() => onSelectCandidate?.(candidate.targetId)}
                      aria-label={`${chosen ? "Chosen" : "Rejected"} candidate ${candidate.targetLabel}, score ${candidate.breakdown.total}`}
                    >
                      <span className="candidate-rank mono">{index + 1}</span>
                      <span className="candidate-label">
                        {candidate.targetLabel}
                        <small>{readableType(candidate.targetType)}</small>
                      </span>
                      <span className="candidate-bars" aria-hidden="true">
                        {SIGNALS.map((signal) => {
                          const value = candidate.breakdown[signal.key];
                          return (
                            <span
                              key={signal.key}
                              className={`candidate-bar bar-${signal.key}${value > 0 ? " is-on" : ""}`}
                              style={{ height: `${Math.min(100, (value / 42) * 100)}%` }}
                              title={`${signal.label}: ${value}`}
                            />
                          );
                        })}
                      </span>
                      <strong className="candidate-score mono">{candidate.breakdown.total}</strong>
                    </button>
                  );
                })}
                <div className="candidate-legend">
                  {SIGNALS.map((signal) => (
                    <span key={signal.key}><i className={`bar-${signal.key}`} aria-hidden="true" />{signal.label}</span>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="inspector-note">{resolution.reason}</p>
            <p className="inspector-note quiet">
              Score is an internal ranking signal, not a scientific certainty. Confidence reflects the gap to the
              runner-up, so a close call reads as a close call.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export function formatTime(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}.${String(milliseconds % 1000).padStart(1, "0").slice(0, 1)}`;
}
