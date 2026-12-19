export function normalizeMeeting(raw) {
  return {
    meetingKey: raw.meeting_key ?? null,
    meetingName: raw.meeting_name ?? raw.meeting_official_name ?? 'Unknown Grand Prix',
    officialName: raw.meeting_official_name ?? null,
    countryName: raw.country_name ?? null,
    location: raw.location ?? null,
    circuitShortName: raw.circuit_short_name ?? null,
    year: raw.year ?? null,
    dateStart: raw.date_start ?? null,
    dateEnd: raw.date_end ?? null,
    isCancelled: Boolean(raw.is_cancelled),
  };
}

export function normalizeSession(raw) {
  return {
    sessionKey: raw.session_key ?? null,
    meetingKey: raw.meeting_key ?? null,
    sessionName: raw.session_name ?? 'Unknown Session',
    sessionType: raw.session_type ?? null,
    dateStart: raw.date_start ?? null,
    dateEnd: raw.date_end ?? null,
    year: raw.year ?? null,
    circuitShortName: raw.circuit_short_name ?? null,
    countryName: raw.country_name ?? null,
    isCancelled: Boolean(raw.is_cancelled),
  };
}
