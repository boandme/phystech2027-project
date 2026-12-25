/** A calendar file (RFC 5545) for the repeat check: one 30-minute event at 10 AM local time, with an alert. */
const two = (n: number) => String(n).padStart(2, "0");
/** Local time without a zone, so the reminder stays at 10 AM wherever the person is. */
const stamp = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;

/** Three months from `from`, at 10 AM; a day that doesn't exist in that month (May 31 + 3) moves to its last day. */
export function recheckDate(from: Date, months = 3): Date {
  const y = from.getFullYear(), m = from.getMonth() + months;
  const last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(from.getDate(), last), 10, 0);
}

/** RFC 5545 lines are at most 75 octets: longer ones continue on the next line after a space (text here is ASCII). */
const fold = (line: string) => line.length <= 75 ? line : line.match(/^.{1,75}|.{1,74}/g)!.join("\r\n ");

export function recheckIcs(at: Date, url: string, now: Date): string {
  const made = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SteadyHome//Repeat check//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${stamp(at)}-recheck@steadyhome`, `DTSTAMP:${made}`, `DTSTART:${stamp(at)}`, "DURATION:PT30M",
    "SUMMARY:SteadyHome fall-risk check (with a helper and the same chair)", `URL:${url}`, `DESCRIPTION:Repeat the check at the same time of day\\, with the same chair: ${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:SteadyHome fall-risk check", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
