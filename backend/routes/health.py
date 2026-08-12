from flask import Blueprint, jsonify

from config.providers_config import provider_settings, is_configured

health_bp = Blueprint("health", __name__)


@health_bp.get("/api/health")
def health():
    settings = provider_settings()
    providers = []
    for cfg in settings.values():
        providers.append(
            {
                "name": cfg["name"],
                "label": cfg["label"],
                "configured": is_configured(cfg),
                "priority": cfg["priority"],
                "endpoint": cfg["base_url"],
                "models": sorted(set(cfg["models"].values())),
            }
        )
    providers.sort(key=lambda p: p["priority"])
    return jsonify({"status": "ok", "providers": providers})
