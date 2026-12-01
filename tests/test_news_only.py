import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import radar_runner
import source_enrichment


class NewsOnlyRadarTests(unittest.TestCase):
    def test_paper_event_is_excluded_from_production_news_radar(self):
        paper = {"source_type": "国内论文", "title": "构网型变流器研究"}
        self.assertFalse(radar_runner.is_strongly_relevant(paper))

    def test_domestic_and_international_news_are_accepted_by_filter(self):
        domestic = {"source_type": "国内资讯", "title": "SiC MOSFET power converter launch"}
        international = {"source_type": "国际资讯", "title": "Grid-forming converter launch"}
        self.assertTrue(radar_runner.is_strongly_relevant(domestic))
        self.assertTrue(radar_runner.is_strongly_relevant(international))

    def test_article_extraction_removes_script_and_navigation_markup(self):
        html = """<html><body><nav>Navigation noise</nav><article><p>Power electronics engineering article provides a detailed description of a converter system and its technical design.</p><script>alert('ignore')</script></article></body></html>"""
        extracted = source_enrichment.extract_text(html)
        self.assertIn("Power electronics engineering article", extracted)
        self.assertNotIn("alert", extracted)
        self.assertNotIn("Navigation noise", extracted)


    def test_existing_article_text_is_not_fetched_again(self):
        event = {"link": "https://example.org/news", "source_text": "A" * 400,
                  "source_content_status": "full_article"}
        with mock.patch.object(source_enrichment, "fetch_source_text", side_effect=AssertionError("unexpected refetch")):
            result = source_enrichment.enrich_events([event])
        self.assertEqual(result[0]["source_text"], "A" * 400)
        self.assertEqual(result[0]["source_content_status"], "full_article")

    def test_enrichment_module_has_no_paper_discovery_entrypoint(self):
        self.assertFalse(hasattr(source_enrichment, "collect_domestic_papers"))
        self.assertFalse(hasattr(source_enrichment, "PAPER_FEEDS"))


if __name__ == "__main__":
    unittest.main()
