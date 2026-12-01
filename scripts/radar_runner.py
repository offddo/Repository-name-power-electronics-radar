"""Production runner for news-only power-electronics radar."""
import sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import radar_impl
from source_enrichment import enrich_events

CORE_TOPICS={"sst","sic","gan","gfm","pcs","dab","cllc","llc","800v","magnetics"}
NEWS_TYPES={"国内资讯","国际资讯"}

def is_strongly_relevant(event):
    """Keep industry news only; academic records are intentionally excluded."""
    if event.get("source_type") not in NEWS_TYPES:
        return False
    cats={str(x).lower() for x in (event.get("category") or [])}
    if cats & CORE_TOPICS:
        return True
    text=" ".join([str(event.get("title","")),str(event.get("summary_raw","")),str(event.get("source_text",""))]).lower()
    terms=[
      "solid-state transformer","solid state transformer","grid-forming","800v","ai data center",
      "dual active bridge","sic mosfet","gan power","wide-bandgap","magnetics","power electronics",
      "构网型","储能变流器","固态变压器","双有源桥","谐振变换器","电力电子","碳化硅","氮化镓",
    ]
    return any(term in text for term in terms)

def main():
    original_collect=radar_impl.collect_events
    def collect_news_only():
        events=enrich_events(original_collect())
        events=[event for event in events if is_strongly_relevant(event)]
        events.sort(key=lambda event:(event.get("score",0),event.get("published_at","")),reverse=True)
        events=events[:36]
        for event in events:
            if event.get("source_text"):
                event["source_text"]=event["source_text"][:5000]
            elif event.get("summary_raw"):
                event["source_text"]=event["summary_raw"][:3500]
        print("News-only enriched events:",len(events))
        print("Domestic news:",sum(1 for event in events if event.get("source_type")=="国内资讯"))
        print("International news:",sum(1 for event in events if event.get("source_type")=="国际资讯"))
        return events
    radar_impl.collect_events=collect_news_only
    radar_impl.main()

if __name__=="__main__":
    main()
