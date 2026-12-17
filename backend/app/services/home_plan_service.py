"""One shared home per backend database; purchases and inventory survive restarts."""
import base64
import hashlib
import hmac
import json
import sqlite3
import time
import uuid
from contextlib import closing
from urllib.request import Request, urlopen
from urllib.parse import urlparse

from app.constants import DEVICES
from app.errors import ApiError, BadRequestError
from app.services.device_phrases import normalize_phrase, validate_phrase

PRICE = 9900  # PHP centavos, never accepted from the client.
FREE_LIMIT = 4


def has_refund(payment):
    refunds = [item.get("attributes", item) for item in payment.get("refunds", [])]
    return bool(payment.get("refunded") or payment.get("amount_refunded", 0) or
                any(item.get("status") == "succeeded" and item.get("amount", 0) > 0 for item in refunds))


class PayMongo:
    def __init__(self, config):
        self.key = config.get("PAYMONGO_SECRET_KEY", "").strip()
        self.secret = config.get("PAYMONGO_WEBHOOK_SECRET", "").strip()
        self.return_url = config.get("PAYMENT_RETURN_URL", "").strip()
        self.live = self.key.startswith("sk_live_")
        self.unavailable_reason = None
        # Explicit opt-in for a PRIVATE demo server: lets production mode accept sk_test_ keys.
        allow_test = str(config.get("PAYMONGO_ALLOW_TEST_KEY", "")).strip().lower() == "true" \
            and self.key.startswith("sk_test_")
        if not self.key:
            self.unavailable_reason = "The payment API secret key is missing on the server."
        elif not self.live and not self.key.startswith("sk_test_"):
            self.unavailable_reason = "The server needs a PayMongo secret key, not a public key."
        elif config.get("APP_ENV", "production") == "production" and not self.live and not allow_test:
            self.unavailable_reason = "The server requires a live PayMongo secret key; a test key is configured."
        elif not self.secret:
            self.unavailable_reason = "The payment webhook signing secret is missing on the server."
        else:
            try:
                parsed = urlparse(self.return_url)
                valid_url = parsed.scheme == "https" and bool(parsed.hostname) and not parsed.username and not parsed.password
            except ValueError:
                valid_url = False
            if not valid_url:
                self.unavailable_reason = "The server needs a valid HTTPS payment return URL."
        self.ready = self.unavailable_reason is None

    def call(self, path, attributes=None):
        if not self.ready:
            raise ApiError("Payments are not configured yet.", code="PAYMENTS_UNAVAILABLE", status_code=503)
        auth = base64.b64encode((self.key + ":").encode()).decode()
        data = None if attributes is None else json.dumps({"data": {"attributes": attributes}}).encode()
        request = Request("https://api.paymongo.com/v1/" + path, data=data,
                          headers={"Authorization": "Basic " + auth, "Content-Type": "application/json"})
        try:
            with urlopen(request, timeout=15) as response:
                return json.load(response)["data"]
        except Exception:
            # Never expose provider bodies or credentials in errors/logs.
            raise ApiError("Payment provider unavailable. Try checking payment status later.",
                           code="PAYMENT_PROVIDER_ERROR", status_code=502) from None

    def create(self, reference):
        return self.call("checkout_sessions", {
            "line_items": [{"name": "Luxora Unlimited — one-time shared home upgrade",
                            "amount": PRICE, "currency": "PHP", "quantity": 1}],
            "payment_method_types": ["gcash", "paymaya"],
            "reference_number": reference,
            "success_url": self.return_url, "cancel_url": self.return_url,
            "description": "Unlimited registered devices and sensors for one shared home",
        })

    def retrieve(self, session_id):
        return self.call("checkout_sessions/" + session_id)

    def verify_signature(self, raw, header):
        try:
            parts = dict(item.strip().split("=", 1) for item in header.split(","))
            timestamp = parts["t"]
            digest = hmac.new(self.secret.encode(), timestamp.encode() + b"." + raw, hashlib.sha256).hexdigest()
            valid = self.secret and abs(time.time() - int(timestamp)) <= 300 and hmac.compare_digest(
                digest, parts.get("li" if self.live else "te", ""))
        except (ValueError, KeyError):
            valid = False
        if not valid:
            raise ApiError("Invalid payment signature.", code="INVALID_SIGNATURE", status_code=401)


