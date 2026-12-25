import { describe, expect, it } from "vitest";
import { recheckDate, recheckIcs } from "@/lib/reminder";

describe("repeat-check reminder", () => {
  it("three months on at 10 AM, clamped to the month's last day", () => {
    expect(recheckDate(new Date(2026, 11, 25, 19, 30))).toEqual(new Date(2027, 2, 25, 10, 0));
    expect(recheckDate(new Date(2026, 10, 30))).toEqual(new Date(2027, 1, 28, 10, 0));
  });
  it("writes one event with an alert", () => {
    const ics = recheckIcs(new Date(2027, 2, 25, 10, 0), "https://example.org/steadyhome/check/", new Date(Date.UTC(2026, 11, 25)));
    expect(ics).toContain("DTSTART:20270325T100000");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});

describe("calendar lines", () => {
  it("folds lines longer than 75 characters", () => {
    const ics = recheckIcs(new Date(2027, 2, 25, 10, 0), "https://example.org/a-rather-long-path/steadyhome/check/", new Date(Date.UTC(2026, 11, 25)));
    for (const l of ics.split("\r\n")) expect(l.length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain("DESCRIPTION:Repeat the check at the same time of day\\, with the same chair: https://example.org/a-rather-long-path/steadyhome/check/");
  });
});
