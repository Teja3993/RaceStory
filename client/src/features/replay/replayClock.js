export function findLatestIndexAtOrBefore(sortedItems, targetMs) {
  if (!Array.isArray(sortedItems) || sortedItems.length === 0 || !Number.isFinite(targetMs)) {
    return -1;
  }

  let lo = 0;
  let hi = sortedItems.length - 1;
  let ans = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sortedItems[mid].timestampMs <= targetMs) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return ans;
}

export function buildReplayStateAt({
  targetMs,
  drivers = [],
  positionsByDriver = {},
  intervalsByDriver = {},
  startingGrid = [],
  events = [],
  recentEventLimit = 8,
}) {
  const safeTargetMs = Number.isFinite(targetMs) ? targetMs : 0;
  const gridMap = new Map(startingGrid.map((g) => [g.driverNumber, g.gridPosition ?? null]));

  const rows = drivers.map((driver) => {
    const posTrack = positionsByDriver[driver.driverNumber] ?? [];
    const intTrack = intervalsByDriver[driver.driverNumber] ?? [];

    const posIdx = findLatestIndexAtOrBefore(posTrack, safeTargetMs);
    const intIdx = findLatestIndexAtOrBefore(intTrack, safeTargetMs);

    const posSample = posIdx >= 0 ? posTrack[posIdx] : null;
    const intSample = intIdx >= 0 ? intTrack[intIdx] : null;
    const gridPosition = gridMap.get(driver.driverNumber) ?? null;

    const position = posSample?.position ?? gridPosition ?? null;

    return {
      driverNumber: driver.driverNumber,
      driver,
      position,
      gridPosition,
      positionsGained: gridPosition !== null && position !== null ? gridPosition - position : null,
      gapToLeader: intSample?.gapToLeader ?? null,
      interval: intSample?.interval ?? null,
      source: posSample?.position != null ? 'position' : gridPosition !== null ? 'grid' : 'unknown',
    };
  });

  rows.sort((a, b) => {
    if (a.position === null && b.position === null) return a.driverNumber - b.driverNumber;
    if (a.position === null) return 1;
    if (b.position === null) return -1;
    if (a.position !== b.position) return a.position - b.position;
    return a.driverNumber - b.driverNumber;
  });

  const lastEventIdx = findLatestIndexAtOrBefore(events, safeTargetMs);
  const recentEvents =
    lastEventIdx >= 0
      ? events.slice(Math.max(0, lastEventIdx - recentEventLimit + 1), lastEventIdx + 1).reverse()
      : [];

  return {
    timestampMs: safeTargetMs,
    standings: rows,
    recentEvents,
    activeEventCount: lastEventIdx + 1,
  };
}

export function formatElapsed(elapsedMs) {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
