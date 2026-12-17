# API Contract

## Home plan and registration

- `GET /payment-return`: public HTML page outside `/api`, for both completed
  and cancelled checkout. Directs users to Settings → Check payment status;
  ignores query parameters and never changes the home plan.
- `GET /api/home-plan`: authenticated; returns `{success:true, plan:{unlimited,
  device_limit, devices:[{id,name,kind,on_phrase,off_phrase,state}], price_centavos:9900, currency:"PHP",
  payments_available, test_mode, payments_unavailable_reason}}`. Free limit is 4;
  Unlimited limit is null. `payments_unavailable_reason` is null when configured,
  otherwise a safe explanation of the first configuration blocker (missing or
  wrong key type, test key in production, missing signing secret, invalid HTTPS
  return URL). It never contains configured values.
- `POST /api/home-plan/refresh`: authenticated; verifies locally recorded orders
  with PayMongo, returning the same plan shape. No client payment claims accepted.
- `POST /api/home-plan/checkout`: admin; returns `{success:true, checkout_url}`.
  Price is fixed server-side; supplied request fields cannot change it.
- `POST /api/home-devices`: admin; `{name,kind,on_phrase?,off_phrase?}` registers inventory, returns the
  plan shape with status 201. Name: trimmed 1–50 characters, unique ignoring case.
  Kind: light, fan, door, pump, sensor. Existing four simulated devices count.
  New registrations require the backend-verified Unlimited upgrade, otherwise
  return 403 `DEVICE_LIMIT`. The four built-in devices remain included on Free.
  Optional command phrases must both be blank/omitted or both be strings of
  1–100 trimmed characters. Sensors cannot have phrases. Each phrase must contain
  a distinctive word outside the built-in device/action/filler vocabulary.
  Negations, questions, conditions, multiple device types and conflicting actions
  are refused. Phrases must be unique across actions and devices after lowercasing,
  removing apostrophes and replacing non-ASCII-alphanumeric runs with spaces.
  Stored display text is trimmed. Blank phrases are returned as empty strings.
  New light/fan/pump states start `off`; door states start `closed`; sensors,
  legacy inventory and the four built-in inventory entries have `state:null`.
  Existing inventory migrates without losing records. Phrases and simulated states
  persist in SQLite. Registration does not pair hardware or extend the ESP32 protocol.
- `POST /api/home-devices/simulate`: admin; `{phrase}` executes one exact normalized
  registered phrase and returns the updated plan. The backend derives the target
  and action from saved phrases, ignoring client-supplied IDs/states. On/off phrases
  produce `on`/`off` for light/fan/pump and `open`/`closed` for doors. Missing or
  ambiguous matches return 400 `INVALID_DEVICE_PHRASE`; unsafe/invalid text returns
  400 `INVALID_REQUEST`. No failed request changes state. This uses the existing
  per-user command rate limit and does not require an active Unlimited entitlement
  to control previously registered devices. It changes only registered simulation
  state, without generating an encrypted hardware payload or changing built-in controls.
- `POST /api/payments/paymongo/webhook`: public but requires PayMongo HMAC signature
  and timestamp within 300 seconds. Successful handling returns `{success:true}`.
  Body limit 64 KiB; other endpoints remain limited to 4 KiB.
- Plan and checkout responses use `Cache-Control: no-store`. Checkout, refresh,
  and registration each allow 20 requests/minute per shared home.
- Errors: 400 `INVALID_REQUEST`, `DEVICE_NAME_TAKEN`, `DEVICE_PHRASE_TAKEN`, `INVALID_DEVICE_PHRASE`; 401 `UNAUTHORIZED`,
  `INVALID_SIGNATURE`; 403 `FORBIDDEN`, `DEVICE_LIMIT`; 409 `ALREADY_UPGRADED`,
  `CHECKOUT_PENDING`; 429 `RATE_LIMITED`; 502 `PAYMENT_PROVIDER_ERROR`;
  503 `PAYMENTS_UNAVAILABLE`. Generic existing error envelopes apply.

See [payment configuration and limitations](payments.md).

The mobile app is built against this contract. The Flask backend must match it.

## Conventions

