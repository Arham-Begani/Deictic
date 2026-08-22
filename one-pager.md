# Deictic

## Captions tell you what was said. They do not always tell you what "this" means.

### Built for

Deaf STEM learners watching lectures where the teacher's spoken explanation and visual material carry meaning together.

### The barrier

A teacher can say:

> "Now this becomes negative."

A hearing learner uses pointing, gaze, board position, and gesture to resolve "this". A caption-only learner receives only the word.

The missing information is not another sentence. It is the **referent**.

### What Deictic does

Deictic combines timestamped speech with the visual lecture frame and converts deictic references into explicit, clickable targets.

```text
Normal:
"Now this becomes negative."

Deictic:
"Now [THIS -> -v0] becomes negative."
              ^
        exact target, highlighted on the frame
```

Resolution uses five signals: timestamp proximity, the phrase's head noun, a
cross-modal match between the glyphs on the board and the words that were
spoken, a spatial cue ("below the line"), and a weak size prior.

### Proof

Ten deliberate references across a short mechanics lecture. Every frame carries
several plausible targets, so the resolver has to choose rather than point.

```text
Candidate targets weighed:                36
Distractors rejected:                     26

Unresolved - plain captions:              10
Wrong      - naive "biggest nearby":       7
Unresolved - Deictic:                      0
Correctly resolved:                    10/10
```

A second domain (energy transfer, 6 references) weighs 51 candidates and
resolves 6/6.

The naive baseline is the load-bearing number: "pick the biggest target near the
timestamp" is what a system faking this would do, and it gets 7 of 10 wrong. If
the distractors were decorative it would score as well as the resolver.

The adversarial fixture then moves and relabels the referenced term. The system
re-resolves from scratch and reports both the IoU with the old box (0.00) and
what a fresh run now selects. A cached answer cannot survive that.

Target geometry is measured from the rendered DOM rather than drawn from
constants; the proof panel reports the measured-vs-annotated IoU agreement
(~0.94).

### What we do not claim

Deictic does not replace interpreters and does not claim to solve every
accessibility problem in STEM education. The cross-modal lexicon is small and
hand-built for these two lectures.

### Built with

Next.js, TypeScript, a hand-written resolver and lexicon, HTML/CSS lecture
frames, an optional server-only OpenAI vision/transcription provider for the
custom-upload lab, Remotion for the demo video, and Codex coding assistance. No
external runtime model is used on the public seeded path. The fixtures are
synthetic and authored for this project.

### Public demo

[https://deictic.vercel.app](https://deictic.vercel.app)

### Repository

GitHub repository URL pending publication; this workspace has no configured
GitHub remote or publishing credential.

### Boundary

Deictic proves reference resolution for this tested lecture format and exposes a
live frame-analysis path when a server provider is configured. It does not prove
universal STEM accessibility, interpreter replacement, or general lecture
understanding.
