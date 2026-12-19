# CodeZero (`frigga.code0`) Development Log

## Task 1: OpenF1 Adapter Request Flow & Edge-Case Review
- **Date:** 2026-12-19
- **Mode / Settings:** CodeZero agent, OpenRouter (`auto (free)`), read-only analysis (no edits)
- **Prompt:** Trace the request path inside `server/src/integrations/openf1/openF1Client.js` including `openF1AllowList.js`, `openF1RateLimiter.js`, `openF1Cache.js`, and `openF1Errors.js`. Identify any edge cases with retries, caching, or error mapping. Do not edit any files.
- **How Code0 helped:** CodeZero accurately mapped the full request lifecycle (URL allow-list → dual-layer cache → in-flight deduplication → concurrency limiter → retry/backoff → error mapping) and flagged several real edge cases:
  - The `AbortController` timeout is cleared right after `fetchImpl()` resolves, leaving `response.json()` unguarded on large payloads.
  - `cacheKey` appends a trailing `?` even when filters are empty.
  - `Number(filters.session_key)` / `Number(filters.meeting_key)` can store `NaN` if a non-numeric filter is ever passed.
  - `ConcurrencyRateLimiter.schedule()` uses an unbounded queue.
  - `401`/`403`/`400` upstream responses fall through to a generic `502 UPSTREAM_BAD_RESPONSE`.
- **Independent verification:**
  - Verified all 5 offline unit tests pass (`cd server && npm test` — allow-list rejection, concurrent deduplication/caching, HTTP 429 retry mapping, and non-array JSON rejection).
  - Checked two claims from CodeZero manually against `openF1Client.js`:
    1. CodeZero stated `429` retries re-enter the rate-limiter queue; inspecting `#fetchWithRetry()` confirmed it runs *inside* the single `schedule()` callback, holding the active slot instead of re-queueing.
    2. CodeZero noted `skipCache: true` could receive cached data from an in-flight promise; inspecting `get()` confirmed cache hits return early before `this.inFlight.set()`, so in-flight promises only represent active network fetches.
  - Confirmed the 7-day `defaultHistorical` TTL is intentional for RaceStory's historical-only MVP (no live race-weekend data is served).
- **Final outcome:** Verified the adapter request flow and test coverage. Kept `timeoutMs` and historical TTL design documented as known characteristics; noted `response.json()` timeout wrapping and `cacheKey` formatting as minor follow-up improvements if high-volume telemetry endpoints are enabled in Stage 11.
- **Screenshot:** `docs/screenshots/code0-task1-openf1-trace-01.png`, `docs/screenshots/code0-task1-openf1-trace-02.png`


## Task 2: Session Overview End-to-End Architecture Review
- **Date:** 2026-12-19
- **Mode / Settings:** CodeZero agent, OpenRouter (`auto (free)`), read-only analysis (no edits)
- **Prompt:** Trace the end-to-end data flow for Session Overview from `client/src/features/races/SessionOverviewPage.jsx` through `client/src/lib/api.js`, `server/src/modules/sessions/`, and `openF1Client.js`. Check for any missing loading/empty/partial-data states or leaky layer imports. Do not edit any files.
- **How Code0 helped:** CodeZero mapped the full React → Express → OpenF1 flow (`useQuery` → `apiGet` → `sessions.routes` → `sessions.controller` → `sessions.service` → `openF1Client`) and confirmed:
  - Loading placeholders and error/retry states are properly implemented in `SessionOverviewPage.jsx`.
  - `getSessionOverview()` benefits from the dual-layer cache (does not pass `skipCache: true`).
  - Firing 4 parallel OpenF1 requests through a 2-concurrent limiter means simultaneous `429` retries can push latency upward under contention.
  - A failed `sessions` request aborts the whole overview rather than returning partial results.
- **Independent verification:**
  - Verified all 4 Session Overview integration tests pass (`cd server && npm test` — invalid `sessionKey` 400, missing session 404, classification + `positionsGained` calculation with missing grid, and partial overview when `starting_grid` fails).
  - Checked two claims from CodeZero manually against the code:
    1. CodeZero flagged `sessions.service.js` as lacking dependency injection; inspecting `getSessionOverview(sessionKey, client = openF1Client)` confirmed the `client` parameter is already injectable for unit tests.
    2. CodeZero warned `normalizeSession` assumes `driver_number`; inspecting `meetings.normalizer.js` confirmed it only maps session metadata fields with `?? null` guards.
  - Confirmed throwing when `sessions` itself fails is intentional so the API never returns an unverified/empty session shell.
