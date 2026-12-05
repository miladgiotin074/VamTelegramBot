import { describe, expect, it } from 'vitest';
import { installmentPlanSchema, loanInputSchema, zodFieldErrors } from './schemas.js';

describe('input validation', () => {
  it('rejects negative rates, zero months, and unsafe amounts', () => {
    const result = loanInputSchema.safeParse({
      loanAmount: -1,
      annualRate: -5,
      months: 0,
      initialPayment: 0,
      additionalFees: -10,
      mode: 'annuity',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = zodFieldErrors(result.error);
      expect(fields.loanAmount).toBeTruthy();
      expect(fields.annualRate).toBeTruthy();
      expect(fields.months).toBeTruthy();
      expect(fields.additionalFees).toBeTruthy();
    }
  });

  it('accepts a jalali-backed installment plan and rejects an empty title', () => {
    expect(installmentPlanSchema.safeParse({
      title: 'وام مسکن',
      installmentAmount: 8_000_000,
      count: 12,
      firstDueDate: '2026-03-21',
      note: '',
    }).success).toBe(true);

    expect(installmentPlanSchema.safeParse({
      title: 'و',
      installmentAmount: 0,
      count: 1.5,
      firstDueDate: '21-03-2026',
    }).success).toBe(false);
  });
});
