# Architecture

## 1. What this project is

A smart-home control system. A React Native phone app sends commands (by button or by
voice) to a Flask backend. The backend checks who is asking, validates the command and
encrypts it with AES-256-GCM, ready for an ESP32 microcontroller to receive.

**Built now:** the mobile app, the backend API, authentication, encryption, simulated device
state, a voice-command parser (with a typed "mock voice" input), tests and documentation.

**Not built yet:** the ESP32 firmware and real hardware. The backend stops at the encrypted
command, and the API and payload are designed so the ESP32 can be added without redesigning
anything (see [Extending to the ESP32](#8-extending-to-the-esp32)).

## 2. The whole system

```text
                    USER
                      │
              taps a button, or speaks
                      │
                      ▼
        ┌──────────────────────────────┐
        │   React Native app (Expo)    │   JavaScript, NativeWind, React Navigation
        │   login • dashboard • voice  │
        └──────────────┬───────────────┘
                       │  HTTP + JSON  (Authorization: Bearer token)
                       ▼
        ┌──────────────────────────────┐
        │   Flask REST API (Python)    │
        │                              │
        │   Authenticate  → who?       │
        │   Authorize     → allowed?   │
        │   Rate limit    → too many?  │
        │   Validate      → valid?     │
        │   Command service            │
        │   AES-256-GCM encrypt        │
        └──────────────┬───────────────┘
                       │  encrypted payload
                       ▼
                  (future) ESP32 → decrypt → verify → hardware
```

The app never sees the AES key. It receives the encrypted payload only as proof that the
backend processed the command.

## 3. Mobile app (repository root)

The Expo app lives at the repository root.

```text
App.js, index.js            Entry points (providers + navigation)
app/
  config.js                 Settings from EXPO_PUBLIC_* variables (backend URL, mock mode, timeout)
  AppProviders.js           Safe-area, status bar and AuthProvider
src/
  api/                      Talking to the backend; no UI code
    client.js               Axios instance, Bearer token, error normalization, 401 detection
    transport.js            Chooses the real backend or the built-in mock
    auth.js, commands.js, status.js, health.js   One function per endpoint, with response checks
    errors.js               Turns every failure into an ApiError with a stable code
    session.js              Lets the API layer tell the app "the token was rejected"
    mock/mockBackend.js     Fake backend so the app runs without a server
  constants/                DEVICE_TYPES, COMMAND_TYPES, DEVICE_STATES, device configuration
  context/AuthContext.js    Who is signed in; sign in, sign out, restore, end on 401
  hooks/
    useDevices.js           Device states, sending commands, refresh, offline detection
    useVoiceCommand.js      Transcript to parser to command flow
  services/
    authService.js          Converts login responses into sessions; exposes token transport controls
    deviceService.js        Loads device states through the API layer
    commandService.js       Builds and validates commands, sends them
    tokenStorage.js         Saves the session in SecureStore (memory fallback)
    voice/                  voiceGrammar.js (words) and commandParser.js (decisions)
  components/               Reusable NativeWind UI pieces (no API calls)
  screens/                  HomeScreen, RoomScreen, VoiceScreen (modal), CommandsScreen,
                            AddDeviceScreen, SettingsScreen, LoginScreen, SessionLoadingScreen
e2e/                        Test that runs the app's API layer against a live backend
```

Rules the code follows:

- JavaScript only, no TypeScript. Styling only through NativeWind `className`.
- UI components never call the network. Screens use hooks, hooks use services, services use
  the API layer.
- One command flow: a button press and a recognized phrase both end in
  `sendCommand(COMMAND_TYPES value)`.
- Mock mode (`EXPO_PUBLIC_USE_MOCK_API` not `"false"`) skips login and uses a fake backend.

## 4. Backend (`backend/`)

```text
run.py                      Starts the server
app/
  __init__.py               App factory: checks secrets, wires services, registers routes
  config.py                 Settings from environment variables (.env)
  constants.py              Devices, commands and their resulting states (mirrors the app)
  errors.py                 One JSON error format for every failure
  routes/                   HTTP only: parse the request, call a service, build the response
    health.py, auth.py, commands.py, status.py
  security/
    authentication.py       Users, password check, token issue and verify, roles, require_auth
    rate_limit.py           In-memory sliding-window limiter
  services/                 Business logic, no Flask objects
    command_service.py      Adds id and timestamp, encrypts, updates state
    login_service.py        Login lockout, credential checks and token response
    password_service.py     Password-change validation and per-user request limits
    credential_store.py     SQLite password hashes and session versions
    encryption_service.py   AES-256-GCM encrypt and decrypt
    device_state_service.py Simulated device state (thread-safe)
  utils/validators.py       Input validation and normalization
scripts/                    generate_key.py, create_user.py, decrypt_payload.py, make_test_vectors.py
tests/                      pytest suite
```

Rules the code follows: routes stay thin; secrets come only from the environment; the app
refuses to start with missing or weak secrets; every failure goes through `errors.py`.

## 5. Main flows

Registered devices may have optional custom on/off voice phrases (open/close for
doors). `DevicesProvider` shares `useHomePlan` with registration, Settings and voice
screens. The parser resolves an exact normalized alias to a registered command
object; `sendCommand` routes it through the home-plan service/API to
`POST /api/home-devices/simulate`. The backend independently resolves the phrase
and persists its simulated state. The four built-in commands keep their existing
encrypted path. Unknown distinctive phrases are refused rather than falling back
to a different built-in device; voice waits for inventory to load. See `api.md`
for phrase rules and simulation limits.

**Sign in**

```text
LoginScreen → AuthContext.signIn → authService.authenticate → POST /api/auth/login
   backend: validate body → check lockout → check password hash → issue token
   app: store token in SecureStore → set Authorization header → show Home
```

**Tap LIGHT ON**

```text
DeviceCard button → useDevices.sendCommand("LIGHT_ON") → commandService.submitCommand
  → POST /api/commands  { device, command }  + Bearer token
  backend: authenticate → require admin → rate limit → validate → add id + timestamp
           → encrypt (AES-256-GCM) → update simulated state → respond
  app: checks the payload shape → updates the card → shows "Command secured"
```

**Say "turn on the light"** (typed in mock voice mode)

```text
MockVoiceInput → useVoiceCommand.submitTranscript → parseVoiceCommand → "LIGHT_ON"
  → the same flow as a button press.  Unclear or risky phrases send nothing.
```

**Refresh**

```text
Pull-to-refresh, app returns to foreground, or first load → GET /api/status
  useDevices → deviceService.getDeviceStates → API status endpoint
  A refresh that started before a command and finishes after it is ignored,
  so it cannot undo the command.
```

**Session ends**

```text
Any request returns 401 UNAUTHORIZED while a token was sent
  → API layer notifies AuthContext → token and saved session cleared → Login screen
```

## 6. Key decisions

| Decision | Why |
| -------- | --- |
| The backend encrypts, the app never has the key | A key inside an app can be extracted |
| AES-256-GCM, fresh random nonce per message | Confidentiality plus tamper detection, standard and well tested |
| Signed login tokens with two roles | Real access control without a database; viewers can watch but not control |
| Checks happen in a fixed order | A refused request never changes anything |
| The server creates the id and timestamp | Clients cannot choose them; a receiver can reject replays |
| The voice parser refuses when unsure | Acting on a wrong guess about a door or pump is worse than doing nothing |
| The parser sits behind a small contract | An AI or NLP parser can replace it without touching the rest |
| Mock backend and mock voice input | The app can be developed and demonstrated without a server or microphone |
| The app and backend both validate | The app's checks are convenience, the backend's are the authority |
| Device state is simulated in memory | Lets the whole app behave realistically before the ESP32 exists |

## 7. Testing strategy

| Layer | Tool | Command | What it covers |
| ----- | ---- | ------- | -------------- |
| Backend | pytest | `cd backend` then `pytest -q` | Endpoints, validation, encryption, auth, rate limits, end-to-end flow with an independent decryptor |
| App | Jest + Testing Library | `npm test` | Voice parser, command model, API response checks, session, hooks, components |
| App with real backend | Jest | `npm run test:e2e` | The app's API layer against a running backend |
| Manual | Phone | see the README | The full path on a real device |

## 8. Extending to the ESP32

What is ready:

- The encrypted payload format, including the context string, is fixed and documented in
  [api.md](api.md) and [security.md](security.md), and the receiver's exact behavior is
  specified in [esp32.md](esp32.md) with test vectors for the firmware.
- Every payload carries a `command_id` and a server `timestamp` so the receiver can reject
  duplicates and old commands.
- The backend's device state is a clean seam: a future `DeviceStateService` can read real
  device state instead of simulating it.

What is still to decide (options and recommendations are in [esp32.md](esp32.md)):

- How the encrypted payload reaches the ESP32 (MQTT over TLS is recommended) and how the ESP32
  reports state back.
- How the key is provisioned to each device (per-device derived keys are recommended).
- The backend work that follows: sending to the device and reading acknowledgements.

## 9. Maintenance boundaries

- Keep asynchronous UI lifecycle handling in hooks/providers and API access in services.
  Device defaults and view models live in `src/utils/deviceState.js`; the mock and dashboard
  create separate state maps from the same defaults.
- Derive the sending indicator from the pending command; the synchronous in-flight guard
  still prevents two taps from starting concurrent commands.
- Backend login policy lives in `LoginService`. The route only validates the request and
  formats the HTTP response. Command rate-limit checks and recording share one lock.
- Settings uses `useChangePassword` → `authService` → the auth API. Password changes
  require reauthentication, persist the hash and version in SQLite, then sign out locally.
  `AUTH_USERS` remains authoritative for account membership/roles and seeds initial hashes;
  `AUTH_DB_PATH` must live on persistent storage in production.
- Room layouts use `useRooms` → `roomService` → the rooms API, shared through
  `DevicesContext`. Home and Room screens combine those assignments with live device
  state. `EditRoomScreen` creates rooms or replaces their device selection. The backend
  `RoomService` seeds the original three rooms once and saves changes atomically in SQLite.
  The mock API mirrors this behavior in memory. Devices may belong to multiple rooms;
  removing one only changes that room's assignments without issuing a device command.
  Every room uses the same shared device state and command flow.
- The mock backend, typed voice input, health endpoint client and decryption scripts are
  still used for development and verification. They are not dead code.
- `global.css` contains only NativeWind's required Tailwind directives. Keep this build input;
  write component styling with `className`.
- Unit and live-backend Jest suites share the transform configuration in `package.json`.
  Install `backend/requirements-dev.txt` for tests and `backend/requirements.txt` for runtime.
