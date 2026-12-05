import { z } from 'zod';

export const loanModes = ['annuity', 'simple'] as const;
export type LoanMode = (typeof loanModes)[number];

export const loanInputSchema = z
  .object({
    loanAmount: z
      .number({ invalid_type_error: 'مبلغ وام باید عدد باشد.' })
      .positive('مبلغ وام باید بیشتر از صفر باشد.')
      .max(1_000_000_000_000, 'مبلغ وام بیش از حد مجاز است.'),
    annualRate: z
      .number({ invalid_type_error: 'نرخ سود باید عدد باشد.' })
      .min(0, 'نرخ سود نمی‌تواند منفی باشد.')
      .max(100, 'نرخ سود بیشتر از ۱۰۰ درصد مجاز نیست.'),
    months: z
      .number({ invalid_type_error: 'مدت بازپرداخت باید عدد باشد.' })
      .int('مدت باید عدد صحیح ماه باشد.')
      .min(1, 'مدت حداقل یک ماه است.')
      .max(600, 'مدت حداکثر ۶۰۰ ماه است.'),
    initialPayment: z
      .number({ invalid_type_error: 'پیش‌پرداخت باید عدد باشد.' })
      .min(0, 'پیش‌پرداخت نمی‌تواند منفی باشد.')
      .default(0),
    additionalFees: z
      .number({ invalid_type_error: 'هزینه‌های جانبی باید عدد باشد.' })
      .min(0, 'هزینه‌های جانبی نمی‌تواند منفی باشد.')
      .default(0),
    mode: z.enum(loanModes, { errorMap: () => ({ message: 'روش محاسبه نامعتبر است.' }) }),
  })
  .superRefine((value, ctx) => {
    if (value.initialPayment >= value.loanAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['initialPayment'],
        message: 'پیش‌پرداخت باید کمتر از مبلغ وام باشد.',
      });
    }
  });

export type LoanInput = z.infer<typeof loanInputSchema>;

export const comparisonSchema = z.object({
  offers: z
    .array(loanInputSchema)
    .min(2, 'حداقل دو پیشنهاد برای مقایسه لازم است.')
    .max(3, 'حداکثر سه پیشنهاد قابل مقایسه است.'),
});

export type ComparisonInput = z.infer<typeof comparisonSchema>;

export const planningInputSchema = z.object({
  monthlyIncome: z
    .number({ invalid_type_error: 'درآمد ماهانه باید عدد باشد.' })
    .min(0, 'درآمد ماهانه نمی‌تواند منفی باشد.')
    .max(1_000_000_000_000, 'مبلغ درآمد بیش از حد مجاز است.'),
  monthlyExpenses: z
    .number({ invalid_type_error: 'هزینه ماهانه باید عدد باشد.' })
    .min(0, 'هزینه ماهانه نمی‌تواند منفی باشد.')
    .max(1_000_000_000_000, 'مبلغ هزینه بیش از حد مجاز است.'),
  existingInstallments: z
    .number({ invalid_type_error: 'اقساط فعلی باید عدد باشد.' })
    .min(0, 'اقساط فعلی نمی‌تواند منفی باشد.')
    .max(1_000_000_000_000, 'مبلغ اقساط بیش از حد مجاز است.'),
  desiredInstallment: z
    .number({ invalid_type_error: 'قسط مورد نظر باید عدد باشد.' })
    .min(0, 'قسط مورد نظر نمی‌تواند منفی باشد.')
    .max(1_000_000_000_000, 'مبلغ قسط بیش از حد مجاز است.'),
});

export type PlanningInput = z.infer<typeof planningInputSchema>;

export const installmentPlanSchema = z.object({
  title: z.string().trim().min(2, 'عنوان حداقل دو نویسه باشد.').max(80, 'عنوان بیش از حد طولانی است.'),
  installmentAmount: z
    .number({ invalid_type_error: 'مبلغ قسط باید عدد باشد.' })
    .positive('مبلغ قسط باید بیشتر از صفر باشد.')
    .max(1_000_000_000_000, 'مبلغ قسط بیش از حد مجاز است.'),
  count: z
    .number({ invalid_type_error: 'تعداد اقساط باید عدد باشد.' })
    .int('تعداد اقساط باید عدد صحیح باشد.')
    .min(1, 'حداقل یک قسط لازم است.')
    .max(360, 'حداکثر ۳۶۰ قسط مجاز است.'),
  firstDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ سررسید نامعتبر است.'),
  note: z.string().trim().max(300, 'یادداشت بیش از حد طولانی است.').optional().default(''),
});

export type InstallmentPlanInput = z.infer<typeof installmentPlanSchema>;

export const installmentPlanPatchSchema = z.object({
  title: z.string().trim().min(2, 'عنوان حداقل دو نویسه باشد.').max(80).optional(),
  note: z.string().trim().max(300).optional(),
});

export const paymentWriteSchema = z.object({
  amount: z.number().positive('مبلغ قسط باید بیشتر از صفر باشد.').max(1_000_000_000_000),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ سررسید نامعتبر است.'),
  note: z.string().trim().max(300).optional().default(''),
  paid: z.boolean().optional(),
});

export const paymentPatchSchema = paymentWriteSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'تغییری برای ذخیره وجود ندارد.',
});

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}
