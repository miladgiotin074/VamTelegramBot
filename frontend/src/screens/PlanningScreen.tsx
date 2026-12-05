import { useMemo, useState } from 'react';
import { formatPercent } from '@vam/shared';
import { Banner, Money, TextField } from '@/components/ui';
import { readPlanningForm } from '@/lib/forms';

export default function PlanningScreen() {
  const [values, setValues] = useState({
    monthlyIncome: '80000000',
    monthlyExpenses: '35000000',
    existingInstallments: '8000000',
    desiredInstallment: '12000000',
  });
  const form = useMemo(() => readPlanningForm(values), [values]);
  const set = (key: keyof typeof values) => (value: string) => setValues((current) => ({ ...current, [key]: value }));
  const ratioWidth = form.ok && form.result.installmentRatio !== null
    ? Math.min(100, form.result.installmentRatio)
    : 0;

  return (
    <div className="stack">
      {form.ok ? (
        <div className="card stack">
          <div className="between">
            <span className="tiny muted">برآورد فشار اقساط</span>
            <span className={`pill band-${form.result.band}`}>{form.result.bandLabel}</span>
          </div>
          <Money value={form.result.remainingBudget} caption="مانده بودجه ماهانه" />
          <div className="between">
            <span className="muted">نسبت اقساط به درآمد</span>
            <b><bdi>{form.result.installmentRatio === null ? 'نامشخص' : formatPercent(form.result.installmentRatio)}</bdi></b>
          </div>
          {form.result.installmentRatio !== null ? (
            <div className={`meter band-${form.result.band}`} aria-hidden="true"><span style={{ width: `${ratioWidth}%` }} /></div>
          ) : null}
          <p style={{ margin: 0 }}>{form.result.explanation}</p>
          <p className="note">{form.result.disclaimer}</p>
        </div>
      ) : <Banner tone="warning">{form.message}</Banner>}
      <TextField label="درآمد ماهانه" numeric grouped suffix="تومان" value={values.monthlyIncome} onChange={set('monthlyIncome')} />
      <TextField label="هزینه‌های ماهانه" numeric grouped suffix="تومان" value={values.monthlyExpenses} onChange={set('monthlyExpenses')} />
      <TextField label="اقساط فعلی" numeric grouped suffix="تومان" value={values.existingInstallments} onChange={set('existingInstallments')} />
      <TextField label="قسط جدید مورد نظر" numeric grouped suffix="تومان" value={values.desiredInstallment} onChange={set('desiredInstallment')} />
    </div>
  );
}
