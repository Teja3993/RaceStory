import { z } from 'zod';
import { AppError } from '../../shared/errors/appError.js';
import { getSessionTimeline } from './timeline.service.js';
import { rankNotableMoments } from '../../shared/algorithms/rankNotableMoments.js';

const paramsSchema = z.object({
  sessionKey: z.coerce.number().int().positive(),
});

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(25).default(8),
});

export async function getNotableMoments(req, res, next) {
  try {
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'sessionKey must be a positive integer.', {
        details: parsedParams.error.issues,
      });
    }

    const parsedQuery = querySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'limit must be an integer between 1 and 25.', {
        details: parsedQuery.error.issues,
      });
    }

    const timeline = await getSessionTimeline(parsedParams.data.sessionKey, { type: 'all' });
    const moments = rankNotableMoments(timeline.events, parsedQuery.data.limit);

    res.status(200).json({
      sessionKey: parsedParams.data.sessionKey,
      totalEventsEvaluated: timeline.events.length,
      count: moments.length,
      moments,
    });
  } catch (err) {
    next(err);
  }
}
