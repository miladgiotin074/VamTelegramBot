import { useEffect, useMemo, useState } from 'react';
import { formatJalaliIso, formatToman, isoToJalali, JALALI_MONTHS, parseLocalizedNumber, todayIso, toPersianDigits } from '@vam/shared';
import { ChevronLeft } from 'lucide-react';
import { Banner, Button, Dialog, EmptyState, JalaliDateField, Segmented, SkeletonLines, TextField } from '@/components/ui';
import { errorText, useServices } from '@/lib/services';
import type { InstallmentPlan } from '@/lib/models';
import { useNavigation } from '@/navigation/NavigationProvider';

export function InstallmentListScreen() {
  const { push } = useNavigation();
  const { api } = useServices();
  const [tab, setTab] = useState<'plans' | 'dues'>('plans');
  const [items, setItems] = useState<InstallmentPlan[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<{ items: InstallmentPlan[] }>('/api/installments')
      .then((response) => { if (active) setItems(response.items); })
      .catch((reason) => { if (active) setError(errorText(reason)); });
    return () => { active = false; };
  }, [api]);

  const dues = useMemo(() => (items ?? []).flatMap((plan) => plan.payments
    .filter((payment) => payment.status === 'scheduled')
    .map((payment) => ({ ...payment, planId: plan.id, title: plan.title })))
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate)), [items]);

  return (
    <div className="stack">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[{ value: 'plans', label: 'برنامه‌ها' }, { value: 'dues', label: 'سررسیدها' }]}
      />
      <Button onClick={() => push({ name: 'installment-form' })}>افزودن برنامه قسط</Button>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {items === null && !error ? <SkeletonLines /> : null}
      {tab === 'plans' && items?.length === 0 ? <EmptyState title="برنامه‌ای ثبت نشده" body="قسط‌های خودتان را با مبلغ و تاریخ سررسید اضافه کنید. رمز بانک یا شماره کارت لازم نیست." /> : null}
      {tab === 'plans' && items && items.length > 0 ? (
        <div className="card">
          {items.map((plan) => {
            const progress = plan.totalCount > 0 ? Math.round((plan.paidCount / plan.totalCount) * 100) : 0;
            return (
              <button key={plan.id} type="button" className="plan-row" onClick={() => push({ name: 'installment-detail', planId: plan.id })}>
                <span className="plan-meta">
                  <strong>{plan.title}</strong>
                  <ChevronLeft className="chevron" size={18} />
                </span>
                <span className="muted tiny">{toPersianDigits(plan.paidCount)} از {toPersianDigits(plan.totalCount)} قسط پرداخت شده</span>
                <span className="meter" aria-hidden="true"><span style={{ width: `${progress}%` }} /></span>
              </button>
            );
          })}
        </div>
      ) : null}
      {tab === 'dues' && dues.length === 0 && items ? <EmptyState title="سررسید بازی نیست" body="وقتی قسط پرداخت‌نشده داشته باشید، اینجا به ترتیب تاریخ دیده می‌شود." /> : null}
      {tab === 'dues' ? dues.map((due) => (
        <button key={due.id} className="card due-card" type="button" onClick={() => push({ name: 'installment-detail', planId: due.planId })}>
          <strong>{due.title}</strong>
          <p style={{ margin: '4px 0' }}><bdi>{formatToman(due.amount)}</bdi></p>
          <p className="muted tiny" style={{ margin: 0 }}>{formatJalaliIso(due.dueDate)}</p>
        </button>
      )) : null}
    </div>
  );
}

export function InstallmentFormScreen() {
  const { back } = useNavigation();
  const { api, toast } = useServices();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [count, setCount] = useState('12');
  const [due, setDue] = useState(todayIso());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const installmentAmount = parseLocalizedNumber(amount);
    const months = parseLocalizedNumber(count);
    if (installmentAmount === null || months === null) {
      setError('مبلغ و تعداد قسط را عددی وارد کنید.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api('/api/installments', {
        body: { title, installmentAmount, count: Math.trunc(months), firstDueDate: due, note },
      });
      toast('برنامه قسط ساخته شد.');
      back();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <Banner>تاریخ‌ها بر اساس تقویم جلالی و به فاصله یک ماه ساخته می‌شوند.</Banner>
      <TextField label="عنوان" value={title} onChange={setTitle} hint="مثلاً وام مسکن" />
      <TextField label="مبلغ هر قسط" numeric grouped suffix="تومان" value={amount} onChange={setAmount} />
      <TextField label="تعداد اقساط" numeric suffix="ماه" value={count} onChange={setCount} />
      <JalaliDateField label="اولین سررسید" value={due} onChange={setDue} />
      <TextField label="یادداشت" value={note} onChange={setNote} textarea />
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Button disabled={saving} onClick={() => { void submit(); }}>{saving ? 'در حال ذخیره' : 'ساخت برنامه'}</Button>
    </div>
  );
}

