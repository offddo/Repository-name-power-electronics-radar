import html
import re
import requests
from html.parser import HTMLParser

UA = "Mozilla/5.0 (compatible; PowerElectronicsRadar/1.0)"

class TextParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = 0
        self.parts = []
    def handle_starttag(self, tag, attrs):
        if tag.lower() in {"script", "style", "noscript", "svg", "nav", "footer", "header", "aside", "form"}:
            self.skip += 1
    def handle_endtag(self, tag):
        if tag.lower() in {"script", "style", "noscript", "svg", "nav", "footer", "header", "aside", "form"} and self.skip:
            self.skip -= 1
    def handle_data(self, data):
        if self.skip:
            return
        s = re.sub(r"\s+", " ", html.unescape(data)).strip()
        if s:
            self.parts.append(s)

def clean_text(text):
    text = html.unescape(str(text or ""))
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text)
        return text.strip()

def fetch_source(url, max_chars=9000):
    if not url or url.startswith("mailto:") or "news.google.com" in url:
        return ""
    try:
        r = requests.get(url, timeout=10, allow_redirects=True, headers={"User-Agent": UA, "Accept-Language": "zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7"})
        r.raise_for_status()
        content_type = r.headers.get("content-type", "").lower()
        # Never treat PDFs/binary documents as article text. PDF bytes can look like
        # mojibake when decoded as UTF-8 and must not enter AI grounding/history.
        if "text/html" not in content_type or "application/pdf" in content_type or r.content[:5] == b"%PDF-":
            return ""
        parser = TextParser()
        parser.feed(r.text[:3000000])
        text = clean_text(" ".join(parser.parts))
        if len(text) < 500:
            return ""
        text = re.sub(r"(?:cookie|privacy policy|subscribe|sign in|all rights reserved)\b[^.。]{0,220}", " ", text, flags=re.I)
        return clean_text(text)[:max_chars]
    except Exception as exc:
        print("Source fetch failed:", url, repr(exc))
        return ""

