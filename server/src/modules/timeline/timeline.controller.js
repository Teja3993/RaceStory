import { z } from 'zod';
import { AppError } from '../../shared/errors/appError.js';
import { getSessionTimeline } from './timeline.service.js';

const paramsSchema = z.object({
  sessionKey: z.coerce.number().int().positive(),
});

const querySchema = z.object({
  type: z.enum(['all', 'race_control', 'pit', 'overtake', 'stint']).default('all'),
  driverNumber: z.coerce.number().int().positive().optional(),
});

export async function getTimeline(req, res, next) {
  try {
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'sessionKey must be a positive integer.', {
        details: parsedParams.error.issues,
      });
    }

    const parsedQuery = querySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid timeline filter parameters.', {
        details: parsedQuery.error.issues,
      });
    }

    const result = await getSessionTimeline(parsedParams.data.sessionKey, {
      type: parsedQuery.data.type,
      driverNumber: parsedQuery.data.driverNumber ?? null,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
