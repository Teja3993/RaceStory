export function normalizeLap(raw) {
  const lapNumber = raw.lap_number ?? null;
  const duration = typeof raw.lap_duration === 'number' && Number.isFinite(raw.lap_duration) && raw.lap_duration > 0
    ? raw.lap_duration
    : null;
  const s1 = typeof raw.duration_sector_1 === 'number' && raw.duration_sector_1 > 0 ? raw.duration_sector_1 : null;
  const s2 = typeof raw.duration_sector_2 === 'number' && raw.duration_sector_2 > 0 ? raw.duration_sector_2 : null;
  const s3 = typeof raw.duration_sector_3 === 'number' && raw.duration_sector_3 > 0 ? raw.duration_sector_3 : null;
  const isPitOutLap = raw.is_pit_out_lap === true || raw.is_pit_out_lap === 'true';

  let excludedReason = null;
  if (duration === null) {
    excludedReason = 'null_duration';
  } else if (isPitOutLap) {
    excludedReason = 'pit_out_lap';
  } else if (s1 === null || s2 === null || s3 === null) {
    excludedReason = 'incomplete_sector';
  }

  return {
    driverNumber: raw.driver_number ?? null,
    lapNumber,
    lapDuration: duration,
    sector1: s1,
    sector2: s2,
    sector3: s3,
    isPitOutLap,
    isClean: excludedReason === null,
    excludedReason,
    segmentsSector1: Array.isArray(raw.segments_sector_1) ? raw.segments_sector_1 : [],
    segmentsSector2: Array.isArray(raw.segments_sector_2) ? raw.segments_sector_2 : [],
    segmentsSector3: Array.isArray(raw.segments_sector_3) ? raw.segments_sector_3 : [],
    dateStart: raw.date_start ?? null,
  };
}

/**
 * Computes a trailing rolling average over clean laps only using a sliding sum.
 */
export function calculateRollingLapPace(laps = [], windowSize = 3) {
  const safeWindow = Number.isFinite(windowSize) ? Math.max(1, Math.floor(windowSize)) : 3;
  const cleanLaps = laps
    .filter((l) => l && l.isClean && Number.isFinite(l.lapDuration) && l.lapNumber !== null)
    .sort((a, b) => (a.lapNumber ?? 0) - (b.lapNumber ?? 0));

  const rolling = [];
  let sum = 0;

  for (let i = 0; i < cleanLaps.length; i += 1) {
    sum += cleanLaps[i].lapDuration;
    if (i >= safeWindow) {
      sum -= cleanLaps[i - safeWindow].lapDuration;
    }
    const count = Math.min(i + 1, safeWindow);
    rolling.push({
      lapNumber: cleanLaps[i].lapNumber,
      lapDuration: cleanLaps[i].lapDuration,
      rollingPace: Number((sum / count).toFixed(3)),
    });
  }

  return rolling;
}

function summarizeCleanLaps(laps) {
  const clean = laps.filter((l) => l.isClean && l.lapDuration !== null);
  const excludedCount = laps.length - clean.length;

  const exclusionBreakdown = {};
  for (const lap of laps) {
    if (lap.excludedReason) {
      exclusionBreakdown[lap.excludedReason] = (exclusionBreakdown[lap.excludedReason] || 0) + 1;
    }
  }

  if (clean.length === 0) {
    return {
      totalLaps: laps.length,
      cleanLaps: 0,
      excludedCount,
      exclusionBreakdown,
      fastestLap: null,
      averageCleanPace: null,
    };
  }

  let fastest = clean[0];
  let totalTime = 0;
  for (const lap of clean) {
    totalTime += lap.lapDuration;
    if (lap.lapDuration < fastest.lapDuration) {
      fastest = lap;
    }
  }

  return {
    totalLaps: laps.length,
    cleanLaps: clean.length,
    excludedCount,
    exclusionBreakdown,
    fastestLap: {
      lapNumber: fastest.lapNumber,
      lapDuration: fastest.lapDuration,
    },
    averageCleanPace: Number((totalTime / clean.length).toFixed(3)),
  };
}

/**
 * Aligns two drivers' laps by lapNumber and calculates lap-by-lap delta (driverA - driverB).
 * Negative delta means Driver A was faster on that lap.
 */
export function compareDriverLaps(lapsA = [], lapsB = [], { rollingWindow = 3 } = {}) {
  const mapA = new Map(lapsA.filter((l) => l.lapNumber !== null).map((l) => [l.lapNumber, l]));
  const mapB = new Map(lapsB.filter((l) => l.lapNumber !== null).map((l) => [l.lapNumber, l]));

  const allLapNumbers = Array.from(new Set([...mapA.keys(), ...mapB.keys()])).sort((a, b) => a - b);

  const rollingA = new Map(calculateRollingLapPace(lapsA, rollingWindow).map((r) => [r.lapNumber, r.rollingPace]));
  const rollingB = new Map(calculateRollingLapPace(lapsB, rollingWindow).map((r) => [r.lapNumber, r.rollingPace]));

  const series = allLapNumbers.map((lapNumber) => {
    const a = mapA.get(lapNumber) ?? null;
    const b = mapB.get(lapNumber) ?? null;
    const timeA = a?.isClean ? a.lapDuration : null;
    const timeB = b?.isClean ? b.lapDuration : null;
    const delta = timeA !== null && timeB !== null ? Number((timeA - timeB).toFixed(3)) : null;

    return {
      lapNumber,
      driverATime: timeA,
      driverBTime: timeB,
      driverARolling: rollingA.get(lapNumber) ?? null,
      driverBRolling: rollingB.get(lapNumber) ?? null,
      delta,
      driverAExcluded: a?.excludedReason ?? (a ? null : 'missing_lap'),
      driverBExcluded: b?.excludedReason ?? (b ? null : 'missing_lap'),
    };
  });

  return {
    summaryA: summarizeCleanLaps(lapsA),
    summaryB: summarizeCleanLaps(lapsB),
    sharedCleanLaps: series.filter((row) => row.delta !== null).length,
    series,
  };
}
