export const OPENF1_ALLOW_LIST = Object.freeze({
  meetings: ['year', 'meeting_key', 'country_name', 'meeting_name', 'circuit_short_name'],
  sessions: ['meeting_key', 'session_key', 'year', 'session_name', 'session_type'],
  drivers: ['session_key', 'meeting_key', 'driver_number'],
  starting_grid: ['session_key', 'meeting_key', 'driver_number', 'position'],
  session_result: ['session_key', 'meeting_key', 'driver_number', 'position'],
  laps: ['session_key', 'driver_number', 'lap_number'],
  position: ['session_key', 'meeting_key', 'driver_number'],
  intervals: ['session_key', 'driver_number'],
  stints: ['session_key', 'driver_number', 'stint_number', 'compound'],
  pit: ['session_key', 'driver_number', 'lap_number'],
  race_control: ['session_key', 'driver_number', 'category', 'flag', 'lap_number'],
  overtakes: ['session_key', 'overtaking_driver_number', 'overtaken_driver_number'],
  weather: ['session_key'],
  location: ['session_key', 'driver_number', 'date_gte', 'date_lt'],
  car_data: ['session_key', 'driver_number', 'date_gte', 'date_lt', 'speed_gte'],
});

/**
 * Maps internal safe operator keys to OpenF1 query syntax.
 * Example: { date_gte: '2025-03-16T04:00:00Z' } -> 'date>=2025-03-16T04:00:00Z'
 */
export function buildSafeQueryString(endpoint, filters = {}) {
  const allowed = OPENF1_ALLOW_LIST[endpoint];
  if (!allowed) {
    throw new Error(`Endpoint "${endpoint}" is not in the OpenF1 allow-list.`);
  }

  const allowedSet = new Set(allowed);
  const parts = [];

  const keys = Object.keys(filters).sort();
  for (const key of keys) {
    const value = filters[key];
    if (value === undefined || value === null || value === '') continue;

    if (!allowedSet.has(key)) {
      throw new Error(`Filter "${key}" is not allowed for OpenF1 endpoint "${endpoint}".`);
    }

    if (key.endsWith('_gte')) {
      const field = key.slice(0, -4);
      parts.push(`${encodeURIComponent(field)}>=${encodeURIComponent(String(value))}`);
    } else if (key.endsWith('_lt')) {
      const field = key.slice(0, -3);
      parts.push(`${encodeURIComponent(field)}<${encodeURIComponent(String(value))}`);
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }

  return parts.join('&');
}
