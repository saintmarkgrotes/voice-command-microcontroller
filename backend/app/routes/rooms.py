from flask import Blueprint, current_app, jsonify, request

from app.security.authentication import require_auth

rooms_bp = Blueprint("rooms", __name__)


def response(body, status=200):
    result = jsonify({"success": True, **body})
    result.headers["Cache-Control"] = "no-store"
    return result, status


@rooms_bp.get("/rooms")
@require_auth()
def list_rooms():
    return response({"rooms": current_app.extensions["room_service"].list_rooms()})


@rooms_bp.post("/rooms")
@require_auth("admin")
def create_room():
    rooms, room_id = current_app.extensions["room_service"].save(request.get_json(silent=True))
    return response({"rooms": rooms, "room_id": room_id}, 201)


@rooms_bp.put("/rooms/<room_id>")
@require_auth("admin")
def update_room(room_id):
    rooms, room_id = current_app.extensions["room_service"].save(request.get_json(silent=True), room_id)
    return response({"rooms": rooms, "room_id": room_id})
