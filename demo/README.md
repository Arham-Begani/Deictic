# Deictic demo video

A Remotion project that renders the 85-second walkthrough at `demo-video/deictic-demo.mp4`.

## What makes this a recording rather than a re-creation

Everything on screen is the real application:

- **The imagery** is captured from the running app. `npm run capture` (from the repo root) opens `/demo` and `/lab` in a real browser, performs the same clicks a judge would — clicking a reference chip, clicking a rejected candidate, running verification, running the adversarial test — and screenshots each resulting state at 2× device pixels.
- **The camera targets** are measured, not guessed. At each moment the capture step records the document-space rectangle of the element that matters (`.lecture-stage`, `.candidate-table`, `.adversarial-compare`, …) into `src/shots.json`. Remotion eases a camera between those measured rectangles.
- **The numbers** come from the app's own code. `src/script.ts` imports `calculateProofMetrics` from `../../lib/deictic` and runs it against the real fixtures, so the captions and the closing card cannot drift from what the product actually measures.

## Why not a screen recording

The first version used Chrome's `page.screencast()`. That API only emits a frame when the page repaints, so a static hold produces almost no frames and the clip's timeline drifts several seconds from wall clock — which makes it impossible to place a caption or a camera move reliably. Forcing continuous repaints did not fix it.

Capturing discrete states and animating between them in Remotion gives an exact frame-accurate timeline, crisper imagery (the source is 2×, so a crop is a downscale rather than an upscale), and smooth 30 fps motion. The trade-off is that in-app transition animations become cross-fades between states.

## Regenerating

```bash
# from the repository root, with the app running (npm run dev)
npm run capture     # drives the app, writes demo/public/shots/*.jpg + demo/src/shots.json
```

```bash
# from this directory
npm install
npx remotion studio                                   # live preview
npx remotion render DeicticDemo ../demo-video/deictic-demo.mp4 --codec=h264 --crf=18
```

## Structure

```text
src/script.ts             Beat order, section labels, caption timings, real metrics
src/shots.json            Generated: captured page states + measured camera targets
src/shots.ts              Typed accessor over the manifest
src/theme.ts              Palette and fonts, matched to the application
src/DeicticDemo.tsx       Top-level TransitionSeries
src/components/Camera.tsx Crop maths: fits a measured rectangle to the stage aspect
src/components/Beat.tsx   One beat: camera, cross-fades, section chip, progress
src/components/Captions.tsx Word-by-word caption reveal
src/components/Cards.tsx  Opening and closing cards, with counting-up statistics
public/shots/             Generated: captured page images
```

## Notes

- Tailwind's preflight is deliberately not imported. Its `img { max-width: 100% }` rule silently capped the camera image and collapsed every crop back to the full page.
- Caption timings in `src/script.ts` are aligned to the shot boundaries in `shots.json`, so a line lands while the camera is looking at the thing it describes. If you change a shot's `durationInFrames` in `scripts/capture.mjs`, retime that beat's captions to match.
