# RaceStory

An independent Formula 1 historical race explorer and telemetry analysis platform built on the MERN stack using the public [OpenF1 API](https://openf1.org/). RaceStory turns raw timing, race control, pit stop, overtake, and lap-time streams into an interactive race story—complete with chronological timelines, lap-pace comparisons, deterministic race replay, heuristic moment ranking, and private saved race notes.

## Features & Functionality

- **Discover Grands Prix (2023–2026):** Filter seasons, search by Grand Prix/country/circuit, and open any weekend session (with Race highlighted as default).
- **Session Overview & Classification:** View final standings, starting grid, positions gained/lost, DNF/DNS/DSQ statuses, and explicit upstream data availability indicators.
- **Race Story Timeline:** Unified chronological feed merging `race_control`, `pit`, `overtakes`, and `stints` via a pure **Min-Heap K-way merge** ($O(N \log K)$) with type filters.
- **Top Moments to Inspect:** Heuristic scoring ranked by a bounded **Top-K Min-Heap** ($O(N \log K)$) with transparent reason labels and one-click **Jump to replay**.
- **Driver Pace Comparison:** Side-by-side lap-by-lap pace chart (Recharts) with a sliding-window rolling average over clean laps only (excluding null durations, pit-out laps, and incomplete sectors).
- **Deterministic Race Replay Timing Tower:** Scrub to any millisecond of a race using **binary search** ($O(D \log M)$), control playback speed (1x–60x), and inspect live-reconstructed standings alongside recent events.
- **Auth & Saved Analyses:** JWT authentication stored in `HttpOnly` cookies (`register`, `login`, `logout`, `me`) with strictly owner-scoped CRUD for personal race notes in MongoDB.

## Technologies Used

- **Backend:** Node.js (ES Modules), Express 5, Mongoose / MongoDB Atlas, Zod 4, Pino, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`
- **Frontend:** React 19, Vite, React Router, TanStack Query, Recharts, Lucide Icons
- **Testing & Quality:** Vitest, Supertest, `mongodb-memory-server`, GitHub Actions CI, Docker
- **External Data:** OpenF1 REST API (`[https://api.openf1.org/v1](https://api.openf1.org/v1)`)
- **AI Development Tool:** Code0 VS Code Extension (`frigga.code0`)

## Application Architecture

```text
React (Vite) ──▶ Express 5 API (/api/*) ──▶ OpenF1Client Adapter ──▶ OpenF1 API
                       │                         │
                       │                         ├─ Endpoint & filter allow-list
                       │                         ├─ 2-concurrent rate limiter + retry/backoff
                       │                         └─ Dual cache (Memory LRU + MongoDB TTL)
                       │
                       ├── Pure Algorithms (`server/src/shared/algorithms/`)
                       │     ├─ minHeap.js
                       │     ├─ mergeEventStreams.js   (K-way Min-Heap merge)
                       │     ├─ compareDriverLaps.js   (Sliding-window rolling pace)
                       │     ├─ replayState.js         (Binary search state reconstruction)
                       │     └─ rankNotableMoments.js  (Top-K Min-Heap ranking)
                       │
                       └── MongoDB Atlas (SessionCache, User, SavedAnalysis)
```

## Setup & Installation

### Prerequisites
- Node.js `>=22.0.0`
- npm
- A MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone and install dependencies
```bash
git clone https://github.com/<YOUR_GITHUB_USERNAME>/RaceStory.git
cd RaceStory

cd server && npm install
cd ../client && npm install
```

### 2. Configure environment variables
Copy `server/.env.example` to `server/.env` and fill in your values:
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/racestory
OPENF1_BASE_URL=https://api.openf1.org/v1
JWT_SECRET=<generate-a-32+-char-random-secret>
LOG_LEVEL=info
```

## Running the Application

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Express API (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — React Client (http://localhost:5173)
cd client && npm run dev
```

Verify API health:
- `GET http://localhost:5000/api/health` → `200 OK`
- `GET http://localhost:5000/api/ready` → `200 OK` when MongoDB is connected (`503` otherwise)

## Running Tests

```bash
cd server && npm test
```
Runs 27 unit and integration tests offline (using mocked `fetch`, Supertest, and `mongodb-memory-server`):
- `openF1Client.test.js` (5 tests)
- `meetings.test.js` (4 tests)
- `sessions.test.js` (4 tests)
- `mergeEventStreams.test.js` (2 tests)
- `compareDriverLaps.test.js` (3 tests)
- `replayState.test.js` (3 tests)
- `rankNotableMoments.test.js` (3 tests)
- `analyses.test.js` (3 tests)

## Known Limitations

- Free-tier OpenF1 rate limits (3 req/s, 30 req/min) can cause slower cold loads when uncached sessions trigger parallel fetches; subsequent loads are served from the dual-layer cache.
- Some older or future sessions may have partial data (e.g., missing `starting_grid`, `intervals`, or `session_result`); RaceStory surfaces availability flags instead of fabricating values.
- Lap-pace rolling average operates over each driver's clean-lap sequence so pit-out laps do not skew pace.

## Screenshots & Demo

- Add UI screenshots inside `docs/screenshots/` and embed them here (Discover, Overview, Timeline, Comparison, Replay, Saved Notes).
- Demo video / live deployment link: `[Add link]`

## AI Development Experience (Code0)

During development, the **Code0 VS Code Extension (`frigga.code0`)** was used with the `CodeZero` agent (OpenRouter `auto (free)`) for architecture tracing, edge-case reviews, targeted defensive fixes, and security auditing. Full notes and screenshots are tracked in [`docs/code0-log.md`](docs/code0-log.md).

Summary of documented Code0 tasks:
1. **OpenF1 Adapter Request Flow & Edge-Case Review** (`docs/screenshots/code0-task1-openf1-trace-01.png`,, `docs/screenshots/code0-task1-openf1-trace-02.png`) — Traced URL allow-listing, dual caching, in-flight deduplication, concurrency limiting, and retry/backoff; independently verified retry-slot behavior and test coverage (5/5 passed).
2. **Session Overview End-to-End Architecture Review** (`docs/screenshots/code0-task2-overview-flow.png`) — Traced React Query → Express → OpenF1 flow and checked loading, error, and partial-failure states; verified existing dependency injection in `sessions.service.js` and integration tests (4/4 passed).
3. **Lap Comparison Algorithm Review & Defensive Fixes** (`https://github.com/Teja3993/RaceStory/releases/download/v1.0-demos/code0-task3-lap-comparison-1.mp4`, `https://github.com/Teja3993/RaceStory/releases/download/v1.0-demos/code0-task3-lap-comparison-2.mp4`) — Identified `windowSize: NaN`, `Boolean('false')`, and `lapNumber: null` edge cases; applied 3 minimal fixes to `compareDriverLaps.js` and verified `git diff` + 18/18 passing tests.
4. **Replay State Reconstruction & Binary Search Review** (`https://github.com/Teja3993/RaceStory/releases/download/v1.0-demos/code0-task4-replay-state.mp4`) — Reviewed binary search, equal-timestamp handling, grid fallback, and seek clamping; fixed the misleading `source: 'position'` metadata edge case when `posSample.position` is `null`.
5. **Auth & Saved Analyses Security Review**  — Audited JWT cookie handling, Zod validation, and owner-scoped IDOR isolation (`{ ownerId: req.user.id }`) alongside automated `mongodb-memory-server` security tests.
