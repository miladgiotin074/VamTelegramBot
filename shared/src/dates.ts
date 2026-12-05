/// <reference path="./jalaali-js.d.ts" />
import jalaali from 'jalaali-js';

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

const WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'] as const;

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

export function jalaliMonthLength(jy: number, jm: number): number {
  return jalaali.jalaaliMonthLength(jy, jm);
}

export function jalaliToIso(jy: number, jm: number, jd: number): string {
  const gregorian = jalaali.toGregorian(jy, jm, jd);
  const month = String(gregorian.gm).padStart(2, '0');
  const day = String(gregorian.gd).padStart(2, '0');
  return `${gregorian.gy}-${month}-${day}`;
}

export function isoToJalali(iso: string): JalaliDate {
  const [gy, gm, gd] = iso.slice(0, 10).split('-').map(Number);
  if (!gy || !gm || !gd) {
    throw new Error('تاریخ نامعتبر است.');
  }
  const jalali = jalaali.toJalaali(gy, gm, gd);
  return { jy: jalali.jy, jm: jalali.jm, jd: jalali.jd };
}

export function addJalaliMonths(iso: string, months: number): string {
  const current = isoToJalali(iso);
  const zeroBased = current.jm - 1 + months;
  const yearShift = Math.floor(zeroBased / 12);
  const jy = current.jy + yearShift;
  const jm = ((zeroBased % 12) + 12) % 12 + 1;
  const jd = Math.min(current.jd, jalaliMonthLength(jy, jm));
  return jalaliToIso(jy, jm, jd);
}

export function formatJalaliIso(iso: string): string {
  const { jy, jm, jd } = isoToJalali(iso);
  const [gy, gm, gd] = iso.slice(0, 10).split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(gy!, (gm ?? 1) - 1, gd)).getUTCDay()];
  const day = new Intl.NumberFormat('fa-IR').format(jd);
  const year = new Intl.NumberFormat('fa-IR').format(jy);
  return `${weekday} ${day} ${JALALI_MONTHS[jm - 1]} ${year}`;
}

export function todayIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value ?? '0000';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function buildInstallmentSchedule(input: {
  amount: number;
  count: number;
  firstDueDate: string;
}): Array<{ amount: number; dueDate: string }> {
  return Array.from({ length: input.count }, (_, index) => ({
    amount: input.amount,
    dueDate: addJalaliMonths(input.firstDueDate, index),
  }));
}
