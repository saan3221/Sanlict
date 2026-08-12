import hashlib
import json

from flask import Blueprint, request, jsonify

from providers.router import Router, AllProvidersFailed
from utils.cache import TTLCache
from utils.parse import parse_code_response
from utils.logger import get_logger

logger = get_logger(__name__)

generate_bp = Blueprint("generate", __name__)
_router = Router()
_cache = TTLCache(ttl=30)

SYSTEM_PROMPT = (
    "You are an expert front-end web developer. Generate a single self-contained web "
    "page from the user's request. Reply with a brief 1-2 sentence explanation, then up "
    "to three fenced code blocks labelled EXACTLY ```html, ```css and ```js.\n"
    "Rules:\n"
    "- The html block contains ONLY body markup (no <html>, <head>, <body> wrappers, and "
    "no <style> or <script> tags — CSS goes in the css block, JS in the js block).\n"
    "- Omit a block entirely if it is not needed.\n"
    "- Write clean, modern, responsive code.\n"
    "- Do not add any prose after the code blocks."
)


def _build_messages(prompt, context):
    user = prompt
    if context and any(context.get(k) for k in ("html", "css", "js")):
        user += (
            "\n\nHere is the current code. Modify it to satisfy the request and return the "
            "full updated files:\n\n"
            f"--- HTML ---\n{context.get('html') or ''}\n\n"
            f"--- CSS ---\n{context.get('css') or ''}\n\n"
            f"--- JS ---\n{context.get('js') or ''}"
        )
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user},
    ]


def _cache_key(prompt, speed, premium, context):
    blob = json.dumps(
        {"p": prompt, "s": speed, "pr": premium, "c": context}, sort_keys=True
    )
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()


@generate_bp.post("/api/generate")
def generate():
    data = request.get_json(silent=True) or {}
    prompt = (data.get("prompt") or "").strip()
    if not prompt:
        return jsonify({"success": False, "error": "prompt is required"}), 400

    speed = data.get("speed") or "balanced"
    premium = bool(data.get("premium"))
    context = data.get("context") or {}

    key = _cache_key(prompt, speed, premium, context)
    cached = _cache.get(key)
    if cached is not None:
        logger.info("generate: cache hit")
        return jsonify(cached)

    messages = _build_messages(prompt, context)
    try:
        result = _router.generate(messages, speed=speed, premium=premium)
    except AllProvidersFailed as exc:
        logger.error("generate failed: %s", exc)
        return jsonify({"success": False, "error": str(exc)}), 502

    message, code = parse_code_response(result["content"])
    payload = {
        "success": True,
        "provider": result.get("provider"),
        "model": result.get("model"),
        "message": message,
        "code": code,
        "usage": result.get("usage"),
    }
    _cache.set(key, payload)
    return jsonify(payload)
