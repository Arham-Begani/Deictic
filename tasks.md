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
- [ ] Test fresh-browser access (browser unavailable in this workspace).
- [x] Add README.
- [x] Add AI/model disclosure.
- [x] Add dataset disclosure.
- [x] Add one-pager content.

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

## P2 - Built

- [x] Upload a custom short video locally with type/size validation and preview.
- [x] Process custom video metadata and extract five representative frames asynchronously in the browser.
- [x] Add a server-only structured vision-provider route for live frame target extraction and phrase-to-target resolution.
- [x] Capture local video audio and add server-only timestamped transcription.
- [x] Add a second STEM domain (energy transfer).
- [x] Add a second visual-target type (`object`, used for the battery source).
- [x] Add richer error diagnostics for uploads and seeded resolutions.

Custom uploads support real live audio transcription and visual analysis when `OPENAI_API_KEY` is configured on the server. The user can review timestamped transcript segments before running frame analysis; no fixture result is substituted when the provider is unavailable.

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
