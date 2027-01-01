#!/usr/bin/env python3
"""Lightweight static UI smoke checks for the responsive radar website."""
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
        self.theme_colors = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "meta" and attrs.get("name") == "theme-color":
            self.theme_colors.append(attrs.get("content", ""))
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
required = {
    "q", "clearSearch", "pwaInstall", "settingsToggle", "settingsPanel", "findInList", "clearProjectSearch", "powerRadarView",
    "projectRadarView", "projectSearch", "projectSort", "projectGrid",
    "projectAI", "projectAIResult", "projectCloseAI", "projectLanguageFilter",
    "projectActivityFilter", "projectStarsFilter", "projectStatusFilter",
    "projectLoadMore", "backToTop", "projectClearFilters",
}
missing = sorted(required - set(parser.ids))
if missing:
    fail("required UI elements missing: " + ", ".join(missing))
if parser.theme_colors != ["#ffffff", "#161b22"] or "themeToggle" in parser.ids:
    fail("both system theme colors are required without a per-site override")
if any("academic-radar" in asset for asset in parser.assets):
    fail("obsolete academic-paper UI assets still referenced")
for asset in parser.assets:
    asset_path = asset.split("?", 1)[0].split("#", 1)[0]
    if not (ROOT / asset_path.removeprefix("./")).exists():
        fail("local asset missing: " + asset)
stylesheet = ROOT / "assets/radar-polish.css"
text = stylesheet.read_text(encoding="utf-8")
if text.count("{") != text.count("}"):
    fail("unbalanced CSS braces in assets/radar-polish.css")
if not text.strip():
    fail("empty stylesheet: assets/radar-polish.css")
for n, code in enumerate(parser.inline_scripts, 1):
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tmp:
        tmp.write(code)
        path = tmp.name
    result = subprocess.run(["node", "--check", path], capture_output=True, text=True)
    Path(path).unlink(missing_ok=True)
    if result.returncode:
        fail(f"inline script {n} syntax error: {result.stderr.strip()}")
subprocess.run(["node", "tests/suite.cjs"], cwd=ROOT, check=True)
print(f"UI smoke checks passed: {len(parser.ids)} ids, {len(parser.inline_scripts)} inline scripts, local assets verified.")
