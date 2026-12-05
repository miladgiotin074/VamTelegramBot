import { useEffect, useState } from 'react';
import { LifeBuoy, Scale, ScrollText, Shield, CircleHelp, Info, History, Wallet } from 'lucide-react';
import { ListRow } from '@/components/ui';
import { useServices } from '@/lib/services';
import { useNavigation } from '@/navigation/NavigationProvider';

function Page({ title, children }: { title: string; children: string }) {
  return (
    <article className="card selectable prose">
      <h2 className="section-title" style={{ margin: 0 }}>{title}</h2>
      {children.split('\n\n').map((paragraph) => <p key={paragraph.slice(0, 32)} style={{ margin: 0 }}>{paragraph}</p>)}
    </article>
  );
}

export default function InfoScreen() {
  const { current, push } = useNavigation();
  const { api } = useServices();
  const [support, setSupport] = useState('');

  useEffect(() => {
    let active = true;
    api<{ supportContact: string }>('/api/meta', { auth: false })
      .then((response) => { if (active) setSupport(response.supportContact); })
      .catch(() => { if (active) setSupport(''); });
    return () => { active = false; };
  }, [api]);

  if (current.name === 'more') {
    const tools = [
      { screen: { name: 'comparison' as const }, title: 'مقایسه وام', subtitle: 'تا سه پیشنهاد قسط ثابت', icon: Scale },
      { screen: { name: 'planning' as const }, title: 'برنامه‌ریزی مالی', subtitle: 'برآورد فشار اقساط روی بودجه', icon: Wallet },
      { screen: { name: 'history' as const }, title: 'تاریخچه', subtitle: 'محاسبه‌ها و مقایسه‌های ذخیره‌شده', icon: History },
    ];
    const info = [
      { screen: { name: 'about' as const }, title: 'درباره', subtitle: 'این برنامه چه کاری انجام می‌دهد', icon: Info },
      { screen: { name: 'help' as const }, title: 'راهنما', subtitle: 'روش وارد کردن مبلغ و نرخ', icon: CircleHelp },
      { screen: { name: 'privacy' as const }, title: 'حریم خصوصی', subtitle: 'داده‌هایی که واقعاً ذخیره می‌شود', icon: Shield },
      { screen: { name: 'terms' as const }, title: 'شرایط استفاده', subtitle: 'حدود برآورد و مسئولیت', icon: ScrollText },
      { screen: { name: 'support' as const }, title: 'پشتیبانی', subtitle: 'راه ارتباط با پشتیبانی', icon: LifeBuoy },
    ];
    return (
      <div className="stack">
        <h2 className="group-label">ابزارها</h2>
        <div className="card">
          {tools.map((item) => (
            <ListRow key={item.title} title={item.title} subtitle={item.subtitle} icon={item.icon} onClick={() => push(item.screen)} />
          ))}
        </div>
        <h2 className="group-label">اطلاعات</h2>
        <div className="card">
          {info.map((item) => (
            <ListRow key={item.title} title={item.title} subtitle={item.subtitle} icon={item.icon} onClick={() => push(item.screen)} />
          ))}
        </div>
      </div>
    );
  }

  if (current.name === 'about') {
    return (
      <Page title="درباره همراه وام">{`همراه وام یک ابزار آموزشی برای محاسبه قسط، مقایسه چند پیشنهاد فرضی، برآورد بودجه ماهانه و یادداشت سررسید اقساط است.

این برنامه بانک نیست، وام پرداخت نمی‌کند و با هیچ بانک یا مؤسسه مالی شراکت تبلیغاتی ندارد. نام و نشان بانک‌ها در آن استفاده نشده است.

محاسبه‌ها برآورد ریاضی از عددهایی هستند که خودتان وارد می‌کنید. نرخ رسمی، کارمزد واقعی و شرایط قرارداد را باید از همان وام‌دهنده بپرسید.

دکمه بازگشت، دکمه بومی تلگرام در بالای صفحه است. در صفحه اصلی پنهان می‌شود و در صفحه‌های داخلی شما را به مرحله قبل برمی‌گرداند.`}</Page>
    );
  }

  if (current.name === 'help') {
    return (
      <Page title="راهنما">{`در محاسبه قسط، مبلغ را به تومان وارد کنید. معادل ریالی کنار نتیجه نشان داده می‌شود. روش قسط ثابت برای اقساط یکنواخت است و روش سود ساده یک برآورد جداگانه است.

پیش‌پرداخت از اصل کم می‌شود. هزینه جانبی داخل قسط نمی‌آید و در هزینه کل جدا حساب می‌شود. جدول اقساط از پایین صفحه باز می‌شود.

مقایسه حداکثر سه پیشنهاد را کنار هم می‌گذارد و فقط اختلاف عددی را نشان می‌دهد. برنامه‌ریزی مالی نسبت اقساط به درآمد را برآورد می‌کند و جایگزین اعتبارسنجی نیست.

در مدیریت اقساط می‌توانید برنامه بسازید، پرداخت را ثبت کنید یا برگردانید و برنامه را حذف کنید. رمز عبور، شماره کارت و موجودی حساب خواسته نمی‌شود.

اگر صفحه داخل تلگرام باز باشد، ذخیره تاریخچه با همان حساب تلگرام انجام می‌شود. خارج از تلگرام، محاسبه همچنان روی دستگاه کار می‌کند ولی ذخیره حساب فعال نیست.`}</Page>
    );
  }

  if (current.name === 'privacy') {
    return (
      <Page title="حریم خصوصی">{`این متن توصیف همان داده‌ای است که همین برنامه واقعاً پردازش می‌کند.

هنگام باز شدن از تلگرام، سرور رشته خام initData را بررسی می‌کند. شناسه عددی تلگرام، نام، نام خانوادگی، نام کاربری، زبان و نشانی تصویر پروفایل، فقط اگر در همان داده امضاشده باشند، برای ساخت حساب ذخیره می‌شوند. هویت ارسال‌شده از جای دیگر پذیرفته نمی‌شود.

اگر خودتان محاسبه، مقایسه یا برنامه قسط را ذخیره کنید، همان ورودی‌ها و نتیجه‌ها در پایگاه PostgreSQL نگه داشته می‌شوند. مطالب آموزشی عمومی هستند.

رمز بانک، شماره کارت، موجودی، اطلاعات ضامن و گذرواژه جمع نمی‌شود. داده برای فروش به دیگران استفاده نمی‌شود و نشانه ربات یا initData در گزارش‌ها نوشته نمی‌شود.

رکوردهای خودتان را می‌توانید در تاریخچه و مدیریت اقساط حذف کنید. برای حذف کامل حساب، به پشتیبانی پیام بدهید. نگهداری داده تا زمان حذف یا تا وقتی مسئول برنامه پایگاه را نگه می‌دارد ادامه دارد.

جلوگیری کامل از عکس صفحه، کپی یا بررسی فنی یک صفحه وب ممکن نیست. انتخاب متن دکمه‌ها و نوار برنامه محدود شده، اما فیلدهای ورود و متن آموزشی قابل انتخاب‌اند.`}</Page>
    );
  }

  if (current.name === 'terms') {
    return (
      <Page title="شرایط استفاده">{`با استفاده از همراه وام می‌پذیرید که این ابزار آموزشی و محاسباتی است. خروجی آن پیشنهاد رسمی، مشاوره سرمایه‌گذاری، ضمانت دریافت وام یا صورتحساب بانک نیست.

مسئولیت تصمیم مالی، امضای قرارداد و سنجش توان پرداخت با خود شماست. ممکن است روش گردکردن یا مبنای روزشمار بانک با این برآورد فرق داشته باشد.

نباید از برنامه برای فریب دیگران، ادعای همکاری با بانک، یا نشان دادن نتیجه به‌عنوان موافقت تسهیلات استفاده کنید. اطلاعات آموزشی ممکن است با بخشنامه روز متفاوت باشد.

در صورت استفاده نادرست یا فشار غیرعادی به سرویس، دسترسی می‌تواند محدود شود. ادامه استفاده بعد از به‌روزرسانی این صفحه به معنای پذیرش همان متن منتشرشده در برنامه است.`}</Page>
    );
  }

  return (
    <Page title="پشتیبانی">{support
      ? `برای پرسش، گزارش خطا یا درخواست حذف حساب به ${support} در تلگرام پیام بدهید. شناسه پشتیبانی را در پیام‌ها به‌صورت عمومی به معنای وابستگی بانکی معرفی نکنید.`
      : 'شناسه پشتیبانی هنوز در تنظیمات سرور وارد نشده است. مسئول برنامه باید مقدار SUPPORT_CONTACT را تنظیم کند.'}</Page>
  );
}
