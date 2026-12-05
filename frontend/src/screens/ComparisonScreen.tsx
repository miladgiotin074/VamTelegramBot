import { useMemo, useState } from 'react';
import { compareLoans, formatToman, toPersianDigits } from '@vam/shared';
import { Banner, Button, Disclosure, TextField } from '@/components/ui';
import { readLoanForm, type LoanFormValues } from '@/lib/forms';
import { errorText, useServices } from '@/lib/services';
import { useSaveMainButton } from '@/hooks/useMainButton';

const blank = (): LoanFormValues => ({
  loanAmount: '100000000',
  annualRate: '18',
  months: '24',
  initialPayment: '0',
  additionalFees: '0',
});

export default function ComparisonScreen() {
  const { api, toast } = useServices();
  const [offers, setOffers] = useState<LoanFormValues[]>([blank(), { ...blank(), months: '36', annualRate: '20' }]);
  const [saving, setSaving] = useState(false);
  const parsed = useMemo(() => offers.map((offer) => readLoanForm(offer, 'annuity')), [offers]);
  const ready = parsed.every((item) => item.ok);
  const comparison = ready
    ? compareLoans({ offers: parsed.flatMap((item) => (item.ok ? [{
      loanAmount: item.result.loanAmount,
      annualRate: item.result.annualRate,
      months: item.result.months,
      initialPayment: item.result.initialPayment,
      additionalFees: item.result.additionalFees,
      mode: item.result.mode,
    }] : [])) })
    : null;

  const update = (index: number, key: keyof LoanFormValues, value: string) => {
    setOffers((current) => current.map((offer, offerIndex) => offerIndex === index ? { ...offer, [key]: value } : offer));
  };

  const save = async () => {
    if (!comparison || saving) return;
    setSaving(true);
    try {
      await api('/api/comparisons', {
        body: {
          offers: comparison.offers.map((offer) => ({
            loanAmount: offer.loanAmount,
            annualRate: offer.annualRate,
            months: offer.months,
            initialPayment: offer.initialPayment,
            additionalFees: offer.additionalFees,
            mode: offer.mode,
          })),
        },
      });
      toast('مقایسه ذخیره شد.');
    } catch (error) {
      toast(errorText(error), 'error');
    } finally {
      setSaving(false);
    }
  };

  const nativeSave = useSaveMainButton({
    visible: Boolean(comparison),
    loading: saving,
    text: 'ذخیره مقایسه',
    onClick: () => { void save(); },
  });

  return (
    <div className="stack">
      {comparison ? (
        <div className="stack">
          {comparison.offers.map((offer) => {
            const marks = [
              offer.index === comparison.lowestMonthlyIndex ? 'کمترین قسط' : '',
              offer.index === comparison.lowestTotalCostIndex ? 'کمترین هزینه کل' : '',
              offer.index === comparison.lowestInterestIndex ? 'کمترین سود' : '',
            ].filter(Boolean);
            return (
              <div className="card compare-line" key={offer.index}>
                <div className="between">
                  <span className="tiny muted">پیشنهاد {toPersianDigits(offer.index + 1)}</span>
                  {marks.length > 0 ? (
                    <span className="pills">{marks.map((mark) => <span className="pill" key={mark}>{mark}</span>)}</span>
                  ) : null}
                </div>
                <strong className="compare-amount"><bdi>{formatToman(offer.monthlyInstallment)}</bdi></strong>
                <div className="mini-metrics">
                  <span><small>هزینه کل</small><bdi>{formatToman(offer.totalCost)}</bdi></span>
                  <span><small>سود</small><bdi>{formatToman(offer.totalInterest)}</bdi></span>
                  <span><small>بازپرداخت</small><bdi>{formatToman(offer.totalRepayment)}</bdi></span>
                </div>
              </div>
            );
          })}
          <Banner>{comparison.disclaimer}</Banner>
        </div>
      ) : (
        <Banner>هر پیشنهاد با روش قسط ثابت حساب می‌شود. کمتر بودن یک عدد به معنای بهتر بودن مطلق آن وام نیست.</Banner>
      )}
      {offers.map((offer, index) => {
        const result = parsed[index];
        return (
          <div className="card stack" key={index}>
            <strong>پیشنهاد {toPersianDigits(index + 1)}</strong>
            <TextField label="مبلغ وام" numeric grouped suffix="تومان" value={offer.loanAmount} onChange={(value) => update(index, 'loanAmount', value)} />
            <TextField label="نرخ سود سالانه" numeric suffix="٪" value={offer.annualRate} onChange={(value) => update(index, 'annualRate', value)} />
            <TextField label="مدت" numeric suffix="ماه" value={offer.months} onChange={(value) => update(index, 'months', value)} />
            <Disclosure title="پیش‌پرداخت و هزینه جانبی" subtitle="اختیاری">
              <TextField label="پیش‌پرداخت" numeric grouped suffix="تومان" value={offer.initialPayment} onChange={(value) => update(index, 'initialPayment', value)} />
              <TextField label="هزینه جانبی" numeric grouped suffix="تومان" value={offer.additionalFees} onChange={(value) => update(index, 'additionalFees', value)} />
            </Disclosure>
            {result && !result.ok ? <Banner tone="warning">{result.message}</Banner> : null}
          </div>
        );
      })}
      {offers.length < 3 ? <Button variant="secondary" onClick={() => setOffers((current) => [...current, blank()])}>افزودن پیشنهاد سوم</Button> : null}
      {offers.length === 3 ? <Button variant="ghost" onClick={() => setOffers((current) => current.slice(0, 2))}>حذف پیشنهاد سوم</Button> : null}
      {nativeSave ? null : <Button disabled={!comparison || saving} onClick={() => { void save(); }}>ذخیره مقایسه</Button>}
    </div>
  );
}
