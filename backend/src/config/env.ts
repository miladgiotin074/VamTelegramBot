export interface AppEnv {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string;
  botToken: string;
  authMaxAgeSeconds: number;
  allowDevAuth: boolean;
  corsOrigins: string[];
  supportContact: string;
  webAppUrl: string;
  webhookSecret: string;
  rateLimitWindowMs: number;
  rateLimitMax: number;
}

function numberValue(value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const nodeEnv = source.NODE_ENV === 'production' || source.NODE_ENV === 'test' ? source.NODE_ENV : 'development';
  const allowDevAuth = source.ALLOW_DEV_AUTH === 'true';
  const botToken = (source.BOT_TOKEN ?? '').trim();

  if (nodeEnv === 'production' && allowDevAuth) {
    throw new Error('ALLOW_DEV_AUTH must be disabled in production');
  }
  if (nodeEnv === 'production' && botToken.length < 20) {
    throw new Error('BOT_TOKEN is required in production');
  }

  return {
    nodeEnv,
    port: numberValue(source.PORT, 4000),
    databaseUrl: source.DATABASE_URL ?? '',
    botToken,
    authMaxAgeSeconds: numberValue(source.AUTH_MAX_AGE_SECONDS, 86_400),
    allowDevAuth,
    corsOrigins: (source.CORS_ORIGIN ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    supportContact: (source.SUPPORT_CONTACT ?? '').trim(),
    webAppUrl: (source.WEBAPP_URL ?? source.CORS_ORIGIN ?? '').split(',')[0]?.trim().replace(/\/$/, '') ?? '',
    webhookSecret: (source.TELEGRAM_WEBHOOK_SECRET ?? '').trim(),
    rateLimitWindowMs: numberValue(source.RATE_LIMIT_WINDOW_MS, 60_000),
    rateLimitMax: numberValue(source.RATE_LIMIT_MAX, 120),
  };
}
