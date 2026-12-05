import { Router } from 'express';
import type { AppEnv } from '../config/env.js';
import { createArticleController } from '../controllers/articleController.js';
import { sessionController } from '../controllers/authController.js';
import { createCalculationController } from '../controllers/calculationController.js';
import { createComparisonController } from '../controllers/comparisonController.js';
import { createInstallmentController } from '../controllers/installmentController.js';
import { createMetaController } from '../controllers/metaController.js';
import { createPlanningController } from '../controllers/planningController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import type { PlanningInput, PlanningResult } from '@vam/shared';
import type { ArticleService } from '../services/articles.js';
import type { CalculationService } from '../services/calculations.js';
import type { ComparisonService } from '../services/comparisons.js';
import type { InstallmentService } from '../services/installments.js';
import type { UserService } from '../services/users.js';

export interface RouteDeps {
  env: AppEnv;
  users: UserService;
  calculations: CalculationService;
  comparisons: ComparisonService;
  planning: { evaluate: (input: PlanningInput) => PlanningResult };
  installments: InstallmentService;
  articles: ArticleService;
}

export function createApiRouter(deps: RouteDeps): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(deps.env, deps.users, true);
  const calculations = createCalculationController(deps.calculations);
  const comparisons = createComparisonController(deps.comparisons);
  const installments = createInstallmentController(deps.installments);
  const articles = createArticleController(deps.articles);

  router.get('/meta', createMetaController(deps.env));
  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  router.post('/calculations/preview', asyncHandler(calculations.preview));
  router.post('/comparisons/preview', asyncHandler(comparisons.preview));
  router.post('/planning/evaluate', asyncHandler(createPlanningController(deps.planning)));
  router.get('/articles', asyncHandler(articles.list));
  router.get('/articles/:slug', asyncHandler(articles.get));

  router.post('/auth/session', requireAuth, asyncHandler(sessionController));
  router.get('/me', requireAuth, asyncHandler(sessionController));

  router.get('/calculations', requireAuth, asyncHandler(calculations.list));
  router.post('/calculations', requireAuth, asyncHandler(calculations.create));
  router.get('/calculations/:id', requireAuth, asyncHandler(calculations.get));
  router.delete('/calculations/:id', requireAuth, asyncHandler(calculations.remove));

  router.get('/comparisons', requireAuth, asyncHandler(comparisons.list));
  router.post('/comparisons', requireAuth, asyncHandler(comparisons.create));
  router.delete('/comparisons/:id', requireAuth, asyncHandler(comparisons.remove));

  router.get('/installments', requireAuth, asyncHandler(installments.list));
  router.post('/installments', requireAuth, asyncHandler(installments.create));
  router.get('/installments/:id', requireAuth, asyncHandler(installments.get));
  router.patch('/installments/:id', requireAuth, asyncHandler(installments.update));
  router.delete('/installments/:id', requireAuth, asyncHandler(installments.remove));
  router.post('/installments/:id/payments', requireAuth, asyncHandler(installments.addPayment));
  router.patch('/installments/:id/payments/:paymentId', requireAuth, asyncHandler(installments.updatePayment));
  router.delete('/installments/:id/payments/:paymentId', requireAuth, asyncHandler(installments.removePayment));

  return router;
}
