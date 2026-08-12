"""Central provider configuration, read from environment variables.

Every endpoint, model, and key is overridable via env so a wrong default
(e.g. an uncertain OpenCode endpoint) is a one-line fix, never a code change.
Nothing here raises if a key is missing — unconfigured providers are simply
skipped by the router and reported as ``configured: false`` by /api/health.
"""
import os


def _env(key, default=None):
    val = os.environ.get(key)
    return val if val not in (None, "") else default


def provider_settings():
    """Return full settings for every provider, keyed by name (read live)."""
    return {
        "nvidia": {
            "name": "nvidia",
            "label": "NVIDIA",
            "priority": 1,
            "api_key": _env("NVIDIA_API_KEY"),
            "base_url": _env("NVIDIA_API_URL", "https://integrate.api.nvidia.com/v1"),
            "models": {
                "fast": _env("NVIDIA_MODEL_FAST", "meta/llama-3.1-8b-instruct"),
                "balanced": _env("NVIDIA_MODEL", "meta/llama-3.3-70b-instruct"),
                "quality": _env("NVIDIA_MODEL_QUALITY", "meta/llama-3.3-70b-instruct"),
            },
            "extra_headers": {},
        },
        "opencode": {
            "name": "opencode",
            "label": "OpenCode AI",
            "priority": 2,
            "api_key": _env("OPENCODE_API_KEY"),
            "base_url": _env("OPENCODE_API_URL", "https://api.opencode.ai/v1"),
            "models": {
                "fast": _env("OPENCODE_MODEL", "gpt-4o-mini"),
                "balanced": _env("OPENCODE_MODEL", "gpt-4o-mini"),
                "quality": _env("OPENCODE_MODEL", "gpt-4o-mini"),
            },
            "extra_headers": {},
        },
        "deepseek": {
            "name": "deepseek",
            "label": "DeepSeek",
            "priority": 3,
            "api_key": _env("DEEPSEEK_API_KEY"),
            "base_url": _env("DEEPSEEK_API_URL", "https://api.deepseek.com/v1"),
            "models": {
                "fast": _env("DEEPSEEK_MODEL", "deepseek-chat"),
                "balanced": _env("DEEPSEEK_MODEL", "deepseek-chat"),
                "quality": _env("DEEPSEEK_MODEL", "deepseek-chat"),
            },
            "extra_headers": {},
        },
        "openrouter": {
            "name": "openrouter",
            "label": "OpenRouter",
            "priority": 4,
            "api_key": _env("OPENROUTER_API_KEY"),
            "base_url": _env("OPENROUTER_API_URL", "https://openrouter.ai/api/v1"),
            "models": {
                "fast": _env("OPENROUTER_MODEL", "openai/gpt-4o-mini"),
                "balanced": _env("OPENROUTER_MODEL", "openai/gpt-4o-mini"),
                "quality": _env("OPENROUTER_MODEL", "openai/gpt-4o-mini"),
            },
            "extra_headers": {
                "HTTP-Referer": _env("FRONTEND_URL", "http://localhost:5173"),
                "X-Title": "AI Website Builder",
            },
        },
    }


# Ordered provider chains per speed mode.
SPEED_CHAINS = {
    "fast": ["nvidia", "opencode"],
    "balanced": ["nvidia", "opencode", "deepseek"],
    "quality": ["nvidia", "deepseek", "openrouter"],
}


def is_configured(settings):
    return bool(settings.get("api_key"))


def build_chain(speed="balanced", premium=False):
    """Ordered list of provider names to try for this request.

    Only providers with a configured API key are included. Premium requests
    try OpenRouter first.
    """
    settings = provider_settings()
    speed = speed if speed in SPEED_CHAINS else "balanced"
    names = list(SPEED_CHAINS[speed])
    if premium:
        names = ["openrouter"] + [n for n in names if n != "openrouter"]

    seen = set()
    chain = []
    for name in names:
        if name in seen:
            continue
        seen.add(name)
        if is_configured(settings[name]):
            chain.append(name)
    return chain
