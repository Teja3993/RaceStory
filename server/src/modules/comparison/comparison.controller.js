import { z } from 'zod';
import { AppError } from '../../shared/errors/appError.js';
import { getDriverComparison } from './comparison.service.js';

const paramsSchema = z.object({
  sessionKey: z.coerce.number().int().positive(),
});

const querySchema = z.object({
  drivers: z.string().regex(/^\d+,\d+$/, 'drivers must be two comma-separated driver numbers, e.g. 1,44'),
  window: z.coerce.number().int().min(1).max(10).default(3),
});

export async function getComparison(req, res, next) {
  try {
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'sessionKey must be a positive integer.', {
        details: parsedParams.error.issues,
      });
    }

    const parsedQuery = querySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Provide ?drivers=NUM1,NUM2 (two positive integers).', {
        details: parsedQuery.error.issues,
      });
    }

    const [driverA, driverB] = parsedQuery.data.drivers.split(',').map(Number);

    const data = await getDriverComparison(
      parsedParams.data.sessionKey,
      driverA,
      driverB,
      { rollingWindow: parsedQuery.data.window },
    );

    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}
