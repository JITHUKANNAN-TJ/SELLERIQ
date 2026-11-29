import os
import json
import re
import time
import hashlib
import threading
from dotenv import load_dotenv

# Load .env from the backend directory
_backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(_backend_dir, ".env"))

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash").strip()
# Comma-separated shared key pool. Keys are tried in order with failover.
GEMINI_KEYS = [k.strip() for k in os.getenv("GEMINI_KEYS", "").split(",") if k.strip()]

# Backup provider (OpenCode Console / Zen inference gateway).
OPENCODE_API_KEY = os.getenv("OPENCODE_API_KEY", "").strip()
OPENCODE_BASE_URL = os.getenv("OPENCODE_BASE_URL", "https://opencode.ai/inference").strip().rstrip("/")
OPENCODE_MODEL = os.getenv("OPENCODE_MODEL", "glm-5.3-flash").strip()
BACKUP_PROVIDER = os.getenv("BACKUP_PROVIDER", "opencode" if OPENCODE_API_KEY else "").strip().lower()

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
_last_provider = "none"
QUOTA_COOLDOWN = 3600
ERROR_COOLDOWN = 120
_backup_cool_until = 0.0


def _cooling(key: str) -> bool:
    entry = _cooldowns.get(_key_id(key))
    return bool(entry and entry > time.time())


def _cool(key: str, seconds: int):
    _cooldowns[_key_id(key)] = time.time() + seconds


def _is_quota_error(text: str) -> bool:
    low = (text or "").lower()
    return any(word in low for word in ("resource_exhausted", "quota", "rate limit", "429"))


def _backup_ready() -> bool:
    return bool(OPENCODE_API_KEY and BACKUP_PROVIDER == "opencode" and _backup_cool_until <= time.time())


def _backup_cool(seconds: int = ERROR_COOLDOWN):
    global _backup_cool_until
    _backup_cool_until = time.time() + seconds


def _opencode_generate(full: str, json_mode: bool = False) -> str:
    """Call the OpenCode inference gateway as a backup provider."""
    import httpx

    url = f"{OPENCODE_BASE_URL}/openai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {OPENCODE_API_KEY}"}
    model = OPENCODE_MODEL
    if model.startswith("gpt-"):
        url = f"{OPENCODE_BASE_URL}/openai/v1/responses"
        payload = {"model": model, "input": full}
    else:
        messages = []
        if json_mode:
            messages.append({"role": "system", "content": "Respond with valid JSON only, no markdown fences."})
        messages.append({"role": "user", "content": full})
        payload = {"model": model, "messages": messages, "max_tokens": 4096}

    resp = httpx.post(url, headers=headers, json=payload, timeout=120.0)
    resp.raise_for_status()
    data = resp.json()
    if "output_text" in data:
        return (data.get("output_text") or "").strip()
    choices = data.get("choices") or []
    if choices:
        return ((choices[0].get("message") or {}).get("content") or "").strip()
    return ""


def _model_for(key: str, model_name: str):
    cache_key = (_key_id(key), model_name)
    if cache_key not in _client_cache:
        import google.generativeai as genai

        genai.configure(api_key=key)
        _client_cache[cache_key] = genai.GenerativeModel(model_name)
    return _client_cache[cache_key]


def is_available(agent: str = "finance") -> bool:
    """Available when a Gemini key or the backup provider can serve the agent."""
    gemini_ready = any(not _cooling(key) for key in _key_pool((agent or "finance").lower()))
    return gemini_ready or _backup_ready()


def generate(prompt: str, system: str = "", json_mode: bool = False, agent: str = None) -> str:
    """Generate with per-agent model, Gemini key rotation and backup failover."""
    global _last_error, _last_provider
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
                _last_provider = "gemini"
                return text
        except Exception as e:
            _last_error = f"{type(e).__name__}: {e}"
            _cool(key, QUOTA_COOLDOWN if _is_quota_error(str(e)) else ERROR_COOLDOWN)

    # All Gemini keys failed or are cooling down — use the backup provider.
    if _backup_ready():
        try:
            text = _opencode_generate(full, json_mode=json_mode)
            if text:
                _last_error = ""
                _last_provider = "opencode"
                return text
        except Exception as e:
            _last_error = f"opencode {type(e).__name__}: {e}"
            _backup_cool(QUOTA_COOLDOWN if _is_quota_error(str(e)) else ERROR_COOLDOWN)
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
    gemini_ready = bool(active)
    backup_ready = _backup_ready()
    return {
        "available": gemini_ready or backup_ready,
        "model": get_agent_model(agent_key) if gemini_ready else (OPENCODE_MODEL if backup_ready else None),
        "provider": "gemini" if gemini_ready else ("opencode" if backup_ready else "none"),
        "fallback": None if (gemini_ready or backup_ready) else "rule-based",
        "key_count": len(pool),
        "active_keys": len(active),
        "key_hint": _key_id(active[0]) if active else None,
        "backup_provider": BACKUP_PROVIDER or None,
        "backup_ready": backup_ready,
        "backup_model": OPENCODE_MODEL if backup_ready else None,
        "last_provider": _last_provider,
        "last_error": _last_error,
    }
