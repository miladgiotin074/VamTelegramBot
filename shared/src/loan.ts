import { roundMoney } from './money.js';
import { loanInputSchema, comparisonSchema, type LoanInput, type LoanMode } from './schemas.js';

export interface ScheduleRow {
  installmentNumber: number;
  payment: number;
  principalPart: number;
  interestPart: number;
  remainingBalance: number;
}

export interface LoanResult {
  mode: LoanMode;
  methodLabel: string;
  methodExplanation: string;
  loanAmount: number;
  annualRate: number;
  months: number;
  initialPayment: number;
  additionalFees: number;
  financedPrincipal: number;
  monthlyInstallment: number;
  totalRepayment: number;
  totalInterest: number;
  totalCost: number;
  schedule: ScheduleRow[];
}

export interface ComparedOffer extends LoanResult {
  index: number;
}

export interface ComparisonResult {
  offers: ComparedOffer[];
  lowestMonthlyIndex: number;
  lowestTotalCostIndex: number;
  lowestInterestIndex: number;
  disclaimer: string;
}

const METHOD_COPY: Record<LoanMode, { label: string; explanation: string }> = {
  annuity: {
    label: 'قسط ثابت (اقساط یکنواخت)',
    explanation:
      'در این روش، مبلغ قسط ماهانه با فرمول اقساط یکنواخت محاسبه می‌شود. سود هر قسط بر مانده اصل وام است و سهم اصل در قسط‌های بعدی بیشتر می‌شود. مبالغ به تومان گرد می‌شوند و به همین دلیل قسط آخر ممکن است چند تومان تفاوت داشته باشد.',
  },
  simple: {
    label: 'سود ساده',
    explanation:
      'در این روش، سود کل برابر است با اصل وام ضربدر نرخ سالانه ضربدر مدت بر حسب سال. سود و اصل روی تعداد ماه‌ها تقسیم می‌شود. این روش با اقساط یکنواخت بانکی یکی نیست و فقط برای مقایسه آموزشی نمایش داده می‌شود.',
  },
};

export function annuityFactor(monthlyRate: number, months: number): number {
  if (monthlyRate === 0) return 1 / months;
  const growth = (1 + monthlyRate) ** months;
  return (monthlyRate * growth) / (growth - 1);
}

function distribute(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  let remainder = total - base * parts;
  return Array.from({ length: parts }, () => {
    if (remainder > 0) {
      remainder -= 1;
      return base + 1;
    }
    return base;
  });
}

function buildAnnuitySchedule(principal: number, monthlyRate: number, months: number): ScheduleRow[] {
  const regularPayment = monthlyRate === 0
    ? roundMoney(principal / months)
    : roundMoney(principal * annuityFactor(monthlyRate, months));

  let balance = principal;
  const rows: ScheduleRow[] = [];

  for (let index = 1; index <= months; index += 1) {
    const interestPart = monthlyRate === 0 ? 0 : roundMoney(balance * monthlyRate);
    let principalPart = regularPayment - interestPart;
    if (index === months || principalPart > balance || principalPart < 0) {
      principalPart = balance;
    }
    const payment = principalPart + interestPart;
    balance -= principalPart;
    rows.push({
      installmentNumber: index,
      payment,
      principalPart,
      interestPart,
      remainingBalance: balance,
    });
  }

  return rows;
}

function buildSimpleSchedule(principal: number, annualRate: number, months: number): ScheduleRow[] {
  const totalInterest = roundMoney(principal * (annualRate / 100) * (months / 12));
  const totalRepayment = principal + totalInterest;
  const payments = distribute(totalRepayment, months);
  const interests = distribute(totalInterest, months);
  let balance = principal;

  return payments.map((payment, index) => {
    const interestPart = interests[index] ?? 0;
    const principalPart = payment - interestPart;
    balance -= principalPart;
    return {
      installmentNumber: index + 1,
      payment,
      principalPart,
      interestPart,
      remainingBalance: balance,
    };
  });
}

export function calculateLoan(input: LoanInput): LoanResult {
  const parsed = loanInputSchema.parse(input);
  const financedPrincipal = roundMoney(parsed.loanAmount - parsed.initialPayment);
  const initialPayment = roundMoney(parsed.initialPayment);
  const additionalFees = roundMoney(parsed.additionalFees);
  const monthlyRate = parsed.annualRate / 100 / 12;
  const schedule = parsed.mode === 'annuity'
    ? buildAnnuitySchedule(financedPrincipal, monthlyRate, parsed.months)
    : buildSimpleSchedule(financedPrincipal, parsed.annualRate, parsed.months);

  const totalRepayment = schedule.reduce((sum, row) => sum + row.payment, 0);
  const totalInterest = schedule.reduce((sum, row) => sum + row.interestPart, 0);
  const copy = METHOD_COPY[parsed.mode];

  return {
    mode: parsed.mode,
    methodLabel: copy.label,
    methodExplanation: copy.explanation,
    loanAmount: roundMoney(parsed.loanAmount),
    annualRate: parsed.annualRate,
    months: parsed.months,
    initialPayment,
    additionalFees,
    financedPrincipal,
    monthlyInstallment: schedule[0]?.payment ?? 0,
    totalRepayment,
    totalInterest,
    totalCost: totalRepayment + additionalFees + initialPayment,
    schedule,
  };
}

function indexOfMin(values: number[]): number {
  return values.reduce((best, value, index, all) => (value < all[best]! ? index : best), 0);
}

export function compareLoans(input: { offers: LoanInput[] }): ComparisonResult {
  const parsed = comparisonSchema.parse(input);
  const offers = parsed.offers.map((offer, index) => ({ index, ...calculateLoan(offer) }));
  return {
    offers,
    lowestMonthlyIndex: indexOfMin(offers.map((offer) => offer.monthlyInstallment)),
    lowestTotalCostIndex: indexOfMin(offers.map((offer) => offer.totalCost)),
    lowestInterestIndex: indexOfMin(offers.map((offer) => offer.totalInterest)),
    disclaimer:
      'این مقایسه فقط اختلاف عددی همین ورودی‌های فرضی را نشان می‌دهد. کمتر بودن قسط یا سود به معنای بهتر بودن مطلق یک وام نیست؛ مدت، شرایط قرارداد و توان پرداخت شما هم تعیین‌کننده است.',
  };
}
