# Luxora Unlimited: direct APK / web

One home is the entire backend database, shared by all configured accounts.
Free includes four registered devices or sensors (the four original simulated
devices count). A verified PHP 99.00 one-time payment removes the registration
limit for every user of that home. Only admins can buy or register devices.
There is no subscription and no client-side paid flag.

## Current hardware boundary

Settings → Devices and sensors registers inventory, including generic sensors.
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
