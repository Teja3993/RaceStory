import { Router } from 'express';
import { isDatabaseReady } from '../../config/database.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'racestory-api',
    timestamp: new Date().toISOString(),
  });
});

router.get('/ready', (_req, res) => {
  const dbReady = isDatabaseReady();
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ready' : 'not_ready',
    checks: {
      mongodb: dbReady ? 'connected' : 'disconnected',
    },
    timestamp: new Date().toISOString(),
  });
});

export default router;
