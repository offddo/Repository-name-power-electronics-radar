#!/usr/bin/env python3
"""Collect GitHub repositories for the personal open-source project radar.

This collector is intentionally separate from the power-electronics news pipeline.
It writes data/projects/latest.json and one immutable daily snapshot.
"""
from __future__ import annotations

import json
import os
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

import requests

ROOT = Path(__file__).resolve().parents[1]
PROJECTS_DIR = ROOT / "data" / "projects"
HISTORY_DIR = PROJECTS_DIR / "history"
LATEST_PATH = PROJECTS_DIR / "latest.json"
API = "https://api.github.com/search/repositories"
UTC = timezone.utc
BEIJING = timezone(timedelta(hours=8))

CATEGORIES = [
    {
        "id": "control",
        "name": "控制理论",
        "description": "控制系统、自动控制、系统辨识与优化",
        "query": "topic:control-systems",
    },
    {
        "id": "robotics",
        "name": "机器人",
        "description": "机器人学、ROS、运动规划与仿真",
        "query": "topic:robotics",
    },
    {
        "id": "embedded",
        "name": "嵌入式",
        "description": "嵌入式开发、STM32、RTOS 与边缘设备",
        "query": "topic:embedded",
    },
    {
        "id": "fpga",
        "name": "FPGA",
        "description": "FPGA、Verilog、VHDL 与数字硬件设计",
        "query": "topic:fpga",
    },
    {
        "id": "scientific-computing",
        "name": "科学计算",
        "description": "数值计算、科学编程、仿真与计算工具",
        "query": "topic:scientific-computing",
    },
    {
        "id": "ai-tools",
        "name": "AI 工具",
        "description": "LLM、AI Agent、自动化与开发者工具",
        "query": "topic:llm",
    },
]

SESSION = requests.Session()
SESSION.headers.update({
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "offddo-personal-open-source-radar",
})
TOKEN = os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")
if TOKEN:
    SESSION.headers["Authorization"] = f"Bearer {TOKEN}"


def iso_now() -> str:
    return datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def load_previous() -> dict:
    if not LATEST_PATH.exists():
        return {}
    try:
        return json.loads(LATEST_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def repo_record(item: dict, category: dict, previous: dict, scanned_at: str) -> dict:
    full_name = item.get("full_name", "")
    old = previous.get(full_name.lower(), {})
    stars = int(item.get("stargazers_count") or 0)
    old_stars = old.get("stars")
    license_info = item.get("license") or {}
    return {
        "id": full_name.lower(),
        "full_name": full_name,
        "name": item.get("name", ""),
        "owner": (item.get("owner") or {}).get("login", ""),
        "html_url": item.get("html_url", ""),
        "description": item.get("description") or "",
        "category_id": category["id"],
        "category_name": category["name"],
        "language": item.get("language"),
        "topics": item.get("topics") or [],
        "stars": stars,
        "forks": int(item.get("forks_count") or 0),
        "open_issues": int(item.get("open_issues_count") or 0),
        "watchers": int(item.get("watchers_count") or 0),
        "license": license_info.get("spdx_id") or license_info.get("name") or "",
        "created_at": item.get("created_at"),
        "updated_at": item.get("updated_at"),
        "pushed_at": item.get("pushed_at"),
        "default_branch": item.get("default_branch"),
        "archived": bool(item.get("archived")),
        "disabled": bool(item.get("disabled")),
        "first_seen_at": old.get("first_seen_at") or scanned_at,
        "last_seen_at": scanned_at,
        "previous_stars": old_stars,
        "stars_gained_since_last_scan": (
            max(0, stars - int(old_stars)) if old_stars is not None else None
        ),
    }


def search_category(category: dict, previous: dict, scanned_at: str) -> tuple[list[dict], int]:
    cutoff = (datetime.now(UTC).date() - timedelta(days=365)).isoformat()
    query = f"{category['query']} stars:>=10 pushed:>={cutoff} fork:false archived:false"
    params = {"q": query, "sort": "updated", "order": "desc", "per_page": 30, "page": 1}
    response = SESSION.get(API, params=params, timeout=30)
    response.raise_for_status()
    payload = response.json()
    records = [
        repo_record(item, category, previous, scanned_at)
        for item in payload.get("items", [])
        if item.get("full_name") and not item.get("archived") and not item.get("disabled")
    ]
    return records, int(payload.get("total_count") or 0)


def main() -> None:
    scanned_at = iso_now()
    date_key = datetime.now(BEIJING).date().isoformat()
    previous_data = load_previous()
    previous = {
        item.get("full_name", "").lower(): item
        for item in previous_data.get("repositories", [])
        if item.get("full_name")
    }

    all_repositories: dict[str, dict] = {}
    category_stats = []
    for index, category in enumerate(CATEGORIES):
        # Search API has a tighter unauthenticated limit; spacing requests also
        # keeps this job well below the standard 10-search-requests/minute ceiling.
        if index:
            time.sleep(7)
        records, total = search_category(category, previous, scanned_at)
        for record in records:
            key = record["full_name"].lower()
            existing = all_repositories.get(key)
            if existing:
                existing["also_in_categories"] = sorted(set(
                    existing.get("also_in_categories", []) + [category["id"]]
                ))
            else:
                record["also_in_categories"] = []
                all_repositories[key] = record
        category_stats.append({
            "id": category["id"],
            "name": category["name"],
            "candidate_count": len(records),
            "github_total_count": total,
        })
        print(f"{category['name']}: {len(records)} repositories (GitHub total {total})")

    if not all_repositories:
        raise RuntimeError("GitHub Search API returned zero repositories across all six categories; keeping the previous snapshot unchanged.")

    repositories = sorted(
        all_repositories.values(),
        key=lambda item: (
            item.get("stars_gained_since_last_scan") or 0,
            item.get("stars") or 0,
            item.get("pushed_at") or "",
        ),
        reverse=True,
    )
    payload = {
        "schema_version": "1.0",
        "radar_type": "github-open-source-projects",
        "scanned_at": scanned_at,
        "report_date": date_key,
        "category_count": len(CATEGORIES),
        "repository_count": len(repositories),
        "categories": CATEGORIES,
        "category_stats": category_stats,
        "repositories": repositories,
        "data_notes": [
            "Star 增长是相邻两次成功采集之间的差值，不等同于实时增长速度。",
            "首次发现的仓库没有历史 Star 差值。",
            "候选仓库由 GitHub Topics 搜索发现，分类结果可能存在交叉。",
        ],
    }

    PROJECTS_DIR.mkdir(parents=True, exist_ok=True)
    HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    LATEST_PATH.write_text(serialized, encoding="utf-8")
    (HISTORY_DIR / f"{date_key}.json").write_text(serialized, encoding="utf-8")
    print(f"Saved {len(repositories)} unique repositories to {LATEST_PATH}")


if __name__ == "__main__":
    main()
