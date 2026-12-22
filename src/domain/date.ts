export type DateKey = string; // Format: YYYY-MM-DD (local calendar date)

export interface LocalDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

const DATE_KEY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) return 0;
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

export function parseDateKey(input: string): LocalDate | null {
  const match = DATE_KEY_REGEX.exec(input.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) return null;
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;

  return { year, month, day };
}

export function formatDateKey(date: LocalDate): DateKey {
  const y = String(date.year).padStart(4, "0");
  const m = String(date.month).padStart(2, "0");
  const d = String(date.day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function toLocalDate(date: Date = new Date()): LocalDate {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

export function getTodayDateKey(now: Date = new Date()): DateKey {
  return formatDateKey(toLocalDate(now));
}

export function compareLocalDates(a: LocalDate, b: LocalDate): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export function compareDateKeys(a: DateKey, b: DateKey): number {
  const pa = parseDateKey(a);
  const pb = parseDateKey(b);
  if (!pa || !pb) return a.localeCompare(b);
  return compareLocalDates(pa, pb);
}

export function addDays(dateKey: DateKey, deltaDays: number): DateKey {
  const parsed = parseDateKey(dateKey);
  if (!parsed) {
    throw new Error(`Invalid DateKey: ${dateKey}`);
  }
  // Use UTC midday to avoid any DST shift when adding calendar days
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day, 12, 0, 0));
  utc.setUTCDate(utc.getUTCDate() + deltaDays);
  return formatDateKey({
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  });
}

export function getWeekdayMonFirst(dateKey: DateKey): number {
  const parsed = parseDateKey(dateKey);
  if (!parsed) return 0;
  const utcDay = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day, 12, 0, 0)).getUTCDay();
  // Convert Sun=0..Sat=6 to Mon=0..Sun=6
  return (utcDay + 6) % 7;
}
