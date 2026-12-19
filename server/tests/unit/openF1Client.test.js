import { describe, it, expect, vi } from 'vitest';
import { OpenF1Client } from '../../src/integrations/openf1/openF1Client.js';
import { DualLayerCache } from '../../src/integrations/openf1/openF1Cache.js';
import { ConcurrencyRateLimiter } from '../../src/integrations/openf1/openF1RateLimiter.js';

function createClient(fetchImpl) {
  return new OpenF1Client({
    baseUrl: 'https://api.openf1.org/v1',
    timeoutMs: 200,
    maxRetries: 1,
    fetchImpl,
    rateLimiter: new ConcurrencyRateLimiter({ maxConcurrent: 2, minIntervalMs: 0 }),
    cache: new DualLayerCache({ useMongo: false }),
  });
}

describe('OpenF1Client', () => {
  it('builds safe URLs with sorted allow-listed filters', () => {
    const client = createClient(vi.fn());
    const url = client.buildUrl('car_data', {
      speed_gte: 310,
      driver_number: 1,
      session_key: 9161,
    });
    expect(url).toBe(
      'https://api.openf1.org/v1/car_data?driver_number=1&session_key=9161&speed>=310',
    );
  });

  it('rejects non-allow-listed endpoints and filters', async () => {
    const client = createClient(vi.fn());
    await expect(client.get('secret_endpoint')).rejects.toThrow(/allow-list/);
    await expect(client.get('meetings', { injected: '1' })).rejects.toThrow(/not allowed/);
  });

  it('caches successful responses and deduplicates concurrent requests', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ meeting_key: 1219 }],
    });

    const client = createClient(fetchImpl);
    const [a, b] = await Promise.all([
      client.get('meetings', { year: 2025 }),
      client.get('meetings', { year: 2025 }),
    ]);
    const c = await client.get('meetings', { year: 2025 });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(a).toEqual([{ meeting_key: 1219 }]);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
  });

  it('maps HTTP 429 to UPSTREAM_RATE_LIMITED after retries', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    const client = createClient(fetchImpl);

    await expect(client.get('meetings', { year: 2025 })).rejects.toMatchObject({
      statusCode: 503,
      code: 'UPSTREAM_RATE_LIMITED',
      retryable: true,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('rejects non-array JSON payloads as UPSTREAM_BAD_RESPONSE', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ unexpected: true }),
    });
    const client = createClient(fetchImpl);

    await expect(client.get('sessions', { year: 2025 })).rejects.toMatchObject({
      statusCode: 502,
      code: 'UPSTREAM_BAD_RESPONSE',
    });
  });
});
