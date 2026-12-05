import type { Request, Response } from 'express';
import type { AppEnv } from '../config/env.js';
import { sendStartMessage, shouldAnswer, type TelegramUpdate } from './telegram.js';

export function createTelegramWebhook(env: AppEnv) {
  return async (req: Request, res: Response) => {
    const provided = req.get('x-telegram-bot-api-secret-token') ?? '';
    if (!env.webhookSecret || provided !== env.webhookSecret) {
      res.status(401).json({ ok: false });
      return;
    }
    const chatId = shouldAnswer((req.body ?? {}) as TelegramUpdate);
    if (chatId !== null && env.webAppUrl.startsWith('https://')) {
      await sendStartMessage(env, chatId);
    }
    res.json({ ok: true });
  };
}
