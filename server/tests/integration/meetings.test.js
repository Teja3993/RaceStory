import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { openF1Client } from '../../src/integrations/openf1/openF1Client.js';

describe('Meetings & Sessions API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 400 for an unsupported season year', async () => {
    const res = await request(app).get('/api/meetings?year=1999');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns normalized meetings sorted by dateStart', async () => {
    vi.spyOn(openF1Client, 'get').mockResolvedValue([
      {
        meeting_key: 200,
        meeting_name: 'Late GP',
        country_name: 'UAE',
        date_start: '2025-12-07T00:00:00Z',
        is_cancelled: false,
      },
      {
        meeting_key: 100,
        meeting_name: 'Early GP',
        country_name: 'Australia',
        date_start: '2025-03-16T00:00:00Z',
        is_cancelled: false,
      },
    ]);

    const res = await request(app).get('/api/meetings?year=2025');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.data[0].meetingKey).toBe(100);
    expect(res.body.data[1].meetingKey).toBe(200);
  });

  it('returns 400 for non-numeric meetingKey', async () => {
    const res = await request(app).get('/api/meetings/abc/sessions');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('selects Race session as defaultSessionKey', async () => {
    vi.spyOn(openF1Client, 'get').mockResolvedValue([
      { session_key: 11, meeting_key: 100, session_name: 'Qualifying', date_start: '2025-03-15T05:00:00Z' },
      { session_key: 12, meeting_key: 100, session_name: 'Race', date_start: '2025-03-16T04:00:00Z' },
    ]);

    const res = await request(app).get('/api/meetings/100/sessions');
    expect(res.status).toBe(200);
    expect(res.body.defaultSessionKey).toBe(12);
    expect(res.body.count).toBe(2);
  });
});