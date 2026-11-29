import os
import re
import time
import json
import hashlib
import warnings
from dotenv import load_dotenv

load_dotenv()
warnings.filterwarnings("ignore", message="This package")
from . import llm

CACHE_TTL = 3600
_cache = {}
_enabled = True
last_error = {"value": None}


def is_enabled() -> bool:
    return _enabled


def set_enabled(value: bool) -> bool:
    global _enabled
    _enabled = bool(value)
    return _enabled


def _cache_key(q: str) -> str:
    return hashlib.md5(q.encode()).hexdigest()


def _cached(key: str):
    entry = _cache.get(key)
    if entry and time.time() - entry["ts"] < CACHE_TTL:
        return entry["value"]
    return None


def _store(key: str, value):
    _cache[key] = {"ts": time.time(), "value": value}


def clear_cache():
    _cache.clear()


_STOPWORDS = {
    "the", "and", "for", "are", "but", "not", "you", "all", "any", "can",
    "had", "her", "was", "one", "our", "out", "day", "get", "has", "his",
    "how", "its", "may", "new", "now", "old", "see", "two", "way", "who",
    "did", "she", "use", "with", "that", "this", "from", "into", "than",
    "then", "them", "they", "your", "mine", "what", "when", "where", "which",
    "ecommerce",  # present in nearly every query; too generic to discriminate
}
_MIN_INTERVAL = 0.75
_last_call = {"ts": 0.0}


def _tokens(query: str) -> set:
    toks = set()
    for raw in query.lower().split():
        t = raw.strip(".,?!:;()[]\"'`")
        if len(t) >= 3 and t not in _STOPWORDS:
            toks.add(t)
    return toks


def _relevant(query: str, item: dict) -> bool:
    toks = _tokens(query)
    if not toks:
        return True
    hay = f"{item.get('title', '')} {item.get('snippet', '')} {item.get('url', '')}".lower()
    matched = sum(1 for t in toks if t in hay)
    if len(toks) <= 3:
        return matched >= 1
    # For multi-part queries require evidence on at least two distinct concepts
    return matched >= 2


def _ddgs_search(query: str, max_results: int, backend: str = None) -> list:
    out = []
    wait = _MIN_INTERVAL - (time.time() - _last_call["ts"])
    if wait > 0:
        time.sleep(wait)
    _last_call["ts"] = time.time()
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            try:
                from ddgs import DDGS
            except ImportError:
                from duckduckgo_search import DDGS
            kwargs = {"region": "wt-wt", "max_results": max_results}
            if backend:
                kwargs["backend"] = backend
            with DDGS() as ddgs:
                for r in ddgs.text(query, **kwargs):
                    title = (r.get("title") or "").strip()
                    url = (r.get("href") or "").strip()
                    if not title or not url:
                        continue
                    out.append({
                        "title": title,
                        "snippet": (r.get("body") or "").strip(),
                        "url": url,
                    })
    except Exception as e:
        last_error["value"] = str(e)
    return out


def _bing_search(query: str, max_results: int = 6) -> list:
    """Keyless Bing web search via its RSS endpoint."""
    try:
        import httpx
        from html import unescape

        resp = httpx.get(
            "https://www.bing.com/search",
            params={"q": query, "format": "rss", "count": max(max_results, 8)},
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"},
            timeout=12,
        )
        if resp.status_code != 200:
            return []
        out = []
        for block in re.findall(r"<item>(.*?)</item>", resp.text, re.S):
            title_m = re.search(r"<title>(.*?)</title>", block, re.S)
            link_m = re.search(r"<link>(.*?)</link>", block, re.S)
            desc_m = re.search(r"<description>(.*?)</description>", block, re.S)
            title = unescape(re.sub("<[^>]+>", "", title_m.group(1))).strip() if title_m else ""
            url = unescape(link_m.group(1)).strip() if link_m else ""
            snippet = unescape(re.sub("<[^>]+>", "", desc_m.group(1))).strip() if desc_m else ""
            if title and url and url.startswith("http"):
                clean = url.split("#")[0].split("?")[0]
                out.append({"title": title, "snippet": snippet, "url": clean})
            if len(out) >= max_results:
                break
        return out
    except Exception as e:
        last_error["value"] = f"bing: {e}"
        return []


