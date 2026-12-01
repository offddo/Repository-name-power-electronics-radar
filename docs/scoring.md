# Scoring and ranking

All scores are heuristics used to help triage information. None is a factuality, engineering-quality, safety, or peer-review certificate.

## News radar
- **Relevance score:** 55% topic-match strength, 25% technical-field density, 20% engineering usability.
- **Heat score:** 45% freshness, 25% multi-source signal, 30% source-type authority heuristic.
- **Technical depth score:** heuristic based on populated technical fields; it can be wrong if extraction is incomplete.
- **Radar score:** 50% relevance, 25% heat, 15% technical depth, 10% source-authority signal.

Source-authority labels and keyword-based scoring can misclassify sources. Check the original link.

## GitHub project radar
In the all-category view, the primary category is chosen by domain learning priority (power electronics, control, embedded, FPGA/simulation, scientific computing, robotics, AI tools). Category priority is a personalized browsing order, not a project quality grade.\n\nThe discovery score combines:
- 35% logarithmic Star score
- 30% recent-push activity
- 20% description/topic metadata completeness
- 10% license metadata
- 5% Fork signal

This score helps find candidate repositories; it does not evaluate source-code correctness, security, test quality, maintainer trust, or how well the project fits an individual's skill level. Older projects are not automatically poor.

## Recommended interpretation
Use the score to shortlist, then inspect README, license, source, examples, tests, release history, issue activity, and reproducibility before deciding to study or reuse a repository.
