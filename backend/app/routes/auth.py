from flask import Blueprint, current_app, g, jsonify, request

from app.security.authentication import require_auth

from app.utils.validators import validate_login_request

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/auth/login")
def login():
    data = request.get_json(silent=True)
    username, password = validate_login_request(data)

    result = current_app.extensions["login_service"].login(
        username, password, request.remote_addr
    )
    response = jsonify({"success": True, **result})
    response.headers["Cache-Control"] = "no-store"
    return response, 200


@auth_bp.post("/auth/password")
@require_auth()
def change_password():
    current_app.extensions["password_service"].change(
        g.current_user, request.get_json(silent=True)
    )
    response = jsonify({"success": True})
    response.headers["Cache-Control"] = "no-store"
    return response, 200
