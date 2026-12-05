import type { RequestHandler } from 'express';
import type { AppEnv } from '../config/env.js';
import type { UserService } from '../services/users.js';
import { AppError } from '../utils/errors.js';
import { TelegramAuthError, verifyInitData } from '../utils/telegramAuth.js';

export function createAuthMiddleware(env: AppEnv, users: UserService, required = true): RequestHandler {
  return async (req, _res, next) => {
    try {
      const header = req.header('authorization') ?? '';
      if (!header) {
        if (!required) {
          next();
          return;
        }
        throw new AppError(401, 'UNAUTHORIZED', 'برای این بخش باید از داخل تلگرام وارد شوید.');
      }

      const [scheme, ...rest] = header.split(' ');
      const credential = rest.join(' ').trim();

      if (scheme === 'dev') {
        if (env.nodeEnv === 'production' || !env.allowDevAuth) {
          throw new AppError(401, 'UNAUTHORIZED', 'احراز هویت نامعتبر است.');
        }
        if (!/^\d{1,15}$/.test(credential)) {
          throw new AppError(401, 'UNAUTHORIZED', 'شناسه توسعه نامعتبر است.');
        }
        req.authUser = await users.upsertDevUser(credential);
        next();
        return;
      }

      if (scheme !== 'tma' || !credential) {
        throw new AppError(401, 'UNAUTHORIZED', 'احراز هویت نامعتبر است.');
      }

      try {
        const telegramUser = verifyInitData(credential, env.botToken, env.authMaxAgeSeconds);
        req.authUser = await users.upsertTelegramUser(telegramUser);
        next();
      } catch (error) {
        if (error instanceof TelegramAuthError) {
          throw new AppError(401, 'UNAUTHORIZED', error.message);
        }
        throw error;
      }
    } catch (error) {
      next(error);
    }
  };
}

export function requireUser(req: Express.Request): NonNullable<Express.Request['authUser']> {
  if (!req.authUser) {
    throw new AppError(401, 'UNAUTHORIZED', 'برای این بخش باید از داخل تلگرام وارد شوید.');
  }
  return req.authUser;
}
