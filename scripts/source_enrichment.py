"""Fetch source article text only when the collector has no usable text."""
import html
import re
import requests

UA = "Mozilla/5.0 PowerElectronicsRadar/1.0"
TIMEOUT = 12
MAX_BODY = 14000

def clean_text(text):
    text = html.unescape(str(text or ""))
    text = re.sub(r"\s+", " ", text)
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
    return "\n".join(output)[:MAX_BODY]

def fetch_source_text(url):
    final_url, raw = fetch_html(url)
    return final_url, extract_text(raw)

def enrich_events(events):
    """Preserve already collected text; fetch only missing/short content as fallback."""
    for event in events:
        existing = clean_text(event.get("source_text", ""))
        if len(existing) >= 300:
            event["source_text"] = existing[:MAX_BODY]
            event.setdefault("source_content_status", "full_article")
            continue
        url = event.get("link", "")
        final_url, body = fetch_source_text(url)
        if final_url and final_url != url:
            event["link"] = final_url
        if len(body) >= 300:
            event["source_text"] = body[:MAX_BODY]
            event["source_content_status"] = "full_or_article_text"
        else:
            excerpt = clean_text(event.get("summary_raw", ""))
            if excerpt:
                event["source_text"] = excerpt[:MAX_BODY]
                event["source_content_status"] = "rss_only"
            else:
                event["source_text"] = ""
                event["source_content_status"] = "unavailable"
    print("News source text prepared:", len(events))
    return events
