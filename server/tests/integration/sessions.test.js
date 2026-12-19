import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { openF1Client } from '../../src/integrations/openf1/openF1Client.js';

describe('Session Overview API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 400 for an invalid sessionKey', async () => {
    const res = await request(app).get('/api/sessions/not-a-number/overview');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 when the session does not exist', async () => {
    vi.spyOn(openF1Client, 'get').mockResolvedValue([]);
    const res = await request(app).get('/api/sessions/999999/overview');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('builds classification with positionsGained and handles missing grid gracefully', async () => {
    vi.spyOn(openF1Client, 'get').mockImplementation(async (endpoint) => {
      if (endpoint === 'sessions') {
        return [{ session_key: 9161, meeting_key: 1219, session_name: 'Race', year: 2023 }];
      }
      if (endpoint === 'drivers') {
        return [
          { driver_number: 55, full_name: 'Carlos Sainz', name_acronym: 'SAI', team_name: 'Ferrari', team_colour: 'F91536' },
          { driver_number: 4, full_name: 'Lando Norris', name_acronym: 'NOR', team_name: 'McLaren', team_colour: 'F58020' },
        ];
      }
      if (endpoint === 'starting_grid') {
        return [{ driver_number: 55, position: 1 }]; // Driver 4 missing intentionally
      }
      if (endpoint === 'session_result') {
        return [
          { driver_number: 4, position: 2, number_of_laps: 62, gap_to_leader: 0.812, dnf: false, dns: false, dsq: false },
          { driver_number: 55, position: 1, number_of_laps: 62, gap_to_leader: 0, dnf: false, dns: false, dsq: false },
        ];
      }
      return [];
    });

    const res = await request(app).get('/api/sessions/9161/overview');
    expect(res.status).toBe(200);
    expect(res.body.availability).toEqual({
      drivers: 'available',
      startingGrid: 'available',
      results: 'available',
    });
    expect(res.body.classification[0].driver.nameAcronym).toBe('SAI');
    expect(res.body.classification[0].positionsGained).toBe(0);
    expect(res.body.classification[1].driver.nameAcronym).toBe('NOR');
    expect(res.body.classification[1].gridPosition).toBeNull();
    expect(res.body.classification[1].positionsGained).toBeNull();
  });

  it('returns partial overview when starting_grid upstream fails', async () => {
    vi.spyOn(openF1Client, 'get').mockImplementation(async (endpoint) => {
      if (endpoint === 'sessions') return [{ session_key: 9161, meeting_key: 1219, session_name: 'Race' }];
      if (endpoint === 'starting_grid') throw new Error('Upstream timeout');
      if (endpoint === 'drivers') return [{ driver_number: 1, full_name: 'Max Verstappen', name_acronym: 'VER' }];
      if (endpoint === 'session_result') return [{ driver_number: 1, position: 1, number_of_laps: 57 }];
      return [];
    });

    const res = await request(app).get('/api/sessions/9161/overview');
    expect(res.status).toBe(200);
    expect(res.body.availability.startingGrid).toBe('unavailable');
    expect(res.body.availability.results).toBe('available');
  });
});
