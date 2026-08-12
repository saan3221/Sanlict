"""Multi-provider router: ordered fallback with exponential backoff.

The router builds an ordered chain of configured providers for the requested
speed mode, then tries each in turn. Within a provider it retries up to
``MAX_ATTEMPTS`` times with exponential backoff on retryable errors
(network/429/5xx); on a non-retryable error it moves straight to the next
provider. Users never see any of this — they just get a result or a single
aggregated error.
"""
import time

from config.providers_config import provider_settings, build_chain
from providers.base import ProviderError
from providers.nvidia import NvidiaProvider
from providers.opencode import OpenCodeProvider
from providers.deepseek import DeepSeekProvider
from providers.openrouter import OpenRouterProvider
from utils.logger import get_logger

logger = get_logger(__name__)

PROVIDER_CLASSES = {
    "nvidia": NvidiaProvider,
    "opencode": OpenCodeProvider,
    "deepseek": DeepSeekProvider,
    "openrouter": OpenRouterProvider,
}

MAX_ATTEMPTS = 3
BACKOFF_BASE = 0.5  # seconds -> 0.5, 1.0, 2.0


class AllProvidersFailed(Exception):
    """Raised when every provider in the chain failed (or none are configured)."""


class Router:
    def __init__(self, sleep=time.sleep):
        # `sleep` is injectable so tests don't actually wait during backoff.
        self._sleep = sleep

    def generate(self, messages, speed="balanced", premium=False, temperature=0.4, max_tokens=4096):
        settings = provider_settings()
        chain = build_chain(speed, premium)
        if not chain:
            raise AllProvidersFailed(
                "No AI providers are configured. Set at least NVIDIA_API_KEY in the backend .env."
            )

        errors = []
        for name in chain:
            cfg = settings[name]
            provider = PROVIDER_CLASSES[name](cfg)
            model = cfg["models"].get(speed) or cfg["models"]["balanced"]

            for attempt in range(1, MAX_ATTEMPTS + 1):
                try:
                    logger.info(
                        "generate: provider=%s model=%s attempt=%d/%d",
                        name, model, attempt, MAX_ATTEMPTS,
                    )
                    result = provider.chat(
                        messages, model, temperature=temperature, max_tokens=max_tokens
                    )
                    result["provider"] = name
                    logger.info("generate: success via %s", name)
                    return result
                except ProviderError as exc:
                    logger.warning("provider %s attempt %d failed: %s", name, attempt, exc)
                    errors.append(str(exc))
                    if getattr(exc, "retryable", False) and attempt < MAX_ATTEMPTS:
                        self._sleep(BACKOFF_BASE * (2 ** (attempt - 1)))
                        continue
                    break  # non-retryable or out of attempts -> next provider

        raise AllProvidersFailed("All providers failed: " + " | ".join(errors))
