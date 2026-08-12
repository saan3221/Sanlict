import os
import secrets
import urllib.parse

import requests
from flask import Blueprint, request, jsonify, redirect, session

from utils.logger import get_logger

logger = get_logger(__name__)

auth_bp = Blueprint("auth", __name__)

GITHUB_AUTHORIZE = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN = "https://github.com/login/oauth/access_token"
GITHUB_USER = "https://api.github.com/user"


def _oauth_configured():
    return bool(os.environ.get("GITHUB_CLIENT_ID") and os.environ.get("GITHUB_CLIENT_SECRET"))


def _frontend_url():
    return os.environ.get("FRONTEND_URL", "http://localhost:5173")


def _callback_url():
    # Explicit override wins; otherwise default to this API's callback route.
    return os.environ.get("GITHUB_CALLBACK_URL", "http://localhost:3001/api/auth/callback")


@auth_bp.get("/api/auth/github")
def github_login():
    if not _oauth_configured():
        return (
            jsonify(
                {
                    "success": False,
                    "error": "GitHub OAuth not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.",
                }
            ),
            501,
        )
    state = secrets.token_urlsafe(24)
    session["oauth_state"] = state
    params = {
        "client_id": os.environ["GITHUB_CLIENT_ID"],
        "redirect_uri": _callback_url(),
        "scope": "read:user",
        "state": state,
        "allow_signup": "true",
    }
    return redirect(f"{GITHUB_AUTHORIZE}?{urllib.parse.urlencode(params)}")


@auth_bp.get("/api/auth/callback")
def github_callback():
    if not _oauth_configured():
        return jsonify({"success": False, "error": "GitHub OAuth not configured."}), 501

    code = request.args.get("code")
    state = request.args.get("state")
    if not code or not state or state != session.pop("oauth_state", None):
        return jsonify({"success": False, "error": "Invalid OAuth state or missing code."}), 400

    try:
        token_resp = requests.post(
            GITHUB_TOKEN,
            headers={"Accept": "application/json"},
            data={
                "client_id": os.environ["GITHUB_CLIENT_ID"],
                "client_secret": os.environ["GITHUB_CLIENT_SECRET"],
                "code": code,
                "redirect_uri": _callback_url(),
            },
            timeout=30,
        )
        token = token_resp.json().get("access_token")
        if not token:
            return jsonify({"success": False, "error": "Failed to obtain access token."}), 400

        user_resp = requests.get(
            GITHUB_USER,
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
            timeout=30,
        )
        gh = user_resp.json()
    except requests.RequestException as exc:
        logger.error("OAuth exchange failed: %s", exc)
        return jsonify({"success": False, "error": f"GitHub request failed: {exc}"}), 502

    session["user"] = {
        "login": gh.get("login"),
        "name": gh.get("name"),
        "avatar_url": gh.get("avatar_url"),
    }
    return redirect(_frontend_url())


@auth_bp.get("/api/auth/user")
def current_user():
    user = session.get("user")
    return jsonify({"authenticated": bool(user), "user": user})


@auth_bp.post("/api/auth/logout")
def logout():
    session.pop("user", None)
    session.pop("oauth_state", None)
    return jsonify({"success": True})
