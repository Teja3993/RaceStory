import { Router } from 'express';
import { getMeetings, getMeetingSessions } from './meetings.controller.js';

const router = Router();

router.get('/meetings', getMeetings);
router.get('/meetings/:meetingKey/sessions', getMeetingSessions);

export default router;
