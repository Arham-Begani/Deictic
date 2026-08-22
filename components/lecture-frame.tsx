"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { BBox, LectureFrame as LectureFrameData, VisualTarget } from "@/lib/types";

/** Logical coordinate space of the board. Annotations are percentages of this. */
const STAGE_WIDTH = 1200;

type LectureFrameProps = {
  frame: LectureFrameData;
  targets: VisualTarget[];
  highlightedTargetId: string | null;
  /** Receives boxes measured from the real rendered elements, in frame percentages. */
  onMeasure?: (boxes: Map<string, BBox>) => void;
  onSelectTarget?: (targetId: string) => void;
};

/** Marks a rendered element as a visual target so its geometry can be measured. */
function Target({ id, className, children }: { id: string; className?: string; children?: ReactNode }) {
  return (
    <span data-target-id={id} className={className ? `tgt ${className}` : "tgt"}>
      {children}
    </span>
  );
}

function FrameVisual({ kind }: { kind: LectureFrameData["kind"] }) {
  switch (kind) {
    case "momentum":
      return <>
        <div className="formula formula-xl">
          <Target id="target-momentum-equation">
            <Target id="target-momentum-p">p</Target>
            <span className="op">=</span>
            <Target id="target-momentum-mv">mv</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="chalk-note note-left"><Target id="target-momentum-note">mass × velocity</Target></div>
        <div className="chalk-note note-right">conserved</div>
      </>;

    case "sign":
      return <>
        <div className="formula formula-sign">
          <Target id="target-sign-equation">
            <Target id="target-sign-v1">v₁</Target>
            <span className="op">=</span>
            <Target id="target-negative-term">−v₀</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="chalk-note note-left">opposite direction</div>
        <div className="chalk-note note-right"><Target id="target-sign-note">watch the sign</Target></div>
      </>;

    case "force":
      return <>
        <div className="formula formula-force">
          <Target id="target-force-equation">
            <Target id="target-force-sigma">ΣF</Target>
            <span className="op">=</span>
            <Target id="target-force-ma">ma</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="chalk-note note-left"><Target id="target-force-note">same reference frame</Target></div>
        <div className="chalk-note note-right">no external push</div>
      </>;

    case "arrow":
      return <div className="diagram-canvas">
        <Target id="target-arrow-axes" className="axes-group">
          <span className="diagram-axis-x" />
          <span className="diagram-axis-y" />
        </Target>
        <Target id="target-arrow-box" className="system-box" />
        <Target id="target-arrow-system" className="arrow-group">
          <span className="force-arrow" />
          <span className="force-label">F →</span>
        </Target>
      </div>;

    case "vector":
      return <div className="diagram-canvas">
        <Target id="target-vector-axes" className="axes-group">
          <span className="diagram-axis-x" />
          <span className="diagram-axis-y" />
        </Target>
        <Target id="target-vector-point" className="vector-point" />
        <Target id="target-incoming-vector" className="arrow-group vector-group">
          <span className="vector-arrow" />
          <span className="vector-label">v incoming</span>
        </Target>
      </div>;

    case "delta":
      return <>
        <div className="formula formula-delta">
          <Target id="target-delta-equation">
            <Target id="target-delta-dv">Δv</Target>
            <span className="op">=</span>
            <Target id="target-v2-term" className="stacked">v₂<small>final</small></Target>
            <span className="op">−</span>
            <Target id="target-v1-term" className="stacked">v₁<small>initial</small></Target>
          </Target>
        </div>
        <div className="equation-underline" />
      </>;

    case "acceleration":
      return <div className="formula formula-acceleration">
        <Target id="target-accel-equation" className="fraction-row">
          <Target id="target-accel-a">a</Target>
          <span className="op">=</span>
          <span className="fraction">
            <Target id="target-accel-dv" className="numerator">Δv</Target>
            <span className="fraction-line" />
            <Target id="target-delta-t-term" className="denominator">Δt</Target>
          </span>
        </Target>
      </div>;

    case "net":
      return <div className="diagram-canvas">
        <Target id="target-net-direction-diagram" className="net-diagram">
          <span className="diagram-axis-x" />
          <span className="diagram-axis-y" />
          <Target id="target-net-box" className="system-box" />
          <Target id="target-net-arrow" className="arrow-group net-group">
            <span className="net-arrow" />
            <span className="net-label">net</span>
          </Target>
        </Target>
      </div>;

    case "summary":
      return <>
        <div className="formula formula-summary">
          <Target id="target-summary-equation">
            <Target id="target-final-velocity">v_final</Target>
            <span className="op">=</span>
            <Target id="target-summary-neg">−v₀</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="summary-caption">The sign carries the direction.</div>
      </>;

    case "signoff":
      return <>
        <div className="formula formula-sign">
          <Target id="target-signoff-equation">
            <Target id="target-signoff-v1">v₁</Target>
            <span className="op">=</span>
            <Target id="target-final-sign" className="lone-sign">−</Target>
            <Target id="target-signoff-v0">v₀</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="chalk-note note-left">direction reverses</div>
      </>;

    case "circuit":
      return <div className="diagram-canvas">
        <Target id="energy-loop" className="circuit-loop" />
        <Target id="energy-battery" className="circuit-battery"><span>+</span><span>−</span></Target>
        <Target id="energy-resistor" className="circuit-resistor" />
      </div>;

    case "voltage":
      return <>
        <div className="formula formula-force">
          <Target id="energy-voltage-equation">
            <Target id="energy-v-term">V</Target>
            <span className="op">=</span>
            <Target id="energy-ir-term">IR</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="chalk-note note-left"><Target id="energy-voltage-note">across the load</Target></div>
      </>;

    case "current":
      return <div className="diagram-canvas">
        <Target id="energy-current-axes" className="axes-group">
          <span className="diagram-axis-x" />
        </Target>
        <Target id="energy-current-arrow" className="arrow-group">
          <span className="force-arrow" />
          <span className="force-label">I →</span>
        </Target>
        <Target id="energy-current-node" className="vector-point" />
      </div>;

    case "power":
      return <>
        <div className="formula formula-force">
          <Target id="energy-power-equation">
            <Target id="energy-p-term">P</Target>
            <span className="op">=</span>
            <Target id="energy-vi-term">VI</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="chalk-note note-left">joules each second</div>
      </>;

    case "transfer":
      return <div className="diagram-canvas">
        <Target id="energy-transfer-diagram" className="net-diagram">
          <span className="diagram-axis-x" />
          <Target id="energy-transfer-source" className="system-box" />
          <Target id="energy-transfer-arrow" className="arrow-group net-group">
            <span className="net-arrow" />
            <span className="net-label">out</span>
          </Target>
        </Target>
      </div>;

    case "load":
      return <>
        <div className="formula formula-summary">
          <Target id="energy-load-equation">
            <Target id="energy-load-term">I_load</Target>
            <span className="op">=</span>
            <Target id="energy-pv-term">P/V</Target>
          </Target>
        </div>
        <div className="equation-underline" />
        <div className="summary-caption">The load sets the current.</div>
      </>;

    default:
      return <div className="formula formula-xl"><span>p</span><span className="op">=</span><span>mv</span></div>;
  }
}

