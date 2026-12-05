import { describe, expect, it } from 'vitest';
import { formatPercent, formatRialFromToman, formatToman, parseLocalizedNumber, toPersianDigits } from './money.js';

describe('persian numbers', () => {
  it('converts digits and parses persian, arabic, and grouped input', () => {
    expect(toPersianDigits(2026)).toBe('۲۰۲۶');
    expect(parseLocalizedNumber('۱٬۲۳۰')).toBe(1230);
    expect(parseLocalizedNumber('١٢٫٥')).toBe(12.5);
    expect(parseLocalizedNumber('۱۲۳۴')).toBe(1234);
    expect(parseLocalizedNumber('abc')).toBeNull();
  });

  it('formats toman, rial, and percent', () => {
    expect(formatToman(1250000)).toBe('۱٬۲۵۰٬۰۰۰ تومان');
    expect(formatRialFromToman(1250000)).toBe('۱۲٬۵۰۰٬۰۰۰ ریال');
    expect(formatPercent(18)).toBe('۱۸٪');
    expect(formatPercent(18.24)).toBe('۱۸٫۲٪');
    expect(formatToman(-1500)).toBe('−۱٬۵۰۰ تومان');
  });
});
