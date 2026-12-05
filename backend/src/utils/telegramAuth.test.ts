import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { TelegramAuthError, verifyInitData } from './telegramAuth.js';

const BOT_TOKEN = '123456:test-token';
const NOW = 1_700_000_000;

function signInitData(fields: Record<string, string>, botToken = BOT_TOKEN): string {
  const dataCheckString = Object.keys(fields)
    .sort((left, right) => left.localeCompare(right))
    .map((key) => `${key}=${fields[key]}`)
    .join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

const user = JSON.stringify({
  id: 42,
  first_name: 'علی',
  last_name: 'رضایی',
  username: 'ali',
  language_code: 'fa',
});

describe('telegram initData authentication', () => {
  it('accepts a valid hmac signature and reads identity only from signed data', () => {
    const initData = signInitData({ auth_date: String(NOW), user, query_id: 'abc' });
    expect(verifyInitData(initData, BOT_TOKEN, 86_400, NOW)).toMatchObject({
      id: 42,
      firstName: 'علی',
      lastName: 'رضایی',
      username: 'ali',
    });
  });

  it('rejects a tampered payload, a wrong token, a missing hash, and expired auth_date', () => {
    const initData = signInitData({ auth_date: String(NOW), user });
    const tampered = initData.replace('ali', 'attacker');
    expect(() => verifyInitData(tampered, BOT_TOKEN, 86_400, NOW)).toThrow(TelegramAuthError);
    expect(() => verifyInitData(initData, 'other-token', 86_400, NOW)).toThrow(/امضای تلگرام/);
    expect(() => verifyInitData('auth_date=1&user=%7B%7D', BOT_TOKEN, 86_400, NOW)).toThrow(TelegramAuthError);
    const expired = signInitData({ auth_date: String(NOW - 90_000), user });
    expect(() => verifyInitData(expired, BOT_TOKEN, 86_400, NOW)).toThrow(/منقضی/);
  });
});
