from flask import Blueprint, current_app, g, jsonify, request
from app.security.authentication import require_auth
from app.security.rate_limit import enforce_rate_limit

home_plan_bp = Blueprint("home_plan", __name__)


def service():
    return current_app.extensions["home_plan_service"]


def reply(plan):
    response = jsonify({"success": True, "plan": plan})
    response.headers["Cache-Control"] = "no-store"
    return response


@home_plan_bp.get("/home-plan")
@require_auth()
def status():
    return reply(service().status())


@home_plan_bp.post("/home-plan/refresh")
@require_auth()
def refresh():
    enforce_rate_limit(current_app.extensions["billing_limiter"], "refresh")
    return reply(service().refresh())


@home_plan_bp.post("/home-plan/checkout")
@require_auth("admin")
def checkout():
    enforce_rate_limit(current_app.extensions["billing_limiter"], "checkout")
    response = jsonify({"success": True, "checkout_url": service().checkout()})
    response.headers["Cache-Control"] = "no-store"
    return response


@home_plan_bp.post("/home-devices")
@require_auth("admin")
def add_device():
    enforce_rate_limit(current_app.extensions["billing_limiter"], "devices")
    return reply(service().add_device(request.get_json(silent=True))), 201


@home_plan_bp.post("/payments/paymongo/webhook")
def webhook():
    service().webhook(request.get_data(), request.headers.get("Paymongo-Signature", ""))
    return jsonify({"success": True})


@home_plan_bp.post("/home-devices/simulate")
@require_auth("admin")
def simulate_device():
    enforce_rate_limit(current_app.extensions["command_limiter"], f"user:{g.current_user.username}")
    return reply(service().simulate_phrase(request.get_json(silent=True)))
