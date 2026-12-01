# Architecture

## Product scope
- **News radar:** domestic and international power-electronics industry news and technical updates only.
- **Open-source radar:** discover GitHub projects for engineering and learning.
- Academic-paper discovery is intentionally out of scope for the site.

## News data flow
1. scripts/radar_impl.py reads configured RSS sources and filters candidate items by technical keywords.
2. It resolves links, retrieves publisher content when possible, and falls back to clearly labeled RSS excerpts.
3. URL/title/date deduplication forms event clusters while preserving source links.
4. scripts/radar_runner.py removes non-news records, applies topic relevance, and caps the daily set.
5. DeepSeek analysis uses only text included in the event payload; it must not invent missing technical details.
6. scripts/postprocess.py calculates derived scores, indexes dates/topics, and prepares briefs.
7. data.json is published to GitHub Pages.

## Project discovery data flow
1. scripts/collect_projects.py searches GitHub repositories across engineering topics.
2. Metadata is normalized into a stable repository record.
3. Duplicate repositories are merged while preserving category membership.
4. Discovery scores are calculated from public metadata only.
5. data/projects/latest.json and dated snapshots are written atomically.
6. scripts/project-radar.js loads the snapshot and applies client-side filters, sorting, favorites, and learning status.

## Reliability boundaries
- RSS, publisher pages, and GitHub search may be unavailable or rate limited.
- A collection run with zero candidates fails and must not overwrite the previous project snapshot.
- Offline PWA caches may serve stale data; they are not a database or sync mechanism.
- AI summary of README is not source-code review.
