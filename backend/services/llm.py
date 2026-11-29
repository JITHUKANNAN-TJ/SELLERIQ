import os
import json
import re
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash").strip()

# Independent AI model configuration per agent.
# Each agent can have its own model (env override: AGENT_<NAME>_MODEL), defaulting to GEMINI_MODEL.
DEFAULT_AGENT_MODELS = {
    "finance": (os.getenv("AGENT_FINANCE_MODEL", GEMINI_MODEL) or GEMINI_MODEL).strip(),
    "marketing": (os.getenv("AGENT_MARKETING_MODEL", GEMINI_MODEL) or GEMINI_MODEL).strip(),
    "inventory": (os.getenv("AGENT_INVENTORY_MODEL", GEMINI_MODEL) or GEMINI_MODEL).strip(),
    "customer": (os.getenv("AGENT_CUSTOMER_MODEL", GEMINI_MODEL) or GEMINI_MODEL).strip(),
    "analyst": (os.getenv("AGENT_ANALYST_MODEL", GEMINI_MODEL) or GEMINI_MODEL).strip(),
    "verification": (os.getenv("AGENT_VERIFICATION_MODEL", GEMINI_MODEL) or GEMINI_MODEL).strip(),
}


_client_cache = {}


def get_agent_model(agent: str = "finance") -> str:
    key = (agent or "finance").lower()
    return DEFAULT_AGENT_MODELS.get(key, GEMINI_MODEL)


def get_agent_client(agent: str = "finance"):
    key = (agent or "finance").lower()
    model = get_agent_model(key)
    cache_key = f"gemini:{model}:{GEMINI_API_KEY}"
    if cache_key not in _client_cache:
        import google.generativeai as genai

        genai.configure(api_key=GEMINI_API_KEY)
        _client_cache[cache_key] = genai.GenerativeModel(model)
    return _client_cache[cache_key]


def is_available(agent: str = "finance") -> bool:
    try:
        get_agent_client(agent)
        return True
    except Exception:
        return False


_last_error = ""


def generate(prompt: str, system: str = "", json_mode: bool = False, agent: str = None) -> str:
    agent_key = (agent or "finance").lower()
    client = get_agent_client(agent_key)
    if not GEMINI_API_KEY or client is None:
        return ""
    try:
        full = prompt
        if system:
            full = f"{system}\n\n{prompt}"
        if json_mode:
            full += "\n\nRespond with valid JSON only, no markdown fences."
        resp = client.generate_content(full)
        text = ""
        if hasattr(resp, "text"):
            text = resp.text
        elif resp.candidates:
            text = resp.candidates[0].content.parts[0].text
        return text.strip()
    except Exception as e:
        global _last_error
        _last_error = f"{type(e).__name__}: {e}"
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
    model = get_agent_model(agent_key)
    available = is_available(agent_key)
    return {
        "available": available,
        "model": model if available else None,
        "provider": "gemini" if available else "none",
        "fallback": "rule-based" if not available else None,
        "last_error": _last_error,
    }
