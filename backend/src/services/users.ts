import type { PrismaClient } from '@prisma/client';
import type { AuthUser } from '../types.js';
import type { VerifiedTelegramUser } from '../utils/telegramAuth.js';

function toAuthUser(user: {
  id: string;
  telegramId: bigint;
  firstName: string;
  lastName: string | null;
  username: string | null;
  languageCode: string | null;
}): AuthUser {
  return {
    id: user.id,
    telegramId: user.telegramId.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    languageCode: user.languageCode,
  };
}

export function createUserService(db: PrismaClient) {
  return {
    async upsertTelegramUser(telegramUser: VerifiedTelegramUser): Promise<AuthUser> {
      const user = await db.user.upsert({
        where: { telegramId: BigInt(telegramUser.id) },
        create: {
          telegramId: BigInt(telegramUser.id),
          firstName: telegramUser.firstName,
          lastName: telegramUser.lastName,
          username: telegramUser.username,
          languageCode: telegramUser.languageCode,
          photoUrl: telegramUser.photoUrl,
        },
        update: {
          firstName: telegramUser.firstName,
          lastName: telegramUser.lastName,
          username: telegramUser.username,
          languageCode: telegramUser.languageCode,
          photoUrl: telegramUser.photoUrl,
        },
      });
      return toAuthUser(user);
    },

    async upsertDevUser(telegramId: string): Promise<AuthUser> {
      const user = await db.user.upsert({
        where: { telegramId: BigInt(telegramId) },
        create: {
          telegramId: BigInt(telegramId),
          firstName: 'کاربر توسعه',
          languageCode: 'fa',
        },
        update: {},
      });
      return toAuthUser(user);
    },
  };
}

export type UserService = ReturnType<typeof createUserService>;
