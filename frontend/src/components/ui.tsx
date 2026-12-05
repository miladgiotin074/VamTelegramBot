import { useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ChevronLeft, type LucideIcon } from 'lucide-react';
import { formatJalaliIso, formatPercent, formatRialFromToman, formatToman, isoToJalali, jalaliMonthLength, jalaliToIso, JALALI_MONTHS, toPersianDigits } from '@vam/shared';
import { useOverlayLayer } from '@/navigation/NavigationProvider';
import { hapticSelection } from '@/telegram/native';
import { subscribePending } from '@/lib/api';

export function Button({
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return <button {...props} className={`btn btn-${variant} ${props.className ?? ''}`} />;
}

function canonicalizeNumber(raw: string): string {
  const latin = raw
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٬،,\s]/g, '')
    .replace('٫', '.')
    .replace(/[^\d.]/g, '');
  const dot = latin.indexOf('.');
  const intPart = (dot === -1 ? latin : latin.slice(0, dot)).replace(/^0+(?=\d)/, '');
  if (dot === -1) return intPart;
  return `${intPart || '0'}.${latin.slice(dot + 1).replace(/\./g, '')}`;
}

function presentNumber(canonical: string, grouped: boolean): string {
  if (!canonical) return '';
  const dot = canonical.indexOf('.');
  const intPart = dot === -1 ? canonical : canonical.slice(0, dot);
  const groupedInt = grouped ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '٬') : intPart;
  const body = dot === -1 ? groupedInt : `${groupedInt}.${canonical.slice(dot + 1)}`;
  return toPersianDigits(body).replace('.', '٫');
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  error,
  suffix,
  numeric = false,
  grouped = false,
  textarea = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  suffix?: string;
  numeric?: boolean;
  grouped?: boolean;
  textarea?: boolean;
}) {
  const fieldId = useId();
  const shown = numeric ? presentNumber(canonicalizeNumber(value), grouped) : value;
  return (
    <label className="field" htmlFor={fieldId}>
      <span>{label}</span>
      <div className="control">
        {textarea ? (
          <textarea id={fieldId} rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
        ) : (
          <input
            id={fieldId}
            value={shown}
            inputMode={numeric ? 'decimal' : 'text'}
            dir={numeric ? 'ltr' : undefined}
            className={numeric ? 'numeric' : undefined}
            onChange={(event) => onChange(numeric ? canonicalizeNumber(event.target.value) : event.target.value)}
          />
        )}
        {suffix ? <bdi className="suffix">{suffix}</bdi> : null}
      </div>
      {error ? <small className="error">{error}</small> : hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="group">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => {
            hapticSelection();
            onChange(option.value);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ChoiceRow({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="choices">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => {
            hapticSelection();
            onChange(option.value);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function StatGrid({ items }: { items: Array<{ label: string; value: string }> }) {
  return (
    <div className="stat-grid">
      {items.map((item) => (
        <div key={item.label}>
          <span className="tiny muted">{item.label}</span>
          <strong><bdi>{item.value}</bdi></strong>
        </div>
      ))}
    </div>
  );
}

export function Disclosure({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card disclosure">
      <button type="button" className="list-button" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        <span className="list-copy">
          <strong>{title}</strong>
          {!open && subtitle ? <small className="muted">{subtitle}</small> : null}
        </span>
        <ChevronLeft className={open ? 'chevron turn' : 'chevron'} size={18} />
      </button>
      {open ? <div className="stack disclosure-body">{children}</div> : null}
    </div>
  );
}

export function Money({ value, caption }: { value: number; caption: string }) {
  return (
    <div className="result-panel">
      <span className="tiny muted">{caption}</span>
      <p className="amount"><bdi>{formatToman(value)}</bdi></p>
      <p className="rial"><bdi>{formatRialFromToman(value)}</bdi></p>
    </div>
  );
}

export function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span className="muted">{label}</span>
      <b><bdi>{value}</bdi></b>
    </div>
  );
}

export function Banner({ tone = 'info', children }: { tone?: 'info' | 'warning' | 'danger' | 'success'; children: ReactNode }) {
  return <div className={`banner ${tone === 'info' ? '' : tone}`} role={tone === 'danger' ? 'alert' : 'note'}>{children}</div>;
}

export function SkeletonLines() {
  return (
    <div className="card stack" aria-hidden="true">
      <div className="skeleton" />
      <div className="skeleton" style={{ width: '72%' }} />
      <div className="skeleton" style={{ width: '46%' }} />
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="card empty">
      <strong>{title}</strong>
      <p className="muted">{body}</p>
    </div>
  );
}

export function ListRow({
  title,
  subtitle,
  onClick,
  icon: Icon,
}: {
  title: string;
  subtitle?: string;
  onClick: () => void;
  icon?: LucideIcon;
}) {
  return (
    <button type="button" className="list-button" onClick={onClick}>
      {Icon ? <span className="icon-blob sm"><Icon size={18} /></span> : null}
      <span className="list-copy">
        <strong>{title}</strong>
        {subtitle ? <small className="muted">{subtitle}</small> : null}
      </span>
      <ChevronLeft className="chevron" size={18} />
    </button>
  );
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useOverlayLayer(open, onClose);
  if (!open) return null;
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="sheet-handle" />
        <h2 className="section-title">{title}</h2>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Dialog({
  open,
  title,
  body,
  confirmLabel,
  danger = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  useOverlayLayer(open, onClose);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay dialog-wrap" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={(event) => event.stopPropagation()}>
        <h2 id="dialog-title" className="section-title">{title}</h2>
        <p style={{ margin: '8px 0 0' }}>{body}</p>
        <div className="dialog-actions">
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} className="" style={{ width: 'auto' }}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

export function JalaliDateField({ label, value, onChange }: { label: string; value: string; onChange: (iso: string) => void }) {
  const current = isoToJalali(value);
  const years = Array.from({ length: 8 }, (_, index) => current.jy - 1 + index);
  const update = (jy: number, jm: number, jd: number) => {
    const day = Math.min(jd, jalaliMonthLength(jy, jm));
    onChange(jalaliToIso(jy, jm, day));
  };
  return (
    <div className="field">
      <span>{label}</span>
      <div className="selects">
        <select aria-label="سال" value={current.jy} onChange={(event) => update(Number(event.target.value), current.jm, current.jd)}>
          {years.map((year) => <option key={year} value={year}>{toPersianDigits(year)}</option>)}
        </select>
        <select aria-label="ماه" value={current.jm} onChange={(event) => update(current.jy, Number(event.target.value), current.jd)}>
          {JALALI_MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
        </select>
        <select aria-label="روز" value={current.jd} onChange={(event) => update(current.jy, current.jm, Number(event.target.value))}>
          {Array.from({ length: jalaliMonthLength(current.jy, current.jm) }, (_, index) => index + 1).map((day) => (
            <option key={day} value={day}>{toPersianDigits(day)}</option>
          ))}
        </select>
      </div>
      <small>{formatJalaliIso(value)}</small>
    </div>
  );
}

export function Percent({ value }: { value: number }) {
  return <bdi>{formatPercent(value)}</bdi>;
}

export function TopProgress() {
  const [pending, setPending] = useState(0);
  const [visible, setVisible] = useState(false);
  useEffect(() => subscribePending(setPending), []);
  useEffect(() => {
    if (pending <= 0) {
      setVisible(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setVisible(true), 180);
    return () => window.clearTimeout(timer);
  }, [pending]);
  if (!visible) return null;
  return <div className="top-progress" role="progressbar" aria-label="در حال انجام"><span /></div>;
}

export function BootSplash() {
  return (
    <div className="splash" role="status" aria-live="polite">
      <div className="mark"><div className="spinner" /></div>
      <strong>همراه وام</strong>
    </div>
  );
}
