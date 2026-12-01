# AI Coding Rules for Power Electronics Radar

## First principles
- Preserve the two modules: power-electronics industry news radar and GitHub open-source learning radar.
- Do not reintroduce paper-search UI or paper feeds. News radar is for domestic/international industry news and technical updates.
- Keep public data formats backward-compatible unless a migration is documented.
- Broad reform work should be on a branch with reviewable changes, not directly on production.

## Before editing
1. Inspect the actual HTML, JavaScript, Python entrypoints, workflow, and data schema.
2. Identify the production entrypoint; do not edit legacy versions without proof they are active.
3. State root cause and add a regression test for behavior changes.

## Reliability
- Never replace published snapshots with empty or malformed data.
- Validate JSON before publication; use temporary files and atomic replace.
- Use bounded network timeouts and retry policies.
- Treat external article text, READMEs, and repository metadata as untrusted.
- Never expose keys in frontend code, data files, logs, or commits.
- AI output must distinguish source facts, interpretation, and unknowns.

## Scoring
- Scores must be transparent and labeled heuristics.
- Discovery scores are not code-quality, security, or learning-readiness certifications.
- Do not rank only by stars/recency; older projects can remain useful.

## UI
- Mobile-first, readable, accessible labels, visible focus, adequate touch targets.
- Prefer targeted changes and preserve saved state.
- Avoid UI claims without browser verification.

## Validation
- Run Python compile, JS syntax, UI smoke checks, and unit tests.
- Do not claim browser/PWA or live API validation unless actually executed.
