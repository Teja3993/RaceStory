import { z } from 'zod';
import { AppError } from '../../shared/errors/appError.js';
import { getReplayData } from './replay.service.js';

const paramsSchema = z.object({
  sessionKey: z.coerce.number().int().positive(),
});

const querySchema = z.object({
  at: z.coerce.number().finite().optional(),
});

export async function getReplay(req, res, next) {
  try {
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'sessionKey must be a positive integer.', {
        details: parsedParams.error.issues,
      });
    }

    const parsedQuery = querySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid replay query parameter "at".', {
        details: parsedQuery.error.issues,
      });
    }

    const data = await getReplayData(parsedParams.data.sessionKey, {
      atMs: parsedQuery.data.at ?? null,
    });

    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}
