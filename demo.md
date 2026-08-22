# Deictic Demo Script

The rendered video lives at `demo-video/deictic-demo.mp4` (85s, 1920x1080, 30fps).
It is produced by the Remotion project in `demo/` from real captures of the running
app — see [`demo/README.md`](./demo/README.md).

## 0:00-0:06 — opening card

> Captions tell you what was said.
> They don't tell you what *this* means.

## 0:06-0:16 — 01 / The barrier

The seeded lecture frame, then the plain caption.

> A lecturer says: "Now this becomes negative."
> A hearing learner sees what the lecturer points at.
> A caption-only learner receives only the word.

## 0:16-0:28 — 02 / Resolution

The caption is rewritten; clicking the reference highlights the exact term.

> Deictic rewrites the caption with the actual referent.
> `THIS -> -v0`
> Click it, and the exact term lights up on the board.

## 0:28-0:41 — 03 / The reasoning

The ranked candidate list, including the rejected candidates.

> It had four candidates to choose between.
> The equation, both of its terms, and a chalk note.
> Only -v0 carries the sign the caption said out loud.

## 0:41-0:54 — 04 / A different cue

A second reference resolved by a spatial constraint rather than a word match.

> "Now divide by this value below the line."
> "Below the line" is a spatial constraint, not decoration.
> It resolves to dt - the denominator, not the numerator.

## 0:54-1:03 — 05 / The proof

Verification replays and every number recalculates.

> Every number is recalculated from the fixture, live.
> Plain captions leave 10 unresolved. Deictic leaves 0.

## 1:03-1:12 — 06 / Anti-hardcode check

The referenced term moves; the system re-resolves rather than replaying a cached answer.

> Now move the referenced term and re-run.
> A cached answer would survive this. Re-resolving cannot.

## 1:12-1:21 — 07 / Second domain

The same resolver on an energy-transfer lecture.

> Same resolver, a different subject.
> Energy transfer: 51 candidates, 6/6 resolved.

## 1:21-1:25 — closing card

The measured result, then the refusal:

```text
Candidate targets weighed      36
Unresolved - plain captions    10
Wrong      - naive heuristic    7
Unresolved - Deictic            0
```

> Deictic does not replace an interpreter, and does not claim to solve every
> accessibility problem in STEM education.

## Rule

Every figure spoken or shown in the video is computed by the same code the app
runs (`calculateProofMetrics` over the real fixtures). If the fixture changes,
the video's numbers change with it.