/** Two measurement passes are equal when every box matches within a pixel-ish tolerance. */
function sameBoxes(a: Map<string, BBox>, b: Map<string, BBox>): boolean {
  if (a.size !== b.size) return false;
  for (const [id, box] of a) {
    const other = b.get(id);
    if (!other) return false;
    if (
      Math.abs(box.x - other.x) > 0.01 ||
      Math.abs(box.y - other.y) > 0.01 ||
      Math.abs(box.width - other.width) > 0.01 ||
      Math.abs(box.height - other.height) > 0.01
    ) {
      return false;
    }
  }
  return true;
}

/** Convert a client rect into percentages of the stage box. */
function toPercent(element: DOMRect, stage: DOMRect): BBox {
  return {
    x: ((element.left - stage.left) / stage.width) * 100,
    y: ((element.top - stage.top) / stage.height) * 100,
    width: (element.width / stage.width) * 100,
    height: (element.height / stage.height) * 100,
  };
}

export function LectureFrame({ frame, targets, highlightedTargetId, onMeasure, onSelectTarget }: LectureFrameProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState<Map<string, BBox>>(new Map());
  const [stageWidth, setStageWidth] = useState(0);
  const frameTargetIds = new Set(targets.filter((target) => target.frameId === frame.id).map((target) => target.id));

  // Derived during render, so the DOM already carries the right scale by the
  // time the measurement effect runs. Measuring and scaling in the same pass
  // would read an unscaled layout and report geometry that agrees with nothing.
  const scale = stageWidth > 0 ? stageWidth / STAGE_WIDTH : 1;

  const measure = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width === 0 || stageRect.height === 0) return;
    const next = new Map<string, BBox>();
    for (const element of stage.querySelectorAll<HTMLElement>("[data-target-id]")) {
      const id = element.dataset.targetId;
      if (!id) continue;
      next.set(id, toPercent(element.getBoundingClientRect(), stageRect));
    }
    setMeasured((previous) => (sameBoxes(previous, next) ? previous : next));
    onMeasure?.(next);
  }, [onMeasure]);

  // Track the stage's rendered width; everything else derives from it.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const read = () => {
      const width = stage.getBoundingClientRect().width;
      if (width > 0) setStageWidth((previous) => (Math.abs(previous - width) < 0.5 ? previous : width));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Re-measure whenever the scale or the frame changes, never before.
  useLayoutEffect(() => {
    measure();
  }, [measure, frame.id, scale]);

  useEffect(() => {
    // Web fonts change glyph metrics after first paint; re-measure once ready.
    let cancelled = false;
    document.fonts?.ready.then(() => { if (!cancelled) measure(); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [measure, scale]);

  const visibleTargets = targets.filter((target) => target.frameId === frame.id);

  return (
    <div className="frame-shell">
      <div className="lecture-stage" ref={stageRef} aria-label={`Lecture frame: ${frame.title}`}>
        {/* Everything on the board lives in a fixed 1200x675 coordinate space
            that is scaled to fit. Without this the frame used viewport-relative
            font sizes, so the same target occupied a different percentage of
            the frame at different window widths and the annotation drifted. */}
        <div className="stage-scale" style={{ transform: `scale(${scale})` }}>
          <div className="stage-topline">
            <span className="stage-eyebrow">{frame.eyebrow}</span>
            <span className="stage-dot" aria-hidden="true" />
            <span className="stage-eyebrow">seeded lecture</span>
          </div>
          <div className="stage-title">{frame.title}</div>
          <div className={`board-content board-${frame.kind}`}><FrameVisual kind={frame.kind} /></div>

          {visibleTargets.length === 0 ? <div className="empty-target-state">No explicit visual target in this frame</div> : null}
          <div className="stage-footer">
            <span>DEICTIC / VISUAL REFERENT LAYER</span>
            <span>FRAME {String(frame.timeMs / 1000).padStart(3, "0")}s</span>
          </div>
        </div>

        {visibleTargets.map((target) => {
          // Prefer the measured box; fall back to the annotation before first paint.
          const box = measured.get(target.id) ?? target.bbox;
          const style = {
            left: `${box.x}%`,
            top: `${box.y}%`,
            width: `${box.width}%`,
            height: `${box.height}%`,
          } satisfies CSSProperties;
          const selected = highlightedTargetId === target.id;
          return (
            <button
              key={target.id}
              type="button"
              className={`target-box${selected ? " is-selected" : ""}`}
              style={style}
              onClick={() => onSelectTarget?.(target.id)}
              aria-pressed={selected}
              aria-label={`${selected ? "Highlighted " : ""}visual target: ${target.label}`}
            >
              <span className="target-box-label">{selected ? "TARGET" : target.type.replace("_", " ")}</span>
            </button>
          );
        })}

      </div>
      <div className="frame-caption-bar">
        <span><strong>{frame.title}</strong> · visual frame</span>
        <span className="mono">
          {visibleTargets.length} candidate{visibleTargets.length === 1 ? "" : "s"} ·{" "}
          {[...measured.keys()].filter((id) => frameTargetIds.has(id)).length} measured from DOM
        </span>
      </div>
    </div>
  );
}
