# Deictic Proof Plan

## Central claim

Ordinary captions can preserve spoken words while losing the visual referent required to understand STEM instruction.

Deictic resolves those references into explicit visual targets.

## Primary metric

`unresolved_deictic_references`

Format:

`baseline → Deictic`

Example only:

`8 → 0`

The actual number must come from the final fixture.

## Secondary metric

`correctly_resolved / total_deictic_references`

Example only:

`8/8`

Do not publish the example unless the fixture produces it.

## Evaluation fixture

Create one fixed lecture with 8–12 deictic references.

Each reference must have:
- transcript phrase
- timestamp
- target ID
- target type
- ground-truth bounding box
- expected label

## Baseline

Run the same transcript with no visual resolution.

Count every deictic reference that remains semantically unresolved.

## Deictic

Run the full resolver.

A reference counts as resolved only if:
1. the system identifies a target;
2. the target matches ground truth;
3. the target can be highlighted;
4. the result is tied to the correct timestamp.

## Adversarial test

Create a second fixture where:
- the original equation moves;
- or a similar equation appears nearby;
- or the referenced target is removed.

The system must not blindly reuse the previous target.

Expected behavior:
`previous target invalid`

This is important because a hardcoded lookup would otherwise pass the normal demo.

## Proof UI

Show:

```text
VERIFICATION

Deictic references: 8
Baseline unresolved: 8
Deictic unresolved: 0
Correctly resolved: 8/8

Adversarial case:
Target moved
Previous reference: INVALIDATED
```

Only display actual values.

## Honest refusal

Deictic verifies reference resolution for the tested lecture format.

It does NOT prove:
- accessibility for every deaf learner;
- interpreter replacement;
- perfect lecture understanding;
- general STEM comprehension.
