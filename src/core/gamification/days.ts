/** A local calendar day, `YYYY-MM-DD` (spec 04: the user's day runs from 00:00 to 23:59 local time). */
export type Day = string;

const MS_PER_DAY = 86_400_000;

/**
 * The calendar day of `date`, in the device time zone by default, or in the given IANA `timeZone`.
 */
export function localDay(date: Date, timeZone?: string): Day {
  if (timeZone) {
    // en-CA formats dates as YYYY-MM-DD.
    return new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);
  }
  return format(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** Calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: Day, to: Day): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
}

export function addDays(day: Day, count: number): Day {
  const date = new Date(toUtcMs(day) + count * MS_PER_DAY);
  return format(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

// Day arithmetic runs in UTC, where every day lasts 24 hours, so DST never shifts a count.
function toUtcMs(day: Day): number {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

function format(year: number, month: number, date: number): Day {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(date)}`;
}
