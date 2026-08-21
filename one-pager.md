# Deictic

## Captions tell you what was said. They do not always tell you what "this" means.

### Built for

Deaf STEM learners watching lectures where the teacher's spoken explanation and visual material carry meaning together.

### The barrier

A teacher can say:

> "Now this becomes negative."

A hearing learner can use the teacher's pointing, gaze, board position, or gesture to resolve "this".

A caption-only learner may receive only the word.

The missing information is not another sentence. It is the **referent**.

### What Deictic does

Deictic combines timestamped speech with the visual lecture frame and converts deictic references into explicit targets.

```text
Normal:
"Now this becomes negative."

Deictic:
"Now -v0 becomes negative."
       ^
   exact target
```

Clicking the reference highlights the corresponding visual region.

### Proof

The seeded evaluation fixture contains ten deliberate references across a short mechanics lecture. The current measured run is:

`Unresolved visual references`

Baseline: `10`
Deictic: `0`

`Correctly resolved: 10/10`

Then run the adversarial fixture, where the referenced visual target moves and changes. The system invalidates the old target rather than blindly reusing it.

### What we do not claim

Deictic does not replace interpreters and does not claim to solve every accessibility problem in STEM education.

### Built with

Next.js, TypeScript, deterministic fixture logic, HTML/CSS visual frames, an optional server-only OpenAI vision provider for live uploaded-frame analysis, and Codex coding assistance. No external runtime model or API is used in the public seeded path. The proof fixture is synthetic and authored for this project.

### Public demo

[https://deictic.vercel.app](https://deictic.vercel.app)

### Repository

GitHub repository URL is pending publication; this workspace has no configured GitHub remote or publishing credential.

### Boundary

Deictic proves reference resolution for this tested lecture format and exposes a live frame-analysis path when a server provider is configured. It does not prove universal STEM accessibility, interpreter replacement, automatic transcription for arbitrary uploads, or general lecture understanding.
