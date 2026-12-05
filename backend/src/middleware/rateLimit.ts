import type { RequestHandler } from 'express';
import { AppError } from '../utils/errors.js';

export function createRateLimiter(options: { windowMs: number; max: number }): RequestHandler {
  const hits = new Map<string, number[]>();

  return (req, _res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const recent = (hits.get(key) ?? []).filter((timestamp) => now - timestamp < options.windowMs);
    if (recent.length >= options.max) {
      next(new AppError(429, 'RATE_LIMIT', 'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.'));
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 10_000) {
      for (const [entryKey, timestamps] of hits) {
        if (timestamps.every((timestamp) => now - timestamp >= options.windowMs)) hits.delete(entryKey);
      }
    }
    next();
  };
}
