import { lectureFixture } from "../data/fixture.ts";
import { energyFixture } from "../data/energy-fixture.ts";
import { calculateProofMetrics, resolveFixture, resolveNaive } from "../lib/deictic.ts";

for (const fixture of [lectureFixture, energyFixture]) {
  console.log("\n=== " + fixture.id + " ===");
  const results = resolveFixture(fixture);
  for (const reference of fixture.references) {
    const result = results.find((r) => r.referenceId === reference.id);
    const ok = result.targetId === reference.targetId ? "OK  " : "FAIL";
    const naive = resolveNaive(reference, fixture.targets);
    const naiveOk = naive === reference.targetId ? "naive-ok  " : "naive-WRONG";
    const ranked = result.candidates
      .map((c) => `${c.targetLabel}=${c.breakdown.total}`)
      .join("  |  ");
    console.log(
      `${ok} ${reference.id} "${reference.phrase}" -> ${result.targetId}` +
        `  margin=${result.margin} conf=${result.confidence.toFixed(2)} ${naiveOk}`,
    );
    console.log(`      ${ranked}`);
  }
  console.log(JSON.stringify(calculateProofMetrics(fixture), null, 1));
}
