import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../utils/errors.js';
import { createRateLimiter } from './rateLimit.js';

function request(): Request {
  return { ip: '127.0.0.1', socket: { remoteAddress: '127.0.0.1' } } as Request;
}

describe('rate limiting', () => {
  it('blocks requests after the configured threshold', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
    const next = vi.fn();
    limiter(request(), {} as Response, next);
    limiter(request(), {} as Response, next);
    limiter(request(), {} as Response, next);
    expect(next).toHaveBeenCalledTimes(3);
    const error = next.mock.calls[2]?.[0];
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(429);
  });
});
