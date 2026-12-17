# Luxora Unlimited: direct APK / web

One home is the entire backend database, shared by all configured accounts.
Free includes four registered devices or sensors (the four original simulated
devices count). A verified PHP 99.00 one-time payment removes the registration
limit for every user of that home. Only admins can buy or register devices.
There is no subscription and no client-side paid flag.

Devices and sensors shows clickable Light, Fan, Door, Pump and Sensor cards.
Unlocked homes open a registration form for the selected type. Locked homes open
Settings with a payment prompt at the top and the selected type remembered.
Checkout starts only when the admin taps the upgrade button. After server-verified
payment, Continue registering returns to that type's form. New registrations
require Unlimited on the backend too; Free includes the original four devices.

## Current hardware boundary

Settings → Devices and sensors registers inventory, including generic sensors.
Devices may have custom on/off phrases (open/close for doors), available for
simulated control on the Voice commands screen. Sensors have no command phrases.
Additional registrations do not yet pair hardware, appear as controllable room
devices, or supply live sensor readings. The original four simulated controls
continue to work. Firmware remains outside this repository. The registration UI
states this limitation; finish hardware integration before marketing this as a
working unlimited hardware-control service.

## Merchant configuration

1. Enable GCash and Maya on your PayMongo merchant account.
2. Set `PAYMONGO_SECRET_KEY`, `PAYMONGO_WEBHOOK_SECRET`, and `PAYMENT_RETURN_URL`
   on the backend only. See `backend/.env.example`. Never put keys in the app.
3. The return URL must be a public HTTPS page you own. Tell customers to return
   to Luxora and tap **Check payment status**. Redirects never unlock the plan.
   This backend serves that page at `https://YOUR_API/payment-return`.
4. Register `https://YOUR_API/api/payments/paymongo/webhook` in PayMongo for
   `checkout_session.payment.paid`, `payment.refunded`, and `payment.refund.updated`.
   Copy that endpoint's signing secret into backend configuration.
5. Use a persistent volume for `AUTH_DB_PATH`. Keep this database when deploying,
   restoring backups, or restarting: it contains purchases and home inventory.
   Use one backend process as required by the existing in-memory rate limiters.
6. Test with a test key and `APP_ENV=development`. The UI labels test checkout.
   Production rejects test keys. Use a separate database for live production;
   never copy test entitlements into production.
7. Install a direct APK configured for the real HTTPS API (mock mode disabled).
   No native billing package or app-store billing integration is used.

### Enabling an already configured merchant

Payments enable automatically when the running backend has all three settings
above. There is no separate app feature flag. Set them on Render as well as
locally; local `.env` changes do not update Render. Redeploy/restart the backend
after configuration changes, then tap **Check payment status** in Settings.
Production requires a live secret key (`sk_live_`); test keys are accepted only
outside production, unless a private demo server sets `PAYMONGO_ALLOW_TEST_KEY=true`
with an `sk_test_` key (checkout is labelled test and no money moves; remove the
flag before real customers). The webhook signing secret is separate from the API key.
The Render blueprint declares all three settings without storing their values.

If the button is still disabled, check that the installed app targets this backend
with `EXPO_PUBLIC_USE_MOCK_API=false`, all three settings are present, and the key
matches the backend environment. Do not bypass the backend availability check.
Settings shows admins the first configuration blocker returned by the backend,
without exposing key values. Fix that setting, restart the backend, then check
payment status again. Surrounding whitespace in the three payment settings is
ignored. API public keys (`pk_`) cannot be used as the server's secret key.

The backend uses PayMongo v1 hosted checkout with `gcash` and `paymaya`, fixes the
amount at 9900 centavos, and accepts only a PayMongo HTTPS checkout URL. Existing
pending sessions are reused. Payment verification checks the locally recorded
session, reference, environment, paid status, PHP currency and exact amount.
Signed webhook notifications trigger authenticated provider reconciliation.
Returning to the app and the explicit status button also reconcile payment.
Refunds remove the upgrade but retain inventory; no additional free registration
is permitted while at or above four. Nothing deletes existing hardware records.

## Checkout recovery

A network timeout during session creation may mean PayMongo created a session
without delivering its response. Such orders remain `creating` and subsequent
checkout attempts are blocked to avoid double charging. An operator must inspect
PayMongo using the `reference` from the database's `home_checkout` row. After
confirming the matching session, reconcile its ID and checkout URL into that row
and mark it `pending`; then check payment status. If PayMongo confirms there is
no session, remove only that unresolved reservation to permit retry. Never mark
an order paid manually or retry blindly. Take a database backup first.

## Release verification

Automated tests use a fake provider and never charge money. Before release, run
PayMongo sandbox tests for GCash and Maya success, cancellation, expired sessions,
pending payment, app termination during payment, duplicate webhook delivery,
refunds, and provider outage. Verify signatures using actual merchant webhook
payloads. Live credentials and merchant access are required to complete this.

References: [Hosted checkout](https://docs.paymongo.com/docs/payment-channels-hosted-checkout),
[checkout resource](https://docs.paymongo.com/reference/checkout-session-resource),
[webhook verification](https://docs.paymongo.com/docs/developer-tools-webhook-setup-management).
