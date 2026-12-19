import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/appError.js';
import { buildSafeQueryString } from './openF1AllowList.js';
import { mapOpenF1HttpError, mapOpenF1NetworkError } from './openF1Errors.js';
import { ConcurrencyRateLimiter } from './openF1RateLimiter.js';
import { DualLayerCache, CACHE_TTL_MS } from './openF1Cache.js';

const HIGH_VOLUME_ENDPOINTS = new Set(['location', 'car_data']);

export class OpenF1Client {
  constructor({
    baseUrl = env.OPENF1_BASE_URL,
    timeoutMs = 10_000,
    maxRetries = 2,
    fetchImpl = globalThis.fetch,
    rateLimiter = new ConcurrencyRateLimiter({ maxConcurrent: 2, minIntervalMs: 350 }),
    cache = new DualLayerCache(),
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.timeoutMs = timeoutMs;
    this.maxRetries = maxRetries;
    this.fetchImpl = fetchImpl;
    this.rateLimiter = rateLimiter;
    this.cache = cache;
    this.inFlight = new Map();
  }

  buildUrl(endpoint, filters = {}) {
    const query = buildSafeQueryString(endpoint, filters);
    return query ? `${this.baseUrl}/${endpoint}?${query}` : `${this.baseUrl}/${endpoint}`;
  }

  async get(endpoint, filters = {}, { skipCache = false, ttlMs } = {}) {
    const url = this.buildUrl(endpoint, filters);
    const cacheKey = `openf1:v1:${endpoint}?${buildSafeQueryString(endpoint, filters)}`;

    if (!skipCache) {
      const cached = await this.cache.get(cacheKey);
      if (cached !== null) return cached;
    }

    // Deduplicate identical concurrent requests
    if (this.inFlight.has(cacheKey)) {
      return this.inFlight.get(cacheKey);
    }

    const requestPromise = this.rateLimiter
      .schedule(() => this.#fetchWithRetry(endpoint, url))
      .then(async (data) => {
        if (!skipCache) {
          const isHighVolume = HIGH_VOLUME_ENDPOINTS.has(endpoint);
          const resolvedTtl =
            ttlMs ??
            (isHighVolume
              ? CACHE_TTL_MS.telemetry
              : CACHE_TTL_MS[endpoint] ?? CACHE_TTL_MS.defaultHistorical);

          await this.cache.set(cacheKey, endpoint, data, {
            ttlMs: resolvedTtl,
            sessionKey: filters.session_key ? Number(filters.session_key) : null,
            meetingKey: filters.meeting_key ? Number(filters.meeting_key) : null,
            persistMongo: !isHighVolume,
          });
        }
        return data;
      })
      .finally(() => {
        this.inFlight.delete(cacheKey);
      });

    this.inFlight.set(cacheKey, requestPromise);
    return requestPromise;
  }

  async #fetchWithRetry(endpoint, url) {
    let lastError;

    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        return await this.#fetchOnce(endpoint, url);
      } catch (err) {
        lastError = err;
        const canRetry = err instanceof AppError && err.retryable && attempt < this.maxRetries;
        if (!canRetry) throw err;

        const backoffMs = 300 * 2 ** attempt + Math.floor(Math.random() * 150);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }

    throw lastError;
  }

  async #fetchOnce(endpoint, url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let response;
    try {
      response = await this.fetchImpl(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch (err) {
      throw mapOpenF1NetworkError(err, endpoint);
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      throw mapOpenF1HttpError(response.status, endpoint);
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new AppError(
        502,
        'UPSTREAM_BAD_RESPONSE',
        'Historical timing provider returned invalid JSON.',
        { retryable: false, details: { endpoint } },
      );
    }

    if (!Array.isArray(data)) {
      throw new AppError(
        502,
        'UPSTREAM_BAD_RESPONSE',
        'Historical timing provider returned an unexpected payload shape.',
        { retryable: false, details: { endpoint } },
      );
    }

    return data;
  }
}

export const openF1Client = new OpenF1Client();
