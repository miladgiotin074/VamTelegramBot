import crypto from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import type { AppEnv } from './config/env.js';

const BOT_TOKEN = '123456:test-token-value';

function env(overrides: Partial<AppEnv> = {}): AppEnv {
  return {
    nodeEnv: 'test',
    port: 0,
    databaseUrl: '',
    botToken: BOT_TOKEN,
    authMaxAgeSeconds: 86_400,
    allowDevAuth: true,
    corsOrigins: ['http://localhost:5173'],
    supportContact: '@vam_support',
    webAppUrl: 'http://localhost:5173',
    webhookSecret: '',
    rateLimitWindowMs: 60_000,
    rateLimitMax: 100,
    ...overrides,
  };
}

function signInitData(fields: Record<string, string>): string {
  const dataCheckString = Object.keys(fields)
    .sort((left, right) => left.localeCompare(right))
    .map((key) => `${key}=${fields[key]}`)
    .join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

function fakeDb() {
  const user = {
    id: 'user-1',
    telegramId: 42n,
    firstName: 'علی',
    lastName: null,
    username: 'ali',
    languageCode: 'fa',
    photoUrl: null,
  };
  return {
    user: { upsert: vi.fn(async () => user) },
    calculationHistory: {
      create: vi.fn(async ({ data }: { data: { userId: string; monthlyInstallment: { toNumber?: () => number } } }) => ({
        id: 'calc-1',
        createdAt: new Date('2026-03-21T00:00:00.000Z'),
        ...data,
      })),
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
      delete: vi.fn(),
    },
    loanComparison: { findMany: vi.fn(async () => []), create: vi.fn(), findFirst: vi.fn(), delete: vi.fn() },
    installmentPlan: { findMany: vi.fn(async () => []), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    installmentPayment: { create: vi.fn(), findFirst: vi.fn(), update: vi.fn(), delete: vi.fn() },
    educationalArticle: { findMany: vi.fn(async () => []), findFirst: vi.fn(async () => null) },
  } as unknown as PrismaClient;
}

describe('api', () => {
  it('previews a zero-interest loan and rejects invalid input in persian', async () => {
    const app = createApp(env(), fakeDb());
    const ok = await request(app).post('/api/calculations/preview').send({
      loanAmount: 12_000_000,
      annualRate: 0,
      months: 12,
      initialPayment: 0,
      additionalFees: 0,
      mode: 'annuity',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.monthlyInstallment).toBe(1_000_000);
    expect(ok.body.totalInterest).toBe(0);

    const invalid = await request(app).post('/api/planning/evaluate').send({
      monthlyIncome: -1,
      monthlyExpenses: 0,
      existingInstallments: 0,
      desiredInstallment: 0,
    });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.message).toMatch(/درآمد/);
  });

  it('authenticates signed initData, ignores a client-supplied user id, and blocks dev auth in production', async () => {
    const db = fakeDb();
    const app = createApp(env(), db);
    const initData = signInitData({
      auth_date: String(Math.floor(Date.now() / 1000)),
      user: JSON.stringify({ id: 42, first_name: 'علی', username: 'ali' }),
    });

    const session = await request(app).post('/api/auth/session').set('Authorization', `tma ${initData}`);
    expect(session.status).toBe(200);
    expect(session.body.user).toMatchObject({ id: 'user-1', telegramId: '42', firstName: 'علی' });

    const saved = await request(app).post('/api/calculations').set('Authorization', `tma ${initData}`).send({
      userId: 'attacker',
      loanAmount: 12_000_000,
      annualRate: 0,
      months: 12,
      initialPayment: 0,
      additionalFees: 0,
      mode: 'annuity',
    });
    expect(saved.status).toBe(201);
    expect(db.calculationHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: 'user-1' }),
    }));

    const missing = await request(app).get('/api/me');
    expect(missing.status).toBe(401);

    const production = createApp(env({ nodeEnv: 'production', allowDevAuth: false }), fakeDb());
    const dev = await request(production).get('/api/me').set('Authorization', 'dev 10001');
    expect(dev.status).toBe(401);
  });

  it('allows the development identity only outside production', async () => {
    const db = fakeDb();
    const app = createApp(env({ nodeEnv: 'development', allowDevAuth: true }), db);
    const response = await request(app).get('/api/me').set('Authorization', 'dev 10001');
    expect(response.status).toBe(200);
    expect(db.user.upsert).toHaveBeenCalled();
    expect(response.body.user.telegramId).toBe('42');
  });

  it('serves public meta and health without secrets', async () => {
    const app = createApp(env(), fakeDb());
    const meta = await request(app).get('/api/meta');
    expect(meta.status).toBe(200);
    expect(meta.body.supportContact).toBe('@vam_support');
    expect(JSON.stringify(meta.body)).not.toContain(BOT_TOKEN);
    const health = await request(app).get('/api/health');
    expect(health.body.ok).toBe(true);
  });

  it('answers /start with an inline Mini App button', async () => {
    const calls: Array<{ chat_id?: number; reply_markup?: unknown }> = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: { body?: string }) => {
      calls.push(JSON.parse(init?.body ?? '{}') as { chat_id?: number; reply_markup?: unknown });
      return { ok: true, json: async () => ({ ok: true }) };
    }));
    try {
      const app = createApp(env({
        webAppUrl: 'https://vamabzar.assankar.com',
        webhookSecret: 'secret',
      }), fakeDb());
      const denied = await request(app).post('/api/telegram/webhook').send({
        message: { text: '/start', chat: { id: 9, type: 'private' } },
      });
      expect(denied.status).toBe(401);

      const ok = await request(app)
        .post('/api/telegram/webhook')
        .set('X-Telegram-Bot-Api-Secret-Token', 'secret')
        .send({ message: { text: '/start', chat: { id: 9, type: 'private' } } });
      expect(ok.status).toBe(200);
      expect(calls[0]?.chat_id).toBe(9);
      expect(calls[0]?.reply_markup).toEqual({
        inline_keyboard: [[{ text: 'باز کردن همراه وام', web_app: { url: 'https://vamabzar.assankar.com/' } }]],
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
