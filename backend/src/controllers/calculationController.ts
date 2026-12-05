import type { RequestHandler } from 'express';
import { loanInputSchema } from '@vam/shared';
import { requireUser } from '../middleware/auth.js';
import type { CalculationService } from '../services/calculations.js';

export function createCalculationController(service: CalculationService) {
  return {
    preview: (async (req, res) => {
      res.json(service.preview(loanInputSchema.parse(req.body)));
    }) satisfies RequestHandler,

    list: (async (req, res) => {
      res.json({ items: await service.list(requireUser(req).id) });
    }) satisfies RequestHandler,

    get: (async (req, res) => {
      res.json(await service.get(requireUser(req).id, String(req.params.id)));
    }) satisfies RequestHandler,

    create: (async (req, res) => {
      const saved = await service.create(requireUser(req).id, loanInputSchema.parse(req.body));
      res.status(201).json(saved);
    }) satisfies RequestHandler,

    remove: (async (req, res) => {
      await service.remove(requireUser(req).id, String(req.params.id));
      res.status(204).end();
    }) satisfies RequestHandler,
  };
}
