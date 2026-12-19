import { SessionCache } from '../../modules/sessions/sessionCache.model.js';
import { isDatabaseReady } from '../../config/database.js';

export const CACHE_TTL_MS = Object.freeze({
  meetings: 24 * 60 * 60 * 1000, // 24 hours
  sessions: 12 * 60 * 60 * 1000, // 12 hours
  defaultHistorical: 7 * 24 * 60 * 60 * 1000, // 7 days
  telemetry: 10 * 60 * 1000, // 10 minutes (memory only)
});

export class DualLayerCache {
  constructor({ maxMemoryEntries = 200, useMongo = true } = {}) {
    this.maxMemoryEntries = maxMemoryEntries;
    this.useMongo = useMongo;
    this.memory = new Map();
  }

  async get(cacheKey) {
    const now = Date.now();

    // 1. Check in-memory layer
    const memEntry = this.memory.get(cacheKey);
    if (memEntry) {
      if (memEntry.expiresAt > now) {
        // Refresh recency
        this.memory.delete(cacheKey);
        this.memory.set(cacheKey, memEntry);
        return memEntry.payload;
      }
      this.memory.delete(cacheKey);
    }

    // 2. Check MongoDB layer
    if (this.useMongo && isDatabaseReady()) {
      const doc = await SessionCache.findOne({
        cacheKey,
        expiresAt: { $gt: new Date(now) },
      }).lean();

      if (doc) {
        this.#setMemory(cacheKey, doc.payload, doc.expiresAt.getTime());
        return doc.payload;
      }
    }

    return null;
  }

  async set(cacheKey, endpoint, payload, { ttlMs, sessionKey = null, meetingKey = null, persistMongo = true } = {}) {
    const expiresAtMs = Date.now() + ttlMs;
    this.#setMemory(cacheKey, payload, expiresAtMs);

    if (this.useMongo && persistMongo && isDatabaseReady()) {
      await SessionCache.findOneAndUpdate(
        { cacheKey },
        {
          $set: {
            cacheKey,
            endpoint,
            sessionKey,
            meetingKey,
            payload,
            fetchedAt: new Date(),
            expiresAt: new Date(expiresAtMs),
          },
        },
        { upsert: true },
      );
    }
  }

  #setMemory(cacheKey, payload, expiresAt) {
    if (this.memory.has(cacheKey)) {
      this.memory.delete(cacheKey);
    } else if (this.memory.size >= this.maxMemoryEntries) {
      const oldestKey = this.memory.keys().next().value;
      this.memory.delete(oldestKey);
    }
    this.memory.set(cacheKey, { payload, expiresAt });
  }
}
