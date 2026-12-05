import type { Prisma } from '@prisma/client';

type DecimalLike = Prisma.Decimal | number | string | bigint;

export function money(value: DecimalLike): number {
  return Number(value);
}

export function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function dateFromIso(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}
