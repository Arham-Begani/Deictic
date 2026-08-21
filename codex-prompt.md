# One-shot Codex Prompt — Deictic

You are building **Deictic** for the Suvidha AI Virtual Hackathon 2026.

Read these files first:
- `idea.md`
- `codex.md`
- `tasks.md`
- `rules.md`
- `architecture.md`
- `proof.md`
- `demo.md`

Treat `codex.md` as the implementation authority and `rules.md` as a hard constraint list.

## Objective

Build the smallest polished production-quality prototype that proves:

> Deictic can resolve visual references in STEM captions that ordinary captions leave implicit.

The judge must be able to open the deployed app without an account, API key, installation, or setup.

## Do not

- add generic AI tutor functionality
- build a full LMS
- build ASL translation
- build a general accessibility platform
- overbuild custom upload before the seeded demo is excellent
- fake the core proof
- expose API secrets client-side
- claim measurements that have not been produced
- hardcode successful results while presenting them as live inference

## Build sequence

1. Inspect repository.
2. Establish app structure.
3. Implement seeded lecture data.
4. Implement viewer + transcript.
5. Implement visual targets and overlays.
6. Implement reference model.
7. Implement reference resolution.
8. Implement linked caption target interaction.
9. Implement proof engine.
10. Implement adversarial fixture.
11. Implement verification UI.
12. Polish UX and accessibility.
13. Write README and disclosures.
14. Run tests/build.
15. Verify fresh-browser public path.
16. Fix all P0 issues.

## Definition of done

A fresh judge can:

1. Open `/demo`.
2. Immediately see a STEM lecture.
3. See a caption containing a phrase like “this.”
4. See Deictic resolve it to an exact visual target.
5. Click the reference and see the target highlighted.
6. Open verification.
7. See the actual baseline and Deictic measurements.
8. Run the adversarial test.
9. Observe invalidation when the target changes.

If any of these fail, continue fixing before adding optional features.

## Final response

After implementation, report:
- files created/changed
- commands run
- tests passed
- production build result
- deployment status if available
- any remaining known limitations
