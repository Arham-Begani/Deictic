# AI + Dataset Disclosures

This is the factual disclosure for the current Deictic prototype. It should be updated if the team adds a runtime model, API, dataset, or another coding assistant before submission.

## AI tools and models used

| Tool/model | Purpose | Where used |
|---|---|---|
| Codex (GPT-5-based coding assistant) | Implementation assistance, debugging, test authoring, and refactoring | Repository scaffold, `lib/`, `app/`, and `components/` |

No speech model, vision-language model, hosted inference API, or Featherless AI model is used by the current public demo path.

## Featherless AI

Not used in this version. `lib/provider.ts` keeps a provider boundary available for a future disclosed inference provider, but no Featherless request or model output is presented as part of this demo.

## Dataset disclosure

Dataset: self-collected/synthetic demo fixture created for this project.

- Source: authored by the team in `data/fixture.ts`.
- License/status: project-authored synthetic data; no third-party dataset is included.
- Use: two authored seeded STEM fixtures (ten mechanics references and six energy-transfer references), frame descriptions, visual-target metadata, ground-truth bounding boxes, and one adversarial changed-target case. Custom uploads are processed only for browser metadata and entered-caption phrase diagnostics.
- Media note: the lecture visuals are generated with HTML/CSS in the application; there is no scraped or third-party video/audio asset.

## Coding-assistant disclosure

`Codex - implementation assistance, debugging, test authoring, and refactoring.`

Only the tool listed above was used in this workspace.

## Final disclosure rule

Any model, API, dataset, or coding assistant added before submission must be added here with its exact name, purpose, and location of use.
