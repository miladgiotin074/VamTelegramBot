import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { zodFieldErrors } from '@vam/shared';
import { AppError } from '../utils/errors.js';
import { redact } from '../utils/redact.js';

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  if (error instanceof ZodError) {
    const fields = zodFieldErrors(error);
    const message = Object.values(fields)[0] ?? 'اطلاعات واردشده نامعتبر است.';
    res.status(400).json({ error: { code: 'VALIDATION', message, fields } });
    return;
  }

  if (error instanceof AppError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }

  console.error(JSON.stringify(redact({
    level: 'error',
    message: error instanceof Error ? error.message : 'unknown error',
    path: req.path,
    method: req.method,
  })));
  res.status(500).json({
    error: { code: 'INTERNAL', message: 'خطای داخلی رخ داد. لطفاً دوباره تلاش کنید.' },
  });
};
