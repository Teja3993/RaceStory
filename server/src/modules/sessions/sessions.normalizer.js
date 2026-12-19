import { normalizeSession } from '../meetings/meetings.normalizer.js';

export { normalizeSession };

export function normalizeDriver(raw) {
  return {
    driverNumber: raw.driver_number ?? null,
    fullName: raw.full_name ?? raw.broadcast_name ?? `Driver #${raw.driver_number ?? '?'}`,
    nameAcronym: raw.name_acronym ?? String(raw.driver_number ?? '?'),
    teamName: raw.team_name ?? 'Unknown Team',
    teamColour: raw.team_colour ? `#${raw.team_colour.replace(/^#/, '')}` : '#6b7280',
  };
}

export function normalizeStartingGrid(raw) {
  return {
    driverNumber: raw.driver_number ?? null,
    gridPosition: raw.position ?? null,
    lapDuration: raw.lap_duration ?? null,
  };
}

export function normalizeSessionResult(raw) {
  return {
    driverNumber: raw.driver_number ?? null,
    position: raw.position ?? null,
    numberOfLaps: raw.number_of_laps ?? null,
    duration: raw.duration ?? null,
    gapToLeader: raw.gap_to_leader ?? null,
    dnf: Boolean(raw.dnf),
    dns: Boolean(raw.dns),
    dsq: Boolean(raw.dsq),
  };
}
