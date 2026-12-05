import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDaysInMonth,
  isSameDay,
  parseISO,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";

export const APP_TIMEZONE = "Asia/Kolkata";

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayIST(): string {
  return formatInTimeZone(new Date(), APP_TIMEZONE, "yyyy-MM-dd");
}

export function nowTimeIST(): string {
  return formatInTimeZone(new Date(), APP_TIMEZONE, "HH:mm");
}

export function monthKey(date: string | Date = new Date()): string {
  if (typeof date === "string") return date.slice(0, 7);
  return formatInTimeZone(date, APP_TIMEZONE, "yyyy-MM");
}

export function currentMonthKey(): string {
  return todayIST().slice(0, 7);
}

export function previousMonthKey(month = currentMonthKey()): string {
  return format(addMonths(parseISO(`${month}-01`), -1), "yyyy-MM");
}

export function monthLabel(month: string): string {
  return format(parseISO(`${month}-01`), "MMMM yyyy");
}

export function shortMonthLabel(month: string): string {
  return format(parseISO(`${month}-01`), "MMM");
}

export function monthBounds(month: string): { start: string; end: string } {
  const start = parseISO(`${month}-01`);
  return {
    start: format(startOfMonth(start), "yyyy-MM-dd"),
    end: format(endOfMonth(start), "yyyy-MM-dd"),
  };
}

export function daysInMonthFor(month: string): number {
  return getDaysInMonth(parseISO(`${month}-01`));
}

export function addDaysISO(date: string, days: number): string {
  return format(addDays(parseISO(date), days), "yyyy-MM-dd");
}

export function addMonthsISO(date: string, months: number): string {
  return format(addMonths(parseISO(date), months), "yyyy-MM-dd");
}

export function subDaysISO(date: string, days: number): string {
  return format(subDays(parseISO(date), days), "yyyy-MM-dd");
}

export function diffDays(a: string, b: string): number {
  return differenceInCalendarDays(parseISO(a), parseISO(b));
}

export function dateRange(start: string, end: string): string[] {
  if (start > end) return [];
  return eachDayOfInterval({ start: parseISO(start), end: parseISO(end) }).map(
    (date) => format(date, "yyyy-MM-dd"),
  );
}

export function lastNDates(n: number, end = todayIST()): string[] {
  return dateRange(addDaysISO(end, -(n - 1)), end);
}

export function localDateTimeToIso(date: string, time = "12:00"): string {
  const safeTime = /^\d{2}:\d{2}$/.test(time) ? time : "12:00";
  return fromZonedTime(`${date}T${safeTime}:00`, APP_TIMEZONE).toISOString();
}

export function isoToLocalDate(iso: string): string {
  return formatInTimeZone(new Date(iso), APP_TIMEZONE, "yyyy-MM-dd");
}

export function formatDateIST(
  isoOrDate: string,
  pattern = "d MMM yyyy",
): string {
  const date = isoOrDate.length === 10 ? `${isoOrDate}T12:00:00` : isoOrDate;
  return formatInTimeZone(new Date(date), APP_TIMEZONE, pattern);
}

export function formatTimeIST(iso: string): string {
  return formatInTimeZone(new Date(iso), APP_TIMEZONE, "h:mm a");
}

export function formatDateTimeIST(iso: string): string {
  return formatInTimeZone(new Date(iso), APP_TIMEZONE, "d MMM, h:mm a");
}

export function weekdayShort(date: string): string {
  return formatInTimeZone(new Date(`${date}T12:00:00+05:30`), APP_TIMEZONE, "EEE");
}

export function dayLabel(date: string): string {
  return formatInTimeZone(
    new Date(`${date}T12:00:00+05:30`),
    APP_TIMEZONE,
    "EEEE, d MMMM",
  );
}

export function getGreeting(): string {
  const hour = Number(formatInTimeZone(new Date(), APP_TIMEZONE, "H"));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function relativeDayLabel(date: string): string {
  const today = todayIST();
  if (date === today) return "Today";
  if (date === subDaysISO(today, 1)) return "Yesterday";
  return formatDateIST(date, "d MMM");
}

export function localTimeParts(): { date: string; time: string } {
  const zoned = toZonedTime(new Date(), APP_TIMEZONE);
  return {
    date: format(zoned, "yyyy-MM-dd"),
    time: format(zoned, "HH:mm"),
  };
}

export function isSameLocalDay(isoA: string, isoB: string): boolean {
  return isSameDay(
    toZonedTime(new Date(isoA), APP_TIMEZONE),
    toZonedTime(new Date(isoB), APP_TIMEZONE),
  );
}

export function salaryCycleDays(
  salaryCreditDay: number,
  referenceDate = todayIST(),
): number {
  const day = Math.min(Math.max(salaryCreditDay, 1), 28);
  const ref = parseISO(referenceDate);
  const year = ref.getFullYear();
  const month = ref.getMonth();
  let start = new Date(year, month, day);
  if (ref.getDate() < day) start = new Date(year, month - 1, day);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, day - 1);
  return Math.max(1, differenceInCalendarDays(end, start) + 1);
}

export function getMonthStart(month = currentMonthKey()): string {
  return `${month}-01`;
}

export function getMonthEnd(month = currentMonthKey()): string {
  return format(endOfMonth(parseISO(`${month}-01`)), "yyyy-MM-dd");
}

export function daysLeftInMonth(date = todayIST()): number {
  const end = parseISO(getMonthEnd(date.slice(0, 7)));
  return Math.max(1, differenceInCalendarDays(end, parseISO(date)) + 1);
}

export function lastMonths(count: number, from = currentMonthKey()): string[] {
  return Array.from({ length: count }, (_, index) =>
    format(addMonths(parseISO(`${from}-01`), -(count - 1 - index)), "yyyy-MM"),
  );
}
