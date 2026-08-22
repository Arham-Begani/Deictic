"use client";

import { useCallback, useRef, useState } from "react";
import { energyFixture } from "@/data/energy-fixture";
import { lectureFixture } from "@/data/fixture";
import { LectureFrame } from "@/components/lecture-frame";
import type { BBox } from "@/lib/types";

declare global {
  // eslint-disable-next-line no-var
  var __DEICTIC_MEASURED__: Record<string, BBox> | undefined;
}

const FIXTURES = [lectureFixture, energyFixture];

/**
 * Renders every frame at a fixed width and collects the measured geometry of
 * each target element, so the annotation in `data/measured-boxes.ts` comes from
 * the real rendered lecture rather than from estimation.
 */
export function MeasureHarness() {
  const collected = useRef<Record<string, BBox>>({});
  const [count, setCount] = useState(0);

  const collect = useCallback((boxes: Map<string, BBox>) => {
    for (const [id, box] of boxes) {
      collected.current[id] = {
        x: Math.round(box.x * 100) / 100,
        y: Math.round(box.y * 100) / 100,
        width: Math.round(box.width * 100) / 100,
        height: Math.round(box.height * 100) / 100,
      };
    }
    globalThis.__DEICTIC_MEASURED__ = collected.current;
    setCount(Object.keys(collected.current).length);
  }, []);

  return (
    <div style={{ padding: 24, background: "#0f1c1f", minHeight: "100vh" }}>
      <p data-measure-count={count} style={{ color: "#8fd4c8", fontFamily: "monospace", marginBottom: 16 }}>
        Measured {count} target elements. Read <code>window.__DEICTIC_MEASURED__</code>.
      </p>
      {FIXTURES.flatMap((fixture) =>
        fixture.frames
          .filter((frame) => frame.targetIds.length > 0)
          .map((frame) => (
            <div key={`${fixture.id}-${frame.id}`} style={{ width: 900, marginBottom: 24 }}>
              <LectureFrame frame={frame} targets={fixture.targets} highlightedTargetId={null} onMeasure={collect} />
            </div>
          )),
      )}
    </div>
  );
}
