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
