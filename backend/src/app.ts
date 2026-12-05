import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import type { AppEnv } from './config/env.js';
import { createTelegramWebhook } from './bot/webhook.js';
import { errorHandler } from './middleware/error.js';
import { asyncHandler } from './middleware/asyncHandler.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { createApiRouter } from './routes/index.js';
import { createArticleService } from './services/articles.js';
import { createCalculationService } from './services/calculations.js';
import { createComparisonService } from './services/comparisons.js';
import { createInstallmentService } from './services/installments.js';
import { createPlanningService } from './services/planning.js';
import { createUserService } from './services/users.js';
import './types.js';

export function createApp(env: AppEnv, db: PrismaClient) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
  }));
  app.use(express.json({ limit: '256kb' }));
  app.post('/api/telegram/webhook', asyncHandler(createTelegramWebhook(env)));
  app.use('/api', createRateLimiter({ windowMs: env.rateLimitWindowMs, max: env.rateLimitMax }));
  app.use('/api', createApiRouter({
    env,
    users: createUserService(db),
    calculations: createCalculationService(db),
    comparisons: createComparisonService(db),
    planning: createPlanningService(),
    installments: createInstallmentService(db),
    articles: createArticleService(db),
  }));
  app.use(errorHandler);
  return app;
}