- **Final outcome:** Verified the layered architecture, partial-failure handling, and UI states. Noted empty/zero-result copy refinement and parallel OpenF1 contention as minor polish items to keep in mind for Stage 13.
- **Screenshot:** `docs/screenshots/code0-task2-overview-flow.png`


## Task 3: Lap Comparison Algorithm Review & Defensive Fixes
- **Date:** 2026-12-19
- **Mode / Settings:** CodeZero agent, OpenRouter (`auto (free)`), read-only review followed by targeted edit
- **Prompt:** Review `compareDriverLaps.js` and `comparison.service.js` for lap normalization, exclusion rules, rolling pace sliding-window calculation, and unequal lap alignment; then apply 3 targeted defensive fixes to `compareDriverLaps.js`.
- **How Code0 helped:** CodeZero caught three subtle edge cases in the pure algorithm: `windowSize: NaN` turning the rolling average into a cumulative average, `Boolean('false')` evaluating to `true` on `is_pit_out_lap`, and `lapNumber: null` sorting as lap `0` in `calculateRollingLapPace`. It then applied those 3 minimal edits cleanly.
- **Independent verification:**
  - Verified against `comparison.controller.js` that `rollingWindow` from the HTTP API is already guarded by Zod (`min(1).max(10).default(3)`), so no redundant check was needed in `comparison.service.js`.
  - Kept rolling-pace calculation over clean-lap sequences intentionally (pit-out laps should not skew race pace) and declined `is_pit_in_lap`/safety-car fields since OpenF1 `/laps` does not include them directly.
  - Checked `git diff` and re-ran `cd server && npm test` — all 18/18 tests passed.
- **Final outcome:** Hardened `compareDriverLaps.js` against `NaN` window sizes, string boolean coercion, and `null` lap numbers without changing existing API behavior.
- **Screenshot:** `https://github.com/Teja3993/RaceStory/releases/download/v1.0-demos/code0-task3-lap-comparison-1.mp4`, `https://github.com/Teja3993/RaceStory/releases/download/v1.0-demos/code0-task3-lap-comparison-2.mp4`



## Task 4: Replay State Reconstruction & Binary Search Review
- **Date:** 2026-12-19
- **Mode / Settings:** CodeZero agent, OpenRouter (`auto (free)`), read-only review
- **Prompt:** Review `replayState.js`, `mergeEventStreams.js`, `replay.service.js`, and `ReplayPage.jsx` for binary search edge cases, equal-timestamp handling, missing `startingGrid` fallback, and out-of-bounds seek clamping. Do not edit any files.
- **How Code0 helped:** CodeZero traced both the client and server replay paths and identified a subtle metadata inconsistency: when a `position` sample exists with `position: null`, `buildReplayStateAt` falls back to `gridPosition` while still setting `source: 'position'`. It also confirmed equal-timestamp handling in `mergeEventStreams` (deterministic priority + stable sort), out-of-bounds clamping in `replay.service.js`, and safe `lastEventIdx === -1` slicing.
- **Independent verification:**
  - Verified all 3 `replayState` unit tests pass (`cd server && npm test`, 21/21 total) covering empty/before-start/exact/between/after-end binary search lookups, missing `startingGrid` fallback, and post-overtake standings updates.
  - Confirmed `findLatestIndexAtOrBefore` returning the highest index on duplicate timestamps is intentional for "latest state at or before `targetMs`", and keeping scrubber `max={Math.max(startMs + 1, endMs)}` prevents a degenerate range slider when `startMs === endMs`.
- **Final outcome:** Updated `source` calculation in `replayState.js` and `replayClock.js` to check `posSample?.position != null`, eliminating the misleading `'position'` source label when falling back to grid data.
- **Screenshot:** `https://github.com/Teja3993/RaceStory/releases/download/v1.0-demos/code0-task4-replay-state.mp4`
