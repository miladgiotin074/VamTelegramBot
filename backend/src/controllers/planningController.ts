import type { RequestHandler } from 'express';
import { planningInputSchema } from '@vam/shared';
import type { createPlanningService } from '../services/planning.js';

export function createPlanningController(
  service: ReturnType<typeof createPlanningService>,
): RequestHandler {
  return (req, res) => {
    res.json(service.evaluate(planningInputSchema.parse(req.body)));
  };
}
