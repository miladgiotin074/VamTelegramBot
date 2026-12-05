import type { PrismaClient } from '@prisma/client';
import { compareLoans, type ComparisonResult, type LoanInput } from '@vam/shared';
import { NotFoundError } from '../utils/errors.js';

export function createComparisonService(db: PrismaClient) {
  return {
    preview(offers: LoanInput[]): ComparisonResult {
      return compareLoans({ offers });
    },

    async list(userId: string) {
      const rows = await db.loanComparison.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      return rows.map((row) => ({
        id: row.id,
        createdAt: row.createdAt.toISOString(),
        result: row.offers as unknown as ComparisonResult,
      }));
    },

    async get(userId: string, id: string) {
      const row = await db.loanComparison.findFirst({ where: { id, userId } });
      if (!row) throw new NotFoundError('مقایسه پیدا نشد.');
      return { id: row.id, createdAt: row.createdAt.toISOString(), result: row.offers as unknown as ComparisonResult };
    },

    async create(userId: string, offers: LoanInput[]) {
      const result = compareLoans({ offers });
      const row = await db.loanComparison.create({
        data: { userId, offers: result as unknown as object },
      });
      return { id: row.id, createdAt: row.createdAt.toISOString(), result };
    },

    async remove(userId: string, id: string) {
      const existing = await db.loanComparison.findFirst({ where: { id, userId } });
      if (!existing) throw new NotFoundError('مقایسه پیدا نشد.');
      await db.loanComparison.delete({ where: { id } });
    },
  };
}

export type ComparisonService = ReturnType<typeof createComparisonService>;
