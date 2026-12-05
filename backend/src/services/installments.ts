import { Prisma, type PrismaClient } from '@prisma/client';
import { buildInstallmentSchedule, installmentPlanPatchSchema, installmentPlanSchema, paymentPatchSchema, paymentWriteSchema } from '@vam/shared';
import { NotFoundError } from '../utils/errors.js';
import { dateFromIso, isoDate, money } from '../utils/http.js';

function toPayment(row: {
  id: string;
  amount: Prisma.Decimal;
  dueDate: Date;
  paidAt: Date | null;
  note: string | null;
}) {
  return {
    id: row.id,
    amount: money(row.amount),
    dueDate: isoDate(row.dueDate),
    paidAt: row.paidAt?.toISOString() ?? null,
    status: row.paidAt ? 'paid' as const : 'scheduled' as const,
    note: row.note ?? '',
  };
}

function toPlan(row: {
  id: string;
  title: string;
  note: string | null;
  createdAt: Date;
  payments: Array<{
    id: string;
    amount: Prisma.Decimal;
    dueDate: Date;
    paidAt: Date | null;
    note: string | null;
  }>;
}) {
  const payments = row.payments.map(toPayment);
  const paidCount = payments.filter((payment) => payment.status === 'paid').length;
  return {
    id: row.id,
    title: row.title,
    note: row.note ?? '',
    createdAt: row.createdAt.toISOString(),
    paidCount,
    totalCount: payments.length,
    payments,
  };
}

const includePayments = { payments: { orderBy: { dueDate: 'asc' as const } } };

export function createInstallmentService(db: PrismaClient) {
  return {
    async list(userId: string) {
      const rows = await db.installmentPlan.findMany({
        where: { userId },
        include: includePayments,
        orderBy: { createdAt: 'desc' },
      });
      return rows.map(toPlan);
    },

    async get(userId: string, id: string) {
      const row = await db.installmentPlan.findFirst({ where: { id, userId }, include: includePayments });
      if (!row) throw new NotFoundError('برنامه قسط پیدا نشد.');
      return toPlan(row);
    },

    async create(userId: string, input: unknown) {
      const parsed = installmentPlanSchema.parse(input);
      const schedule = buildInstallmentSchedule({
        amount: parsed.installmentAmount,
        count: parsed.count,
        firstDueDate: parsed.firstDueDate,
      });
      const row = await db.installmentPlan.create({
        data: {
          userId,
          title: parsed.title,
          note: parsed.note || null,
          payments: {
            create: schedule.map((item) => ({
              userId,
              amount: new Prisma.Decimal(item.amount),
              dueDate: dateFromIso(item.dueDate),
            })),
          },
        },
        include: includePayments,
      });
      return toPlan(row);
    },

    async update(userId: string, id: string, input: unknown) {
      const parsed = installmentPlanPatchSchema.parse(input);
      const existing = await db.installmentPlan.findFirst({ where: { id, userId } });
      if (!existing) throw new NotFoundError('برنامه قسط پیدا نشد.');
      const row = await db.installmentPlan.update({
        where: { id },
        data: {
          title: parsed.title,
          note: parsed.note === undefined ? undefined : parsed.note || null,
        },
        include: includePayments,
      });
      return toPlan(row);
    },

    async remove(userId: string, id: string) {
      const existing = await db.installmentPlan.findFirst({ where: { id, userId } });
      if (!existing) throw new NotFoundError('برنامه قسط پیدا نشد.');
      await db.installmentPlan.delete({ where: { id } });
    },

    async addPayment(userId: string, planId: string, input: unknown) {
      const plan = await db.installmentPlan.findFirst({ where: { id: planId, userId } });
      if (!plan) throw new NotFoundError('برنامه قسط پیدا نشد.');
      const parsed = paymentWriteSchema.parse(input);
      await db.installmentPayment.create({
        data: {
          planId,
          userId,
          amount: new Prisma.Decimal(parsed.amount),
          dueDate: dateFromIso(parsed.dueDate),
          note: parsed.note || null,
          paidAt: parsed.paid ? new Date() : null,
        },
      });
      return this.get(userId, planId);
    },

    async updatePayment(userId: string, planId: string, paymentId: string, input: unknown) {
      const parsed = paymentPatchSchema.parse(input);
      const payment = await db.installmentPayment.findFirst({ where: { id: paymentId, planId, userId } });
      if (!payment) throw new NotFoundError('قسط پیدا نشد.');
      await db.installmentPayment.update({
        where: { id: paymentId },
        data: {
          amount: parsed.amount === undefined ? undefined : new Prisma.Decimal(parsed.amount),
          dueDate: parsed.dueDate ? dateFromIso(parsed.dueDate) : undefined,
          note: parsed.note === undefined ? undefined : parsed.note || null,
          paidAt: parsed.paid === undefined ? undefined : parsed.paid ? payment.paidAt ?? new Date() : null,
        },
      });
      return this.get(userId, planId);
    },

    async removePayment(userId: string, planId: string, paymentId: string) {
      const payment = await db.installmentPayment.findFirst({ where: { id: paymentId, planId, userId } });
      if (!payment) throw new NotFoundError('قسط پیدا نشد.');
      await db.installmentPayment.delete({ where: { id: paymentId } });
      return this.get(userId, planId);
    },
  };
}

export type InstallmentService = ReturnType<typeof createInstallmentService>;
