# Deictic

Deictic resolves visual references in STEM lecture captions. It turns:

> "Now this becomes negative."

into an explicit, clickable reference to the exact `-v0` term in the lecture frame.

## Run the demo

```bash
npm install
npm run dev
```

Open `http://localhost:3000/demo`. No login, API key, or external service is required. The extension lab is available at `http://localhost:3000/lab`.

Public demo: [deictic.vercel.app](https://deictic.vercel.app)

Production verification:

```bash
npm test
npm run typecheck
npm run build
```

## What is implemented

- Timestamped transcript and synchronized seeded lecture timeline.
- Ten deliberately authored deictic references with source timestamps, target IDs, types, and normalized bounding boxes.
- Phrase detection for references such as `this`, `this equation`, `that line`, `this term`, and `here`.
- Deterministic target resolution using timestamp proximity, phrase-type hints, and visible-target geometry.
- Inline `REFERENCE -> TARGET` captions and click-to-highlight target overlays.
- Reference inspector with target metadata, internal score, source timestamp, and bounding box.
- Verification replay that calculates baseline unresolved, Deictic unresolved, and correctly resolved values from the fixture.
- Adversarial replay that invalidates the previous target when the target moves and changes.
- Keyboard-visible controls, responsive layout, and reduced-motion CSS support.
- A second seeded STEM domain (`/lab`) for energy transfer, including an `object` target for a battery source.
- A browser-local custom-video sandbox that validates file type/size, reads duration metadata asynchronously, previews the video, and runs real deictic phrase detection on an entered caption.
- Resolution diagnostics that identify successful targets, missing targets, confidence, timestamps, and honest blockers.

The current fixture produces the measured result `10 -> 0` for unresolved deictic references and `10/10` correctly resolved. The UI recalculates this result at runtime; it does not read a display-only constant.

## Honest boundary / what is mocked

The seeded lectures are synthetic fixtures: their transcripts, frame artwork, target metadata, and ground-truth annotations are authored for this proof. The custom sandbox accepts a local video and processes browser metadata, but does not upload, transcribe audio, or extract visual targets with a live vision model. The resolver itself is real deterministic application logic, and seeded ground-truth annotations are used only to evaluate its output after resolution.

`lib/provider.ts` defines the `VisionLanguageProvider` seam. The public path uses a keyless `FixtureVisionLanguageProvider`; no external model or Featherless AI inference is claimed or required.

## Repository structure

```text
app/          Next.js routes and global styles (`/`, `/demo`, `/lab`)
components/   Lecture viewer, captions, inspector, proof UI
data/         Synthetic lecture/evaluation/adversarial fixtures and energy domain
lib/          Types, resolver, proof engine, provider boundary, tests
*.md          Project brief, proof plan, one-pager, disclosures
```

## Disclosures

See [`disclosures.md`](./disclosures.md) for the actual coding assistant and synthetic dataset disclosure. See [`one-pager.md`](./one-pager.md) for the submission summary.

## Hackathon

Suvidha AI Virtual Hackathon 2026. This workspace now has an honest local Git history and a live Vercel demo. Public GitHub publication still requires the team's GitHub repository/remote credentials.
