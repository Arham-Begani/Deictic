import type { Reference, ResolutionResult, VisualTarget } from "@/lib/types";

type ReferenceInspectorProps = {
  reference: Reference | null;
  resolution: ResolutionResult | null;
  target: VisualTarget | null;
};

const readableType = (type: VisualTarget["type"]) => type.replace("_", " ");

export function ReferenceInspector({ reference, resolution, target }: ReferenceInspectorProps) {
  return (
    <section className="panel inspector-panel" aria-labelledby="inspector-title">
      <div className="panel-header"><div className="panel-title" id="inspector-title"><span className="panel-title-mark" aria-hidden="true" />Reference inspector</div><span className="panel-kicker">linked context</span></div>
      <div className="inspector-content">
        {!reference || !resolution || !target ? <p className="inspector-empty">Select a highlighted phrase in the caption to inspect its visual referent, source timestamp, and target metadata.</p> : <>
          <div className="inspector-phrase">“{reference.phrase}”</div>
          <div className="inspector-target"><span className="target-swatch" aria-hidden="true" /><div><div className="inspector-target-label">{target.label}</div><div className="inspector-target-type">{readableType(target.type)} · {target.id}</div></div></div>
          <div className="inspector-grid">
            <div className="inspector-field"><span>Source timestamp</span><strong className="mono">{formatTime(reference.startMs)}–{formatTime(reference.endMs)}</strong></div>
            <div className="inspector-field"><span>Target frame</span><strong className="mono">{formatTime(target.frameTimeMs)}</strong></div>
            <div className="inspector-field"><span>Internal score</span><strong>{Math.round(resolution.confidence * 100)}%</strong></div>
            <div className="inspector-field"><span>Bounding box</span><strong className="mono">{Math.round(target.bbox.x)},{Math.round(target.bbox.y)} → {Math.round(target.bbox.width)}×{Math.round(target.bbox.height)}</strong></div>
          </div>
          <p className="inspector-note">Score is an internal ranking signal, not a scientific certainty. This result was selected from temporal proximity, phrase type, and indexed visual-target metadata.</p>
        </>}
      </div>
    </section>
  );
}

export function formatTime(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}.${String(milliseconds % 1000).padStart(1, "0").slice(0, 1)}`;
}
