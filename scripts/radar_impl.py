import os
import json
import re
import html
import requests
import feedparser
from difflib import SequenceMatcher
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor, as_completed
try:
    from .source_fetcher import fetch_source, crossref_papers  # package import
except ImportError:
    from source_fetcher import fetch_source, crossref_papers  # script execution
try:
    from googlenewsdecoder import gnewsdecoder
except Exception:
    gnewsdecoder = None
RSS_SOURCES = [
    ("国际资讯 - Power Electronics", "https://news.google.com/rss/search?q=power+electronics&hl=en-US&gl=US&ceid=US:en", "国际资讯"),
    ("国际资讯 - SST", "https://news.google.com/rss/search?q=%22solid-state+transformer%22&hl=en-US&gl=US&ceid=US:en", "国际资讯"),
    ("国际资讯 - SiC", "https://news.google.com/rss/search?q=SiC+power+electronics&hl=en-US&gl=US&ceid=US:en", "国际资讯"),
    ("国际资讯 - GaN", "https://news.google.com/rss/search?q=GaN+power+electronics&hl=en-US&gl=US&ceid=US:en", "国际资讯"),
    ("国际资讯 - GFM PCS", "https://news.google.com/rss/search?q=%22grid-forming%22+PCS+power&hl=en-US&gl=US&ceid=US:en", "国际资讯"),
    ("国际资讯 - 800V AI DC", "https://news.google.com/rss/search?q=800V+AI+data+center+power&hl=en-US&gl=US&ceid=US:en", "国际资讯"),
    ("国际资讯 - DAB CLLC LLC", "https://news.google.com/rss/search?q=DAB+CLLC+LLC+power+electronics&hl=en-US&gl=US&ceid=US:en", "国际资讯"),
    ("国内资讯 - 中国电力电子", "https://news.google.com/rss/search?q=%E4%B8%AD%E5%9B%BD+%E7%94%B5%E5%8A%9B%E7%94%B5%E5%AD%90+SiC+GaN+PCS&hl=zh-CN&gl=CN&ceid=CN:zh-Hans", "国内资讯"),
    ("国内资讯 - 构网型变流器", "https://news.google.com/rss/search?q=%E6%9E%84%E7%BD%91%E5%9E%8B+%E5%8F%98%E6%B5%81%E5%99%A8+GFM+PCS&hl=zh-CN&gl=CN&ceid=CN:zh-Hans", "国内资讯"),
    ("国内资讯 - SiC GaN", "https://news.google.com/rss/search?q=SiC+GaN+%E7%94%B5%E5%8A%9B%E7%94%B5%E5%AD%90+%E5%8A%9F%E7%8E%87%E5%8D%8A%E5%AF%BC%E4%BD%93&hl=zh-CN&gl=CN&ceid=CN:zh-Hans", "国内资讯"),
    ("国内资讯 - 800V 数据中心", "https://news.google.com/rss/search?q=800V+%E6%95%B0%E6%8D%AE%E4%B8%AD%E5%BF%83+%E7%94%B5%E6%BA%90+%E7%94%B5%E5%8A%9B%E7%94%B5%E5%AD%90&hl=zh-CN&gl=CN&ceid=CN:zh-Hans", "国内资讯"),
    ("Power Electronics News", "https://www.powerelectronicsnews.com/feed/", "国际资讯"),
    ("PV Magazine", "https://www.pv-magazine.com/feed/", "国际资讯"),
    ("Electrical Engineering Portal", "https://electrical-engineering-portal.com/feed", "国际资讯"),
]
KEYWORDS = ["sst", "solid-state transformer", "solid state transformer", "sic", "silicon carbide", "gan", "gallium nitride", "grid-forming", "grid forming", "gfm", "pcs", "800v", "800 v", "ai data center", "ai datacenter", "power electronics", "power semiconductor", "wide-bandgap", "dual active bridge", "dab", "cllc", "llc", "magnetics", "构网型", "变流器", "电力电子", "碳化硅", "氮化镓"]
TOPICS = {"sst": ["sst", "solid-state transformer", "solid state transformer"], "sic": ["sic", "silicon carbide", "碳化硅"], "gan": ["gan", "gallium nitride", "氮化镓"], "gfm": ["grid-forming", "grid forming", "gfm", "构网型"], "pcs": ["pcs", "power conversion system", "变流器", "储能变流器"], "ai_dc": ["ai data center", "ai datacenter", "data center", "datacenter", "数据中心"], "dab": ["dab", "dual active bridge"], "cllc": ["cllc"], "llc": ["llc"], "800v": ["800v", "800 v", "800-volt", "800伏"], "magnetics": ["magnetics", "magnetic integration", "high-frequency magnetics", "磁性元件"]}
SOURCE_PRIORITY = {"ieee": 98, "nature.com": 98, "infineon": 96, "texas instruments": 96, "ti.com": 96, "renesas": 95, "sungrow": 95, "enphase": 95, "tmeic": 95, "pv magazine": 90, "electronic design": 82, "hpcwire": 78}
MAX_CANDIDATES = 140
MAX_EVENTS = 60

