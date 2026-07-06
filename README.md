# Shared Grocery List App

Full-stack scaffold for a real-time shared grocery list:

- **`/backend`** — Next.js (Pages Router API routes) with a **custom Node server** ([backend/server.ts](backend/server.ts)) that runs the REST API and **Socket.io on the same HTTP server**. TypeScript, MongoDB via Mongoose, JWT auth.
- **`/frontend`** — Flutter app (iOS + Android) with Riverpod, dio, socket_io_client, and flutter_secure_storage.

No Docker anywhere — everything runs with plain `npm run dev` / `flutter run` against a MongoDB connection string.

## Prerequisites

- **Node 24** — the repo has a `.nvmrc`, so from the repo root run `nvm use` (installs/activates v24.18.0).
- **Flutter** (stable channel) with an iOS simulator or Android emulator.
- **A MongoDB connection string** (Atlas recommended, see below — no local MongoDB required).

### Getting a free MongoDB Atlas connection string

1. Sign up at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0** cluster (any region).
2. Under **Database Access**, add a database user with a username + password (role: *Read and write to any database*).
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for development only).
4. On the cluster, click **Connect → Drivers** and copy the connection string, e.g.
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/`
5. Fill in your user/password and add a database name before the `?`:
   `mongodb+srv://myuser:mypass@cluster0.xxxxx.mongodb.net/grocery-list?retryWrites=true&w=majority`

## Running the backend

```bash
cd backend
nvm use            # picks up Node 24 from .nvmrc
cp .env.example .env
# edit .env: set MONGODB_URI and two random JWT secrets
# generate a secret with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
npm install
npm run dev        # → API + Socket.io ready on http://localhost:3000
```

Other scripts: `npm run typecheck` (tsc), `npm run build` / `npm start` (production).

### API overview

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create account, returns `{ user, accessToken, refreshToken }` |
| POST | `/api/auth/login` | – | Log in, same response shape |
| POST | `/api/auth/refresh` | – | Exchange `{ refreshToken }` for fresh tokens (rotating) |
| POST | `/api/lists` | Bearer | Create a list (also creates the owner `ListMember`) |
| GET | `/api/lists` | Bearer | All lists you're a member of (owned + shared), with your role |
| POST | `/api/lists/:id/items` | Bearer | Add an item; broadcasts `item:added` to the list's socket room |

Access tokens live 15 minutes; refresh tokens 7 days (configurable in `.env`). Send the access token as `Authorization: Bearer <token>`.

### Socket.io protocol

- Connect with the access token in the handshake: `io("http://localhost:3000", { auth: { token } })`. Invalid/missing tokens are rejected during the handshake.
- Join a list's room: emit `list:join` with `{ listId }` — the server verifies you're a `ListMember` before admitting you (ack: `{ ok: true }` / `{ ok: false, error }`). Leave with `list:leave`.
- Server broadcasts `item:added` with `{ listId, item }` to room `list:{listId}` whenever an item is created. (`item:updated` / `item:deleted` event names are reserved in [backend/src/types/index.ts](backend/src/types/index.ts) for when those endpoints are built.)

## Running the frontend

```bash
cd frontend
flutter pub get
# iOS simulator:
flutter run --dart-define=API_BASE_URL=http://localhost:3000
# Android emulator (10.0.2.2 is the host machine's localhost):
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

The app shows a login form. Register a user first (curl below), then log in — the app stores both tokens in secure storage (Keychain/Keystore) and opens an authenticated Socket.io connection.

## Verifying the whole thing works

With the backend running, create a user and a list:

```bash
# 1. Register (grab accessToken from the response)
curl -s -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Simon","email":"simon@example.com","password":"password123"}'

# 2. Create a list (grab list._id from the response)
export TOKEN=<accessToken>
curl -s -X POST http://localhost:3000/api/lists \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Weekly shop"}'

# 3. See your lists
curl -s http://localhost:3000/api/lists -H "Authorization: Bearer $TOKEN"
```

### Verifying real-time sync (two clients)

Open a second terminal and run a tiny socket listener (uses the backend's own dependencies):

```bash
cd backend
TOKEN=<accessToken> LIST_ID=<listId> node --input-type=module -e '
import { io } from "socket.io-client";
const socket = io("http://localhost:3000", { auth: { token: process.env.TOKEN } });
socket.on("connect", () => {
  socket.emit("list:join", { listId: process.env.LIST_ID }, (ack) => console.log("joined:", ack));
});
socket.on("item:added", (event) => console.log("item:added →", JSON.stringify(event, null, 2)));
'
```

(`socket.io-client` ships inside the `socket.io` package's node_modules; if the import fails, `npm i -D socket.io-client` first.)

Then, from the first terminal, add an item:

```bash
curl -s -X POST http://localhost:3000/api/lists/$LIST_ID/items \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Milk","quantity":2,"unit":"l","category":"dairy"}'
```

The listener terminal prints the `item:added` event instantly — that's the real-time flow working end to end. The same works with two running Flutter apps once list screens exist: both join the list's room via `SocketService.joinList` and receive `SocketService.onItemAdded` events.

## Project structure

```
backend/
  server.ts                custom Node HTTP server: boots Next.js + attaches Socket.io
  src/
    pages/api/             Next.js route files (one-line re-exports, see deviations)
    routes/                thin handlers: validate input → call controller
    controllers/           business logic (auth, lists) — DB writes + socket emits
    models/                Mongoose models: User, List (embedded items), ListMember
    middleware/            authenticate (JWT), createHandler (errors + method routing), validateBody (zod)
    sockets/               handshake auth + list room join/leave handlers
    lib/                   db connection, jwt helpers, io singleton, ApiError
    types/                 shared enums (ListRole, ItemUnit, ItemCategory), socket event names
frontend/
  lib/
    config.dart            API base URL from --dart-define
    models/                User/AuthResult, GroceryList, Item
    services/              ApiService (dio + auth interceptor), SocketService, TokenStorage
    screens/login_screen.dart  working login flow
    widgets/               shared widgets
    providers.dart         Riverpod providers for the services
```

## Deviations from the original spec

1. **Refresh tokens are returned in the JSON body, not set as httpOnly cookies** (confirmed choice): the client is a mobile Flutter app whose HTTP client doesn't manage cookies, and the spec also required storing the refresh token in flutter_secure_storage. `/api/auth/refresh` therefore reads `{ refreshToken }` from the request body. Refresh responses rotate the refresh token.
2. **`bcryptjs` instead of `bcrypt`** — same algorithm and API, but pure JS: no native-module compilation to break across Node upgrades.
3. **Route files live in `src/routes/`, with one-line re-exports under `src/pages/api/`** — Next.js only recognises API routes by file location, so the `pages/api` files exist purely to satisfy that convention; all real handler code is in `src/routes` as specified.
4. **Only `item:added` is actually broadcast** — the spec's example slice only implements the add-item endpoint. `item:updated`/`item:deleted` names are defined and the room plumbing supports them; wiring them up is just repeating the pattern in `lists.controller.ts#addItem`.
5. **Android manifest allows cleartext HTTP and iOS allows local networking** — dev-only convenience so the emulator/simulator can reach `http://localhost:3000`; remove before shipping over HTTPS.
