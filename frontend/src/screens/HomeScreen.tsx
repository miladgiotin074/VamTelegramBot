import { useEffect, useState } from 'react';
import { BookOpen, Calculator, CalendarClock, ChevronLeft, Scale, Wallet } from 'lucide-react';
import { formatToman, toPersianDigits, type LoanMode } from '@vam/shared';
import { Banner, EmptyState, ListRow, SkeletonLines } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { errorText, useServices } from '@/lib/services';
import { useNavigation } from '@/navigation/NavigationProvider';
import { useTelegram } from '@/telegram/TelegramProvider';

interface RecentCalculation {
  id: string;
  mode: LoanMode;
  monthlyInstallment: number;
  months: number;
  annualRate: number;
}

interface Profile {
  firstName: string;
}

export default function HomeScreen() {
  const { push, tab } = useNavigation();
  const telegram = useTelegram();
  const { api } = useServices();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<RecentCalculation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guest, setGuest] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [me, history] = await Promise.all([
          api<{ user: Profile }>('/api/me'),
          api<{ items: RecentCalculation[] }>('/api/calculations'),
        ]);
        if (!active) return;
        setProfile(me.user);
        setItems(history.items.slice(0, 5));
        setGuest(false);
      } catch (reason) {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 401) {
          setGuest(true);
          setItems([]);
          return;
        }
        setError(errorText(reason));
        setItems([]);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [api]);

  const name = profile?.firstName || telegram.user?.firstName || 'کاربر گرامی';

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">همراه وام</p>
        <h1 className="title">سلام، {name}</h1>
        <p className="lede">
          محاسبه قسط، مقایسه پیشنهادهای فرضی و پیگیری سررسیدها. نتیجه‌ها برآورد ریاضی هستند و به معنای تأیید یا تضمین وام نیستند.
        </p>
      </section>
      <button className="shortcut shortcut-wide" type="button" onClick={() => tab({ name: 'calculator' })}>
        <span className="icon-blob"><Calculator size={20} /></span>
        <span>
          <strong>محاسبه قسط</strong>
          <small>قسط ثابت یا سود ساده، با جدول بازپرداخت</small>
        </span>
        <ChevronLeft className="chevron" size={18} />
      </button>
      <div className="grid-2">
        <button className="shortcut tone-amber" type="button" onClick={() => push({ name: 'comparison' })}>
          <span className="icon-blob"><Scale size={18} /></span>
          <span><strong>مقایسه وام</strong><small>تا سه پیشنهاد</small></span>
        </button>
        <button className="shortcut tone-green" type="button" onClick={() => push({ name: 'planning' })}>
          <span className="icon-blob"><Wallet size={18} /></span>
          <span><strong>برنامه‌ریزی</strong><small>بودجه ماهانه</small></span>
        </button>
        <button className="shortcut" type="button" onClick={() => tab({ name: 'installments' })}>
          <span className="icon-blob"><CalendarClock size={18} /></span>
          <span><strong>اقساط</strong><small>سررسیدها</small></span>
        </button>
        <button className="shortcut tone-ink" type="button" onClick={() => tab({ name: 'education' })}>
          <span className="icon-blob"><BookOpen size={18} /></span>
          <span><strong>آموزش</strong><small>مفاهیم وام</small></span>
        </button>
      </div>
      <h2 className="section-title">محاسبه‌های اخیر</h2>
      {items === null ? <SkeletonLines /> : null}
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {guest ? <Banner>برای ذخیره و دیدن تاریخچه، برنامه را از داخل تلگرام باز کنید. محاسبه روی همین دستگاه همچنان در دسترس است.</Banner> : null}
      {items && items.length === 0 && !error && !guest ? (
        <EmptyState title="هنوز محاسبه‌ای ذخیره نشده" body="از بخش محاسبه قسط، یک برآورد بسازید و آن را در تاریخچه نگه دارید." />
      ) : null}
      {items && items.length > 0 ? (
        <div className="card">
          {items.map((item) => (
            <ListRow
              key={item.id}
              icon={Calculator}
              title={formatToman(item.monthlyInstallment)}
              subtitle={`${item.mode === 'annuity' ? 'قسط ثابت' : 'سود ساده'} · ${toPersianDigits(item.months)} ماه · ${toPersianDigits(item.annualRate)}٪`}
              onClick={() => push({ name: 'history' })}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