def clean(text):
    text = html.unescape(str(text or "")); text = re.sub(r"<script.*?</script>|<style.*?</style>", " ", text, flags=re.I | re.S); text = re.sub(r"<[^>]+>", " ", text); return re.sub(r"\s+", " ", text).strip()
def source_score(source):
    s = source.lower(); return max((v for k, v in SOURCE_PRIORITY.items() if k in s), default=40)
def topic_list(text):
    t = clean(text).lower(); return sorted(k for k, vals in TOPICS.items() if any(v.lower() in t for v in vals))
def parse_published(item):
    for key in ("published", "updated", "created"):
        value = item.get(key)
        if value:
            try:
                dt = parsedate_to_datetime(value); dt = dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc); return dt.astimezone(timezone.utc).isoformat()
            except Exception: pass
    return ""
def resolve_google(url):
    if not url or "news.google.com" not in url: return url
    resolved = url
    if gnewsdecoder is not None:
        try:
            result = gnewsdecoder(url, interval=1)
            if isinstance(result, dict) and result.get("status") and result.get("decoded_url"): resolved = result["decoded_url"]
        except Exception as exc: print("Google News decoder error:", repr(exc))
    try:
        r = requests.get(resolved, timeout=8, allow_redirects=True, headers={"User-Agent": "Mozilla/5.0 PowerElectronicsRadar"})
        if r.url and "news.google.com" not in r.url: resolved = r.url
    except Exception: pass
    return resolved
def canonical_url(url):
    if not url: return ""
    try:
        from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
        p = urlsplit(str(url).strip())
        ignored = {"utm_source","utm_medium","utm_campaign","utm_term","utm_content","gclid","fbclid","ocid"}
        q = [(k,v) for k,v in parse_qsl(p.query, keep_blank_values=True) if k.lower() not in ignored]
        host = p.netloc.lower().removeprefix("www.")
        path = re.sub(r"/+$", "", p.path)
        return urlunsplit((p.scheme.lower(), host, path, urlencode(q), ""))
    except Exception:
        return str(url).split("#",1)[0].rstrip("/")

def title_key(title):
    t = clean(title).lower()
    t = re.sub(r"\s*[|–—-]\s*(?:reuters|pv magazine|electronic design|simplywall\.st|power electronics news|ee times|semiconductor engineering|finance\.biggo\.com)\s*$", "", t, flags=re.I)
    t = re.sub(r"[^\w\u4e00-\u9fff ]", "", t)
    return re.sub(r"\s+", " ", t).strip()

def same_event(a, b):
    # Papers: DOI/URL or exact normalized title only. Do not merge distinct papers
    # merely because they share technical keywords.
    if a.get("paper") or b.get("paper"):
        ua, ub = canonical_url(a.get("link")), canonical_url(b.get("link"))
        if ua and ub and ua == ub:
            return True
        ta, tb = title_key(a.get("title","")), title_key(b.get("title",""))
        return bool(ta and tb and ta == tb)

    ua, ub = canonical_url(a.get("link")), canonical_url(b.get("link"))
    if ua and ub and ua == ub: return True
    ta, tb = title_key(a.get("title","")), title_key(b.get("title",""))
    if not ta or not tb: return False
    if ta == tb or SequenceMatcher(None, ta, tb).ratio() >= 0.88: return True

    # Same-story detection for news: require strong title overlap and a close
    # publication date, reducing accidental merges of separate technical reports.
    sa, sb = set(ta.split()), set(tb.split())
    overlap = len(sa & sb) / max(1, min(len(sa), len(sb)))
    da, db = (a.get("published_at") or "")[:10], (b.get("published_at") or "")[:10]
    close_date = bool(da and db and da == db)
    return len(sa) >= 5 and len(sb) >= 5 and overlap >= 0.78 and close_date

