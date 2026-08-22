# Deictic Tasks

## P0 - Must ship

- [x] Create Next.js application.
- [x] Create public `/` landing page.
- [x] Create public `/demo` route.
- [x] Add seeded STEM lecture fixture.
- [x] Add caption timeline.
- [x] Add visual target metadata.
- [x] Render target bounding boxes.
- [x] Define Reference, Caption, and VisualTarget types.
- [x] Implement deictic-reference detection.
- [x] Implement visual-target selection.
- [x] Render resolved references inline.
- [x] Clicking a reference highlights its target.
- [x] Add reference inspector.
- [x] Add baseline vs Deictic metric.
- [x] Add verification action.
- [x] Add adversarial fixture.
- [x] Make the demo work without login/API key from the judge's perspective.
- [x] Publish the public demo at `https://deictic.vercel.app`.
- [ ] Publish the public GitHub repository (requires a GitHub remote/credential).
- [x] Test production build.
- [x] Test in a fresh browser (headless Chrome, `/`, `/demo`, `/lab`, at 760-1920px).
- [x] Add README.
- [x] Add AI/model disclosure.
- [x] Add dataset disclosure.
- [x] Add one-pager content.

## Make the proof mean something

The first version had exactly one visual target per frame, so the resolver never
chose between anything and `10/10` was guaranteed by the data.

- [x] Give every frame several plausible targets (36 candidates over 10 references).
- [x] Add a cross-modal lexicon so spoken words can match board glyphs.
- [x] Rewrite resolution around five independent, separately-scored signals.
- [x] Show the ranked candidate list, including rejected candidates, in the UI.
- [x] Base confidence on the margin to the runner-up, not the raw score.
- [x] Add a naive "biggest nearby" baseline that runs on the same data (7/10 wrong).
- [x] Re-resolve from scratch in the adversarial case and report what it now picks.
- [x] Measure target geometry from the live DOM instead of drawing annotations.
- [x] Generate the ground-truth geometry from the rendered frames (`npm run measure`).
- [x] Make target geometry width-invariant and assert it (`npm run check:geometry`).

## P1 - Included where practical

- [x] Smooth timeline synchronization.
- [x] Animated target highlight.
- [x] Clear before/after caption comparison.
- [x] Show exact source timestamp.
- [x] Show confidence without overstating it.
- [x] Show verification result history.
- [x] Add keyboard navigation.
- [x] Add accessible focus states.
- [x] Add reduced-motion support.
- [x] Fix dark-on-dark text in the adversarial comparison and the video's closing card.

## P2 - Built

- [x] Upload a custom short video locally with type/size validation and preview.
- [x] Extract five representative frames in the browser.
- [x] Server-only structured vision-provider route for live frame target extraction.
- [x] Capture local video audio and add server-only timestamped transcription.
- [x] Add a second STEM domain (energy transfer) with the same competing-target rule.
- [x] Add a second visual-target type (`object`).
- [x] Add `/api/provider-status` so the lab distinguishes "not configured" from "broken".
- [x] Add richer error diagnostics for uploads and seeded resolutions.

## Demo video

- [x] Capture the running app driving itself through the demo script.
- [x] Measure camera targets from the real layout at capture time.
- [x] Render captions, section markers, transitions, and a closing card in Remotion.
- [x] Compute every figure in the video from the app's own proof engine.
- [x] Render `demo-video/deictic-demo.mp4` (85s, 1920x1080, 30fps).

## Explicitly do not build

- [ ] ASL avatar
- [ ] Full LMS
- [ ] General AI tutor
- [ ] Full textbook accessibility system
- [ ] Live classroom infrastructure
- [ ] Mobile apps
- [ ] User accounts
- [ ] Payments
- [ ] Social features
