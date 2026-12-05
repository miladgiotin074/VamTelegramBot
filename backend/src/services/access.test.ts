import { Prisma, type PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '../utils/errors.js';
import { createArticleService } from './articles.js';
import { createCalculationService } from './calculations.js';
import { createInstallmentService } from './installments.js';

function calculationRow(userId: string) {
  return {
    id: 'calc-1',
    userId,
    mode: 'annuity',
    loanAmount: new Prisma.Decimal(12_000_000),
    annualRate: new Prisma.Decimal(0),
    months: 12,
    initialPayment: new Prisma.Decimal(0),
    additionalFees: new Prisma.Decimal(0),
    monthlyInstallment: new Prisma.Decimal(1_000_000),
    totalRepayment: new Prisma.Decimal(12_000_000),
    totalInterest: new Prisma.Decimal(0),
    totalCost: new Prisma.Decimal(12_000_000),
    createdAt: new Date('2026-03-21T00:00:00.000Z'),
  };
}

describe('user data access control', () => {
  it('returns a calculation only to its owner and stores the authenticated user id', async () => {
    const db = {
      calculationHistory: {
        findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) => (
          where.userId === 'user-a' && where.id === 'calc-1' ? calculationRow('user-a') : null
        )),
        create: vi.fn(async ({ data }: { data: { userId: string } }) => calculationRow(data.userId)),
        findMany: vi.fn(async () => []),
        delete: vi.fn(),
      },
    } as unknown as PrismaClient;

    const service = createCalculationService(db);
    await expect(service.get('user-b', 'calc-1')).rejects.toBeInstanceOf(NotFoundError);
    const saved = await service.create('user-a', {
      loanAmount: 12_000_000,
      annualRate: 0,
      months: 12,
      initialPayment: 0,
      additionalFees: 0,
      mode: 'annuity',
    });
    expect(saved).not.toHaveProperty('userId');
    expect(db.calculationHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: 'user-a', totalInterest: new Prisma.Decimal(0) }),
    }));
  });

  it('does not expose another user installment or mark it paid', async () => {
    const db = {
      installmentPlan: {
        findFirst: vi.fn(async ({ where }: { where: { userId: string } }) => (
          where.userId === 'user-a' ? { id: 'plan-1', userId: 'user-a', payments: [] } : null
        )),
        findMany: vi.fn(async () => []),
      },
      installmentPayment: {
        findFirst: vi.fn(async () => null),
        update: vi.fn(),
      },
    } as unknown as PrismaClient;

    const service = createInstallmentService(db);
    await expect(service.get('user-b', 'plan-1')).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.updatePayment('user-b', 'plan-1', 'pay-1', { paid: true })).rejects.toBeInstanceOf(NotFoundError);
    expect(db.installmentPayment.update).not.toHaveBeenCalled();
  });

  it('passes search text as a bound filter instead of building SQL', async () => {
    const hostile = "وام' OR 1=1 --";
    const findMany = vi.fn(async () => []);
    const db = {
      educationalArticle: { findMany, findFirst: vi.fn() },
    } as unknown as PrismaClient;

    await createArticleService(db).list(hostile);
    expect(findMany).toHaveBeenNthCalledWith(1, expect.objectContaining({
      where: expect.objectContaining({
        OR: expect.arrayContaining([
          { title: { contains: hostile, mode: 'insensitive' } },
        ]),
      }),
    }));
  });
});
