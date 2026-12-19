import { z } from 'zod';
import { AppError } from '../../shared/errors/appError.js';
import { SavedAnalysis } from './savedAnalysis.model.js';

const createSchema = z.object({
  meetingKey: z.coerce.number().int().positive(),
  sessionKey: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(120),
  notes: z.string().max(4000).optional().default(''),
  selectedDriverNumbers: z.array(z.coerce.number().int().positive()).max(20).optional().default([]),
  momentRefs: z.array(z.string().max(120)).max(50).optional().default([]),
});

const updateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  notes: z.string().max(4000).optional(),
  selectedDriverNumbers: z.array(z.coerce.number().int().positive()).max(20).optional(),
  momentRefs: z.array(z.string().max(120)).max(50).optional(),
});

export async function listAnalyses(req, res, next) {
  try {
    const filter = { ownerId: req.user.id };
    if (req.query.sessionKey) {
      const sk = Number(req.query.sessionKey);
      if (!Number.isInteger(sk) || sk <= 0) {
        throw new AppError(400, 'VALIDATION_ERROR', 'sessionKey filter must be a positive integer.');
      }
      filter.sessionKey = sk;
    }

    const items = await SavedAnalysis.find(filter).sort({ updatedAt: -1 }).lean();
    res.status(200).json({ count: items.length, data: items });
  } catch (err) {
    next(err);
  }
}

export async function getAnalysis(req, res, next) {
  try {
    const item = await SavedAnalysis.findOne({ _id: req.params.id, ownerId: req.user.id }).lean();
    if (!item) {
      throw new AppError(404, 'NOT_FOUND', 'Saved analysis not found.');
    }
    res.status(200).json({ data: item });
  } catch (err) {
    next(err);
  }
}

export async function createAnalysis(req, res, next) {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid saved analysis payload.', {
        details: parsed.error.issues,
      });
    }

    const created = await SavedAnalysis.create({
      ownerId: req.user.id,
      ...parsed.data,
    });
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

export async function updateAnalysis(req, res, next) {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid update payload.', {
        details: parsed.error.issues,
      });
    }

    const updated = await SavedAnalysis.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id },
      { $set: parsed.data },
      { new: true, runValidators: true },
    ).lean();

    if (!updated) {
      throw new AppError(404, 'NOT_FOUND', 'Saved analysis not found.');
    }
    res.status(200).json({ data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteAnalysis(req, res, next) {
  try {
    const deleted = await SavedAnalysis.findOneAndDelete({
      _id: req.params.id,
      ownerId: req.user.id,
    }).lean();

    if (!deleted) {
      throw new AppError(404, 'NOT_FOUND', 'Saved analysis not found.');
    }
    res.status(200).json({ deleted: true, id: String(deleted._id) });
  } catch (err) {
    next(err);
  }
}
