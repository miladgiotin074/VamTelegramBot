import { Prisma, type PrismaClient } from '@prisma/client';
import { calculateLoan, type LoanInput, type LoanResult } from '@vam/shared';
import { NotFoundError } from '../utils/errors.js';
import { money } from '../utils/http.js';

function decimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function toCalculationDto(row: {
  id: string;
  mode: string;
  loanAmount: Prisma.Decimal;
  annualRate: Prisma.Decimal;
  months: number;
  initialPayment: Prisma.Decimal;
  additionalFees: Prisma.Decimal;
  monthlyInstallment: Prisma.Decimal;
  totalRepayment: Prisma.Decimal;
  totalInterest: Prisma.Decimal;
  totalCost: Prisma.Decimal;
  createdAt: Date;
}) {
  return {
    id: row.id,
    mode: row.mode,
    loanAmount: money(row.loanAmount),
    annualRate: money(row.annualRate),
    months: row.months,
    initialPayment: money(row.initialPayment),
    additionalFees: money(row.additionalFees),
    monthlyInstallment: money(row.monthlyInstallment),
    totalRepayment: money(row.totalRepayment),
    totalInterest: money(row.totalInterest),
    totalCost: money(row.totalCost),
    createdAt: row.createdAt.toISOString(),
  };
}

export function createCalculationService(db: PrismaClient) {
  return {
    preview(input: LoanInput): LoanResult {
      return calculateLoan(input);
    },

    async list(userId: string) {
      const rows = await db.calculationHistory.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      return rows.map(toCalculationDto);
    },

    async get(userId: string, id: string) {
      const row = await db.calculationHistory.findFirst({ where: { id, userId } });
      if (!row) throw new NotFoundError('محاسبه پیدا نشد.');
      return toCalculationDto(row);
    },

    async create(userId: string, input: LoanInput) {
      const result = calculateLoan(input);
      const row = await db.calculationHistory.create({
        data: {
          userId,
          mode: result.mode,
          loanAmount: decimal(result.loanAmount),
          annualRate: decimal(result.annualRate),
          months: result.months,
          initialPayment: decimal(result.initialPayment),
          additionalFees: decimal(result.additionalFees),
          monthlyInstallment: decimal(result.monthlyInstallment),
          totalRepayment: decimal(result.totalRepayment),
          totalInterest: decimal(result.totalInterest),
          totalCost: decimal(result.totalCost),
        },
      });
      return { ...toCalculationDto(row), methodLabel: result.methodLabel, methodExplanation: result.methodExplanation, schedule: result.schedule };
    },

    async remove(userId: string, id: string) {
      const existing = await db.calculationHistory.findFirst({ where: { id, userId } });
      if (!existing) throw new NotFoundError('محاسبه پیدا نشد.');
      await db.calculationHistory.delete({ where: { id } });
    },
  };
}

export type CalculationService = ReturnType<typeof createCalculationService>;
