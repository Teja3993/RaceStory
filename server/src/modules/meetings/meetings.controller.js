import { z } from 'zod';
import { AppError } from '../../shared/errors/appError.js';
import {
  SUPPORTED_YEARS,
  listMeetingsByYear,
  listSessionsByMeeting,
} from './meetings.service.js';

const yearQuerySchema = z.object({
  year: z.coerce.number().int().min(SUPPORTED_YEARS.min).max(SUPPORTED_YEARS.max).default(2025),
});

const meetingKeyParamSchema = z.object({
  meetingKey: z.coerce.number().int().positive(),
});

export async function getMeetings(req, res, next) {
  try {
    const parsed = yearQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Year must be an integer between ${SUPPORTED_YEARS.min} and ${SUPPORTED_YEARS.max}.`,
        { details: parsed.error.issues },
      );
    }

    const meetings = await listMeetingsByYear(parsed.data.year);
    res.status(200).json({
      year: parsed.data.year,
      count: meetings.length,
      data: meetings,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMeetingSessions(req, res, next) {
  try {
    const parsed = meetingKeyParamSchema.safeParse(req.params);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'meetingKey must be a positive integer.', {
        details: parsed.error.issues,
      });
    }

    const sessions = await listSessionsByMeeting(parsed.data.meetingKey);
    const defaultSession =
      sessions.find((s) => s.sessionName.toLowerCase() === 'race' && !s.isCancelled) ??
      sessions[0] ??
      null;

    res.status(200).json({
      meetingKey: parsed.data.meetingKey,
      count: sessions.length,
      defaultSessionKey: defaultSession ? defaultSession.sessionKey : null,
      data: sessions,
    });
  } catch (err) {
    next(err);
  }
}
