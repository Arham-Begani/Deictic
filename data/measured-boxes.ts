import type { BBox } from "../lib/types";

/**
 * Ground-truth geometry, measured from the rendered lecture frames rather than
 * estimated by hand.
 *
 * Regenerate with `npm run measure` (opens /dev/measure in a real browser and
 * rewrites this file). At runtime the viewer re-measures the live DOM and
 * reports the intersection-over-union agreement with these values, so a drift
 * between annotation and reality is visible rather than silent.
 *
 * Generated file — edit the lecture frames, not these numbers.
 */
export const MEASURED_BOXES: Record<string, BBox> = {
  "energy-battery": { x: 20.89, y: 48.18, width: 10.2, height: 18.3 },
  "energy-current-arrow": { x: 24.97, y: 45.74, width: 35.36, height: 15.86 },
  "energy-current-axes": { x: 20.89, y: 29.88, width: 59.84, height: 56.12 },
  "energy-current-node": { x: 67.13, y: 54.28, width: 0.75, height: 1.33 },
  "energy-ir-term": { x: 43.97, y: 37.44, width: 5.1, height: 14.37 },
  "energy-load-equation": { x: 24.7, y: 36.44, width: 34.38, height: 14.37 },
  "energy-load-term": { x: 25.83, y: 36.44, width: 16.16, height: 14.37 },
  "energy-loop": { x: 24.97, y: 35.98, width: 51.68, height: 43.92 },
  "energy-p-term": { x: 32.83, y: 37.44, width: 3.82, height: 14.37 },
  "energy-power-equation": { x: 31.7, y: 37.44, width: 18.33, height: 14.37 },
  "energy-pv-term": { x: 49.21, y: 36.44, width: 8.73, height: 14.37 },
  "energy-resistor": { x: 67.13, y: 49.4, width: 12.24, height: 14.64 },
  "energy-transfer-arrow": { x: 42.98, y: 40.37, width: 30.03, height: 22.25 },
  "energy-transfer-diagram": { x: 18.17, y: 28.66, width: 65.28, height: 58.56 },
  "energy-transfer-source": { x: 22.09, y: 48.57, width: 15.67, height: 19.91 },
  "energy-v-term": { x: 32.83, y: 37.44, width: 3.92, height: 14.37 },
  "energy-vi-term": { x: 43.87, y: 37.44, width: 5.02, height: 14.37 },
  "energy-voltage-equation": { x: 31.7, y: 37.44, width: 18.52, height: 14.37 },
  "energy-voltage-note": { x: 13.81, y: 69.44, width: 11.81, height: 2.96 },
  "target-accel-a": { x: 32.83, y: 37.13, width: 3.65, height: 14.37 },
  "target-accel-dv": { x: 44.59, y: 31.44, width: 8.69, height: 11.82 },
  "target-accel-equation": { x: 31.7, y: 31.44, width: 23.61, height: 25.74 },
  "target-arrow-axes": { x: 20.89, y: 29.88, width: 59.84, height: 56.12 },
  "target-arrow-box": { x: 54.89, y: 43.3, width: 20.4, height: 28.06 },
  "target-arrow-system": { x: 22.25, y: 45.74, width: 27.2, height: 15.86 },
  "target-delta-dv": { x: 28.83, y: 36.44, width: 7.17, height: 14.37 },
  "target-delta-equation": { x: 27.7, y: 36.44, width: 33.55, height: 14.37 },
  "target-delta-t-term": { x: 44.86, y: 45.36, width: 8.14, height: 11.82 },
  "target-final-sign": { x: 44.89, y: 36.44, width: 4.69, height: 14.37 },
  "target-final-velocity": { x: 25.83, y: 36.44, width: 17.74, height: 14.37 },
  "target-force-equation": { x: 31.7, y: 37.44, width: 24.88, height: 14.37 },
  "target-force-ma": { x: 46.86, y: 37.44, width: 8.57, height: 14.37 },
  "target-force-note": { x: 13.81, y: 69.44, width: 15.75, height: 2.96 },
  "target-force-sigma": { x: 32.83, y: 37.44, width: 6.81, height: 14.37 },
  "target-incoming-vector": { x: 23.61, y: 40.86, width: 29.92, height: 20.74 },
  "target-momentum-equation": { x: 32.7, y: 37.44, width: 21.82, height: 14.37 },
  "target-momentum-mv": { x: 45.11, y: 37.44, width: 8.27, height: 14.37 },
  "target-momentum-note": { x: 13.81, y: 69.44, width: 11.81, height: 2.96 },
  "target-momentum-p": { x: 33.83, y: 37.44, width: 4.06, height: 14.37 },
  "target-negative-term": { x: 44.89, y: 36.44, width: 8.26, height: 14.37 },
  "target-net-arrow": { x: 44.28, y: 38.03, width: 30.03, height: 23.42 },
  "target-net-box": { x: 23.39, y: 52.08, width: 14.36, height: 19.91 },
  "target-net-direction-diagram": { x: 18.17, y: 28.66, width: 65.28, height: 58.56 },
  "target-sign-equation": { x: 31.7, y: 36.44, width: 22.59, height: 14.37 },
  "target-sign-note": { x: 77.78, y: 69.44, width: 11.03, height: 2.96 },
  "target-sign-v1": { x: 32.83, y: 36.44, width: 4.84, height: 14.37 },
  "target-signoff-equation": { x: 31.7, y: 36.44, width: 25.62, height: 14.37 },
  "target-signoff-v0": { x: 51.35, y: 36.44, width: 4.84, height: 14.37 },
  "target-signoff-v1": { x: 32.83, y: 36.44, width: 4.84, height: 14.37 },
  "target-summary-equation": { x: 24.7, y: 36.44, width: 35.49, height: 14.37 },
  "target-summary-neg": { x: 50.79, y: 36.44, width: 8.26, height: 14.37 },
  "target-v1-term": { x: 55.27, y: 36.44, width: 4.84, height: 14.37 },
  "target-v2-term": { x: 43.22, y: 36.44, width: 4.84, height: 14.37 },
  "target-vector-axes": { x: 20.89, y: 29.88, width: 59.84, height: 56.12 },
  "target-vector-point": { x: 58.97, y: 62.82, width: 0.92, height: 1.63 },
};
