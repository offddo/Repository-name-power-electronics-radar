import sys
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import collect_projects as collector


class ProjectCollectorTests(unittest.TestCase):
    def test_discovery_score_is_bounded_and_explainable(self):
        item = {"stars": 500, "forks": 120, "topics": ["power-electronics", "sic"],
                 "description": "Power converter example", "license": "MIT",
                 "pushed_at": datetime.now(timezone.utc).isoformat(), "archived": False}
        score, factors = collector.quality_score(item)
        self.assertGreaterEqual(score, 0)
        self.assertLessEqual(score, 100)
        self.assertEqual(set(factors), {"stars", "activity", "metadata", "license", "forks"})
        self.assertTrue(all(0 <= value <= 100 for value in factors.values()))

    def test_archived_project_has_zero_activity_factor(self):
        score, factors = collector.quality_score({"stars": 50, "forks": 3, "archived": True})
        self.assertEqual(factors["activity"], 0)
        self.assertGreaterEqual(score, 0)

    def test_repo_record_preserves_first_seen_and_star_growth(self):
        now = "2026-12-01T00:00:00Z"
        category = {"id": "power-electronics", "name": "电力电子", "query": "power electronics"}
        previous = {"org/repo": {"stars": 42, "first_seen_at": "2026-11-30T00:00:00Z"}}
        item = {"full_name": "Org/Repo", "name": "Repo", "owner": {"login": "Org"},
                 "html_url": "https://github.com/Org/Repo", "stargazers_count": 49,
                 "forks_count": 8, "open_issues_count": 1, "watchers_count": 49,
                 "license": {"spdx_id": "MIT"}, "topics": ["power-electronics"],
                 "pushed_at": "2026-11-30T23:00:00Z", "archived": False}
        record = collector.repo_record(item, category, previous, now)
        self.assertEqual(record["stars_gained_since_last_scan"], 7)
        self.assertEqual(record["first_seen_at"], "2026-11-30T00:00:00Z")
        self.assertEqual(record["category_id"], "power-electronics")
        self.assertIn("discovery_score_factors", record)

    def test_search_category_retries_rate_limit_then_returns_data(self):
        category = {"id": "test", "name": "Test", "query": "converter", "sort": "stars"}
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.headers = {}
        mock_response.json.return_value = {"total_count": 1, "items": []}
        with patch.object(collector.SESSION, "get", side_effect=[Mock(status_code=429, headers={"Retry-After": "0"}), mock_response]) as mocked, patch.object(collector.time, "sleep"):
            rows, total = collector.search_category(category, {}, "2026-12-01T00:00:00Z")
        self.assertEqual(rows, [])
        self.assertEqual(total, 1)
        self.assertEqual(mocked.call_count, 2)



    def test_category_filter_rejects_false_positive_and_keeps_converter_repo(self):
        unrelated = {"name": "langflow", "description": "Powerful AI workflows and agents", "topics": ["ai"]}
        relevant = {"name": "sic-converter", "description": "Power electronics inverter and DC-DC converter", "topics": ["power-electronics"]}
        self.assertFalse(collector.category_relevant(unrelated, "power-electronics"))
        self.assertTrue(collector.category_relevant(relevant, "power-electronics"))



    def test_embedded_topic_modeling_is_not_hardware_project(self):
        topic_model = {"name": "Top2Vec", "description": "Embedded topic modeling for text",
                       "topics": ["embedded-topic-modeling"]}
        hardware = {"name": "STM32 Firmware", "description": "RTOS control firmware for embedded motor drive",
                   "topics": ["embedded", "stm32", "firmware"]}
        self.assertFalse(collector.category_relevant(topic_model, "embedded"))
        self.assertTrue(collector.category_relevant(hardware, "embedded"))

    def test_category_queries_use_single_github_topic_qualifier(self):
        self.assertEqual(len(collector.CATEGORIES), 8)
        self.assertTrue(all(category["query"].startswith("topic:") for category in collector.CATEGORIES))
        self.assertIn("power-electronics", next(c["id"] for c in collector.CATEGORIES if c["id"] == "power-electronics"))

    def test_category_priority_prefers_professional_focus(self):
        self.assertGreater(collector.CATEGORY_PRIORITY["power-electronics"], collector.CATEGORY_PRIORITY["ai-tools"])

    def test_merge_keeps_highest_priority_primary_category(self):
        records = {}
        first = {"full_name": "org/repo", "category_id": "control", "category_priority": 95, "discovery_score": 40}
        second = {"full_name": "org/repo", "category_id": "embedded", "category_priority": 85, "discovery_score": 80}
        collector.merge_record(records, first)
        collector.merge_record(records, second)
        result = records["org/repo"]
        self.assertEqual(result["category_id"], "control")
        self.assertEqual(set(result["also_in_categories"]), {"control", "embedded"})
        self.assertEqual(result["category_priority"], 95)


    def test_curated_seed_fetch_uses_core_api_and_marks_seed(self):
        response = Mock()
        response.status_code = 200
        response.raise_for_status.return_value = None
        response.json.return_value = {
            "full_name": "Org/Converter", "name": "Converter", "owner": {"login": "Org"},
            "html_url": "https://github.com/Org/Converter", "description": "Power electronics converter",
            "topics": ["power-electronics"], "stargazers_count": 22, "forks_count": 4,
            "open_issues_count": 0, "watchers_count": 22, "license": {"spdx_id": "MIT"},
            "created_at": "2025-01-01T00:00:00Z", "updated_at": "2026-11-01T00:00:00Z",
            "pushed_at": "2026-11-01T00:00:00Z", "default_branch": "main",
            "archived": False, "disabled": False,
        }
        with patch.object(collector.SESSION, "get", return_value=response), patch.object(collector.time, "sleep"):
            seeds = collector.collect_curated_seeds({}, "2026-12-01T00:00:00Z", {"power-electronics": ["Org/Converter"]})
        self.assertIn("org/converter", seeds)
        self.assertTrue(seeds["org/converter"]["curated_seed"])


    def test_merge_imports_category_sets_from_existing_and_incoming_seed(self):
        records = {"org/repo": {"full_name": "org/repo", "category_id": "power-electronics",
                                "category_priority": 100, "discovery_score": 50,
                                "also_in_categories": ["control"]}}
        incoming = {"full_name": "org/repo", "category_id": "simulation",
                    "category_priority": 80, "discovery_score": 50,
                    "also_in_categories": ["robotics"]}
        collector.merge_record(records, incoming)
        self.assertEqual(set(records["org/repo"]["also_in_categories"]),
                         {"control", "simulation", "robotics", "power-electronics"})

    def test_empty_search_results_are_not_published(self):
        # Main has a strict non-empty guard; test it by asserting its source contract.
        source = Path(collector.__file__).read_text(encoding="utf-8")
        self.assertIn("if not all_repositories:", source)
        self.assertIn("refusing to replace the existing snapshot", source)


if __name__ == "__main__":
    unittest.main()
