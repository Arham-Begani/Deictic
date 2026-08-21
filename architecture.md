# Deictic Architecture

## System overview

```text
                 ┌──────────────────┐
                 │ STEM lecture     │
                 │ video            │
                 └────────┬─────────┘
                          │
              ┌───────────┴───────────┐
              │                       │
              ▼                       ▼
       Speech/transcript        Video frames
              │                       │
              ▼                       ▼
       Deictic detector       Visual target extractor
              │                       │
              └───────────┬───────────┘
                          ▼
                Reference resolver
                          │
                          ▼
              Reference → Target graph
                          │
             ┌────────────┴────────────┐
             ▼                         ▼
       Caption renderer          Proof engine
             │                         │
             ▼                         ▼
       Highlight target          Before → after
```

## Core pipeline

### 1. Transcript

Obtain timestamped speech text.

Required:
- text
- start time
- end time

### 2. Deictic detection

Detect phrases such as:
- this
- that
- here
- there
- this equation
- this term
- this figure
- that line
- this value

Do not treat every pronoun as a deictic reference. Only flag references where visual context is necessary.

### 3. Visual target extraction

For relevant frames, identify:
- equations
- equation terms
- diagrams
- highlighted regions
- objects
- arrows
- labeled areas

### 4. Resolution

For each detected reference, choose the target using:
- temporal proximity
- speech semantics
- visual prominence
- pointer/gesture where available
- textual similarity
- spatial relation

### 5. UI

Render the result as a linked pair:

`caption phrase ↔ visual target`

## API boundary

Keep model calls behind one server-side adapter:

```ts
interface VisionLanguageProvider {
  analyzeFrame(input: AnalyzeFrameInput): Promise<AnalyzeFrameOutput>
  resolveReference(input: ResolveReferenceInput): Promise<ResolutionResult>
  analyzeLecture(input: AnalyzeLectureInput): Promise<LiveAnalysisResult>
}
```

This makes provider/model replacement possible without rewriting the application.

## Determinism

The seeded judge path must have deterministic evaluation fixtures.

The seeded fixture uses authored metadata and deterministic resolution. The upload path sends browser-extracted frames to the configured server-only provider and uses its structured response; if no provider is configured, the UI reports the blocker and never falls back to a seeded success.

## Security

- Never expose provider secrets in client code.
- Server-side model calls only.
- No credentials required for judge.
- Validate uploaded files if custom upload is implemented.
