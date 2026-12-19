import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { register, login, logout, me } from './auth.controller.js';

const router = Router();

router.post('/auth/register', register);
router.post('/auth/login', login);
router.post('/auth/logout', logout);
router.get('/auth/me', requireAuth, me);

export default router;
