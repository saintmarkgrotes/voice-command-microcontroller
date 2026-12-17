# Secure Voice-Controlled Smart Home

A React Native app that controls smart-home devices by button or by voice, talking to a Flask
backend that checks who you are, validates each command and encrypts it with AES-256-GCM,
ready for an ESP32 microcontroller to receive.

> **Status:** the app, the backend, authentication, encryption, simulated device state, voice
> parsing and tests are done. **The ESP32 firmware and real hardware are not built yet.** The
> backend stops at the encrypted command.

## What it does

- **Home plan in Settings**: four registered devices/sensors free, or a PHP 99
  one-time shared-home upgrade through PayMongo GCash/Maya (direct APK/web).
  Merchant setup is required. Additional registrations support custom phrases and
  simulated control; hardware integration is not built. See [payments setup](docs/payments.md).

- Control a **light, fan, door and water pump** (on/off, open/close) from a dashboard.
- **Voice commands**: say or type "turn on the light"; unclear or risky phrases such as
  "don't open the door" send nothing. (Real speech recognition is not installed yet; a typed
  "mock voice" input stands in for the microphone.)
- **Sign in** with a username and password. Two roles: *admin* can control devices, *viewer*
  can only watch.
- Every command is **encrypted by the backend** (AES-256-GCM). The app never holds the key.
- Handles outages gracefully: it shows the last known state, supports pull-to-refresh, and has
  a built-in **mock backend** so you can try the app without a server.

```text
Phone (React Native)  ──HTTP + token──►  Flask backend  ──encrypted command──►  (future) ESP32
  buttons / voice                        authenticate • authorize • validate • AES-256-GCM
```

## What you need

- **Node.js** 22.13+ (22.x) or 24.3+, and npm
- **Python** 3.10 or newer (for the backend)
- The **Expo Go** app compatible with SDK 58 on your phone, or an Android emulator / iOS simulator
- Your phone and computer on the **same Wi-Fi** (when using the real backend on a phone)

## Quick start A: try the app with no backend

```powershell
npm install
npx expo start
```

Scan the QR code with Expo Go. With no `.env` file the app uses its built-in mock backend and
skips login.

## Quick start B: run the real backend

**1. Backend** (Windows PowerShell; on macOS/Linux use `python3`, `source venv/bin/activate`
and `cp`)

```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
copy .env.example .env
```

Fill in `backend/.env`:

```powershell
python scripts/generate_key.py      # paste the output as AES_SECRET_KEY=
python scripts/generate_key.py      # run again; paste as JWT_SECRET_KEY= (a different value)
python -m scripts.create_user       # paste the AUTH_USERS='...' line it prints
```

Rules for `AUTH_USERS`: **one line**, wrapped in **single quotes**, several users separated by
`;` inside the quotes, for example `AUTH_USERS='alice|admin|<hash>;bob|viewer|<hash>'`.
Then start the server:

```powershell
python run.py
```

Check it: open `http://127.0.0.1:5000/api/health`. You should see `{"status":"ok"}`.

**2. App** (a second terminal, in the repository root). Find your computer's Wi-Fi address with
`ipconfig` (the IPv4 Address of the Wi-Fi adapter), then create a file named `.env`:

```text
EXPO_PUBLIC_USE_MOCK_API=false
EXPO_PUBLIC_API_URL=http://<your-computer-LAN-IP>:5000
```

```powershell
npm install
npx expo start -c
```

Sign in with a user you created. Android emulator: use `http://10.0.2.2:5000`. iOS simulator:
`http://localhost:5000`. Restart with `-c` after every `.env` change.

## Configuration

**Backend** (`backend/.env`; template in `backend/.env.example`)

| Variable | Required | Meaning |
| -------- | -------- | ------- |
| `AES_SECRET_KEY` | yes | 256-bit key as 64 hex characters. Encrypts commands |
| `JWT_SECRET_KEY` | yes | 32 or more characters, **different** from the AES key. Signs login tokens |
| `AUTH_USERS` | yes | `username\|role\|password_hash` entries separated by `;` (roles: `admin`, `viewer`) |
| `AUTH_DB_PATH` | no | SQLite credential file; default `backend/instance/auth.sqlite3`. Use a persistent disk in production |
| `APP_ENV` | no | `development` turns on debug mode; anything else is production mode |
| `HOST`, `PORT` | no | Default `127.0.0.1` and `5000`. Use `0.0.0.0` so a phone can connect |
| `CORS_ORIGINS` | no | Allowed origins, comma separated; `*` for development only |
| `ACCESS_TOKEN_TTL_SECONDS` | no | Login lifetime, default 3600 |
| `LOGIN_MAX_FAILURES`, `LOGIN_WINDOW_SECONDS` | no | Login lockout, default 5 failures per 300 s |
| `COMMAND_RATE_LIMIT`, `COMMAND_RATE_WINDOW_SECONDS` | no | Commands per user, default 30 per 60 s |

