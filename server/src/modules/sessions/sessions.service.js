import { openF1Client } from '../../integrations/openf1/openF1Client.js';
import { AppError } from '../../shared/errors/appError.js';
import {
  normalizeSession,
  normalizeDriver,
  normalizeStartingGrid,
  normalizeSessionResult,
} from './sessions.normalizer.js';

function unwrapSettled(settled) {
  if (settled.status === 'fulfilled') {
    return { ok: true, data: settled.value, error: null };
  }
  return { ok: false, data: [], error: settled.reason?.message || 'Unavailable' };
}

export async function getSessionOverview(sessionKey, client = openF1Client) {
  const [sessionRes, driversRes, gridRes, resultRes] = await Promise.allSettled([
    client.get('sessions', { session_key: sessionKey }),
    client.get('drivers', { session_key: sessionKey }),
    client.get('starting_grid', { session_key: sessionKey }),
    client.get('session_result', { session_key: sessionKey }),
  ]);

  const sessionOut = unwrapSettled(sessionRes);
  if (!sessionOut.ok) {
    throw sessionRes.reason;
  }

  const rawSession = sessionOut.data[0];
  if (!rawSession) {
    throw new AppError(404, 'NOT_FOUND', `Session ${sessionKey} was not found.`);
  }

  const driversOut = unwrapSettled(driversRes);
  const gridOut = unwrapSettled(gridRes);
  const resultOut = unwrapSettled(resultRes);

  const drivers = driversOut.data.map(normalizeDriver).filter((d) => d.driverNumber !== null);
  const driverMap = new Map(drivers.map((d) => [d.driverNumber, d]));

  const gridList = gridOut.data
    .map(normalizeStartingGrid)
    .filter((g) => g.driverNumber !== null);
  const gridMap = new Map(gridList.map((g) => [g.driverNumber, g]));

  const results = resultOut.data
    .map(normalizeSessionResult)
    .filter((r) => r.driverNumber !== null)
    .map((r) => {
      const driver = driverMap.get(r.driverNumber) ?? {
        driverNumber: r.driverNumber,
        fullName: `Driver #${r.driverNumber}`,
        nameAcronym: String(r.driverNumber),
        teamName: 'Unknown Team',
        teamColour: '#6b7280',
      };
      const grid = gridMap.get(r.driverNumber) ?? null;
      const gridPosition = grid?.gridPosition ?? null;
      const positionsGained =
        gridPosition !== null && r.position !== null ? gridPosition - r.position : null;

      return {
        ...r,
        driver,
        gridPosition,
        positionsGained,
      };
    })
    .sort((a, b) => {
      if (a.position === null && b.position === null) return 0;
      if (a.position === null) return 1;
      if (b.position === null) return -1;
      return a.position - b.position;
    });

  return {
    session: normalizeSession(rawSession),
    drivers,
    startingGrid: gridList.sort((a, b) => (a.gridPosition ?? 999) - (b.gridPosition ?? 999)),
    classification: results,
    availability: {
      drivers: driversOut.ok && drivers.length > 0 ? 'available' : 'unavailable',
      startingGrid: gridOut.ok && gridList.length > 0 ? 'available' : 'unavailable',
      results: resultOut.ok && results.length > 0 ? 'available' : 'unavailable',
    },
    summary: {
      driverCount: drivers.length,
      classifiedCount: results.filter((r) => r.position !== null && !r.dnf && !r.dns && !r.dsq).length,
      dnfCount: results.filter((r) => r.dnf).length,
    },
  };
}
