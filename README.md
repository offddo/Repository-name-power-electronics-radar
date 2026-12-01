# ⚡ Power Electronics Radar

> A focused technical-intelligence dashboard for power electronics. Track papers, engineering news, industry releases, and open-source projects across the power-conversion ecosystem.

**Live site:** https://offddo.github.io/Repository-name-power-electronics-radar/

<div align="center">

![GitHub Pages](https://img.shields.io/badge/hosted-GitHub%20Pages-2563eb?style=flat-square)
![Automation](https://img.shields.io/badge/updates-GitHub%20Actions-0f172a?style=flat-square)
![AI](https://img.shields.io/badge/analysis-DeepSeek-0ea5e9?style=flat-square)

</div>

---

## Overview

Power Electronics Radar collects and organizes high-signal information in two separate modules:

- **Power Electronics Radar** — papers, domestic and international news, company technical announcements.
- **Open-Source Project Radar** — GitHub projects for control, robotics, embedded systems, FPGA, scientific computing, and AI tools.

The goal is to reduce noise and make it easier to identify developments worth reading, researching, or reproducing.

## Technology watchlist

| Topic | Coverage |
|---|---|
| SST | Solid-state transformers |
| SiC / GaN | Wide-bandgap power semiconductors |
| GFM / PCS | Grid-forming converters and energy-storage conversion |
| DAB / CLLC / LLC | Isolated and resonant DC/DC topologies |
| 800 V / AI DC | High-voltage power architectures and AI data-center power |
| Magnetics | High-frequency magnetic components and integration |

## Features

- Time filters: today, yesterday, last 7 days, and all available history
- Search across titles, summaries, source names, and technical tags
- Separate domestic papers, domestic news, international items, and highlights
- Source links and evidence-oriented AI summaries
- Relevance, freshness, technical-depth, and radar-score indicators
- Independent GitHub project radar with sorting, favorites, and learning status
- AI-assisted README summaries, difficulty, activity, and setup guidance
- Mobile-friendly layout and installable PWA support

## Data pipeline

```text
RSS / journal discovery / Crossref
            ↓
       Candidate collection
            ↓
 Topic relevance screening
            ↓
    Original-source fetch
            ↓
    Deduplication / clustering
            ↓
  DeepSeek structured analysis
            ↓
  Validation + scoring + history
            ↓
     data.json → GitHub Pages
```

The collector is scheduled by GitHub Actions and can also be manually triggered from the repository's **Actions** tab. Times are configured in UTC and correspond to Beijing time.

## AI analysis & evidence policy

AI summaries are grounded in source text wherever available. The interface separates:

- **Plain-language summary** — a concise explanation of what happened and why it may matter.
- **Technical summary** — details explicitly supported by the article, such as device, topology, control approach, voltage/power, frequency, efficiency, or experimental results.

Missing values are omitted rather than guessed. Company statements and promotional claims are treated as claims from that source, not independently verified facts. Some publisher pages block automated access; those items may be excluded from the verified feed.

The project-radar AI feature uses the configured Cloudflare Worker as a proxy to DeepSeek. Keep API credentials on the server side—never commit keys to this repository or place them in browser code.

## Repository structure

```text
.
├── .github/workflows/
│   ├── radar.yml                 # Power-electronics collection & publishing
│   └── open-source-radar.yml      # GitHub project discovery
├── assets/
│   └── project-radar.css         # Project radar styles
├── data/
│   └── projects/
│       ├── latest.json
│       └── history/               # Daily snapshots
├── scripts/
│   ├── radar_runner.py            # Production collector entry point
│   ├── radar_impl.py              # RSS/Crossref collection & analysis
│   ├── source_fetcher.py          # Article text extraction
│   ├── source_enrichment.py        # Source enrichment / paper verification
│   ├── postprocess.py              # Date indexes, scores, daily brief
│   ├── collect_projects.py         # GitHub project discovery
│   └── project-radar.js            # Project-radar client
├── data.json                      # Published power-electronics events
├── index.html                     # Dashboard
└── README.md
```

## Automation

| Workflow | Schedule | Manual run |
|---|---|---|
| Power Electronics Radar | Daily | Actions → Power Electronics Radar → Run workflow |
| GitHub Open-Source Radar | Daily | Actions → Open Source Project Radar → Run workflow |

The collection workflow validates the generated data before publication. Historical records are merged and deduplicated so a fresh collection does not erase the archive.

## Run locally

Requires Python 3.12.

```bash
git clone https://github.com/offddo/Repository-name-power-electronics-radar.git
cd Repository-name-power-electronics-radar
python -m pip install feedparser requests googlenewsdecoder
python scripts/radar_runner.py
python scripts/postprocess.py
```

For AI analysis, configure the `DEEPSEEK_API_KEY` environment variable. Without a key, the collector's AI stage cannot run.

## Limitations

- RSS discovery, Google News links, Crossref metadata, and publisher access can change or be rate-limited.
- Article pages may be paywalled, robots-blocked, or unavailable to automated fetchers.
- Radar scores are internal, explainable signals—not a market ranking or external popularity score.
- GitHub project Star growth is measured between snapshots, not continuously.
- Browser-local favorites and learning states are not synchronized across devices.

## Contributing / feedback

Issues and suggestions are welcome. Useful reports should include the affected article or repository URL, the date, and the observed behavior—without sharing API keys or secrets.

---

## License & content

Code and collection logic are intended for learning and research. Article, paper, image, logo, and trademark rights remain with their respective owners. Please refer to original sources for full text and authoritative details.