**App** (`.env` in the repository root; template in `.env.example`)

| Variable | Meaning |
| -------- | ------- |
| `EXPO_PUBLIC_USE_MOCK_API` | `false` for the real backend; anything else (or unset) uses the mock |
| `EXPO_PUBLIC_API_URL` | Backend address, for example `http://192.168.1.20:5000` |

Never put secrets in `EXPO_PUBLIC_*` variables: they are baked into the app. `.env` files are
git-ignored; do not commit or share them.

## Changing your password

In **Settings → Change password**, enter your current password, a new password of
10–128 characters, and its confirmation. Both admins and viewers can change their own
password. Success signs out all existing sessions; sign in with the new password.
This feature is unavailable in mock mode.

The backend seeds each account's password hash from `AUTH_USERS` once, then stores password
changes in SQLite at `AUTH_DB_PATH`. Restarting does not overwrite saved passwords.
`AUTH_USERS` still controls usernames and roles; editing an existing user's environment
hash no longer resets their password. Keep the database and its backups private.

For Render hosting, the current `render.yaml` uses a free service, which cannot provide
the persistent disk this feature requires. Before deploying password changes, select a
paid service with a persistent disk, mount it at `/srv/instance`, and set
`AUTH_DB_PATH=/srv/instance/auth.sqlite3`. Ensure the container's `app` user can write to
the mount. Keep one service instance/worker for the existing in-memory rate limits and
device state. See [Render's persistent disk setup](https://render.com/docs/disks).
For other Docker hosting, mount a persistent volume at `/srv/instance` with the same
permissions. Losing the database would restore seeded passwords; see
[credential recovery precautions](docs/security.md#8-authentication-who-are-you).

## Microphone permissions in installed builds

Open **Settings → App permissions → Allow microphone** to grant microphone and speech
recognition access. Starting a voice command also requests access when needed. If the OS
will not show the prompt again, use **Open app settings** and enable access for Luxora.
The permission status refreshes when returning to the app. Granting access does not start
recording; tap the mic to begin a voice command.

`app.json` already includes the `expo-speech-recognition` config plugin and permission
descriptions for Android/iOS. Build and install a new native binary with EAS (for example,
`eas build --platform android --profile preview`) to include native permissions and the
speech module. Expo Go does not include this module, and JavaScript updates cannot add
missing native permission declarations. Test allowing, denying, and re-enabling permission
on a physical device before release. Web users manage access in browser site settings.
See [Expo permissions](https://docs.expo.dev/guides/permissions/).

## Managing rooms

Admins can tap **Add room** under Rooms on Home, enter a name, select devices, and save.
Open an existing room and tap **Manage devices** to add or remove devices (or rename it).
Devices can belong to multiple rooms at once; unchecking a device removes it only from
the room being edited. Its on/off state is shared across all rooms. Empty rooms are allowed.
Changing assignments does not switch devices on or off.
Viewers can browse rooms but cannot edit them.

Room layouts are shared by all accounts and saved in the backend SQLite database, requiring
the persistent disk described above. Pull down on Home or a room to load changes made on
another phone. Demo mode supports the same editing flow, but resets when the app reloads.

## Voice commands

Open **Devices and sensors** and tap Light, Fan, Door, Pump or Sensor to register
that type. Homes without the Unlimited upgrade open Settings with the payment
prompt. After payment is verified, tap **Continue registering**. Free includes
the original four devices; registering additional devices requires the upgrade.

When registering a device, optionally enter both **Turn on command** and **Turn off
command** (Open/Close for doors). Include a unique name, such as "turn on the desk
lamp" and "turn off the desk lamp". Saved phrases appear under Voice commands:
tap one or say it into the microphone to update that registered device's simulated
state. Matching ignores case and punctuation but otherwise requires the exact
phrase. Duplicate, negated, conditional or ambiguous phrases are refused. Sensors
do not have command phrases. Existing registration limits still apply.

Say or type short phrases. Examples that work:

| Phrase | Command |
| ------ | ------- |
| "turn on the light", "switch on the light", "lights on" | `LIGHT_ON` |
| "turn off the light", "lights off" | `LIGHT_OFF` |
| "turn on the fan", "fan off", "stop the fan" | `FAN_ON`, `FAN_OFF` |
| "open the door", "close the door", "shut the door" | `DOOR_OPEN`, `DOOR_CLOSE` |
| "turn on the water pump", "pump off" | `PUMP_ON`, `PUMP_OFF` |

Refused on purpose (nothing is sent): negations ("don't open the door"), questions ("is the
light on"), conditions ("open the door when I say"), two devices at once, and actions a device
does not have ("open the light"). The word lists are in `src/services/voice/voiceGrammar.js`.

## Running the tests

| Suite | Command | Needs a server? |
| ----- | ------- | --------------- |
| Backend | `cd backend`, activate the venv, then `pytest -q` | no |
| App | `npm test` | no |
| App against a live backend | `npm run test:e2e` | yes |
| Lint | `npx expo lint` | no |

`backend/requirements-dev.txt` includes the runtime dependencies and pytest. Deployments
only need `backend/requirements.txt` plus the production WSGI server chosen for hosting.

For `npm run test:e2e`, start the backend, create dedicated **test** users (one admin, one
viewer), and set these in the same PowerShell window, using **single quotes**:

```powershell
$env:E2E_API_URL = 'http://127.0.0.1:5000'
$env:E2E_ADMIN_USER = 'test-admin'
$env:E2E_ADMIN_PASSWORD = 'its-password'
$env:E2E_VIEWER_USER = 'test-viewer'
$env:E2E_VIEWER_PASSWORD = 'its-password'
npm run test:e2e
Remove-Item Env:E2E_ADMIN_PASSWORD, Env:E2E_VIEWER_PASSWORD
```

It sends real commands (and switches every device back off afterwards), so never aim it at a
production system. Wait about a minute between runs: one run uses most of the 30-commands-per-
minute allowance. The viewer variables are optional.

## Project structure

```text
App.js, index.js, app/        App entry, providers and configuration
src/                          The mobile app (api, components, context, hooks, screens, services, utils)
e2e/                          Test of the app against a live backend
backend/                      Flask API (app, scripts, tests)
docs/                         architecture.md, api.md, security.md, esp32.md, esp32-test-vectors.json
```

Details are in [docs/architecture.md](docs/architecture.md).

## Documentation

- [docs/architecture.md](docs/architecture.md): how the pieces fit, flows and design decisions
- [docs/api.md](docs/api.md): every endpoint, request, response and error
- [docs/security.md](docs/security.md): AES-GCM, tokens, keys, limits and what is not protected yet
- [docs/esp32.md](docs/esp32.md): what the future ESP32 firmware must do, and
  [docs/esp32-test-vectors.json](docs/esp32-test-vectors.json), known messages to test it with

## Troubleshooting

| Problem | Fix |
| ------- | --- |
| `pytest` (or `python run.py`) says a module or command is not found | The virtual environment is not active. In `backend/` run `venv\Scripts\Activate.ps1`; the prompt should start with `(venv)` |
| Backend exits with `Encryption is not configured` | `AES_SECRET_KEY` is missing or is not exactly 64 hex characters |
| Backend exits with `Authentication is not configured` | `JWT_SECRET_KEY` is missing, shorter than 32 characters or equal to the AES key, or `AUTH_USERS` is missing or malformed |
| `AUTH_USERS` is ignored or only one user works | It must be **one line**, in **single quotes**, with `;` between entries. A second `AUTH_USERS=` line replaces the first. Restart the backend after editing `.env` |
| "Incorrect username or password" | The user is not in the running server's `AUTH_USERS`, or the password is wrong. Restart the backend after changing `.env` |
| "Too many failed attempts" / `RATE_LIMITED` | Wait the `Retry-After` time (about 5 minutes for logins, 1 minute for commands) or restart the backend |
| App says "backend took too long" or "unable to connect" | The phone cannot reach the computer. Check the LAN IP (`ipconfig`), same Wi-Fi, no VPN, and that `HOST=0.0.0.0`. Open `http://<LAN-IP>:5000/api/health` in the phone's browser. On Windows allow Python through the firewall for private networks (`Get-NetConnectionProfile` should show `Private`). On iPhone turn on Local Network for Expo Go |
| App ignores `.env` changes | Restart with `npx expo start -c` |
| App shows "session expired" right after signing in | The token has expired or the user was removed from `AUTH_USERS` |
| Viewer sees disabled buttons | Expected: viewers can only watch. Use an admin account to control devices |

## Roadmap

- ESP32 firmware and hardware integration (the interface is specified in
  [docs/esp32.md](docs/esp32.md), with test vectors for the firmware)
- Real speech recognition (needs a development build; the typed mock input stands in today)
- HTTPS and a production server setup (see the checklist in `docs/security.md`)

## Deployment notes

The backend still simulates device state and the voice input is typed. Follow the
[production checklist](docs/security.md#15-before-real-use-checklist) before hosting the API.
Device state and rate limits are held in one process; multiple workers would have separate
state and limits.

The app uses Expo SDK 58, React Native 0.88, and React 19.3. After upgrading, restart Metro
with `npx expo start -c` and rebuild any existing development builds to update native modules.

`test-renderer` is constrained to `~1.3.0` to match the app's React 19.3 release and
`react-reconciler` 0.34.x. Keep the tilde range to avoid a renderer targeting a different
React release. See the maintainer's
[compatibility guide](https://github.com/mdjastrzebski/test-renderer/blob/main/docs/versioning.md)
when changing React versions. Use `npm ci` to install the committed dependency versions.

## License

`LICENSE` currently holds the template text from Expo. Replace the copyright line with your own
before publishing.
