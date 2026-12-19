import { openF1Client } from '../../integrations/openf1/openF1Client.js';
import { AppError } from '../../shared/errors/appError.js';
import {
  normalizeSession,
  normalizeDriver,
  normalizeStartingGrid,
} from '../sessions/sessions.normalizer.js';
import { mergeEventStreams } from '../../shared/algorithms/mergeEventStreams.js';
import {
  normalizeRaceControlEvent,
  normalizePitEvent,
  normalizeOvertakeEvent,
  normalizeStintEvent,
} from '../timeline/timeline.normalizer.js';
import { buildReplayStateAt } from '../../shared/algorithms/replayState.js';

function unwrap(settled) {
  if (settled.status === 'fulfilled') return { ok: true, data: settled.value };
  return { ok: false, data: [] };
}

function toMs(iso) {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : null;
}

function groupAndSortTracks(rows, mapper) {
  const byDriver = {};
  for (const raw of rows) {
    const driverNumber = raw.driver_number;
    const timestampMs = toMs(raw.date);
    if (driverNumber == null || timestampMs === null) continue;

    if (!byDriver[driverNumber]) byDriver[driverNumber] = [];
    byDriver[driverNumber].push({ timestampMs, ...mapper(raw) });
  }

  for (const driverNumber of Object.keys(byDriver)) {
    byDriver[driverNumber].sort((a, b) => a.timestampMs - b.timestampMs);
  }
  return byDriver;
}

export async function getReplayData(sessionKey, { atMs = null } = {}, client = openF1Client) {
  const [
    sessionRes,
    driversRes,
    gridRes,
    posRes,
    intRes,
    rcRes,
    pitRes,
    ovRes,
    stintRes,
    lapsRes,
  ] = await Promise.allSettled([
    client.get('sessions', { session_key: sessionKey }),
    client.get('drivers', { session_key: sessionKey }),
    client.get('starting_grid', { session_key: sessionKey }),
    client.get('position', { session_key: sessionKey }),
    client.get('intervals', { session_key: sessionKey }),
    client.get('race_control', { session_key: sessionKey }),
    client.get('pit', { session_key: sessionKey }),
    client.get('overtakes', { session_key: sessionKey }),
    client.get('stints', { session_key: sessionKey }),
    client.get('laps', { session_key: sessionKey }),
  ]);

  const sessionOut = unwrap(sessionRes);
  if (!sessionOut.ok) throw sessionRes.reason;

  const rawSession = sessionOut.data[0];
  if (!rawSession) {
    throw new AppError(404, 'NOT_FOUND', `Session ${sessionKey} was not found.`);
  }

  const session = normalizeSession(rawSession);
  const drivers = unwrap(driversRes)
    .data.map(normalizeDriver)
    .filter((d) => d.driverNumber !== null)
    .sort((a, b) => a.driverNumber - b.driverNumber);
  const driverMap = new Map(drivers.map((d) => [d.driverNumber, d]));

  const startingGrid = unwrap(gridRes)
    .data.map(normalizeStartingGrid)
    .filter((g) => g.driverNumber !== null);

  const positionsByDriver = groupAndSortTracks(unwrap(posRes).data, (raw) => ({
    position: typeof raw.position === 'number' ? raw.position : null,
  }));

  const intervalsByDriver = groupAndSortTracks(unwrap(intRes).data, (raw) => ({
    gapToLeader: raw.gap_to_leader ?? null,
    interval: raw.interval ?? null,
  }));

  const lapStartMsMap = new Map();
  for (const lap of unwrap(lapsRes).data) {
    if (lap.driver_number != null && lap.lap_number != null && lap.date_start) {
      const ms = toMs(lap.date_start);
      if (ms !== null) lapStartMsMap.set(`${lap.driver_number}:${lap.lap_number}`, ms);
    }
  }

  const events = mergeEventStreams([
    unwrap(rcRes).data.map((r, i) => normalizeRaceControlEvent(r, i)).filter(Boolean),
    unwrap(pitRes).data.map((r, i) => normalizePitEvent(r, i, driverMap)).filter(Boolean),
    unwrap(ovRes).data.map((r, i) => normalizeOvertakeEvent(r, i, driverMap)).filter(Boolean),
    unwrap(stintRes).data.map((r, i) => normalizeStintEvent(r, i, driverMap, lapStartMsMap)).filter(Boolean),
  ]);

  let minMs = toMs(session.dateStart);
  let maxMs = toMs(session.dateEnd);

  for (const track of Object.values(positionsByDriver)) {
    if (track.length === 0) continue;
    if (minMs === null || track[0].timestampMs < minMs) minMs = track[0].timestampMs;
    const last = track[track.length - 1].timestampMs;
    if (maxMs === null || last > maxMs) maxMs = last;
  }

  if (events.length > 0) {
    if (minMs === null || events[0].timestampMs < minMs) minMs = events[0].timestampMs;
    const lastEv = events[events.length - 1].timestampMs;
    if (maxMs === null || lastEv > maxMs) maxMs = lastEv;
  }

  const startMs = minMs ?? 0;
  const endMs = maxMs !== null && maxMs >= startMs ? maxMs : startMs;

  const clampedTarget =
    atMs !== null && Number.isFinite(atMs)
      ? Math.min(Math.max(atMs, startMs), endMs)
      : startMs;

  const payload = {
    session,
    timeRange: { startMs, endMs, durationMs: Math.max(0, endMs - startMs) },
    drivers,
    startingGrid,
    positionsByDriver,
    intervalsByDriver,
    events,
    availability: {
      positions: Object.keys(positionsByDriver).length > 0 ? 'available' : 'unavailable',
      intervals: Object.keys(intervalsByDriver).length > 0 ? 'available' : 'unavailable',
      startingGrid: startingGrid.length > 0 ? 'available' : 'unavailable',
      events: events.length > 0 ? 'available' : 'unavailable',
    },
  };

  return {
    ...payload,
    snapshot: buildReplayStateAt({
      targetMs: clampedTarget,
      drivers,
      positionsByDriver,
      intervalsByDriver,
      startingGrid,
      events,
    }),
  };
}
