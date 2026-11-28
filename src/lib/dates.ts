export const todayISO = () => new Date().toISOString().slice(0, 10);

/** Monday 00:00 local time of the week containing d. */
export function startOfWeek(d = new Date()): Date {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}

export function isThisWeek(iso: string, now = new Date()): boolean {
  const t = new Date(iso).getTime();
  const s = startOfWeek(now).getTime();
  return t >= s && t < s + 7 * 86_400_000;
}

export const fmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

export const fmtShort = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Value for a datetime-local input in local time. */
export function localDateTimeValue(d = new Date()): string {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 16);
}
