import { Router } from 'express';
import { getReplay } from './replay.controller.js';

const router = Router();

router.get('/sessions/:sessionKey/replay', getReplay);

export default router;