def _news(query: str, max_results: int) -> list:
    """Google News RSS results for the query (good source for trends/news)."""
    try:
        import httpx
        from html import unescape

        resp = httpx.get(
            "https://news.google.com/rss/search",
            params={"q": query, "hl": "en-IN", "gl": "IN", "ceid": "IN:en"},
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"},
            timeout=12,
        )
        if resp.status_code != 200:
            return []
        out = []
        for block in re.findall(r"<item>(.*?)</item>", resp.text, re.S):
            title_m = re.search(r"<title>(.*?)</title>", block, re.S)
            link_m = re.search(r"<link>(.*?)</link>", block, re.S)
            desc_m = re.search(r"<description>(.*?)</description>", block, re.S)
            title = unescape(re.sub("<[^>]+>", "", title_m.group(1))).strip() if title_m else ""
            url = unescape(link_m.group(1)).strip() if link_m else ""
            snippet = unescape(re.sub("<[^>]+>", "", desc_m.group(1))).strip() if desc_m else ""
            if title and url and "news.google.com" not in url and url.startswith("http"):
                clean = url.split("#")[0].split("?")[0]
                out.append({"title": title, "snippet": snippet, "url": clean})
            if len(out) >= max_results:
                break
        return out
    except Exception as e:
        last_error["value"] = f"news: {e}"
        return []


def search(query: str, max_results: int = 5) -> list:
    """Real-time web search (DuckDuckGo primary, Bing + Google News fallbacks). Cached 1 hour."""
    if not _enabled:
        return []
    key = _cache_key(f"search:{query}")
    cached = _cached(key)
    if cached is not None:
        return cached

    results = []

    # Primary source: DuckDuckGo
    for r in _ddgs_search(query, max_results * 2):
        if _relevant(query, r) and r["url"] not in {x["url"] for x in results}:
            results.append(r)

    # Fallback: Bing RSS when DDG is thin or off-topic
    if len(results) < 2:
        for r in _bing_search(query, max_results * 2):
            if _relevant(query, r) and r["url"] not in {x["url"] for x in results}:
                results.append(r)

    # Fallback: Google News RSS when both are thin
    if len(results) < 2:
        for r in _news(query, max_results * 2):
            if _relevant(query, r) and r["url"] not in {x["url"] for x in results}:
                results.append(r)

    # Last resort: simplified query (drop years/numbers)
    if len(results) < 2:
        simple = " ".join(t for t in query.split() if not t.isdigit())
        if simple and simple.lower() != query.lower():
            for r in _ddgs_search(simple, max_results * 2) + _bing_search(simple, max_results * 2) + _news(simple, max_results * 2):
                if _relevant(simple, r) and r["url"] not in {x["url"] for x in results}:
                    results.append(r)

    results = results[:max_results]

    # Only cache successful lookups so empty results can be retried later
    if results:
        _store(key, results)
    return results


def search_many(queries, max_results: int = 5) -> list:
    """Run several web searches concurrently (results are deduplicated)."""
    from concurrent.futures import ThreadPoolExecutor

    queries = [q for q in queries if q]
    if not queries:
        return []
    merged = []
    seen = set()
    with ThreadPoolExecutor(max_workers=min(4, len(queries))) as ex:
        for res in ex.map(lambda q: search(q, max_results), queries):
            for r in res:
                if r.get("url") and r["url"] not in seen:
                    seen.add(r["url"])
                    merged.append(r)
    return merged


def format_results(results: list) -> str:
    lines = []
    for r in results:
        if r.get("title"):
            lines.append(f"- {r['title']}: {(r.get('snippet') or '')[:250]}")
            if r.get("url"):
                lines.append(f"  Source: {r['url']}")
    return "\n".join(lines)


def grounded_generate(prompt: str, system: str = "", json_mode: bool = False, web_context: str = "", agent: str = None) -> str:
    """Generate with optional web context injected. Uses Gemini (per-agent model); falls back to rule-based on quota."""
    full_prompt = prompt
    if web_context:
        full_prompt = f"{prompt}\n\n--- REAL-TIME WEB RESEARCH (use these facts, cite sources) ---\n{web_context}\n--- END WEB RESEARCH ---"
    return llm.generate(full_prompt, system, json_mode, agent=agent)


def grounded_json(prompt: str, system: str = "", web_context: str = None, agent: str = None) -> dict:
    text = grounded_generate(prompt, system=system, json_mode=True, web_context=web_context, agent=agent)
    if not text:
        return {}
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except Exception:
        m = re.search(r"\{.*\}", text, re.DOTALL)
        if m:
            try:
                return json.loads(m.group(0))
            except Exception:
                return {}
        return {}