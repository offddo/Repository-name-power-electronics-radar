#!/usr/bin/env python3
"""Lightweight UI smoke checks for the static radar website."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "index.html"

class AuditParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.inline_scripts = []
        self._script = None
        self.assets = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag in ("script", "link"):
            src = attrs.get("src") or attrs.get("href")
            if src and not src.startswith(("http://", "https://", "#")):
                self.assets.append(src)
        if tag == "script" and "src" not in attrs:
            self._script = []
    def handle_data(self, data):
        if self._script is not None:
            self._script.append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self._script is not None:
            self.inline_scripts.append("".join(self._script))
            self._script = None

def fail(message):
    raise SystemExit("UI smoke check failed: " + message)

if not HTML.exists():
    fail("index.html missing")
parser = AuditParser()
parser.feed(HTML.read_text(encoding="utf-8"))
duplicates = sorted({i for i in parser.ids if parser.ids.count(i) > 1})
if duplicates:
    fail("duplicate HTML id(s): " + ", ".join(duplicates))
required = {"q", "clearSearch", "pwaInstall", "powerRadarView",
             "projectRadarView", "projectSearch", "projectSort", "projectGrid",
             "projectAI", "projectAIResult", "projectCloseAI", "academicRadarView", "academicQuery", "academicSearch", "academicAIExpand", "academicResults", "academicAnalyze", "academicAiOutput", "projectLanguageFilter", "projectActivityFilter", "projectStarsFilter", "projectStatusFilter", "projectLoadMore", "backToTop", "projectClearFilters"}
missing = sorted(required - set(parser.ids))
if missing:
    fail("required UI elements missing: " + ", ".join(missing))
for asset in parser.assets:
    # Local links may carry a cache-busting query string; resolve only the path.
    asset_path = asset.split("?", 1)[0].split("#", 1)[0]
    if not (ROOT / asset_path.removeprefix("./")).exists():
        fail("local asset missing: " + asset)
for stylesheet in (ROOT / "assets/radar-polish.css", ROOT / "assets/academic-radar.css",):
    text = stylesheet.read_text(encoding="utf-8")
    if text.count("{") != text.count("}"):
        fail(f"unbalanced CSS braces in {stylesheet.relative_to(ROOT)}")
    if not text.strip():
        fail(f"empty stylesheet: {stylesheet.relative_to(ROOT)}")
for n, code in enumerate(parser.inline_scripts, 1):
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tmp:
        tmp.write(code)
        path = tmp.name
    result = subprocess.run(["node", "--check", path], capture_output=True, text=True)
    Path(path).unlink(missing_ok=True)
    if result.returncode:
        fail(f"inline script {n} syntax error: {result.stderr.strip()}")
print(f"UI smoke checks passed: {len(parser.ids)} ids, {len(parser.inline_scripts)} inline scripts, local assets verified.")
