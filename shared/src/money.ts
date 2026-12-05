const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function parseLocalizedNumber(raw: string): number | null {
  const normalized = raw
    .trim()
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/[٬،,\s]/g, '')
    .replace('٫', '.')
    .replace('−', '-')
    .replace('–', '-');

  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function formatInteger(value: number): string {
  const negative = value < 0;
  const rounded = Math.abs(Math.round(value));
  const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return `${negative ? '−' : ''}${toPersianDigits(grouped)}`;
}

export function formatToman(value: number): string {
  return `${formatInteger(value)} تومان`;
}

export function formatRialFromToman(value: number): string {
  return `${formatInteger(value * 10)} ریال`;
}

export function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${toPersianDigits(text).replace('.', '٫')}٪`;
}

export function roundMoney(value: number): number {
  return Math.round(value);
}
