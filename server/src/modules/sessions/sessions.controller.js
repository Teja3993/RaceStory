import { z } from 'zod';
import { AppError } from '../../shared/errors/appError.js';
import { getSessionOverview } from './sessions.service.js';

const sessionKeyParamSchema = z.object({
  sessionKey: z.coerce.number().int().positive(),
});

export async function getOverview(req, res, next) {
  try {
    const parsed = sessionKeyParamSchema.safeParse(req.params);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'sessionKey must be a positive integer.', {
        details: parsed.error.issues,
      });
    }

    const overview = await getSessionOverview(parsed.data.sessionKey);
    res.status(200).json(overview);
  } catch (err) {
    next(err);
  }
}
