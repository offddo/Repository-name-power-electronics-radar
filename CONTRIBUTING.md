# Contributing

This repository is maintained as a personal learning and technical-intelligence project. Prefer small, reviewable changes.

## Workflow
1. Define issue and expected behavior.
2. Work on a feature branch.
3. Keep changes focused.
4. Add regression tests.
5. Run QA:

```bash
python -m pip install -r requirements.txt
python -m py_compile scripts/radar_impl.py scripts/source_fetcher.py scripts/source_enrichment.py scripts/radar_runner.py scripts/postprocess.py scripts/collect_projects.py scripts/ui_smoke.py
node --check scripts/project-radar.js
node --check pwa.js
node --check sw.js
python scripts/ui_smoke.py
python -m unittest discover -s tests -v
```
6. Inspect generated data and mobile layout before merge.

## Data quality
- Preserve source URLs.
- Clearly distinguish full text from RSS excerpts.
- Scores are heuristics, not fact validation.
- Failed or empty collection must not erase previous snapshots.
