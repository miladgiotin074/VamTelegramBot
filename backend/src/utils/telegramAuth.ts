import crypto from 'node:crypto';

export class TelegramAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TelegramAuthError';
  }
}

export interface VerifiedTelegramUser {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  languageCode?: string;
  photoUrl?: string;
}

export function verifyInitData(
  initData: string,
  botToken: string,
  maxAgeSeconds: number,
  nowSeconds = Math.floor(Date.now() / 1000),
): VerifiedTelegramUser {
  if (!botToken) throw new TelegramAuthError('پیکربندی ربات ناقص است.');

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) {
    throw new TelegramAuthError('امضای تلگرام نامعتبر است.');
  }
  params.delete('hash');

  const authDateRaw = params.get('auth_date');
  const authDate = Number(authDateRaw);
  if (!authDateRaw || !Number.isFinite(authDate)) {
    throw new TelegramAuthError('زمان ورود نامعتبر است.');
  }
  if (authDate > nowSeconds + 60 || nowSeconds - authDate > maxAgeSeconds) {
    throw new TelegramAuthError('نشست تلگرام منقضی شده است. برنامه را دوباره باز کنید.');
  }

  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calculated = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  const actual = Buffer.from(calculated, 'hex');
  const expected = Buffer.from(hash.toLowerCase(), 'hex');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    throw new TelegramAuthError('امضای تلگرام نامعتبر است.');
  }

  const userRaw = params.get('user');
  if (!userRaw) throw new TelegramAuthError('هویت کاربر تلگرام یافت نشد.');

  let user: Record<string, unknown>;
  try {
    user = JSON.parse(userRaw) as Record<string, unknown>;
  } catch {
    throw new TelegramAuthError('هویت کاربر تلگرام نامعتبر است.');
  }

  const id = Number(user.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new TelegramAuthError('شناسه کاربر تلگرام نامعتبر است.');
  }
  if (typeof user.first_name !== 'string' || user.first_name.trim().length === 0) {
    throw new TelegramAuthError('نام کاربر تلگرام نامعتبر است.');
  }

  return {
    id,
    firstName: user.first_name,
    lastName: typeof user.last_name === 'string' ? user.last_name : undefined,
    username: typeof user.username === 'string' ? user.username : undefined,
    languageCode: typeof user.language_code === 'string' ? user.language_code : undefined,
    photoUrl: typeof user.photo_url === 'string' ? user.photo_url : undefined,
  };
}
