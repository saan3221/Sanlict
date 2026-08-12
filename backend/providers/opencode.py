from providers.base import BaseProvider


class OpenCodeProvider(BaseProvider):
    """OpenCode AI — OpenAI-compatible free fallback (priority 2).

    Endpoint/model are env-configurable (OPENCODE_API_URL / OPENCODE_MODEL);
    adjust them if the free tier moves.
    """
