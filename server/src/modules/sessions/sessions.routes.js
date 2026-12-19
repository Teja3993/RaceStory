import { Router } from 'express';
import { getOverview } from './sessions.controller.js';

const router = Router();

router.get('/sessions/:sessionKey/overview', getOverview);

export default router;
