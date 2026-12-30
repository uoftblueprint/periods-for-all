// S5-01: the Sunday-to-Saturday week shown on Home, as local calendar dates.
import { parseDate, weekday } from '@/features/calendar/calendar-dates';
import type { LocalDate } from '@/features/health/contracts';
import { shiftDay } from '@/features/health/local-date';

/** The seven dates of the week (Sunday first) that contains `date`. */
export function weekOf(date: LocalDate): LocalDate[] {
  const parsed = parseDate(date);
  if (!parsed) throw new Error(`Not a calendar date: ${date}`);
  let day = date;
  for (let i = weekday(parsed.year, parsed.month, parsed.day); i > 0; i--) day = shiftDay(day, -1);
  const week = [day];
  while (week.length < 7) week.push(shiftDay(week[week.length - 1], 1));
  return week;
}
