import pytest


def test_initial_rooms_and_read_permissions(viewer_client, anonymous_client):
    result = viewer_client.get("/api/rooms")
    assert result.status_code == 200
    assert result.headers["Cache-Control"] == "no-store"
    assert len(result.get_json()["rooms"]) == 3
    assert anonymous_client.get("/api/rooms").status_code == 401
    assert viewer_client.post("/api/rooms", json={}).status_code == 403
    assert viewer_client.put("/api/rooms/living", json={}).status_code == 403


def test_create_shared_assignment_remove_and_restart(client, app, app_factory):
    response = client.post("/api/rooms", json={"name": " Bedroom ", "devices": ["light"]})
    assert response.status_code == 201
    body = response.get_json()
    room_id = body["room_id"]
    assert next(r for r in body["rooms"] if r["id"] == "living")["devices"] == ["light", "fan"]
    assert next(r for r in body["rooms"] if r["id"] == room_id)["devices"] == ["light"]
    restarted = app_factory(AUTH_DB_PATH=app.config["AUTH_DB_PATH"])
    assert restarted.extensions["room_service"].list_rooms() == body["rooms"]
    assert next(r for r in body["rooms"] if r["id"] == room_id)["name"] == "Bedroom"
    result = client.put(f"/api/rooms/{room_id}", json={"name": "Bedroom", "devices": []})
    assert result.status_code == 200
    assert next(r for r in result.get_json()["rooms"] if r["id"] == room_id)["devices"] == []
    assert next(r for r in result.get_json()["rooms"] if r["id"] == "living")["devices"] == ["light", "fan"]
    restarted = app_factory(AUTH_DB_PATH=app.config["AUTH_DB_PATH"])
    assert restarted.extensions["room_service"].list_rooms() == result.get_json()["rooms"]
    assert client.get("/api/status").get_json()["devices"]["light"]["state"] == "off"


@pytest.mark.parametrize("body", [None, [], {}, {"name": "", "devices": []},
    {"name": "a" * 51, "devices": []}, {"name": "Room", "devices": "light"},
    {"name": "Room", "devices": ["unknown"]}, {"name": "Room", "devices": [1]},
    {"name": "Room", "devices": ["light", "light"]}])
def test_rejects_invalid_room_without_mutation(client, body):
    before = client.get("/api/rooms").get_json()
    assert client.post("/api/rooms", json=body).status_code == 400
    assert client.get("/api/rooms").get_json() == before


def test_duplicates_missing_rooms_and_limit(client):
    response = client.post("/api/rooms", json={"name": " LIVING ROOM ", "devices": []})
    assert response.get_json()["error"]["code"] == "ROOM_NAME_TAKEN"
    assert client.put("/api/rooms/missing", json={"name": "Room", "devices": []}).status_code == 404
    for i in range(47):
        assert client.post("/api/rooms", json={"name": f"Room {i}", "devices": []}).status_code == 201
    assert client.post("/api/rooms", json={"name": "Extra", "devices": []}).get_json()["error"]["code"] == "ROOM_LIMIT"
    assert client.put("/api/rooms/living", json={"name": "Living room", "devices": []}).status_code == 200
