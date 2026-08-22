import React from "react";
import { Img, staticFile } from "remotion";
import type { Rect } from "../shots";

export type Crop = { x: number; y: number; width: number };

/**
 * Fits a target rectangle into the stage's aspect ratio.
 *
 * The capture step measures the element that matters at each moment; this turns
 * that measurement into a crop of the page image with the right shape, centred
 * on the target and clamped so the camera never runs off the page.
 */
export function cropFor(
  rect: Rect,
  page: { width: number; height: number },
  stageAspect: number,
  { minWidth = 360, margin = 1 }: { minWidth?: number; margin?: number } = {},
): Crop {
  const wanted = Math.max(minWidth, rect.width, rect.height * stageAspect) * margin;
  const width = Math.min(page.width, wanted);
  const height = width / stageAspect;

  const centreX = rect.x + rect.width / 2;
  const centreY = rect.y + rect.height / 2;

  return {
    width,
    x: Math.max(0, Math.min(page.width - width, centreX - width / 2)),
    y: Math.max(0, Math.min(Math.max(0, page.height - height), centreY - height / 2)),
  };
}

export const lerpCrop = (from: Crop, to: Crop, t: number): Crop => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
  width: from.width + (to.width - from.width) * t,
});

/**
 * Renders a captured page image through the camera. The image is scaled so the
 * crop exactly fills the stage, then offset so the crop's origin sits at the
 * stage's origin.
 */
export const Camera: React.FC<{
  image: string;
  page: { width: number; height: number };
  crop: Crop;
  stage: { width: number; height: number };
  opacity?: number;
}> = ({ image, page, crop, stage, opacity = 1 }) => {
  const scale = stage.width / crop.width;

  return (
    <Img
      src={staticFile(image)}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: page.width * scale,
        height: page.height * scale,
        // Explicit: a global `img { max-width: 100% }` would silently cap the
        // image and collapse the crop back to the full page.
        maxWidth: "none",
        maxHeight: "none",
        transform: `translate(${-crop.x * scale}px, ${-crop.y * scale}px)`,
        transformOrigin: "top left",
        opacity,
      }}
    />
  );
};
