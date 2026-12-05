import type { RequestHandler } from 'express';
import { comparisonSchema } from '@vam/shared';
import { requireUser } from '../middleware/auth.js';
import type { ComparisonService } from '../services/comparisons.js';

export function createComparisonController(service: ComparisonService) {
  const parseOffers = (body: unknown) => comparisonSchema.parse(body).offers;

  return {
    preview: (async (req, res) => {
      res.json(service.preview(parseOffers(req.body)));
    }) satisfies RequestHandler,

    list: (async (req, res) => {
      res.json({ items: await service.list(requireUser(req).id) });
    }) satisfies RequestHandler,

    create: (async (req, res) => {
      res.status(201).json(await service.create(requireUser(req).id, parseOffers(req.body)));
    }) satisfies RequestHandler,

    remove: (async (req, res) => {
      await service.remove(requireUser(req).id, String(req.params.id));
      res.status(204).end();
    }) satisfies RequestHandler,
  };
}
