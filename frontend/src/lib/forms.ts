import {
  calculateLoan,
  evaluatePlanning,
  loanInputSchema,
  parseLocalizedNumber,
  planningInputSchema,
  zodFieldErrors,
  type LoanMode,
  type LoanResult,
  type PlanningResult,
} from '@vam/shared';

export interface LoanFormValues {
  loanAmount: string;
  annualRate: string;
  months: string;
  initialPayment: string;
  additionalFees: string;
}

type FormFailure = { ok: false; message: string; fields: Record<string, string> };

export function readLoanForm(values: LoanFormValues, mode: LoanMode): { ok: true; result: LoanResult } | FormFailure {
  const loanAmount = parseLocalizedNumber(values.loanAmount);
  const annualRate = parseLocalizedNumber(values.annualRate);
  const months = parseLocalizedNumber(values.months);
  const initialPayment = parseLocalizedNumber(values.initialPayment || '0');
  const additionalFees = parseLocalizedNumber(values.additionalFees || '0');
  if ([loanAmount, annualRate, months, initialPayment, additionalFees].some((value) => value === null)) {
    return { ok: false, message: 'همه عددها را کامل وارد کنید.', fields: {} };
  }
  const parsed = loanInputSchema.safeParse({
    loanAmount,
    annualRate,
    months: Math.trunc(months ?? 0),
    initialPayment,
    additionalFees,
    mode,
  });
  if (!parsed.success) {
    const fields = zodFieldErrors(parsed.error);
    return { ok: false, message: Object.values(fields)[0] ?? 'اطلاعات وام نامعتبر است.', fields };
  }
  return { ok: true, result: calculateLoan(parsed.data) };
}

export function readPlanningForm(values: {
  monthlyIncome: string;
  monthlyExpenses: string;
  existingInstallments: string;
  desiredInstallment: string;
}): { ok: true; result: PlanningResult } | FormFailure {
  const monthlyIncome = parseLocalizedNumber(values.monthlyIncome);
  const monthlyExpenses = parseLocalizedNumber(values.monthlyExpenses);
  const existingInstallments = parseLocalizedNumber(values.existingInstallments);
  const desiredInstallment = parseLocalizedNumber(values.desiredInstallment);
  if ([monthlyIncome, monthlyExpenses, existingInstallments, desiredInstallment].some((value) => value === null)) {
    return { ok: false, message: 'همه مبلغ‌ها را وارد کنید.', fields: {} };
  }
  const parsed = planningInputSchema.safeParse({
    monthlyIncome,
    monthlyExpenses,
    existingInstallments,
    desiredInstallment,
  });
  if (!parsed.success) {
    const fields = zodFieldErrors(parsed.error);
    return { ok: false, message: Object.values(fields)[0] ?? 'اطلاعات بودجه نامعتبر است.', fields };
  }
  return { ok: true, result: evaluatePlanning(parsed.data) };
}