export function InstallmentDetailScreen() {
  const { current, back } = useNavigation();
  const planId = current.name === 'installment-detail' ? current.planId : '';
  const { api, toast } = useServices();
  const [plan, setPlan] = useState<InstallmentPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [filter, setFilter] = useState<'scheduled' | 'paid'>('scheduled');

  const load = async () => {
    try {
      setPlan(await api<InstallmentPlan>(`/api/installments/${planId}`));
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  useEffect(() => { if (planId) void load(); }, [planId]);

  const visible = (plan?.payments ?? []).filter((payment) => payment.status === filter);
  const grouped = new Map<string, typeof visible>();
  for (const payment of visible) {
    const jalali = isoToJalali(payment.dueDate);
    const key = `${jalali.jy}-${jalali.jm}`;
    grouped.set(key, [...(grouped.get(key) ?? []), payment]);
  }

  const mark = async (paymentId: string, paid: boolean) => {
    try {
      setPlan(await api<InstallmentPlan>(`/api/installments/${planId}/payments/${paymentId}`, {
        method: 'PATCH',
        body: { paid },
      }));
    } catch (reason) {
      toast(errorText(reason), 'error');
    }
  };

  const remove = async () => {
    try {
      await api(`/api/installments/${planId}`, { method: 'DELETE' });
      toast('برنامه حذف شد.');
      back();
    } catch (reason) {
      toast(errorText(reason), 'error');
    }
  };

  if (!plan && !error) return <SkeletonLines />;
  if (!plan) return <Banner tone="danger">{error}</Banner>;

  return (
    <div className="stack">
      <div className="card stack">
        <h2 className="section-title" style={{ margin: 0 }}>{plan.title}</h2>
        <p className="muted tiny" style={{ margin: 0 }}>{toPersianDigits(plan.paidCount)} از {toPersianDigits(plan.totalCount)} قسط پرداخت شده</p>
        <div className="meter" aria-hidden="true"><span style={{ width: `${plan.totalCount > 0 ? Math.round((plan.paidCount / plan.totalCount) * 100) : 0}%` }} /></div>
        {plan.note ? <p style={{ margin: 0 }}>{plan.note}</p> : null}
      </div>
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[{ value: 'scheduled', label: 'پرداخت‌نشده' }, { value: 'paid', label: 'تاریخچه پرداخت' }]}
      />
      {visible.length === 0 ? <EmptyState title="موردی در این فهرست نیست" body={filter === 'paid' ? 'قسط پرداخت‌شده اینجا می‌آید.' : 'همه قسط‌های این برنامه پرداخت شده‌اند.'} /> : null}
      {[...grouped.entries()].map(([key, payments]) => {
        const [year, month] = key.split('-').map(Number);
        return (
          <section key={key}>
            <p className="timeline-month">{JALALI_MONTHS[(month ?? 1) - 1]} {toPersianDigits(year ?? 0)}</p>
            <div className="card">
              {payments.map((payment) => (
                <div className="schedule-row" key={payment.id}>
                  <div className="between">
                    <span>{formatJalaliIso(payment.dueDate)}</span>
                    <bdi>{formatToman(payment.amount)}</bdi>
                  </div>
                  <Button variant={payment.status === 'paid' ? 'ghost' : 'secondary'} onClick={() => { void mark(payment.id, payment.status !== 'paid'); }}>
                    {payment.status === 'paid' ? 'بازگرداندن به پرداخت‌نشده' : 'ثبت پرداخت'}
                  </Button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      <Button variant="danger" onClick={() => setConfirmDelete(true)}>حذف برنامه</Button>
      <Dialog
        open={confirmDelete}
        title="حذف برنامه قسط"
        body="این برنامه و قسط‌هایش از حساب شما حذف می‌شود."
        confirmLabel="حذف"
        danger
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => { void remove(); }}
      />
    </div>
  );
}
