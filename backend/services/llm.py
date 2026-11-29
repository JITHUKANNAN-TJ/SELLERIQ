import os
import json
import re
import time
import hashlib
import threading
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash").strip()
# Comma-separated shared key pool. Keys are tried in order with failover.
GEMINI_KEYS = [k.strip() for k in os.getenv("GEMINI_KEYS", "").split(",") if k.strip()]

AGENT_NAMES = ("finance", "marketing", "inventory", "customer", "analyst", "verification", "orchestrator")

# Independent AI model configuration per agent.
DEFAULT_AGENT_MODELS = {
    name: (os.getenv(f"AGENT_{name.upper()}_MODEL", GEMINI_MODEL) or GEMINI_MODEL).strip()
    for name in AGENT_NAMES
}

# Optional per-agent API keys. If set, this key is tried first for that agent.
AGENT_KEYS = {
    name: os.getenv(f"AGENT_{name.upper()}_KEY", "").strip()
    for name in AGENT_NAMES
}


def get_agent_model(agent: str = "finance") -> str:
    key = (agent or "finance").lower()
    return DEFAULT_AGENT_MODELS.get(key, GEMINI_MODEL)


def _key_id(key: str) -> str:
    return hashlib.sha1(key.encode()).hexdigest()[:10]


def _key_pool(agent: str) -> list:
    """Keys available to an agent: its own key, then shared pool, then legacy key."""
    ordered = []
    specific = AGENT_KEYS.get((agent or "finance").lower(), "")
    if specific:
        ordered.append(specific)
    ordered.extend(GEMINI_KEYS)
    if GEMINI_API_KEY:
        ordered.append(GEMINI_API_KEY)
    seen = set()
    result = []
    for key in ordered:
        kid = _key_id(key)
        if kid not in seen:
            seen.add(kid)
            result.append(key)
    return result


_client_cache = {}
_generate_lock = threading.Lock()
_cooldowns = {}
_last_error = ""
QUOTA_COOLDOWN = 3600
ERROR_COOLDOWN = 120


def _cooling(key: str) -> bool:
    entry = _cooldowns.get(_key_id(key))
    return bool(entry and entry > time.time())


def _cool(key: str, seconds: int):
    _cooldowns[_key_id(key)] = time.time() + seconds


def _is_quota_error(text: str) -> bool:
    low = (text or "").lower()
    return any(word in low for word in ("resource_exhausted", "quota", "rate limit", "429"))


def _model_for(key: str, model_name: str):
    cache_key = (_key_id(key), model_name)
    if cache_key not in _client_cache:
        import google.generativeai as genai

        genai.configure(api_key=key)
        _client_cache[cache_key] = genai.GenerativeModel(model_name)
    return _client_cache[cache_key]


def is_available(agent: str = "finance") -> bool:
    """Available when the agent has at least one key that is not cooling down."""
    return any(not _cooling(key) for key in _key_pool((agent or "finance").lower()))


def generate(prompt: str, system: str = "", json_mode: bool = False, agent: str = None) -> str:
    """Generate with per-agent model and automatic key rotation on failure."""
    global _last_error
    agent_key = (agent or "finance").lower()
    keys = _key_pool(agent_key)
    if not keys:
        return ""

    full = prompt
    if system:
        full = f"{system}\n\n{prompt}"
    if json_mode:
        full += "\n\nRespond with valid JSON only, no markdown fences."

    model_name = get_agent_model(agent_key)
    for key in keys:
        if _cooling(key):
            continue
        try:
            # google-generativeai configures its client globally, so serialize
            # configure + generate to keep concurrent agents on the right key.
            with _generate_lock:
                client = _model_for(key, model_name)
                resp = client.generate_content(full)
            text = ""
            if hasattr(resp, "text"):
                text = resp.text
            elif getattr(resp, "candidates", None):
                text = resp.candidates[0].content.parts[0].text
            text = (text or "").strip()
            if text:
                _last_error = ""
                return text
        except Exception as e:
            _last_error = f"{type(e).__name__}: {e}"
            _cool(key, QUOTA_COOLDOWN if _is_quota_error(str(e)) else ERROR_COOLDOWN)
    return ""


def generate_json(prompt: str, system: str = "", web_context: str = None, agent: str = None) -> dict:
    text = generate(prompt, system=system, json_mode=True, agent=agent)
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


def status(agent: str = None) -> dict:
    agent_key = (agent or "finance").lower()
    pool = _key_pool(agent_key)
    active = [key for key in pool if not _cooling(key)]
    return {
        "available": bool(active),
        "model": get_agent_model(agent_key) if active else None,
        "provider": "gemini" if active else "none",
        "fallback": None if active else "rule-based",
        "key_count": len(pool),
        "active_keys": len(active),
        "key_hint": _key_id(active[0]) if active else None,
        "last_error": _last_error,
    }