def add_candidate(candidates, seen, item, source_name, source_type):
    title = clean(item.get("title", "")); summary = clean(item.get("summary", ""))
    if not title or not any(k.lower() in (title + " " + summary).lower() for k in KEYWORDS): return
    link = item.get("link", "") or ""; key = link.split("#", 1)[0].rstrip("/") or title.lower()
    if key in seen: return
    seen.add(key); src = item.get("source"); source = clean(src.get("title") or src.get("name") or source_name) if isinstance(src, dict) else clean(src or source_name)
    candidates.append({"source": source, "source_type": source_type, "title": title, "summary": summary[:5000], "link": link, "published_at": parse_published(item), "score": source_score(source), "paper": False})
def collect_events():
    candidates, seen = [], set()
    feed_ok = 0
    feed_entries = 0
    feed_headers = {"User-Agent": "Mozilla/5.0 PowerElectronicsRadar/1.0", "Accept": "application/rss+xml,application/xml,text/xml,*/*"}
    def fetch_feed(source):
        source_name, url, source_type = source
        try:
            response = requests.get(url, timeout=15, headers=feed_headers)
            response.raise_for_status()
            feed = feedparser.parse(response.content)
            if feed.bozo and not feed.entries:
                raise ValueError(f"Feed parse error: {feed.bozo_exception}")
            return source_name, url, source_type, feed.entries, ""
        except Exception as exc:
            return source_name, url, source_type, [], repr(exc)

    # Fetch feeds in parallel, then process them in source order for stable ranking.
    with ThreadPoolExecutor(max_workers=6) as pool:
        feed_results = list(pool.map(fetch_feed, RSS_SOURCES))
    for source_name, url, source_type, entries, error in feed_results:
        if error:
            print(f"RSS FAIL: {source_name} url={url} error={error}")
            continue
        feed_ok += 1
        feed_entries += len(entries)
        print(f"RSS OK: {source_name} entries={len(entries)}")
        for item in entries[:15]:
            add_candidate(candidates, seen, item, source_name, source_type)
            if len(candidates) >= MAX_CANDIDATES:
                break
        if len(candidates) >= MAX_CANDIDATES:
            break
    print(f"RSS diagnostic: {feed_ok}/{len(RSS_SOURCES)} feeds OK, {feed_entries} entries, {len(candidates)} candidates")
    paper_journals = ["电力电子技术", "电力自动化设备", "电力系统自动化", "电工技术学报", "中国电机工程学报"]
    paper_keywords = ["构网型", "SiC", "GaN", "电力电子", "变流器", "储能变流器", "DAB", "CLLC", "LLC", "固态变压器"]
    for p in crossref_papers(paper_journals, paper_keywords, since="2026-01-01", rows=5):
        key = (p.get("link") or p["title"]).lower()
        if key not in seen: seen.add(key); candidates.append(p)
    grounded = []
    def prepare_source(c):
        if c.get("paper"):
            # Domestic papers use Crossref abstracts as the only grounding source.
            source_text = clean(c.get("summary", ""))
            if len(source_text) < 80:
                return None
        else:
            source_text = fetch_source(c.get("link", ""), max_chars=6000)
            c["source_content_status"] = "full_article" if len(source_text) >= 300 else "rss_excerpt"
            if len(source_text) < 300:
                rss_excerpt = clean(c.get("summary", ""))
                if len(rss_excerpt) < 120:
                    print("DROP: no readable publisher text or usable RSS excerpt:", c.get("title", ""))
                    return None
                source_text = "【RSS摘要；未能抓取全文，以下仅基于订阅摘要】" + rss_excerpt
        if any(mark in source_text for mark in ["�", "\x00", "PK\\x03\\x04"]) or source_text.count("Ã") >= 3:
            print("DROP: malformed text:", c.get("title", ""))
            return None
        c["source_text"] = source_text
        return c

    # Publisher pages are slow and often block automated requests; fetch them concurrently.
    with ThreadPoolExecutor(max_workers=10) as pool:
        futures = [pool.submit(prepare_source, c) for c in candidates]
        for future in as_completed(futures):
            try:
                event = future.result()
            except Exception as exc:
                print("Source preparation failed:", repr(exc))
                continue
            if event:
                grounded.append(event)
    clusters = []
    for article in sorted(grounded, key=lambda x: (x["score"], x["published_at"]), reverse=True):
        cluster = next((c for c in clusters if same_event(article, c["primary"])), None)
        if cluster:
            cluster["sources"].append({"source": article["source"], "source_type": article["source_type"], "title": article["title"], "link": article["link"], "published_at": article["published_at"]})
            if len(article["source_text"]) > len(cluster["primary"]["source_text"]): cluster["primary"].update({"summary": article["summary"], "source_text": article["source_text"]})
            if article["published_at"] and (not cluster["primary"]["published_at"] or article["published_at"] > cluster["primary"]["published_at"]): cluster["primary"]["published_at"] = article["published_at"]
        else: clusters.append({"primary": dict(article), "sources": []})
    print(f"Collection diagnostic: {len(candidates)} candidates, {len(grounded)} text-grounded, {len(clusters)} clusters")
    events = []
    for i, cluster in enumerate(clusters[:MAX_EVENTS], 1):
        p = cluster["primary"]
        events.append({"id": datetime.now(timezone.utc).strftime("%y%m%d") + "-" + f"{i:02d}", "title": p["title"], "category": topic_list(p["title"] + " " + p["summary"] + " " + p["source_text"]), "source_type": p["source_type"], "primary_source": p["source"], "published_at": p["published_at"], "link": p["link"], "summary_raw": p["summary"], "source_text": p["source_text"], "sources": cluster["sources"][:10]})
    return events

