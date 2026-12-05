import { describe, expect, it } from 'vitest';
import { evaluatePlanning } from './planning.js';

describe('financial planning', () => {
  it('estimates remaining budget and installment pressure', () => {
    const comfortable = evaluatePlanning({
      monthlyIncome: 100_000_000,
      monthlyExpenses: 40_000_000,
      existingInstallments: 10_000_000,
      desiredInstallment: 10_000_000,
    });
    expect(comfortable.remainingBudget).toBe(40_000_000);
    expect(comfortable.installmentRatio).toBe(20);
    expect(comfortable.band).toBe('comfortable');
    expect(comfortable.disclaimer).toContain('اعتبارسنجی');

    const high = evaluatePlanning({
      monthlyIncome: 50_000_000,
      monthlyExpenses: 20_000_000,
      existingInstallments: 15_000_000,
      desiredInstallment: 15_000_000,
    });
    expect(high.band).toBe('high');
    expect(high.remainingBudget).toBe(0);
  });

  it('does not invent a ratio when income is zero', () => {
    const result = evaluatePlanning({
      monthlyIncome: 0,
      monthlyExpenses: 0,
      existingInstallments: 0,
      desiredInstallment: 2_000_000,
    });
    expect(result.installmentRatio).toBeNull();
    expect(result.band).toBe('unknown');
    expect(result.remainingBudget).toBe(-2_000_000);
  });
});
