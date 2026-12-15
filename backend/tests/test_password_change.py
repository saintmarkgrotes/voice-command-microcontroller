import sqlite3
from concurrent.futures import ThreadPoolExecutor

import pytest
from werkzeug.security import check_password_hash

from app.services.credential_store import CredentialStore
from app.security.authentication import parse_users

PATH = "/api/auth/password"
NEW_PASSWORD = "a-new-test-password"


def payload(current="admin-test-password", new=NEW_PASSWORD, **overrides):
    return {"current_password": current, "new_password": new,
            "confirm_password": new, **overrides}


@pytest.mark.parametrize("role", ["admin", "viewer"])
def test_change_persists_and_revokes_sessions(app_factory, credentials, role):
    app = app_factory()
    client = app.test_client()
    username, old = credentials[role]
    tokens = [client.post("/api/auth/login", json={"username": username, "password": old})
              .get_json()["access_token"] for _ in range(2)]
    response = client.post(PATH, json=payload(old), headers={"Authorization": f"Bearer {tokens[0]}"})
    assert response.status_code == 200
    assert response.get_json() == {"success": True}
    assert response.headers["Cache-Control"] == "no-store"

    # A new app instance reads the same disk, as after a process restart.
    restarted = app_factory(AUTH_DB_PATH=app.config["AUTH_DB_PATH"])
    for instance in (app, restarted):
        c = instance.test_client()
        for token in tokens:
            assert c.get("/api/status", headers={"Authorization": f"Bearer {token}"}).status_code == 401
        assert c.post("/api/auth/login", json={"username": username, "password": old}).status_code == 401
        login = c.post("/api/auth/login", json={"username": username, "password": NEW_PASSWORD})
        assert login.status_code == 200
        assert c.get("/api/status", headers={"Authorization": "Bearer " + login.get_json()["access_token"]}).status_code == 200

    with sqlite3.connect(app.config["AUTH_DB_PATH"]) as db:
        password_hash, version = db.execute("SELECT password_hash, version FROM credentials WHERE username = ?", (username,)).fetchone()
    assert check_password_hash(password_hash, NEW_PASSWORD)
    assert NEW_PASSWORD not in password_hash
    assert version == 1


def test_wrong_current_password_does_not_sign_out_or_change_password(client, app, credentials):
    response = client.post(PATH, json=payload("wrong-password"))
    assert response.status_code == 400
    assert response.get_json()["error"]["code"] == "INVALID_CURRENT_PASSWORD"
    assert client.get("/api/status").status_code == 200
    assert app.extensions["auth_service"].authenticate(*credentials["admin"])


@pytest.mark.parametrize("body", [
    None, [], {}, payload(current=""), payload(current=123), payload(current="a" * 129),
    payload(new="short"), payload(new="a" * 129), payload(confirm_password="different"),
    payload(new="admin-test-password"), payload(confirm_password=None),
])
def test_invalid_change_is_rejected(client, body):
    assert client.post(PATH, json=body).status_code == 400
    assert client.get("/api/status").status_code == 200


def test_requires_authentication_before_validation(anonymous_client):
    assert anonymous_client.post(PATH, json={}).status_code == 401


def test_password_guesses_are_rate_limited(client):
    for _ in range(5):
        assert client.post(PATH, json=payload("wrong")).status_code == 400
    response = client.post(PATH, json=payload())
    assert response.status_code == 429
    assert int(response.headers["Retry-After"]) > 0


def test_cannot_change_another_users_password(client, app, credentials):
    assert client.post(PATH, json=payload(username="viewer")).status_code == 200
    assert app.extensions["auth_service"].authenticate(*credentials["viewer"])


def test_password_whitespace_is_preserved(client, app):
    new = "  a new password  "
    assert client.post(PATH, json=payload(new=new)).status_code == 200
    auth = app.extensions["auth_service"]
    assert auth.authenticate("admin", new)
    assert auth.authenticate("admin", new.strip()) is None


def test_concurrent_changes_cannot_overwrite_each_other(app):
    store = CredentialStore(app.config["AUTH_DB_PATH"], parse_users(app.config["AUTH_USERS"]))
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda value: store.replace("admin", 0, value), ["hash-a", "hash-b"]))
    assert sorted(results) == [False, True]
    assert store.get("admin")[1] == 1


def test_storage_failure_never_claims_success(client, app, monkeypatch):
    def fail(*args):
        raise sqlite3.OperationalError("disk unavailable")
    monkeypatch.setattr(app.extensions["auth_service"]._credentials, "replace", fail)
    assert client.post(PATH, json=payload()).status_code == 500
    assert client.get("/api/status").status_code == 200
