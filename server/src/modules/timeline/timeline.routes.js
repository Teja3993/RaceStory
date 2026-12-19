import { Router } from 'express';
import { getTimeline } from './timeline.controller.js';
import { getNotableMoments } from './moments.controller.js';

const router = Router();

router.get('/sessions/:sessionKey/timeline', getTimeline);
router.get('/sessions/:sessionKey/moments', getNotableMoments);

export default router;
