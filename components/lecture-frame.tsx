import type { CSSProperties } from "react";
import type { LectureFrame as LectureFrameData, VisualTarget } from "@/lib/types";

type LectureFrameProps = {
  frame: LectureFrameData;
  targets: VisualTarget[];
  highlightedTargetId: string | null;
};

function FrameVisual({ kind }: { kind: LectureFrameData["kind"] }) {
  if (kind === "momentum") {
    return <><div className="formula formula-xl"><span>p</span><span>=</span><span>mv</span></div><div className="equation-underline" /><div className="chalk-note note-left">mass × velocity</div><div className="chalk-note note-right">conserved</div></>;
  }
  if (kind === "sign") {
    return <><div className="formula formula-sign"><span>v₁</span><span>=</span><span>−v₀</span></div><div className="equation-underline" /><div className="chalk-note note-left">opposite direction</div><div className="chalk-note note-right">watch the sign</div></>;
  }
  if (kind === "force") {
    return <><div className="formula formula-force"><span>ΣF</span><span>=</span><span>ma</span></div><div className="equation-underline" /><div className="chalk-note note-left">net force</div><div className="chalk-note note-right">same frame</div></>;
  }
  if (kind === "arrow") {
    return <div className="diagram-canvas"><div className="diagram-axis-x" /><div className="diagram-axis-y" /><div className="system-box" /><div className="force-arrow" /><div className="force-label">F →</div></div>;
  }
  if (kind === "vector") {
    return <div className="diagram-canvas"><div className="diagram-axis-x" /><div className="diagram-axis-y" /><div className="vector-arrow" /><div className="vector-label">v incoming</div><div className="vector-point" /></div>;
  }
  if (kind === "delta") {
    return <><div className="formula formula-delta"><span>Δv</span><span>=</span><span>v₂ − v₁</span></div><div className="equation-underline" /><div className="chalk-note note-left">final − initial</div></>;
  }
  if (kind === "acceleration") {
    return <><div className="formula formula-acceleration"><span>a</span><span>=</span><span>Δv</span></div><div className="fraction-line" /><div className="fraction-denominator">Δt</div><div className="chalk-note note-left">rate of change</div></>;
  }
  if (kind === "net") {
    return <div className="diagram-canvas"><div className="diagram-axis-x" /><div className="diagram-axis-y" /><div className="net-arrow" /><div className="net-label">net direction</div><div className="system-box" /></div>;
  }
  if (kind === "summary") {
    return <><div className="formula formula-summary"><span>v_final</span><span>=</span><span>−v₀</span></div><div className="equation-underline" /><div className="summary-caption">The sign carries the direction.</div></>;
  }
  return <><div className="formula formula-xl"><span>p</span><span>=</span><span>mv</span></div><div className="chalk-note note-left">today's question</div></>;
}

export function LectureFrame({ frame, targets, highlightedTargetId }: LectureFrameProps) {
  const visibleTargets = targets.filter((target) => target.frameId === frame.id);

  return (
    <div className="frame-shell">
      <div className="lecture-stage" aria-label={`Lecture frame: ${frame.title}`}>
        <div className="stage-topline"><span className="stage-eyebrow">{frame.eyebrow}</span><span className="stage-dot" aria-hidden="true" /><span className="stage-eyebrow">seeded lecture</span></div>
        <div className="stage-title">{frame.title}</div>
        <div className={`board-content board-${frame.kind}`}><FrameVisual kind={frame.kind} /></div>
        {visibleTargets.length === 0 ? <div className="empty-target-state">No explicit visual target in this frame</div> : null}
        {visibleTargets.map((target) => {
          const style = {
            left: `${target.bbox.x}%`,
            top: `${target.bbox.y}%`,
            width: `${target.bbox.width}%`,
            height: `${target.bbox.height}%`,
          } satisfies CSSProperties;
          const selected = highlightedTargetId === target.id;
          return <div key={target.id} className={`target-box${selected ? " is-selected" : ""}`} style={style} aria-label={`${selected ? "Highlighted " : ""}visual target: ${target.label}`}><span className="target-box-label">{selected ? "TARGET" : target.type}</span></div>;
        })}
        <div className="stage-footer"><span>DEICTIC / VISUAL REFERENT LAYER</span><span>FRAME {String(frame.timeMs / 1000).padStart(3, "0")}s</span></div>
      </div>
      <div className="frame-caption-bar"><span><strong>{frame.title}</strong> · visual frame</span><span className="mono">{visibleTargets.length} target{visibleTargets.length === 1 ? "" : "s"} indexed</span></div>
    </div>
  );
}
