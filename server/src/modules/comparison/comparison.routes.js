import { Router } from 'express';
import { getComparison } from './comparison.controller.js';

const router = Router();

router.get('/sessions/:sessionKey/comparison', getComparison);

export default router;
