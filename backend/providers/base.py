"""Base class for OpenAI-compatible chat providers.

All four providers speak the same ``POST {base}/chat/completions`` protocol,
so the shared request/parse logic lives here and per-provider modules only
carry their differences (base URL and headers, supplied via settings).
"""
import os

import requests

from utils.logger import get_logger

logger = get_logger(__name__)

# Per-request read timeout (seconds). NVIDIA's free 70B tier can be slow to
# respond under load, so the default is generous; override via env if needed.
DEFAULT_TIMEOUT = int(os.environ.get("PROVIDER_TIMEOUT") or 120)


class ProviderError(Exception):
    """Raised when a provider call fails.

    ``retryable`` tells the router whether a backoff-retry against the same
    provider is worthwhile (network blips, 429, 5xx) versus hopeless (4xx,
    malformed response) where it should fall through to the next provider.
    """

    def __init__(self, message, retryable=False):
        super().__init__(message)
        self.retryable = retryable


class BaseProvider:
    def __init__(self, settings):
        self.name = settings["name"]
        self.label = settings.get("label", self.name)
        self.api_key = settings.get("api_key")
        self.base_url = (settings.get("base_url") or "").rstrip("/")
        self.extra_headers = settings.get("extra_headers", {}) or {}

    def headers(self):
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        headers.update(self.extra_headers)
        return headers

    def endpoint(self):
        return f"{self.base_url}/chat/completions"

    def chat(self, messages, model, temperature=0.4, max_tokens=4096, timeout=DEFAULT_TIMEOUT):
        if not self.api_key:
            raise ProviderError(f"{self.name}: no API key configured", retryable=False)

        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": False,
        }

        try:
            resp = requests.post(
                self.endpoint(), headers=self.headers(), json=payload, timeout=timeout
            )
        except requests.RequestException as exc:
            raise ProviderError(f"{self.name}: request failed: {exc}", retryable=True) from exc

        if resp.status_code == 429:
            raise ProviderError(f"{self.name}: rate limited (429)", retryable=True)
        if resp.status_code >= 500:
            raise ProviderError(
                f"{self.name}: server error ({resp.status_code})", retryable=True
            )
        if resp.status_code >= 400:
            raise ProviderError(
                f"{self.name}: HTTP {resp.status_code}: {resp.text[:300]}", retryable=False
            )

        try:
            data = resp.json()
        except ValueError as exc:
            raise ProviderError(f"{self.name}: invalid JSON response", retryable=False) from exc

        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise ProviderError(f"{self.name}: unexpected response shape", retryable=False) from exc

        return {
            "content": content,
            "model": data.get("model", model),
            "usage": data.get("usage"),
        }
