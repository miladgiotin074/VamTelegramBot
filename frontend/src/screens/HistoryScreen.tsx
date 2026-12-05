import { useEffect, useState } from 'react';
import { formatToman, toPersianDigits, type ComparisonResult, type LoanMode } from '@vam/shared';
import { Banner, Dialog, EmptyState, Segmented, SkeletonLines } from '@/components/ui';
import { errorText, useServices } from '@/lib/services';

interface CalculationItem {
  id: string;
  mode: LoanMode;
  monthlyInstallment: number;
  totalCost: number;
  months: number;
}

interface ComparisonItem {
  id: string;
  result: ComparisonResult;
}

export default function HistoryScreen() {
  const { api, toast } = useServices();
  const [tab, setTab] = useState<'calculations' | 'comparisons'>('calculations');
  const [calculations, setCalculations] = useState<CalculationItem[] | null>(null);
  const [comparisons, setComparisons] = useState<ComparisonItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ kind: 'calculations' | 'comparisons'; id: string } | null>(null);

  const load = async () => {
    try {
      const [calcResponse, comparisonResponse] = await Promise.all([
        api<{ items: CalculationItem[] }>('/api/calculations'),
        api<{ items: ComparisonItem[] }>('/api/comparisons'),
      ]);
      setCalculations(calcResponse.items);
      setComparisons(comparisonResponse.items);
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  useEffect(() => { void load(); }, [api]);

  const remove = async () => {
    if (!pendingDelete) return;
    try {
      await api(`/api/${pendingDelete.kind}/${pendingDelete.id}`, { method: 'DELETE' });
      setPendingDelete(null);
      toast('حذف شد.');
      await load();
    } catch (reason) {
      toast(errorText(reason), 'error');
    }
  };

  const rows = tab === 'calculations' ? calculations : comparisons;

  return (
    <div className="stack">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[{ value: 'calculations', label: 'محاسبه‌ها' }, { value: 'comparisons', label: 'مقایسه‌ها' }]}
      />
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {rows === null && !error ? <SkeletonLines /> : null}
      {rows?.length === 0 ? <EmptyState title="تاریخچه‌ای نیست" body="محاسبه یا مقایسه‌ای که ذخیره کنید اینجا می‌ماند و فقط برای خودتان قابل دیدن است." /> : null}
      {tab === 'calculations' && calculations && calculations.length > 0 ? (
        <div className="card">
          {calculations.map((item) => (
            <div className="history-row" key={item.id}>
              <span className="list-copy">
                <strong><bdi>{formatToman(item.monthlyInstallment)}</bdi></strong>
                <small className="muted">{item.mode === 'annuity' ? 'قسط ثابت' : 'سود ساده'} · {toPersianDigits(item.months)} ماه · هزینه کل {formatToman(item.totalCost)}</small>
              </span>
              <button type="button" className="text-action" onClick={() => setPendingDelete({ kind: 'calculations', id: item.id })}>حذف</button>
            </div>
          ))}
        </div>
      ) : null}
      {tab === 'comparisons' && comparisons && comparisons.length > 0 ? (
        <div className="card">
          {comparisons.map((item) => (
            <div className="history-row" key={item.id}>
              <span className="list-copy">
                <strong>{toPersianDigits(item.result.offers.length)} پیشنهاد</strong>
                <small className="muted">{item.result.disclaimer}</small>
              </span>
              <button type="button" className="text-action" onClick={() => setPendingDelete({ kind: 'comparisons', id: item.id })}>حذف</button>
            </div>
          ))}
        </div>
      ) : null}
      <Dialog
        open={Boolean(pendingDelete)}
        title="حذف از تاریخچه"
        body="این مورد فقط از حساب شما حذف می‌شود."
        confirmLabel="حذف"
        danger
        onClose={() => setPendingDelete(null)}
        onConfirm={() => { void remove(); }}
      />
    </div>
  );
}
