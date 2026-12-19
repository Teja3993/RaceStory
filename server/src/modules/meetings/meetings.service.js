import { openF1Client } from '../../integrations/openf1/openF1Client.js';
import { normalizeMeeting, normalizeSession } from './meetings.normalizer.js';

export const SUPPORTED_YEARS = Object.freeze({ min: 2023, max: 2026 });

export async function listMeetingsByYear(year, client = openF1Client) {
  const rawMeetings = await client.get('meetings', { year });

  return rawMeetings
    .map(normalizeMeeting)
    .filter((m) => m.meetingKey !== null)
    .sort((a, b) => {
      const tA = a.dateStart ? Date.parse(a.dateStart) : 0;
      const tB = b.dateStart ? Date.parse(b.dateStart) : 0;
      return tA - tB;
    });
}

export async function listSessionsByMeeting(meetingKey, client = openF1Client) {
  const rawSessions = await client.get('sessions', { meeting_key: meetingKey });

  return rawSessions
    .map(normalizeSession)
    .filter((s) => s.sessionKey !== null)
    .sort((a, b) => {
      const tA = a.dateStart ? Date.parse(a.dateStart) : 0;
      const tB = b.dateStart ? Date.parse(b.dateStart) : 0;
      return tA - tB;
    });
}