- Base path: `/api`. All requests and responses are JSON (`Content-Type: application/json`).
- Success responses contain `"success": true` (except `/api/health`).
- Error responses ALWAYS use this shape and never include stack traces:

      { "success": false, "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }

- The app maps `error.code` to its own user-facing text, so `code` values must be stable.
- For local phone testing, set `HOST=0.0.0.0` so phones on the LAN can reach the backend.
- Enable CORS (Flask-CORS) for development; needed by Expo Web, harmless for native.
- Plain HTTP is acceptable on a local network for development only. Use HTTPS in production.

## Shared vocabulary

| Device | Commands               | Resulting state |
| ------ | ---------------------- | --------------- |
| light  | LIGHT_ON / LIGHT_OFF   | on / off        |
| fan    | FAN_ON / FAN_OFF       | on / off        |
| door   | DOOR_OPEN / DOOR_CLOSE | open / closed   |
| pump   | PUMP_ON / PUMP_OFF     | on / off        |

Initial states: light off, fan off, door closed, pump off.

## POST /api/auth/login

- Auth: none.
- Request: `{ "username": "alice", "password": "<password>" }`.
- Username is case-insensitive and trimmed for lookup. Both fields must be nonempty strings;
  username is limited to 64 characters and password to 128. Password whitespace is preserved.
- 200, with `Cache-Control: no-store`:

      {
        "success": true,
        "access_token": "<signed JWT>",
        "token_type": "Bearer",
        "expires_in": 3600,
        "user": { "username": "alice", "role": "admin" }
      }

  `expires_in` follows `ACCESS_TOKEN_TTL_SECONDS`. Roles are `admin` and `viewer`.
- Errors: 400 `INVALID_REQUEST`, 401 `INVALID_CREDENTIALS`, 429 `RATE_LIMITED`.
  Wrong passwords and unknown users share the same response. A locked-out IP or username
  gets 429 before the password is checked, with `Retry-After` in seconds.

## POST /api/auth/password

- Auth: `Authorization: Bearer <token>`; admin or viewer, for their own account only.
- Request: `{ "current_password": "...", "new_password": "...", "confirm_password": "..." }`.
- All three fields must be strings. Current password: 1–128 characters. New password:
  10–128 characters, different from the current password, matching confirmation exactly.
  Password whitespace is preserved. Extra fields (including `username`) are ignored.
- Requires the correct current password. All attempts count toward a separate per-user
  limit using `LOGIN_MAX_FAILURES` / `LOGIN_WINDOW_SECONDS` (default 5 per 300 seconds).
- 200: `{ "success": true }`, with `Cache-Control: no-store`. The new salted hash is
  committed to SQLite before success. All existing tokens for this account become invalid;
  sign in again with the new password. Other accounts are unaffected.
- Errors: 400 `INVALID_REQUEST` (missing/invalid fields), `INVALID_CURRENT_PASSWORD`,
  `INVALID_NEW_PASSWORD` (new length), `PASSWORD_MISMATCH`, `PASSWORD_UNCHANGED`;
  401 `UNAUTHORIZED` (invalid/stale token or concurrent password change);
  429 `RATE_LIMITED` with `Retry-After`; 500 `INTERNAL_ERROR` if storage fails.

## Rooms

Rooms are shared across accounts and persisted in SQLite at `AUTH_DB_PATH`.
Each device can belong to multiple rooms. Removing a device only unassigns it from that room;
it does not remove the device from the system or change its power state.

- `GET /api/rooms`: any signed-in user. Returns 200 with
  `{ "success": true, "rooms": [{ "id": "living", "name": "Living room", "devices": ["light", "fan"] }] }`.
- `POST /api/rooms`: admin only. Creates a room; returns 201.
- `PUT /api/rooms/<id>`: admin only. Updates an existing room; returns 200.
- Both writes accept `{ "name": "Bedroom", "devices": ["light"] }`. Names are trimmed,
  1–50 characters, and unique ignoring case. Devices must be a list of unique supported
  device IDs. An empty list is allowed. Up to 50 rooms may exist.
- Writes return `{ "success": true, "rooms": [...], "room_id": "..." }`, containing the
  complete updated layout. Only the selected room's assignments change; other rooms
  retain their devices. Device state is shared across rooms. IDs are generated by the backend on creation.
- Errors: 400 `INVALID_REQUEST`, `ROOM_NAME_TAKEN`, or `ROOM_LIMIT`; 401 `UNAUTHORIZED`;
  403 `FORBIDDEN` for viewer writes; 404 `NOT_FOUND` for missing rooms; 500 `INTERNAL_ERROR`
  for storage failures. Successful responses use `Cache-Control: no-store`.
- Concurrent edits are serialized; the last successful write determines assignments.

## GET /api/health

- Auth: none
- 200: `{ "status": "ok" }`

## GET /api/status

- Auth: `Authorization: Bearer <token>`; admin or viewer.
- Successful responses include `Cache-Control: no-store`.
- 200:

      {
        "success": true,
        "devices": {
          "light": { "state": "off" },
          "fan":   { "state": "off" },
          "door":  { "state": "closed" },
          "pump":  { "state": "off" }
        }
      }

- Errors: 401 UNAUTHORIZED, 500 INTERNAL_ERROR, 503 SERVICE_UNAVAILABLE

## POST /api/commands

- Auth: `Authorization: Bearer <token>`; admin only.
- Checks run in this order: authenticate, authorize, rate limit, validate, process.
  The command limit defaults to 30 requests per user per 60 seconds; 429 includes `Retry-After`.
- Request:

      { "device": "light", "command": "LIGHT_ON" }

- 200:

      {
        "success": true,
        "command_id": "generated-id",
        "device": "light",
        "encrypted_payload": {
          "algorithm": "AES-256-GCM",
          "nonce": "<base64>",
          "ciphertext": "<base64>",
          "tag": "<base64>"
        }
      }

  On success the backend also updates its simulated device state (visible via GET /api/status).
  Device and command strings are trimmed and ASCII case-normalized. Extra request fields are
  ignored; command IDs and timestamps always come from the server.
  The response must NEVER contain the plaintext command as the payload, nor the AES key.
  The app rejects any 200 response whose `algorithm` is not `AES-256-GCM` or whose
  `nonce`, `ciphertext` or `tag` is missing or empty.

- Errors:

| Status | code                    | When                                                     |
| ------ | ----------------------- | -------------------------------------------------------- |
| 400    | INVALID_REQUEST         | Body is not a JSON object, or fields missing/not strings |
| 400    | INVALID_DEVICE          | Unknown device                                           |
| 400    | INVALID_COMMAND         | Unknown command ("Unsupported command.")                 |
| 400    | COMMAND_DEVICE_MISMATCH | Command does not belong to the device                    |
| 401    | UNAUTHORIZED            | Missing/invalid token                                    |
| 403    | FORBIDDEN               | Authenticated but not permitted                          |
| 404    | NOT_FOUND               | Unknown route                                            |
| 409    | CONFLICT                | Command conflicts with current state (optional)          |
| 413    | INVALID_REQUEST         | Request body exceeds 4 KB                                |
| 429    | RATE_LIMITED            | Too many requests                                        |
| 500    | INTERNAL_ERROR          | Unexpected server error (generic message only)           |
| 503    | SERVICE_UNAVAILABLE     | Temporarily unavailable                                  |

## Encrypted payload format (for the future ESP32)

The rules a receiver must follow, and test vectors to check an implementation against, are in
[esp32.md](esp32.md). `nonce` (12 bytes), `ciphertext` and `tag` (16 bytes) are Base64-encoded;
the key is 256-bit. The additional authenticated data is the ASCII string
`smart-home-command-v1`, supplied by both sides and not transmitted.

The plaintext is compact UTF-8 JSON with sorted keys:

```json
{"command":"LIGHT_ON","command_id":"<uuid>","device":"light","timestamp":1750000000}
```

`timestamp` is Unix time in seconds. The backend currently returns the encrypted payload
without delivering it to hardware. See [security.md](security.md) for deployment limitations.

Unknown routes return 404 `NOT_FOUND`; unsupported HTTP methods return 405
`METHOD_NOT_ALLOWED`. Unexpected failures return 500 `INTERNAL_ERROR` with a generic message.
