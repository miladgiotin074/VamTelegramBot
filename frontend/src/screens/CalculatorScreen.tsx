import { useMemo, useState } from 'react';
import { formatToman, toPersianDigits, type LoanMode } from '@vam/shared';
import { Banner, BottomSheet, Button, ChoiceRow, Disclosure, Money, Segmented, StatGrid, TextField } from '@/components/ui';
import { readLoanForm, type LoanFormValues } from '@/lib/forms';
import { errorText, useServices } from '@/lib/services';
import { useSaveMainButton } from '@/hooks/useMainButton';

const initial: LoanFormValues = {
  loanAmount: '200000000',
  annualRate: '18',
  months: '36',
  initialPayment: '0',
  additionalFees: '0',
};

export default function CalculatorScreen() {
  const { api, toast } = useServices();
  const [mode, setMode] = useState<LoanMode>('annuity');
  const [values, setValues] = useState<LoanFormValues>(initial);
  const [sheet, setSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const form = useMemo(() => readLoanForm(values, mode), [mode, values]);
  const set = (key: keyof LoanFormValues) => (value: string) => setValues((current) => ({ ...current, [key]: value }));

  const save = async () => {
    if (!form.ok || saving) return;
    setSaving(true);
    try {
      await api('/api/calculations', {
        body: {
          ...form.result,
          mode: form.result.mode,
          loanAmount: form.result.loanAmount,
          annualRate: form.result.annualRate,
          months: form.result.months,
          initialPayment: form.result.initialPayment,
          additionalFees: form.result.additionalFees,
        },
      });
      toast('محاسبه در تاریخچه ذخیره شد.');
    } catch (error) {
      toast(errorText(error), 'error');
    } finally {
      setSaving(false);
    }
  };

  const nativeSave = useSaveMainButton({
    visible: form.ok,
    loading: saving,
    text: 'ذخیره محاسبه',
    onClick: () => { void save(); },
  });

  const extras = [
    values.initialPayment !== '0' ? `پیش‌پرداخت ${formatToman(form.ok ? form.result.initialPayment : 0)}` : '',
    values.additionalFees !== '0' ? `هزینه جانبی ${formatToman(form.ok ? form.result.additionalFees : 0)}` : '',
  ].filter(Boolean).join(' · ');

  return (
    <div className="stack">
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'annuity', label: 'قسط ثابت' },
          { value: 'simple', label: 'سود ساده' },
        ]}
      />
      {form.ok ? (
        <div className="card stack">
          <Money value={form.result.monthlyInstallment} caption="قسط ماهانه" />
          <StatGrid items={[
            { label: 'اصل محاسبه‌شده', value: formatToman(form.result.financedPrincipal) },
            { label: 'مجموع سود', value: formatToman(form.result.totalInterest) },
            { label: 'مجموع بازپرداخت', value: formatToman(form.result.totalRepayment) },
            { label: 'هزینه کل', value: formatToman(form.result.totalCost) },
          ]} />
          <p className="note">{form.result.methodLabel}. {form.result.methodExplanation}</p>
          <Button variant="secondary" onClick={() => setSheet(true)}>جدول اقساط</Button>
        </div>
      ) : null}
      <div className="tight">
        <TextField label="مبلغ وام" numeric grouped suffix="تومان" value={values.loanAmount} onChange={set('loanAmount')} error={form.ok ? undefined : form.fields.loanAmount} />
        <ChoiceRow
          value={values.loanAmount}
          onChange={set('loanAmount')}
          options={[
            { value: '100000000', label: '۱۰۰ میلیون' },
            { value: '200000000', label: '۲۰۰ میلیون' },
            { value: '500000000', label: '۵۰۰ میلیون' },
          ]}
        />
      </div>
      <TextField label="نرخ سود سالانه" numeric suffix="٪" value={values.annualRate} onChange={set('annualRate')} error={form.ok ? undefined : form.fields.annualRate} hint="درصد سالانه، نه نرخ ماهانه" />
      <div className="tight">
        <TextField label="مدت بازپرداخت" numeric suffix="ماه" value={values.months} onChange={set('months')} error={form.ok ? undefined : form.fields.months} />
        <ChoiceRow
          value={values.months}
          onChange={set('months')}
          options={['12', '24', '36', '48', '60'].map((months) => ({ value: months, label: `${toPersianDigits(months)} ماه` }))}
        />
      </div>
      <Disclosure title="پیش‌پرداخت و هزینه جانبی" subtitle={extras || 'اختیاری؛ روی قسط و هزینه کل اثر می‌گذارد'}>
        <TextField label="پیش‌پرداخت" numeric grouped suffix="تومان" value={values.initialPayment} onChange={set('initialPayment')} error={form.ok ? undefined : form.fields.initialPayment} hint="از مبلغ وام کم می‌شود" />
        <TextField label="هزینه‌های جانبی" numeric grouped suffix="تومان" value={values.additionalFees} onChange={set('additionalFees')} error={form.ok ? undefined : form.fields.additionalFees} hint="خارج از مبلغ قسط محاسبه می‌شود" />
      </Disclosure>
      <p className="note">عددها مثال فرضی هستند. نرخ و هزینه‌ها را از پیشنهاد همان وام‌دهنده وارد کنید.</p>
      {!form.ok ? <Banner tone="warning">{form.message}</Banner> : null}
      {nativeSave ? null : <Button disabled={!form.ok || saving} onClick={() => { void save(); }}>{saving ? 'در حال ذخیره' : 'ذخیره محاسبه'}</Button>}
      <BottomSheet open={sheet && form.ok} title="جدول اقساط" onClose={() => setSheet(false)}>
        {form.ok ? form.result.schedule.map((row) => (
          <div className="schedule-row" key={row.installmentNumber}>
            <div className="between">
              <strong>قسط {toPersianDigits(row.installmentNumber)}</strong>
              <bdi>{formatToman(row.payment)}</bdi>
            </div>
            <p className="muted tiny" style={{ margin: '4px 0 0' }}>
              اصل {formatToman(row.principalPart)} · سود {formatToman(row.interestPart)} · مانده {formatToman(row.remainingBalance)}
            </p>
          </div>
        )) : null}
      </BottomSheet>
    </div>
  );
}