def ask_deepseek(events, report_date):
    key = os.environ["DEEPSEEK_API_KEY"]
    rules = """你是严谨的电力电子技术情报分析员。SOURCE_TEXT 是唯一事实依据；禁止使用模型常识补充事实、参数、拓扑、应用、性能或产业化状态。RSS摘要只能帮助定位，不能作为SOURCE_TEXT之外的事实依据。若SOURCE_TEXT以【RSS摘要】开头，明确告知用户本条仅依据订阅摘要而非全文，避免将未验证细节写成事实。
输出合法JSON，不要Markdown。plain_summary 3-5句，面向普通读者；technical_summary 5-8句，面向电力电子工程师，而且二者不能只是同义改写。
technical_summary只能讨论SOURCE_TEXT明确出现的器件、拓扑、控制、参数、实验、产品或产业化信息。SOURCE_TEXT没有明确写出的内容必须省略，不得推断。
论文必须以摘要/正文明确内容为依据，不能根据标题猜结论。企业宣传中的“首个/领先/量产”等只能作为来源声称。
不要输出“原文未提供”“未知参数”等填充句；缺失内容直接不写。保留输入的id、source_type、primary_source、published_at、link、sources。
"""
    schema = {"events": [{"id": "", "title": "", "source_type": "", "primary_source": "", "published_at": "", "link": "", "category": [], "importance": "重点|一般", "plain_summary": "", "technical_summary": "", "technical": {"voltage": "", "power": "", "topology": "", "device": "", "switching_frequency": "", "efficiency": "", "power_density": "", "isolation": "", "control": "", "application": ""}, "industrialization": {"stage": "研究论文|实验室样机|工程样机|产品发布|试点/示范|试产|量产|商业部署|未知", "status": "", "target": ""}, "evidence": {"confirmed_facts": [], "source_claims": [], "inferences": [], "unknowns": []}, "sources": []}], "directions": {}, "observations": [], "quality_notes": ""}
    prompt = rules + "\n报告日期：" + report_date + "\n输出结构：\n" + json.dumps(schema, ensure_ascii=False) + "\n输入事件（只允许引用每条的SOURCE_TEXT）：\n" + json.dumps(events, ensure_ascii=False)
    payload = {"model": "deepseek-chat", "messages": [{"role": "system", "content": "只输出合法JSON；严格执行SOURCE_TEXT事实边界。"}, {"role": "user", "content": prompt}], "temperature": 0.05, "max_tokens": 9000, "response_format": {"type": "json_object"}}
    response = None
    for attempt in range(3):
        response = requests.post("https://api.deepseek.com/chat/completions", headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"}, json=payload, timeout=180)
        if response.status_code == 429 or response.status_code >= 500:
            wait = min(30, 5 * (attempt + 1))
            print(f"DeepSeek temporary status {response.status_code}; retry {attempt + 1}/3 after {wait}s")
            if attempt < 2:
                import time
                time.sleep(wait)
                continue
        response.raise_for_status()
        break
    if response is None:
        raise RuntimeError("DeepSeek request failed without a response")
    result = response.json()
    message = result.get("choices", [{}])[0].get("message", {})
    content = message.get("content") or ""
    if not content.strip():
        raise ValueError("DeepSeek returned an empty content body")
    content = content.strip().replace("```json", "").replace("```", "").strip()
    return json.loads(content)

def normalize_ai_event(ai_event, base):
    e = dict(ai_event or {})
    for k in ["id", "title", "source_type", "primary_source", "published_at", "link", "summary_raw", "source_text", "source_content_status"]: e[k] = base.get(k, e.get(k, ""))
    e["category"] = e.get("category") or base.get("category", []); e["sources"] = e.get("sources") or base.get("sources", []); e["plain_summary"] = clean(e.get("plain_summary", "")); e["technical_summary"] = clean(e.get("technical_summary", ""))
    technical = dict(e.get("technical") or {})
    for k in ["voltage", "power", "topology", "device", "switching_frequency", "efficiency", "power_density", "isolation", "control", "application"]: technical[k] = technical.get(k, "")
    e["technical"] = technical; ind = dict(e.get("industrialization") or {}); ind["stage"] = ind.get("stage") or "未知"; ind["status"] = ind.get("status", ""); ind["target"] = ind.get("target", ""); e["industrialization"] = ind
    evidence = dict(e.get("evidence") or {})
    for k in ["confirmed_facts", "source_claims", "inferences", "unknowns"]: evidence[k] = evidence.get(k) or []
    e["evidence"] = evidence; return e
def fallback_event(base):
    e = normalize_ai_event({}, base); e["plain_summary"] = clean(base.get("summary_raw", "")); e["technical_summary"] = ""; return e
def main():
    tz = timezone(timedelta(hours=8)); now = datetime.now(timezone.utc).astimezone(tz); report_date = now.strftime("%Y-%m-%d"); raw_events = collect_events()
    if not raw_events:
        ai = {"events": [], "directions": {}, "observations": [], "quality_notes": "本次没有获得具有可核验原文内容的强相关事件。"}; events = []
    else:
        try:
            # Process in batches so longer, richer summaries do not get truncated.
            ai = {"events": [], "directions": {}, "observations": [], "quality_notes": ""}
            for start in range(0, len(raw_events), 10):
                batch = raw_events[start:start+10]
                part = ask_deepseek(batch, report_date)
                ai["events"].extend(part.get("events", []))
                ai["directions"].update(part.get("directions", {}) or {})
                ai["observations"].extend(part.get("observations", []) or [])
                if part.get("quality_notes"): ai["quality_notes"] = part["quality_notes"]
            by_id = {x["id"]: x for x in raw_events}
            by_title = {clean(x.get("title", "")).lower(): x for x in raw_events}
            by_link = {str(x.get("link", "")).rstrip("/"): x for x in raw_events}
            events = []
            for item in ai.get("events", []):
                ident = str(item.get("id") or "")
                base = by_id.get(ident) or by_title.get(clean(item.get("title", "")).lower()) or by_link.get(str(item.get("link", "")).rstrip("/"))
                if base:
                    events.append(normalize_ai_event(item, base))
            if not events: raise ValueError("AI returned no matching events")
        except Exception as exc:
            print("AI structured output failed:", repr(exc)); ai = {"events": [], "directions": {}, "observations": [], "quality_notes": "本次AI分析未完成，以下仅保留已核验原文内容。"}; events = [fallback_event(x) for x in raw_events]
    data = {"schema_version": "3.4", "updated": now.isoformat(), "report_date": report_date, "event_count": len(events), "events": events, "directions": ai.get("directions", {}), "observations": ai.get("observations", []), "quality_notes": ai.get("quality_notes", "")}
    with open("data.json", "w", encoding="utf-8") as handle: json.dump(data, handle, ensure_ascii=False, indent=2)
    print("Validated", len(events), "grounded events")
if __name__ == "__main__": main()
