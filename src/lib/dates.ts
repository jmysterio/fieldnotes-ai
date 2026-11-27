const DAY = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** "2026-11-28" → "Sat, Nov 28, 2026". Read as UTC so the day never shifts with the laptop's time zone. */
export function formatDay(day: string | null, empty = "No date"): string {
  return day ? DAY.format(new Date(`${day}T00:00:00Z`)) : empty;
}
