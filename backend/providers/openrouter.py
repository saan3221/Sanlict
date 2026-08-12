from providers.base import BaseProvider


class OpenRouterProvider(BaseProvider):
    """OpenRouter — aggregator for premium models (priority 4).

    Sends the extra ``HTTP-Referer`` and ``X-Title`` headers OpenRouter
    recommends; these are supplied via ``extra_headers`` in the config.
    """
