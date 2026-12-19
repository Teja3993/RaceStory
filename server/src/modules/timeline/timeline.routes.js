import { Router } from 'express';
import { getTimeline } from './timeline.controller.js';

const router = Router();

router.get('/sessions/:sessionKey/timeline', getTimeline);

export default router;
