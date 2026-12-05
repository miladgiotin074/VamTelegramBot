import type { RequestHandler } from 'express';
import { requireUser } from '../middleware/auth.js';
import type { InstallmentService } from '../services/installments.js';

export function createInstallmentController(service: InstallmentService) {
  return {
    list: (async (req, res) => {
      res.json({ items: await service.list(requireUser(req).id) });
    }) satisfies RequestHandler,

    get: (async (req, res) => {
      res.json(await service.get(requireUser(req).id, String(req.params.id)));
    }) satisfies RequestHandler,

    create: (async (req, res) => {
      res.status(201).json(await service.create(requireUser(req).id, req.body));
    }) satisfies RequestHandler,

    update: (async (req, res) => {
      res.json(await service.update(requireUser(req).id, String(req.params.id), req.body));
    }) satisfies RequestHandler,

    remove: (async (req, res) => {
      await service.remove(requireUser(req).id, String(req.params.id));
      res.status(204).end();
    }) satisfies RequestHandler,

    addPayment: (async (req, res) => {
      res.status(201).json(await service.addPayment(requireUser(req).id, String(req.params.id), req.body));
    }) satisfies RequestHandler,

    updatePayment: (async (req, res) => {
      res.json(await service.updatePayment(
        requireUser(req).id,
        String(req.params.id),
        String(req.params.paymentId),
        req.body,
      ));
    }) satisfies RequestHandler,

    removePayment: (async (req, res) => {
      res.json(await service.removePayment(requireUser(req).id, String(req.params.id), String(req.params.paymentId)));
    }) satisfies RequestHandler,
  };
}
