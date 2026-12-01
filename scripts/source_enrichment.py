"""Fetch source article text for the news radar; academic-paper collection is intentionally excluded."""
import html
import re
import requests

UA = "Mozilla/5.0 PowerElectronicsRadar/1.0"
TIMEOUT = 12
MAX_BODY = 14000

def clean_text(text):
    text = html.unescape(str(text or ""))
    text = re.sub(r"\\s+", " ", text)
    return text.strip()

def fetch_html(url):
    if not url or not url.startswith(("http://", "https://")):
        return "", ""
    try:
        response = requests.get(url, timeout=TIMEOUT, headers={"User-Agent": UA}, allow_redirects=True)
        response.raise_for_status()
        return response.url, response.text
    except Exception as exc:
        print("source fetch failed:", url, repr(exc))
        return url, ""

def extract_text(raw):
    if not raw:
        return ""
    raw = re.sub(r"<script[^>]*>.*?</script>", " ", raw, flags=re.I | re.S)
    raw = re.sub(r"<style[^>]*>.*?</style>", " ", raw, flags=re.I | re.S)
    raw = re.sub(r"<noscript[^>]*>.*?</noscript>", " ", raw, flags=re.I | re.S)
    blocks = re.findall(r"<(?:article|main|section)[^>]*>(.*?)</(?:article|main|section)>", raw, flags=re.I | re.S)
    candidates = blocks + re.findall(r"<p[^>]*>(.*?)</p>", raw, flags=re.I | re.S)
    texts = []
    for block in candidates:
        text = clean_text(re.sub(r"<[^>]+>", " ", block))
        if len(text) >= 45:
            texts.append(text)
    if not texts:
        return clean_text(re.sub(r"<[^>]+>", " ", raw))[:MAX_BODY]
    output, seen = [], set()
    for text in texts:
        if text not in seen:
            seen.add(text)
            output.append(text)
    return "\\n".join(output)[:MAX_BODY]

def fetch_source_text(url):
    final_url, raw = fetch_html(url)
    return final_url, extract_text(raw)

def enrich_events(events):
    """Fetch/normalize article text; mark extraction state without inventing content."""
    for event in events:
        url = event.get("link", "")
        final_url, body = fetch_source_text(url)
        if final_url and final_url != url:
            event["link"] = final_url
        if body:
            event["source_text"] = body[:MAX_BODY]
            event["source_content_status"] = "full_or_article_text"
        else:
            event["source_content_status"] = "rss_only"
    print("News sources enriched:", len(events))
    return events
