import type { RequestHandler } from 'express';
import type { AppEnv } from '../config/env.js';

export function createMetaController(env: AppEnv): RequestHandler {
  return (_req, res) => {
    res.json({
      appName: 'همراه وام',
      supportContact: env.supportContact,
      saveRequiresTelegram: env.nodeEnv === 'production',
    });
  };
}
