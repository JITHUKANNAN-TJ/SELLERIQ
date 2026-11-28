import os
import json
import re
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash").strip()

_client = None
_available = False

try:
    if GEMINI_API_KEY:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        _client = genai.GenerativeModel(GEMINI_MODEL)
        _available = True
except Exception as e:
    _available = False
    _client = None


def is_available() -> bool:
    return _available and _client is not None


_last_error = ""


def generate(prompt: str, system: str = "", json_mode: bool = False) -> str:
    global _last_error
    if not is_available():
        return ""
    try:
        full = prompt
        if system:
            full = f"{system}\n\n{prompt}"
        if json_mode:
            full += "\n\nRespond with valid JSON only, no markdown fences."
        resp = _client.generate_content(full)
        text = ""
        if hasattr(resp, "text"):
            text = resp.text
        elif resp.candidates:
            text = resp.candidates[0].content.parts[0].text
        return text.strip()
    except Exception as e:
        _last_error = f"{type(e).__name__}: {e}"
        return ""


def generate_json(prompt: str, system: str = "") -> dict:
    text = generate(prompt, system, json_mode=True)
    if not text:
        return {}
    # strip markdown fences
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except Exception:
        # try to extract first json object
        m = re.search(r"\{.*\}", text, re.DOTALL)
        if m:
            try:
                return json.loads(m.group(0))
            except Exception:
                return {}
        return {}


def status() -> dict:
    return {
        "available": is_available(),
        "model": GEMINI_MODEL if is_available() else None,
        "provider": "gemini" if is_available() else "none",
        "fallback": "rule-based" if not is_available() else None,
        "last_error": _last_error,
    }
