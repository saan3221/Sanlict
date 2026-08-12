import os
import re

import requests
from flask import Blueprint, request, jsonify

from utils.logger import get_logger

logger = get_logger(__name__)

deploy_bp = Blueprint("deploy", __name__)

VERCEL_DEPLOY_URL = "https://api.vercel.com/v13/deployments"


def _slugify(name):
    slug = re.sub(r"[^a-z0-9-]", "-", (name or "").lower()).strip("-")
    slug = re.sub(r"-{2,}", "-", slug)
    return slug or "ai-website"


@deploy_bp.post("/api/deploy")
def deploy():
    token = os.environ.get("VERCEL_TOKEN")
    if not token:
        return (
            jsonify({"success": False, "error": "Deployment not configured. Set VERCEL_TOKEN."}),
            501,
        )

    data = request.get_json(silent=True) or {}
    files = data.get("files") or {}
    if not files:
        return jsonify({"success": False, "error": "No files to deploy."}), 400

    slug = _slugify(data.get("projectName"))
    vercel_files = [{"file": name, "data": content} for name, content in files.items()]
    payload = {
        "name": slug,
        "files": vercel_files,
        "projectSettings": {"framework": None},
        "target": "production",
    }

    params = {}
    team_id = os.environ.get("VERCEL_TEAM_ID")
    if team_id:
        params["teamId"] = team_id

    try:
        resp = requests.post(
            VERCEL_DEPLOY_URL,
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            params=params,
            json=payload,
            timeout=60,
        )
    except requests.RequestException as exc:
        logger.error("Vercel deploy failed: %s", exc)
        return jsonify({"success": False, "error": f"Vercel request failed: {exc}"}), 502

    body = resp.json() if resp.content else {}
    if resp.status_code >= 400:
        err = body.get("error")
        message = err.get("message") if isinstance(err, dict) else (err or None)
        return (
            jsonify({"success": False, "error": message or f"Vercel error (HTTP {resp.status_code})"}),
            502,
        )

    host = body.get("url") or ""
    url = host if host.startswith("http") else f"https://{host}"
    return jsonify({"success": True, "url": url, "inspectorUrl": body.get("inspectorUrl")})
