import { planningInputSchema, type PlanningInput } from './schemas.js';

export type AffordabilityBand = 'comfortable' | 'manageable' | 'tight' | 'high' | 'unknown';

export interface PlanningResult {
  remainingBudget: number;
  installmentRatio: number | null;
  band: AffordabilityBand;
  bandLabel: string;
  explanation: string;
  disclaimer: string;
}

const DISCLAIMER =
  'این نتیجه یک برآورد آموزشی از بودجه ماهانه است. تأیید وام، اعتبارسنجی یا تشخیص رسمی بانک نیست و شرایط واقعی شعبه می‌تواند متفاوت باشد.';

export function evaluatePlanning(input: PlanningInput): PlanningResult {
  const parsed = planningInputSchema.parse(input);
  const obligations = parsed.existingInstallments + parsed.desiredInstallment;
  const remainingBudget = parsed.monthlyIncome - parsed.monthlyExpenses - obligations;
  const installmentRatio = parsed.monthlyIncome > 0 ? (obligations / parsed.monthlyIncome) * 100 : null;

  let band: AffordabilityBand = 'unknown';
  let bandLabel = 'نامشخص';
  let explanation = 'چون درآمد ماهانه صفر است، نسبت قسط به درآمد قابل محاسبه نیست.';

  if (installmentRatio !== null) {
    if (installmentRatio < 30) {
      band = 'comfortable';
      bandLabel = 'فشار کم';
      explanation = 'در این برآورد، مجموع اقساط کمتر از ۳۰ درصد درآمد ماهانه است.';
    } else if (installmentRatio < 40) {
      band = 'manageable';
      bandLabel = 'قابل بررسی';
      explanation = 'در این برآورد، مجموع اقساط بین ۳۰ تا ۴۰ درصد درآمد ماهانه است.';
    } else if (installmentRatio < 50) {
      band = 'tight';
      bandLabel = 'فشار نسبتاً بالا';
      explanation = 'در این برآورد، مجموع اقساط بین ۴۰ تا ۵۰ درصد درآمد ماهانه است.';
    } else {
      band = 'high';
      bandLabel = 'فشار بالا';
      explanation = 'در این برآورد، مجموع اقساط ۵۰ درصد یا بیشتر از درآمد ماهانه است.';
    }
  }

  return {
    remainingBudget,
    installmentRatio,
    band,
    bandLabel,
    explanation,
    disclaimer: DISCLAIMER,
  };
}
