# AI + Dataset Disclosures

This is the factual disclosure for the current Deictic prototype. It should be updated if the team adds a runtime model, API, dataset, or another coding assistant before submission.

## AI tools and models used

| Tool/model | Purpose | Where used |
|---|---|---|
| Codex (GPT-5-based coding assistant) | Implementation assistance, debugging, test authoring, and refactoring | Repository scaffold, `lib/`, `app/`, and `components/` |
| OpenAI `gpt-5.4-nano` (configurable with `DEICTIC_VISION_MODEL`) | Optional live visual target extraction and deictic phrase-to-target resolution from browser-extracted lecture frames | Server-only `lib/provider.ts`, called by `app/api/analyze-upload/route.ts` when `OPENAI_API_KEY` is configured |
| OpenAI `gpt-transcribe` (configurable with `DEICTIC_TRANSCRIBE_MODEL`) | Optional timestamped speech-to-text from a browser-captured video audio track | Server-only `app/api/transcribe/route.ts` when `OPENAI_API_KEY` is configured |

The public seeded demo path does not call the runtime model; its proof remains deterministic and keyless. The upload lab's live path calls the disclosed model only when a server key is configured and reports configuration/provider failures instead of substituting fixture results.

## Featherless AI

Not used in this version. The provider abstraction allows a Featherless adapter to be added without changing the UI, but no Featherless request or model output is presented.

## Dataset disclosure

Dataset: self-collected/synthetic demo fixture created for this project.

- Source: authored by the team in `data/fixture.ts`.
- License/status: project-authored synthetic data; no third-party dataset is included.
- Use: two authored seeded STEM fixtures (ten mechanics references and six energy-transfer references), frame descriptions, visual-target metadata, ground-truth bounding boxes, and one adversarial changed-target case. Custom uploads are processed in-browser into representative frames and, when requested, a captured audio file; optional live providers analyze those inputs and return disclosed transcript/target outputs.
- Media note: the lecture visuals are generated with HTML/CSS in the application; there is no scraped or third-party video/audio asset.

## Coding-assistant disclosure

- `Codex (GPT-5-based coding assistant) - initial implementation, debugging, test authoring, and refactoring.`
- `Claude Code (Claude Opus 5) - rebuilt reference resolution around competing candidates, added the cross-modal lexicon, DOM-measured target geometry, the naive baseline, and the Remotion demo video.`

Only the tools listed above were used in this workspace.

## Demo video

The video in `demo-video/` is rendered with [Remotion](https://remotion.dev) from
screenshots of the running application, captured via Puppeteer. No stock footage,
third-party media, or generative video/audio model was used. All figures spoken or
shown in the video are computed at render time by the project's own proof engine
(`calculateProofMetrics`), not transcribed by hand.

## Final disclosure rule

Any model, API, dataset, or coding assistant added before submission must be added here with its exact name, purpose, and location of use.
