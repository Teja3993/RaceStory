function toMs(iso) {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeRaceControlEvent(raw, index) {
  const timestampMs = toMs(raw.date);
  if (timestampMs === null) return null;

  const flag = raw.flag ?? null;
  const category = raw.category ?? 'RaceControl';
  const severity =
    flag === 'RED'
      ? 'critical'
      : category === 'SafetyCar' || flag === 'YELLOW' || flag === 'DOUBLE YELLOW'
        ? 'high'
        : 'normal';

  return {
    id: `rc-${raw.lap_number ?? 'na'}-${timestampMs}-${index}`,
    type: 'race_control',
    category,
    flag,
    severity,
    lapNumber: raw.lap_number ?? null,
    driverNumber: raw.driver_number ?? null,
    timestamp: new Date(timestampMs).toISOString(),
    timestampMs,
    title: flag ? `${flag} Flag` : category,
    description: raw.message ?? 'Race control update',
    meta: { scope: raw.scope ?? null, sector: raw.sector ?? null },
  };
}

export function normalizePitEvent(raw, index, driverMap) {
  const timestampMs = toMs(raw.date);
  if (timestampMs === null) return null;

  const driver = driverMap.get(raw.driver_number);
  const label = driver ? driver.nameAcronym : `#${raw.driver_number ?? '?'}`;
  const duration = typeof raw.pit_duration === 'number' ? `${raw.pit_duration.toFixed(1)}s` : 'duration n/a';

  return {
    id: `pit-${raw.driver_number ?? 'na'}-${raw.lap_number ?? 'na'}-${timestampMs}-${index}`,
    type: 'pit',
    category: 'PitStop',
    flag: null,
    severity: 'normal',
    lapNumber: raw.lap_number ?? null,
    driverNumber: raw.driver_number ?? null,
    timestamp: new Date(timestampMs).toISOString(),
    timestampMs,
    title: `${label} Pit Stop`,
    description: `Entered pit lane on lap ${raw.lap_number ?? '—'} (${duration})`,
    meta: {
      pitDuration: raw.pit_duration ?? null,
      laneDuration: raw.lane_duration ?? null,
      driverAcronym: label,
      teamColour: driver?.teamColour ?? '#6b7280',
    },
  };
}

export function normalizeOvertakeEvent(raw, index, driverMap) {
  const timestampMs = toMs(raw.date);
  if (timestampMs === null) return null;

  const taker = driverMap.get(raw.overtaking_driver_number);
  const taken = driverMap.get(raw.overtaken_driver_number);
  const takerLabel = taker ? taker.nameAcronym : `#${raw.overtaking_driver_number ?? '?'}`;
  const takenLabel = taken ? taken.nameAcronym : `#${raw.overtaken_driver_number ?? '?'}`;

  return {
    id: `ov-${raw.overtaking_driver_number ?? 'na'}-${raw.overtaken_driver_number ?? 'na'}-${timestampMs}-${index}`,
    type: 'overtake',
    category: 'Overtake',
    flag: null,
    severity: raw.position !== null && raw.position <= 5 ? 'high' : 'normal',
    lapNumber: raw.lap_number ?? null,
    driverNumber: raw.overtaking_driver_number ?? null,
    timestamp: new Date(timestampMs).toISOString(),
    timestampMs,
    title: `${takerLabel} overtook ${takenLabel}`,
    description: raw.position ? `Battle for P${raw.position}` : 'On-track overtake',
    meta: {
      overtakingDriverNumber: raw.overtaking_driver_number ?? null,
      overtakenDriverNumber: raw.overtaken_driver_number ?? null,
      position: raw.position ?? null,
      teamColour: taker?.teamColour ?? '#6b7280',
    },
  };
}

export function normalizeStintEvent(raw, index, driverMap, lapStartMsMap) {
  const startLap = raw.lap_start ?? null;
  const driverNumber = raw.driver_number ?? null;
  const timestampMs = toMs(raw.date) ?? lapStartMsMap.get(`${driverNumber}:${startLap}`) ?? null;
  if (timestampMs === null) return null;

  const driver = driverMap.get(driverNumber);
  const label = driver ? driver.nameAcronym : `#${driverNumber ?? '?'}`;
  const compound = raw.compound ?? 'UNKNOWN';

  return {
    id: `stint-${driverNumber ?? 'na'}-${raw.stint_number ?? 'na'}-${index}`,
    type: 'stint',
    category: 'TyreStint',
    flag: null,
    severity: 'low',
    lapNumber: startLap,
    driverNumber,
    timestamp: new Date(timestampMs).toISOString(),
    timestampMs,
    title: `${label} Stint #${raw.stint_number ?? '?'} (${compound})`,
    description: `Laps ${startLap ?? '—'}–${raw.lap_end ?? 'end'} · tyre age at start: ${raw.tyre_age_at_start ?? 0}`,
    meta: {
      compound,
      stintNumber: raw.stint_number ?? null,
      lapStart: startLap,
      lapEnd: raw.lap_end ?? null,
      teamColour: driver?.teamColour ?? '#6b7280',
    },
  };
}
