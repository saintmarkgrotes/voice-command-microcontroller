"""Shared room assignments, persisted alongside credentials in SQLite."""

import json
import sqlite3
import uuid
from contextlib import closing

from app.constants import DEVICES
from app.errors import BadRequestError, ApiError

DEFAULT_ROOMS = [
    {"id": "living", "name": "Living room", "devices": ["light", "fan"]},
    {"id": "garden", "name": "Garden", "devices": ["pump"]},
    {"id": "entrance", "name": "Entrance", "devices": ["door"]},
]


class RoomService:
    def __init__(self, path):
        self._path = path
        with closing(sqlite3.connect(path)) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS room_layout (id INTEGER PRIMARY KEY, rooms TEXT NOT NULL)")
            db.execute("INSERT OR IGNORE INTO room_layout VALUES (1, ?)", (json.dumps(DEFAULT_ROOMS),))

    def list_rooms(self):
        with closing(sqlite3.connect(self._path)) as db:
            return json.loads(db.execute("SELECT rooms FROM room_layout WHERE id = 1").fetchone()[0])

    def save(self, data, room_id=None):
        if not isinstance(data, dict):
            raise BadRequestError("Request body must be a JSON object.")
        name, devices = data.get("name"), data.get("devices")
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 50:
            raise BadRequestError("Room name must contain 1 to 50 characters.")
        name = name.strip()
        if not isinstance(devices, list) or any(not isinstance(d, str) or d not in DEVICES for d in devices):
            raise BadRequestError("Choose supported devices only.")
        if len(devices) != len(set(devices)):
            raise BadRequestError("Devices must not be repeated.")
        with closing(sqlite3.connect(self._path, timeout=10)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            rooms = json.loads(db.execute("SELECT rooms FROM room_layout WHERE id = 1").fetchone()[0])
            target = next((room for room in rooms if room["id"] == room_id), None)
            if room_id is not None and target is None:
                raise ApiError("Room not found.", code="NOT_FOUND", status_code=404)
            if any(room["id"] != room_id and room["name"].lower() == name.lower() for room in rooms):
                raise BadRequestError("A room with this name already exists.", code="ROOM_NAME_TAKEN")
            if target is None:
                if len(rooms) >= 50:
                    raise BadRequestError("You can create up to 50 rooms.", code="ROOM_LIMIT")
                target = {"id": uuid.uuid4().hex}
                rooms.append(target)
            target.update(name=name, devices=devices)
            db.execute("UPDATE room_layout SET rooms = ? WHERE id = 1", (json.dumps(rooms),))
            return rooms, target["id"]
