import type { RequestHandler } from 'express';
import { requireUser } from '../middleware/auth.js';

export const sessionController: RequestHandler = (req, res) => {
  res.json({ user: requireUser(req) });
};
