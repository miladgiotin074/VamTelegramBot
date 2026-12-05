import { describe, expect, it } from 'vitest';
import { addJalaliMonths, buildInstallmentSchedule, isoToJalali, jalaliToIso } from './dates.js';

describe('jalali dates', () => {
  it('round-trips a known calendar date without timezone drift', () => {
    const iso = jalaliToIso(1404, 1, 1);
    expect(isoToJalali(iso)).toEqual({ jy: 1404, jm: 1, jd: 1 });
  });

  it('clamps the day when the destination month is shorter', () => {
    const shahrivar31 = jalaliToIso(1403, 6, 31);
    const next = addJalaliMonths(shahrivar31, 1);
    expect(isoToJalali(next)).toEqual({ jy: 1403, jm: 7, jd: 30 });
  });

  it('builds monthly installment dates on the jalali calendar', () => {
    const first = jalaliToIso(1404, 11, 15);
    const schedule = buildInstallmentSchedule({ amount: 2500000, count: 3, firstDueDate: first });
    expect(schedule.map((item) => isoToJalali(item.dueDate))).toEqual([
      { jy: 1404, jm: 11, jd: 15 },
      { jy: 1404, jm: 12, jd: 15 },
      { jy: 1405, jm: 1, jd: 15 },
    ]);
    expect(schedule.every((item) => item.amount === 2500000)).toBe(true);
  });
});
