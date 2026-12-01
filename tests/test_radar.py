import unittest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from radar_impl import canonical_url, same_event, topic_list


class RadarSmokeTests(unittest.TestCase):
    # QA branch validates the exact production collector source files.
    def test_tracking_query_is_removed(self):
        self.assertEqual(
            canonical_url("https://www.example.com/article/?utm_source=rss&gclid=abc&id=5#top"),
            "https://example.com/article?id=5",
        )

    def test_same_article_url_deduplicates(self):
        a = {"title": "SiC inverter announcement", "link": "https://example.com/story?utm_campaign=x", "paper": False}
        b = {"title": "Completely different headline", "link": "https://example.com/story", "paper": False}
        self.assertTrue(same_event(a, b))

    def test_similar_news_titles_require_same_publication_date(self):
        a = {"title": "Grid forming inverter new control technology launched", "link": "https://a.example/news", "published_at": "2026-11-20", "paper": False}
        b = {"title": "Grid forming inverter new control technology launched today", "link": "https://b.example/news", "published_at": "2026-11-20", "paper": False}
        c = dict(b, link="https://c.example/news", published_at="2026-11-10")
        self.assertTrue(same_event(a, b))
        self.assertFalse(same_event(a, c))

    def test_core_topics_are_tagged(self):
        tags = topic_list("800V AI data center solid-state transformer SiC")
        self.assertIn("800v", tags)
        self.assertIn("ai_dc", tags)
        self.assertIn("sst", tags)
        self.assertIn("sic", tags)


if __name__ == "__main__":
    unittest.main()
