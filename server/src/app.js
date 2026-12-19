import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';

import { env } from './config/env.js';
import { logger } from './config/logger.js';
import healthRoutes from './modules/health/health.routes.js';
import meetingsRoutes from './modules/meetings/meetings.routes.js';
import sessionsRoutes from './modules/sessions/sessions.routes.js';
import timelineRoutes from './modules/timeline/timeline.routes.js';
import comparisonRoutes from './modules/comparison/comparison.routes.js';
import replayRoutes from './modules/replay/replay.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import analysesRoutes from './modules/analyses/analyses.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const existing = req.headers['x-request-id'];
      const id = typeof existing === 'string' && existing.trim() ? existing.trim() : crypto.randomUUID();
      res.setHeader('x-request-id', id);
      return id;
    },
  }),
);

app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.use('/api', healthRoutes);
app.use('/api', meetingsRoutes);
app.use('/api', sessionsRoutes);
app.use('/api', timelineRoutes);
app.use('/api', comparisonRoutes);
app.use('/api', replayRoutes);
app.use('/api', authRoutes);
app.use('/api', analysesRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
