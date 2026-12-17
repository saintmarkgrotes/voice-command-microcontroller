import hashlib
import hmac
import json
import time
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock

import pytest
from app.services.home_plan_service import HomePlanService, PayMongo
from app.errors import ApiError


def provider_for(app):
    service = app.extensions["home_plan_service"]
    provider = Mock(ready=True, live=False)
    provider.create.side_effect = lambda reference: {
        "id": "cs_test", "attributes": {"checkout_url": "https://checkout.paymongo.com/test"}}
    service.provider = provider
    return service, provider


def payment(service, **changes):
    with service.connect() as db:
        reference = db.execute("SELECT reference FROM home_checkout").fetchone()[0]
    attrs = {"amount": 9900, "currency": "PHP", "status": "paid"}
    attrs.update(changes)
    return {"id": "cs_test", "attributes": {"livemode": False, "reference_number": reference,
            "payments": [{"attributes": attrs}]}}


def test_free_limit_and_roles(client, viewer_client, anonymous_client):
    assert anonymous_client.get("/api/home-plan").status_code == 401
    plan = client.get("/api/home-plan").json["plan"]
    assert len(plan["devices"]) == 4 and plan["device_limit"] == 4
    assert plan["price_centavos"] == 9900
    assert client.post("/api/home-devices", json={"name": "Temperature", "kind": "sensor"}).status_code == 403
    assert viewer_client.post("/api/home-plan/checkout").status_code == 403
    assert viewer_client.post("/api/home-devices", json={"name": "Extra", "kind": "fan"}).status_code == 403


def test_verified_payment_unlocks_shared_home_and_persists(app, client, viewer_client):
    service, provider = provider_for(app)
    response = client.post("/api/home-plan/checkout", json={"amount": 1, "unlimited": True})
    assert response.status_code == 200
    provider.retrieve.return_value = payment(service)
    assert client.post("/api/home-plan/refresh").json["plan"]["unlimited"] is True
    assert viewer_client.get("/api/home-plan").json["plan"]["unlimited"] is True
    assert client.post("/api/home-devices", json={"name": "Temperature", "kind": "sensor"}).status_code == 201
    assert client.post("/api/home-devices", json={"name": "Second fan", "kind": "fan"}).status_code == 201
    restored = HomePlanService(service.path, provider)
    assert restored.status()["unlimited"] and len(restored.status()["devices"]) == 6
    assert client.post("/api/home-plan/checkout").status_code == 409


@pytest.mark.parametrize("change", [{"amount": 1}, {"currency": "USD"}, {"status": "pending"}, {"amount_refunded": 9900}])
def test_invalid_or_unpaid_payment_never_unlocks(app, client, change):
    service, provider = provider_for(app)
    client.post("/api/home-plan/checkout")
    provider.retrieve.return_value = payment(service, **change)
    assert client.post("/api/home-plan/refresh").json["plan"]["unlimited"] is False


def test_checkout_reused_and_unknown_sessions_rejected(app, client):
    service, provider = provider_for(app)
    client.post("/api/home-plan/checkout")
    provider.retrieve.return_value = payment(service, status="pending")
    assert client.post("/api/home-plan/checkout").status_code == 200
    assert provider.create.call_count == 1
    forged = payment(service)
    forged["id"] = "cs_unknown"
    service.accept(forged)
    assert not service.status()["unlimited"]
    forged["id"] = "cs_test"
    forged["attributes"]["livemode"] = True
    service.accept(forged)
    assert not service.status()["unlimited"]


def test_registration_requires_upgrade_even_if_inventory_has_space(app):
    service, _ = provider_for(app)
    with service.connect() as db:
        db.execute("DELETE FROM home_inventory WHERE id='pump'")
    with pytest.raises(ApiError) as error:
        service.add_device({"name": "Sensor", "kind": "sensor"})
    assert error.value.code == "DEVICE_LIMIT"
    assert len(service.status()["devices"]) == 3


def test_concurrent_registration_cannot_duplicate_device_names(app):
    service, _ = provider_for(app)
    with service.connect() as db:
        db.execute("UPDATE home_plan SET unlimited=1")
    def add(number):
        try:
            service.add_device({"name": "Sensor", "kind": "sensor"})
            return True
        except ApiError:
            return False
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sum(pool.map(add, [1, 2])) == 1
    assert len(service.status()["devices"]) == 5


def test_signature_and_production_configuration():
    provider = PayMongo({"PAYMONGO_SECRET_KEY": "sk_test_example", "PAYMONGO_WEBHOOK_SECRET": "test-secret",
                        "PAYMENT_RETURN_URL": "https://example.com/return", "APP_ENV": "development"})
    raw = json.dumps({"data": {}}).encode()
    timestamp = str(int(time.time()))
    digest = hmac.new(b"test-secret", timestamp.encode() + b"." + raw, hashlib.sha256).hexdigest()
    provider.verify_signature(raw, f"t={timestamp},te={digest},li=")
    with pytest.raises(ApiError):
        provider.verify_signature(raw + b" ", f"t={timestamp},te={digest},li=")
    with pytest.raises(ApiError):
        provider.verify_signature(raw, "t=1,te=bad")
    assert not PayMongo({"APP_ENV": "production", "PAYMONGO_SECRET_KEY": "sk_test_example"}).ready


def test_disabled_payments_and_unsigned_webhook(client):
    assert client.post("/api/home-plan/checkout").status_code == 503
    assert client.post("/api/payments/paymongo/webhook", json={"unlimited": True}).status_code == 401


