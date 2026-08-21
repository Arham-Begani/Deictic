# Deictic

Deictic resolves visual references in STEM lecture captions. It turns:

> "Now this becomes negative."

into an explicit, clickable reference to the exact `-v0` term in the lecture frame.

## Run the demo

```bash
npm install
npm run dev
```

Open `http://localhost:3000/demo`. No login, API key, upload, or external service is required.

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

The current fixture produces the measured result `10 -> 0` for unresolved deictic references and `10/10` correctly resolved. The UI recalculates this result at runtime; it does not read a display-only constant.

## Honest boundary / what is mocked

The lecture is a synthetic seeded fixture: its transcript, frame artwork, target metadata, and ground-truth annotations are authored for this proof. There is no live audio transcription, video upload, or live vision-model extraction in this version. The resolver itself is real deterministic application logic, and the ground-truth annotations are used only to evaluate its output after resolution.

`lib/provider.ts` defines the `VisionLanguageProvider` seam. The public path uses a keyless `FixtureVisionLanguageProvider`; no external model or Featherless AI inference is claimed or required.

## Repository structure

```text
app/          Next.js routes and global styles
components/   Lecture viewer, captions, inspector, proof UI
data/         Synthetic lecture/evaluation/adversarial fixtures
lib/          Types, resolver, proof engine, provider boundary, tests
*.md          Project brief, proof plan, one-pager, disclosures
```

## Disclosures

See [`disclosures.md`](./disclosures.md) for the actual coding assistant and synthetic dataset disclosure. See [`one-pager.md`](./one-pager.md) for the submission summary.

## Hackathon

Suvidha AI Virtual Hackathon 2026. The repository contains no prior app scaffold or Git history at the start of implementation in this workspace; event-window commit history still needs to be created in the public repository by the team.
