import { MeasureHarness } from "@/components/measure-harness";

/**
 * Annotation tooling, not part of the judge path.
 *
 * Renders every lecture frame at a fixed size and measures each target element
 * from the real DOM. `npm run measure` reads the result and writes it into
 * `data/measured-boxes.ts`, which is how the fixture's ground-truth geometry is
 * produced. Keeping this in the repository is what makes those numbers
 * reproducible instead of hand-tuned.
 */
export default function MeasurePage() {
  return <MeasureHarness />;
}