class HomePlanService:
    def __init__(self, path, provider):
        self.path, self.provider = path, provider
        with closing(self.connect()) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS home_plan (id INTEGER PRIMARY KEY, unlimited INTEGER NOT NULL DEFAULT 0)")
            db.execute("INSERT OR IGNORE INTO home_plan VALUES (1, 0)")
            db.execute("CREATE TABLE IF NOT EXISTS home_inventory (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL)")
            columns = {row[1] for row in db.execute("PRAGMA table_info(home_inventory)")}
            for column in ("on_phrase", "off_phrase"):
                if column not in columns:
                    db.execute(f"ALTER TABLE home_inventory ADD COLUMN {column} TEXT NOT NULL DEFAULT ''")
            if "state" not in columns:
                db.execute("ALTER TABLE home_inventory ADD COLUMN state TEXT")
            db.execute("CREATE TABLE IF NOT EXISTS home_checkout (reference TEXT PRIMARY KEY, session_id TEXT UNIQUE, url TEXT, status TEXT NOT NULL)")
            # Existing simulated devices count toward the free allowance.
            for device in DEVICES:
                db.execute("INSERT OR IGNORE INTO home_inventory (id,name,kind) VALUES (?, ?, ?)", (device, device.title(), device))

    def connect(self):
        return sqlite3.connect(self.path, timeout=25)

    def status(self):
        with closing(self.connect()) as db:
            unlimited = bool(db.execute("SELECT unlimited FROM home_plan WHERE id=1").fetchone()[0])
            devices = [dict(zip(("id", "name", "kind", "on_phrase", "off_phrase", "state"), row)) for row in db.execute("SELECT id,name,kind,on_phrase,off_phrase,state FROM home_inventory ORDER BY rowid")]
        return {"unlimited": unlimited, "device_limit": None if unlimited else FREE_LIMIT,
                "devices": devices, "price_centavos": PRICE, "currency": "PHP",
                "payments_available": self.provider.ready, "test_mode": not self.provider.live,
                "payments_unavailable_reason": None if self.provider.ready else self.provider.unavailable_reason}

    def add_device(self, data):
        if not isinstance(data, dict):
            raise BadRequestError()
        name, kind = data.get("name"), data.get("kind")
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 50 or kind not in (*DEVICES, "sensor"):
            raise BadRequestError("Enter a name of 1–50 characters and a supported device type.")
        phrases = [data.get(field, "") for field in ("on_phrase", "off_phrase")]
        if any(not isinstance(phrase, str) or len(phrase.strip()) > 100 for phrase in phrases):
            raise BadRequestError("Command phrases must be text of up to 100 characters.")
        on_phrase, off_phrase = (phrase.strip() for phrase in phrases)
        if bool(on_phrase) != bool(off_phrase):
            raise BadRequestError("Enter both command phrases or leave both blank.")
        normalized = [validate_phrase(phrase) for phrase in (on_phrase, off_phrase)] if on_phrase else []
        if normalized and normalized[0] == normalized[1]:
            raise BadRequestError("Use different phrases for each action.")
        if kind == "sensor" and (on_phrase or off_phrase):
            raise BadRequestError("Sensors do not support command phrases.")
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            unlimited = db.execute("SELECT unlimited FROM home_plan WHERE id=1").fetchone()[0]
            if not unlimited:
                raise ApiError("Your free home allows 4 devices or sensors. Upgrade in Settings.", code="DEVICE_LIMIT", status_code=403)
            if db.execute("SELECT 1 FROM home_inventory WHERE lower(name)=lower(?)", (name.strip(),)).fetchone():
                raise BadRequestError("A device with this name already exists.", code="DEVICE_NAME_TAKEN")
            existing = {normalize_phrase(phrase) for row in db.execute("SELECT on_phrase,off_phrase FROM home_inventory") for phrase in row if phrase}
            if existing.intersection(normalized):
                raise BadRequestError("A command phrase is already assigned to another device.", code="DEVICE_PHRASE_TAKEN")
            state = DEVICES[kind]["default_state"] if kind in DEVICES else None
            db.execute("INSERT INTO home_inventory (id,name,kind,on_phrase,off_phrase,state) VALUES (?, ?, ?, ?, ?, ?)",
                       (uuid.uuid4().hex, name.strip(), kind, on_phrase, off_phrase, state))
        return self.status()

    def simulate_phrase(self, data):
        if not isinstance(data, dict):
            raise BadRequestError()
        phrase = validate_phrase(data.get("phrase"))
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            matches = []
            for device_id, kind, on_phrase, off_phrase in db.execute("SELECT id,kind,on_phrase,off_phrase FROM home_inventory"):
                for index, stored in enumerate((on_phrase, off_phrase)):
                    if stored and normalize_phrase(stored) == phrase:
                        matches.append((device_id, kind, index))
            if len(matches) != 1:
                raise BadRequestError("No unique registered command matches this phrase.", code="INVALID_DEVICE_PHRASE")
            device_id, kind, index = matches[0]
            if kind not in DEVICES or device_id in DEVICES:
                raise BadRequestError("This device does not support registered simulation commands.")
            # The server derives the action; client device IDs and states are never trusted.
            state = (("open", "closed") if kind == "door" else ("on", "off"))[index]
            db.execute("UPDATE home_inventory SET state=? WHERE id=?", (state, device_id))
        return self.status()

    def checkout(self):
        if not self.provider.ready:
            raise ApiError("Payments are not configured yet.", code="PAYMENTS_UNAVAILABLE", status_code=503)
        self.refresh()
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            if db.execute("SELECT unlimited FROM home_plan WHERE id=1").fetchone()[0]:
                raise ApiError("This home already has Unlimited.", code="ALREADY_UPGRADED", status_code=409)
            existing = db.execute("SELECT url,status FROM home_checkout WHERE status IN ('pending','creating') LIMIT 1").fetchone()
            if existing:
                if existing[0]:
                    return existing[0]
                raise ApiError("Checkout creation needs reconciliation. Contact the home administrator before retrying.", code="CHECKOUT_PENDING", status_code=409)
            reference = uuid.uuid4().hex
            db.execute("INSERT INTO home_checkout VALUES (?,NULL,NULL,'creating')", (reference,))
        # Commit the reservation before the network call: ambiguous failures must
        # not create a second payable order on retry.
        session = self.provider.create(reference)
        session_id = session.get("id", "")
        url = session.get("attributes", {}).get("checkout_url", "")
        parsed = urlparse(url)
        if not session_id.startswith("cs_") or parsed.scheme != "https" or parsed.hostname != "checkout.paymongo.com":
            raise ApiError("Invalid checkout response.", code="PAYMENT_PROVIDER_ERROR", status_code=502)
        with closing(self.connect()) as db, db:
            db.execute("UPDATE home_checkout SET session_id=?,url=?,status='pending' WHERE reference=?", (session_id, url, reference))
        return url

    def refresh(self):
        with closing(self.connect()) as db:
            orders = db.execute("SELECT reference,session_id FROM home_checkout WHERE session_id IS NOT NULL AND status IN ('pending','paid')").fetchall()
        for reference, session_id in orders:
            self.accept(self.provider.retrieve(session_id), reference)
        return self.status()

    def accept(self, session, reference=None):
        if not isinstance(session, dict):
            return
        attrs = session.get("attributes", {})
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            order = db.execute("SELECT reference FROM home_checkout WHERE session_id=?", (session.get("id"),)).fetchone()
            if not order or (reference and reference != order[0]):
                return
            if attrs.get("livemode") is not self.provider.live:
                return
            if attrs.get("reference_number") != order[0]:
                return
            payments = [p.get("attributes", {}) for p in attrs.get("payments", [])]
            paid = any(p.get("status") == "paid" and p.get("amount") == PRICE and p.get("currency") == "PHP"
                       and not has_refund(p) for p in payments)
            refunded = any(has_refund(p) for p in payments)
            state = "paid" if paid else "refunded" if refunded else "expired" if attrs.get("status") == "expired" else "pending"
            db.execute("UPDATE home_checkout SET status=? WHERE reference=?", (state, order[0]))
            db.execute("UPDATE home_plan SET unlimited=(SELECT COUNT(*)>0 FROM home_checkout WHERE status='paid') WHERE id=1")

    def webhook(self, raw, signature):
        self.provider.verify_signature(raw, signature)
        try:
            event = json.loads(raw)["data"]["attributes"]
        except (ValueError, KeyError, TypeError):
            raise BadRequestError() from None
        if event.get("type") == "checkout_session.payment.paid":
            session = event.get("data", {})
            # Only reconcile locally owned sessions, using authenticated provider data.
            with closing(self.connect()) as db:
                owned = db.execute("SELECT 1 FROM home_checkout WHERE session_id=?", (session.get("id"),)).fetchone()
            if owned:
                self.refresh()
        elif event.get("type") in ("payment.refunded", "payment.refund.updated"):
            self.refresh()
