import sqlite3
from unittest.mock import Mock

import pytest

from app.services.home_plan_service import HomePlanService
from app.security.rate_limit import RateLimiter


def test_phrases_saved_and_restored(app, client):
    service = app.extensions["home_plan_service"]
    with service.connect() as db:
        db.execute("UPDATE home_plan SET unlimited=1")
    response = client.post("/api/home-devices", json={
        "name": "Desk lamp", "kind": "light",
        "on_phrase": " Desk light on ", "off_phrase": " Desk light off ",
    })
    assert response.status_code == 201
    device = response.json["plan"]["devices"][-1]
    assert device["on_phrase"] == "Desk light on"
    assert device["off_phrase"] == "Desk light off"
    restored = HomePlanService(service.path, service.provider)
    assert restored.status()["devices"][-1] == device


@pytest.mark.parametrize("fields", [
    {"on_phrase": "on"},
    {"off_phrase": "off"},
    {"on_phrase": "Same", "off_phrase": " same "},
    {"on_phrase": None},
    {"on_phrase": 12},
    {"on_phrase": "a" * 121, "off_phrase": "off"},
    {"kind": "sensor", "on_phrase": "on", "off_phrase": "off"},
])
def test_invalid_phrases_rejected_before_inventory_changes(app, client, fields):
    service = app.extensions["home_plan_service"]
    before = service.status()["devices"]
    response = client.post("/api/home-devices", json={"name": "Extra", "kind": "light", **fields})
    assert response.status_code == 400
    assert response.json["error"]["code"] == "INVALID_REQUEST"
    assert service.status()["devices"] == before


def test_existing_inventory_migrates_without_losing_devices(tmp_path):
    path = str(tmp_path / "legacy.sqlite3")
    with sqlite3.connect(path) as db:
        db.execute("CREATE TABLE home_inventory (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL)")
        db.execute("INSERT INTO home_inventory VALUES ('custom', 'Desk lamp', 'light')")
    service = HomePlanService(path, Mock(ready=True, live=False))
    device = next(d for d in service.status()["devices"] if d["id"] == "custom")
    assert device == {"id": "custom", "name": "Desk lamp", "kind": "light", "on_phrase": "", "off_phrase": "", "state": None}


def register_lamp(app, client):
    service = app.extensions["home_plan_service"]
    with service.connect() as db:
        db.execute("UPDATE home_plan SET unlimited=1")
    response = client.post("/api/home-devices", json={"name": "Desk lamp", "kind": "light",
        "on_phrase": "turn on the desk lamp", "off_phrase": "turn off the desk lamp"})
    assert response.status_code == 201
    return service


def test_simulation_targets_only_registered_device_and_persists(app, client, viewer_client, anonymous_client):
    service = register_lamp(app, client)
    original = client.get("/api/status").json
    body = {"phrase": "TURN ON THE DESK LAMP!", "device": "fan", "state": "off"}
    assert anonymous_client.post("/api/home-devices/simulate", json=body).status_code == 401
    assert viewer_client.post("/api/home-devices/simulate", json=body).status_code == 403
    response = client.post("/api/home-devices/simulate", json=body)
    assert response.status_code == 200
    assert response.json["plan"]["devices"][-1]["state"] == "on"
    assert client.get("/api/status").json == original
    assert HomePlanService(service.path, service.provider).status()["devices"][-1]["state"] == "on"
    response = client.post("/api/home-devices/simulate", json={"phrase": "turn off the desk lamp"})
    assert response.json["plan"]["devices"][-1]["state"] == "off"


@pytest.mark.parametrize("phrase", ["don't turn on the desk lamp", "is the desk lamp on", "turn on desk lamp if ready",
    "turn on the desk lamp and fan", "turn on the desk lamp off", "turn on the light", "turn on the unknown lamp", "", None])
def test_unsafe_or_unmatched_phrases_do_not_change_state(app, client, phrase):
    service = register_lamp(app, client)
    before = service.status()["devices"]
    response = client.post("/api/home-devices/simulate", json={"phrase": phrase})
    assert response.status_code == 400
    assert service.status()["devices"] == before


def test_normalized_duplicates_rejected(app, client):
    register_lamp(app, client)
    response = client.post("/api/home-devices", json={"name": "Other lamp", "kind": "light",
        "on_phrase": "TURN ON THE DESK LAMP!", "off_phrase": "other lamp off"})
    assert response.status_code == 400
    assert response.json["error"]["code"] == "DEVICE_PHRASE_TAKEN"


@pytest.mark.parametrize("phrase", ["turn on the lamp", "don't enable desk", "is desk on", "enable desk if ready", "desk on off", "desk lamp fan on"])
def test_unsafe_alias_registration_rejected(app, client, phrase):
    register_lamp(app, client)
    response = client.post("/api/home-devices", json={"name": "Other", "kind": "light",
        "on_phrase": phrase, "off_phrase": "other off"})
    assert response.status_code == 400


def test_door_custom_phrases_use_open_closed_states(app, client):
    register_lamp(app, client)
    response = client.post("/api/home-devices", json={"name": "Garage door", "kind": "door",
        "on_phrase": "open garage door", "off_phrase": "close garage door"})
    assert response.status_code == 201
    for phrase, expected in [("open garage door", "open"), ("close garage door", "closed")]:
        response = client.post("/api/home-devices/simulate", json={"phrase": phrase})
        assert response.json["plan"]["devices"][-1]["state"] == expected


def test_simulation_shares_builtin_command_rate_limit(app, client):
    service = register_lamp(app, client)
    app.extensions["command_limiter"] = RateLimiter(1, 60)
    assert client.post("/api/commands", json={"device": "fan", "command": "FAN_ON"}).status_code == 200
    response = client.post("/api/home-devices/simulate", json={"phrase": "turn on the desk lamp"})
    assert response.status_code == 429
    assert service.status()["devices"][-1]["state"] == "off"


def test_ambiguous_stored_phrases_never_execute(app, client):
    service = register_lamp(app, client)
    with service.connect() as db:
        db.execute("UPDATE home_inventory SET off_phrase=on_phrase WHERE name='Desk lamp'")
    response = client.post("/api/home-devices/simulate", json={"phrase": "turn on the desk lamp"})
    assert response.status_code == 400
    assert response.json["error"]["code"] == "INVALID_DEVICE_PHRASE"
    assert service.status()["devices"][-1]["state"] == "off"
