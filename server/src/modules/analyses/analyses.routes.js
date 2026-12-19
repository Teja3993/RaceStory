import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import {
  listAnalyses,
  getAnalysis,
  createAnalysis,
  updateAnalysis,
  deleteAnalysis,
} from './analyses.controller.js';

const router = Router();

router.use('/analyses', requireAuth);
router.get('/analyses', listAnalyses);
router.post('/analyses', createAnalysis);
router.get('/analyses/:id', getAnalysis);
router.patch('/analyses/:id', updateAnalysis);
router.delete('/analyses/:id', deleteAnalysis);

export default router;
