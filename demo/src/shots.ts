import manifest from "./shots.json";

export type Rect = { x: number; y: number; width: number; height: number };

export type Shot = {
  image: string;
  rect: Rect;
  durationInFrames: number;
};

export type CapturedBeat = {
  beat: string;
  pageSize: { width: number; height: number };
  shots: Shot[];
};

/**
 * Written by `npm run capture`: one entry per beat, each holding the captured
 * page images and the measured rectangle the camera should be looking at.
 */
export const CAPTURED: CapturedBeat[] = manifest.beats;

export const capturedBeat = (id: string): CapturedBeat => {
  const found = CAPTURED.find((beat) => beat.beat === id);
  if (!found) throw new Error(`No capture for beat "${id}". Run npm run capture.`);
  return found;
};

export const beatDuration = (id: string) =>
  capturedBeat(id).shots.reduce((sum, shot) => sum + shot.durationInFrames, 0);
