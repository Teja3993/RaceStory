import { openF1Client } from '../../integrations/openf1/openF1Client.js';
import { normalizeDriver } from '../sessions/sessions.normalizer.js';
import { mergeEventStreams } from '../../shared/algorithms/mergeEventStreams.js';
import {
  normalizeRaceControlEvent,
  normalizePitEvent,
  normalizeOvertakeEvent,
  normalizeStintEvent,
} from './timeline.normalizer.js';

function unwrap(settled) {
  if (settled.status === 'fulfilled') return { ok: true, data: settled.value };
  return { ok: false, data: [] };
}

export async function getSessionTimeline(sessionKey, options = {}, client = openF1Client) {
  const { type = 'all', driverNumber = null } = options;

  const [driversRes, raceControlRes, pitRes, overtakesRes, stintsRes, lapsRes] =
    await Promise.allSettled([
      client.get('drivers', { session_key: sessionKey }),
      client.get('race_control', { session_key: sessionKey }),
      client.get('pit', { session_key: sessionKey }),
      client.get('overtakes', { session_key: sessionKey }),
      client.get('stints', { session_key: sessionKey }),
      client.get('laps', { session_key: sessionKey }),
    ]);

  const drivers = unwrap(driversRes)
    .data.map(normalizeDriver)
    .filter((d) => d.driverNumber !== null);
  const driverMap = new Map(drivers.map((d) => [d.driverNumber, d]));

  // Map (driverNumber:lapNumber) -> lap start timestampMs for stints that lack an explicit date
  const lapStartMsMap = new Map();
  for (const lap of unwrap(lapsRes).data) {
    if (lap.driver_number != null && lap.lap_number != null && lap.date_start) {
      const ms = Date.parse(lap.date_start);
      if (Number.isFinite(ms)) {
        lapStartMsMap.set(`${lap.driver_number}:${lap.lap_number}`, ms);
      }
    }
  }

  const rcOut = unwrap(raceControlRes);
  const pitOut = unwrap(pitRes);
  const ovOut = unwrap(overtakesRes);
  const stintOut = unwrap(stintsRes);

  const streams = [
    rcOut.data.map((r, i) => normalizeRaceControlEvent(r, i)).filter(Boolean),
    pitOut.data.map((r, i) => normalizePitEvent(r, i, driverMap)).filter(Boolean),
    ovOut.data.map((r, i) => normalizeOvertakeEvent(r, i, driverMap)).filter(Boolean),
    stintOut.data.map((r, i) => normalizeStintEvent(r, i, driverMap, lapStartMsMap)).filter(Boolean),
  ];

  let events = mergeEventStreams(streams);

  if (type && type !== 'all') {
    events = events.filter((e) => e.type === type);
  }
  if (driverNumber !== null) {
    events = events.filter(
      (e) =>
        e.driverNumber === driverNumber ||
        e.meta?.overtakenDriverNumber === driverNumber,
    );
  }

  return {
    sessionKey,
    count: events.length,
    filters: { type, driverNumber },
    availability: {
      raceControl: rcOut.ok && rcOut.data.length > 0 ? 'available' : 'unavailable',
      pit: pitOut.ok && pitOut.data.length > 0 ? 'available' : 'unavailable',
      overtakes: ovOut.ok && ovOut.data.length > 0 ? 'available' : 'unavailable',
      stints: stintOut.ok && stintOut.data.length > 0 ? 'available' : 'unavailable',
    },
    events,
  };
}
