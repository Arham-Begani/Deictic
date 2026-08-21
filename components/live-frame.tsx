"use client";

import type { CSSProperties } from "react";
import type { AnalysisFrame, VisualTarget } from "@/lib/types";

type LiveFrameProps = {
  frame: AnalysisFrame | null;
  targets: VisualTarget[];
  highlightedTargetId: string | null;
};

export function LiveFrame({ frame, targets, highlightedTargetId }: LiveFrameProps) {
  const visibleTargets = frame ? targets.filter((target) => target.frameId === frame.id) : [];

  if (!frame) {
    return <div className="live-frame-empty">Extract representative frames from the video to inspect model-generated targets.</div>;
  }

  return <div className="live-frame-shell">
    <div className="live-frame-stage">
      <img src={frame.imageDataUrl} alt={`Extracted lecture frame at ${Math.round(frame.timeMs / 1000)} seconds`} />
      {visibleTargets.map((target) => {
        const style = {
          left: `${target.bbox.x}%`,
          top: `${target.bbox.y}%`,
          width: `${target.bbox.width}%`,
          height: `${target.bbox.height}%`,
        } satisfies CSSProperties;
        const selected = target.id === highlightedTargetId;
        return <div key={target.id} className={`live-target-box${selected ? " is-selected" : ""}`} style={style} aria-label={`${selected ? "Highlighted " : ""}model target: ${target.label}`}><span>{selected ? "TARGET" : target.type.replace("_", " ")}</span></div>;
      })}
      <div className="live-frame-label">{frame.title} / {Math.round(frame.timeMs / 1000)}s</div>
    </div>
    <div className="live-frame-meta"><span>{visibleTargets.length} model target{visibleTargets.length === 1 ? "" : "s"} in frame</span><span className="mono">{frame.id}</span></div>
  </div>;
}
