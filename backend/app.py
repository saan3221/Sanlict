import os

from dotenv import load_dotenv

# Load .env before anything reads environment variables.
load_dotenv()

from flask import Flask, jsonify
from flask_cors import CORS

from routes.health import health_bp
from routes.generate import generate_bp
from routes.auth import auth_bp
from routes.deploy import deploy_bp
from utils.logger import get_logger

logger = get_logger(__name__)


def create_app():
    app = Flask(__name__)
    app.secret_key = os.environ.get("FLASK_SECRET_KEY", "dev-secret-change-me")

    frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:5173")
    CORS(
        app,
        resources={r"/api/*": {"origins": [frontend_url]}},
        supports_credentials=True,
    )

    # Session cookie settings (used by GitHub OAuth in dev).
    app.config.update(
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_HTTPONLY=True,
    )

    app.register_blueprint(health_bp)
    app.register_blueprint(generate_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(deploy_bp)

    @app.get("/")
    def root():
        return jsonify(
            {
                "name": "AI Website Builder API",
                "status": "ok",
                "health": "/api/health",
            }
        )

    logger.info("App created. Frontend origin allowed: %s", frontend_url)
    return app


# Exposed at module level for gunicorn / Vercel (`app:app`).
app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 3001))
    debug = os.environ.get("FLASK_DEBUG", "true").lower() in ("1", "true", "yes")
    app.run(host="0.0.0.0", port=port, debug=debug)
