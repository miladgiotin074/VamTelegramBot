import { describe, expect, it } from 'vitest';
import { annuityFactor, calculateLoan, compareLoans } from './loan.js';

describe('loan calculations', () => {
  it('matches the standard annuity factor', () => {
    expect(annuityFactor(0.01, 12)).toBeCloseTo(0.0888487887, 8);
    expect(annuityFactor(0, 10)).toBeCloseTo(0.1, 8);
  });

  it('splits a zero-interest loan into equal principal repayments', () => {
    const result = calculateLoan({
      loanAmount: 12_000_000,
      annualRate: 0,
      months: 12,
      initialPayment: 0,
      additionalFees: 0,
      mode: 'annuity',
    });

    expect(result.monthlyInstallment).toBe(1_000_000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalRepayment).toBe(12_000_000);
    expect(result.totalCost).toBe(12_000_000);
    expect(result.schedule).toHaveLength(12);
    expect(result.schedule.at(-1)?.remainingBalance).toBe(0);
    expect(result.schedule.reduce((sum, row) => sum + row.principalPart, 0)).toBe(12_000_000);
  });

  it('keeps the schedule balanced when the principal does not divide evenly', () => {
    const result = calculateLoan({
      loanAmount: 10_000_000,
      annualRate: 0,
      months: 3,
      initialPayment: 0,
      additionalFees: 500_000,
      mode: 'annuity',
    });

    expect(result.schedule.reduce((sum, row) => sum + row.principalPart, 0)).toBe(10_000_000);
    expect(result.schedule.at(-1)?.remainingBalance).toBe(0);
    expect(result.totalInterest).toBe(0);
    expect(result.totalCost).toBe(10_500_000);
  });

  it('reduces the financed principal by the initial payment and charges interest on the remainder', () => {
    const result = calculateLoan({
      loanAmount: 20_000_000,
      annualRate: 12,
      months: 12,
      initialPayment: 5_000_000,
      additionalFees: 0,
      mode: 'simple',
    });

    expect(result.financedPrincipal).toBe(15_000_000);
    expect(result.totalInterest).toBe(1_800_000);
    expect(result.totalRepayment).toBe(16_800_000);
    expect(result.totalCost).toBe(21_800_000);
    expect(result.schedule.reduce((sum, row) => sum + row.payment, 0)).toBe(16_800_000);
    expect(result.schedule.at(-1)?.remainingBalance).toBe(0);
  });

  it('builds a positive-interest annuity schedule that returns to a zero balance', () => {
    const result = calculateLoan({
      loanAmount: 1_000_000,
      annualRate: 12,
      months: 12,
      initialPayment: 0,
      additionalFees: 0,
      mode: 'annuity',
    });

    expect(result.monthlyInstallment).toBe(88_849);
    expect(result.totalInterest).toBeGreaterThan(0);
    expect(result.schedule).toHaveLength(12);
    expect(result.schedule.at(-1)?.remainingBalance).toBe(0);
    expect(result.schedule.reduce((sum, row) => sum + row.principalPart, 0)).toBe(1_000_000);
    expect(result.methodLabel).toContain('قسط ثابت');
  });

  it('rejects an initial payment that leaves nothing to finance', () => {
    expect(() =>
      calculateLoan({
        loanAmount: 5_000_000,
        annualRate: 18,
        months: 12,
        initialPayment: 5_000_000,
        additionalFees: 0,
        mode: 'annuity',
      }),
    ).toThrow(/پیش‌پرداخت/);
  });

  it('compares offers without naming a universally best loan', () => {
    const comparison = compareLoans({
      offers: [
        { loanAmount: 100_000_000, annualRate: 18, months: 12, initialPayment: 0, additionalFees: 0, mode: 'annuity' },
        { loanAmount: 100_000_000, annualRate: 18, months: 36, initialPayment: 0, additionalFees: 0, mode: 'annuity' },
        { loanAmount: 100_000_000, annualRate: 23, months: 24, initialPayment: 10_000_000, additionalFees: 2_000_000, mode: 'annuity' },
      ],
    });

    expect(comparison.offers).toHaveLength(3);
    expect(comparison).not.toHaveProperty('best');
    expect(comparison).not.toHaveProperty('bestIndex');
    expect(comparison.disclaimer).toContain('به معنای بهتر بودن مطلق');
    expect(comparison.lowestMonthlyIndex).toBeGreaterThanOrEqual(0);
    expect(comparison.lowestTotalCostIndex).toBeGreaterThanOrEqual(0);
  });
});