@pytest.mark.parametrize("overrides,reason", [
    ({"PAYMONGO_SECRET_KEY": ""}, "API secret key is missing"),
    ({"PAYMONGO_SECRET_KEY": "pk_live_example"}, "not a public key"),
    ({"PAYMONGO_SECRET_KEY": "sk_test_example"}, "test key is configured"),
    ({"PAYMONGO_WEBHOOK_SECRET": "   "}, "webhook signing secret is missing"),
    ({"PAYMENT_RETURN_URL": "https://"}, "valid HTTPS"),
    ({"PAYMENT_RETURN_URL": "http://example.com"}, "valid HTTPS"),
    ({"PAYMENT_RETURN_URL": "https://[broken"}, "valid HTTPS"),
])
def test_payment_configuration_reports_safe_reason(app_factory, overrides, reason):
    config = {"APP_ENV": "production", "PAYMONGO_SECRET_KEY": "sk_live_example",
              "PAYMONGO_WEBHOOK_SECRET": "example-signing-secret",
              "PAYMENT_RETURN_URL": "https://example.com/payment-return"}
    config.update(overrides)
    service = app_factory(**config).extensions["home_plan_service"]
    plan = service.status()
    assert plan["payments_available"] is False
    assert reason in plan["payments_unavailable_reason"]
    assert "example" not in json.dumps(plan)
    with pytest.raises(ApiError) as error:
        service.checkout()
    assert error.value.code == "PAYMENTS_UNAVAILABLE"


def test_payment_configuration_trims_surrounding_whitespace():
    provider = PayMongo({"APP_ENV": "production", "PAYMONGO_SECRET_KEY": " sk_live_example\n",
                         "PAYMONGO_WEBHOOK_SECRET": " example-signing-secret ",
                         "PAYMENT_RETURN_URL": " https://example.com/payment-return "})
    assert provider.ready
    assert provider.unavailable_reason is None
    assert provider.key == "sk_live_example"


def test_development_test_payments_remain_available():
    provider = PayMongo({"APP_ENV": "development", "PAYMONGO_SECRET_KEY": "sk_test_example",
                         "PAYMONGO_WEBHOOK_SECRET": "example-signing-secret",
                         "PAYMENT_RETURN_URL": "https://example.com/payment-return"})
    assert provider.ready and not provider.live


def test_configured_live_payments_enable_checkout(app_factory, monkeypatch):
    app = app_factory(APP_ENV="production", PAYMONGO_SECRET_KEY="sk_live_example",
                      PAYMONGO_WEBHOOK_SECRET="example-signing-secret",
                      PAYMENT_RETURN_URL="https://example.com/payment-return")
    service = app.extensions["home_plan_service"]
    assert service.status()["payments_available"] is True
    assert service.status()["test_mode"] is False
    call = Mock(return_value={"id": "cs_example", "attributes": {
        "checkout_url": "https://checkout.paymongo.com/example"}})
    monkeypatch.setattr(service.provider, "call", call)
    assert service.checkout() == "https://checkout.paymongo.com/example"
    path, attributes = call.call_args.args
    assert path == "checkout_sessions"
    assert attributes["payment_method_types"] == ["gcash", "paymaya"]
    assert attributes["line_items"][0]["amount"] == 9900
    assert attributes["success_url"] == attributes["cancel_url"] == "https://example.com/payment-return"
    assert service.status()["unlimited"] is False


def test_payment_return_is_public_and_never_grants_upgrade(anonymous_client, app):
    response = anonymous_client.get("/payment-return?status=paid&unlimited=true")
    assert response.status_code == 200
    assert response.mimetype == "text/html"
    assert b"Check payment status" in response.data
    assert response.headers["Cache-Control"] == "no-store"
    assert not app.extensions["home_plan_service"].status()["unlimited"]


def test_ambiguous_creation_does_not_charge_again(app, client):
    service, provider = provider_for(app)
    provider.create.side_effect = ApiError("Unavailable", status_code=502)
    assert client.post("/api/home-plan/checkout").status_code == 502
    assert client.post("/api/home-plan/checkout").status_code == 409
    assert provider.create.call_count == 1


def test_refund_revokes_without_deleting_inventory(app, client):
    service, provider = provider_for(app)
    client.post("/api/home-plan/checkout")
    provider.retrieve.return_value = payment(service)
    client.post("/api/home-plan/refresh")
    client.post("/api/home-devices", json={"name": "Sensor", "kind": "sensor"})
    provider.retrieve.return_value = payment(service, refunds=[{"attributes": {"amount": 9900, "status": "succeeded"}}])
    result = client.post("/api/home-plan/refresh").json["plan"]
    assert not result["unlimited"] and len(result["devices"]) == 5
    assert client.post("/api/home-devices", json={"name": "More", "kind": "sensor"}).status_code == 403


@pytest.mark.parametrize("env,key,flag,ready", [
    ("production", "sk_test_x", "", False),
    ("production", "sk_test_x", "true", True),
    ("production", "pk_test_x", "true", False),
    ("production", "sk_live_x", "", True),
    ("development", "sk_test_x", "", True),
])
def test_test_key_allowed_in_production_only_with_explicit_flag(env, key, flag, ready):
    provider = PayMongo({"APP_ENV": env, "PAYMONGO_SECRET_KEY": key, "PAYMONGO_WEBHOOK_SECRET": "whsk_x",
                         "PAYMENT_RETURN_URL": "https://example.com/return", "PAYMONGO_ALLOW_TEST_KEY": flag})
    assert provider.ready is ready
    assert provider.live is key.startswith("sk_live_")
