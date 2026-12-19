import { openF1Client } from '../../integrations/openf1/openF1Client.js';
import { AppError } from '../../shared/errors/appError.js';
import { normalizeDriver } from '../sessions/sessions.normalizer.js';
import { normalizeLap, compareDriverLaps } from '../../shared/algorithms/compareDriverLaps.js';

export async function getDriverComparison(
  sessionKey,
  driverANumber,
  driverBNumber,
  { rollingWindow = 3 } = {},
  client = openF1Client,
) {
  if (driverANumber === driverBNumber) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please choose two different drivers to compare.');
  }

  const [driversRes, lapsARes, lapsBRes] = await Promise.allSettled([
    client.get('drivers', { session_key: sessionKey }),
    client.get('laps', { session_key: sessionKey, driver_number: driverANumber }),
    client.get('laps', { session_key: sessionKey, driver_number: driverBNumber }),
  ]);

  if (lapsARes.status === 'rejected') throw lapsARes.reason;
  if (lapsBRes.status === 'rejected') throw lapsBRes.reason;

  const drivers =
    driversRes.status === 'fulfilled'
      ? driversRes.value.map(normalizeDriver).filter((d) => d.driverNumber !== null)
      : [];
  const driverMap = new Map(drivers.map((d) => [d.driverNumber, d]));

  const fallbackDriver = (num) => ({
    driverNumber: num,
    fullName: `Driver #${num}`,
    nameAcronym: String(num),
    teamName: 'Unknown Team',
    teamColour: '#6b7280',
  });

  const normalizedA = lapsARes.value.map(normalizeLap);
  const normalizedB = lapsBRes.value.map(normalizeLap);

  const comparison = compareDriverLaps(normalizedA, normalizedB, { rollingWindow });

  return {
    sessionKey,
    rollingWindow,
    driverA: driverMap.get(driverANumber) ?? fallbackDriver(driverANumber),
    driverB: driverMap.get(driverBNumber) ?? fallbackDriver(driverBNumber),
    availableDrivers: drivers.sort((a, b) => a.driverNumber - b.driverNumber),
    ...comparison,
  };
}
