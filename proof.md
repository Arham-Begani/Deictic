# Deictic Proof Plan

## Central claim

Ordinary captions can preserve spoken words while losing the visual referent
required to understand STEM instruction. Deictic resolves those references into
explicit visual targets.

## Why an accuracy number alone is not proof

A fixture with one visual target per frame makes 10/10 unavoidable: the resolver
"scores" a single candidate and picks it. The first version of this fixture had
exactly that flaw.

The fixture therefore places several plausible targets in every frame — the
whole equation, each of its terms, a chalk note, a diagram region — and reports
three numbers side by side.

## Primary metric

`unresolved_deictic_references`

```text
plain captions -> Deictic
       10      ->    0
```

## Load-bearing metric

`naive_heuristic_wrong`

A second resolver runs on the same data: pick the largest target near the
timestamp. This is what a system faking reference resolution would do.

```text
Naive "biggest nearby": 7 of 10 wrong
Deictic:                0 of 10 wrong
```

If the distractors were decorative, both numbers would match. The gap is the
evidence that resolution is doing work.

## Secondary metrics

```text
Candidate targets weighed:  36   (across 10 references)
Distractors rejected:       26
Correctly resolved:      10/10
Geometry agreement:       ~0.94 mean IoU, measured vs annotated
```

Second domain (energy transfer, 6 references): 51 candidates weighed, 45
distractors rejected, naive 5 wrong, Deictic 0 wrong, 6/6 correct.

## Evaluation fixture

`data/fixture.ts` — a fixed mechanics lecture with 10 deictic references.

Each reference carries:
- transcript phrase and its source timestamp
- ground-truth target ID and type
- ground-truth bounding box
- expected label

Each frame carries 3–4 visual targets, of which one is correct.

Ground-truth geometry is **generated, not estimated**: `npm run measure` opens
`/dev/measure` in a real browser, reads the bounding box of every element
carrying `data-target-id`, and writes `data/measured-boxes.ts`.

## Baseline

Run the same transcript with no visual resolution. Every deictic reference
remains semantically unresolved. Baseline = total references.

## Deictic

A reference counts as resolved only if:
1. the system identifies a target;
2. that target ID matches ground truth;
3. the target can be highlighted at its measured position;
4. the result is tied to the correct timestamp.

## Adversarial test

`data/fixture.ts` exports `adversarialFixture`, in which the referenced `−v₀`
term is replaced by a plain `v₀` in a different board position.

The system must not reuse the previous target. `runAdversarialVerification`
re-runs the resolver against the changed frame from scratch and reports:

```text
Previous target: INVALIDATED
Reason:          target_moved
IoU with old box: 0.00
Re-resolved to:  v0   (not the cached -v0)
```

Reporting the *re-run* answer, not just the invalidation, is what distinguishes
a real re-resolution from a hardcoded "invalid" string.

## Proof UI

The verification panel displays, all recalculated at render time:

```text
VERIFICATION

Deictic references:            10
Candidate targets weighed:     36
Distractors rejected:          26

Unresolved - plain captions:   10
Wrong      - naive heuristic:   7
Unresolved - Deictic:           0
Correctly resolved:         10/10

Geometry agreement: 4/4 boxes, mean IoU 0.94
```

`npm run probe` prints the same values, plus the full ranked candidate list and
per-signal score breakdown for every reference, from the command line.

## Honest refusal

Deictic verifies reference resolution for the tested lecture format.

It does NOT prove:
- accessibility for every deaf learner;
- interpreter replacement;
- perfect lecture understanding;
- general STEM comprehension.

The cross-modal lexicon in `lib/lexicon.ts` is hand-built and covers the
notation used in these two lectures. Arbitrary lectures would require OCR and a
learned model in its place.
