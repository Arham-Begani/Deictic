# Codex Build Instructions — Deictic

## Mission

Build a polished, publicly accessible web prototype for the Suvidha AI Virtual Hackathon 2026.

The product is **Deictic**: a STEM lecture accessibility system that resolves visual references in captions.

The core demonstration must show:

Normal caption:
> “Now this becomes negative.”

Deictic:
> “Now **−v₀** becomes negative.”
> `THIS → velocity term in Equation 2`

Clicking `THIS` highlights the corresponding region of the lecture frame.

## Hackathon constraints

The submitted project must comply with the provided handbook:

- Build only after the prompt release and during the event window.
- Team size: 1–3.
- Public live demo.
- Judges must be able to use the demo without setup, installs, or credentials.
- Public GitHub repository.
- One-page submission.
- Disclose every AI model/API/coding assistant used.
- Disclose every dataset and its source/license.
- Open-source libraries/frameworks/APIs/models are allowed.
- Commit history is reviewed.

The handbook states that Problem Relevance and Originality each carry 30%, while Execution and Presentation each carry 20%. Do not optimize technical complexity at the expense of the narrow barrier and demonstration.

## Build philosophy

The core path must be real.

Do not fake:
- reference detection
- visual target selection
- transcript resolution
- highlighting
- proof metrics

Mock only peripheral UI or nonessential data.

## Required product flow

### Route: `/`

Landing screen with:
- project name
- one-sentence explanation
- “Try the demo” CTA
- short target-user statement

### Route: `/demo`

Seeded public demo.

Do NOT require:
- login
- API key
- upload for the primary judge path
- payment

The seeded lecture must load automatically.

### Demo screen

Three areas:

1. Video/frame viewer
2. Transcript/caption timeline
3. Reference inspector

When the current caption contains a deictic phrase:
- visually mark the phrase
- show its resolved target
- draw/animate a highlight around the target in the frame

Example:

`Now this becomes negative.`

becomes:

`Now [THIS → −v₀] becomes negative.`

### Reference inspector

Show:
- phrase
- resolved target
- confidence
- source timestamp
- target frame
- target type

Example:

Phrase: `this`
Target: `−v₀`
Type: `equation_term`
Timestamp: `00:21.4`

Avoid presenting confidence as scientific certainty. It is an internal model score.

## Proof panel

Display:

`Unresolved references`
Normal captions: 8
Deictic: 0

The number must be calculated from the seeded evaluation fixture.

Include a button:
`Run verification`

The verification should replay the evaluation set and recalculate the metric.

## Adversarial proof

The demo must contain a visible adversarial test.

Test:
- Modify/remove/move the referenced equation or target in a test fixture.
- Re-run resolution.
- The system must no longer blindly claim the old target.

The UI should show:
`Target changed → previous reference invalidated`

This demonstrates that Deictic is not merely matching fixed caption strings to hardcoded targets.

## Architecture

Keep it small.

Suggested stack:
- Next.js
- TypeScript
- Tailwind
- browser video/frame handling
- a server route for AI inference
- Featherless AI or another disclosed model/API for inference
- deterministic seeded evaluation fixtures

Do not introduce unnecessary infrastructure.

## Data model

Reference:
```ts
type Reference = {
  id: string
  phrase: string
  startMs: number
  endMs: number
  targetId: string
  targetType: "equation" | "equation_term" | "diagram" | "region" | "object"
  targetLabel: string
  frameTimeMs: number
  confidence: number
}
```

VisualTarget:
```ts
type VisualTarget = {
  id: string
  type: "equation" | "equation_term" | "diagram" | "region" | "object"
  label: string
  frameTimeMs: number
  bbox: {
    x: number
    y: number
    width: number
    height: number
  }
}
```

Caption:
```ts
type Caption = {
  id: string
  startMs: number
  endMs: number
  text: string
  references: string[]
}
```

## Evaluation

Create a fixed fixture with:
- 3 short STEM clips or one 3-minute lecture
- 8–12 intentional deictic references
- ground-truth target IDs
- timestamps
- bounding boxes
- normal-caption baseline

Minimum metric:

`unresolved_deictic_references`

Target:
`baseline > 0`
`Deictic = 0`

Also calculate:
`correctly_resolved / total_deictic_references`

Do not claim 100% until the actual fixture produces 100%.

## Implementation order

1. Build seeded lecture viewer.
2. Build transcript rendering.
3. Build visual target overlays.
4. Build reference data model.
5. Build reference-resolution pipeline.
6. Connect AI inference.
7. Add click-to-highlight.
8. Add verification.
9. Add adversarial fixture.
10. Polish presentation.
11. Test in fresh browser.
12. Prepare disclosure + README + one-pager.

## Failure handling

If AI inference fails:
- show the system as unresolved
- never silently fall back to a hardcoded successful result on the proof path

The judge should be able to see failure honestly.

## Final quality bar

A judge should understand the problem within 15 seconds and see the unusual behavior within 30–45 seconds.

The project should feel like:
“captions normally lose this information; Deictic reconstructs it.”

Not:
“AI generates captions.”
