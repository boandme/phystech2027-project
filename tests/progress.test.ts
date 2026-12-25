import { describe, expect, it } from "vitest";
import { positionsHeld, progressSummary } from "../lib/progress";

const c = (at: string, n: number | null, bal: (number | null)[], cutoff: number | null = 10, usedArms = false) => ({ at, chairStands: n, usedArms, balance: bal, cutoff });

describe("progress", () => {
  it("counts positions held from the first", () => {
    expect(positionsHeld([10, 10, 6.2, null])).toBe(2);
    expect(positionsHeld([10, 10, 10, 10])).toBe(4);
    expect(positionsHeld([null, null, null, null])).toBe(0);
  });
  it("describes a rise that crosses the CDC line", () => {
    const s = progressSummary([c("2026-06-20T10:00:00Z", 7, [10, 10, 4, null]), c("2026-12-20T10:00:00Z", 11, [10, 10, 10, 3])]);
    expect(s[0]).toBe("Chair stands: 7 on June 20, 11 on December 20 (up 4). The latest is at or above the CDC line of 10.");
    expect(s[1]).toBe("Balance: 2 of 4 positions held at first, 3 of 4 now, better.");
  });
  it("flags a drop, and scores arms-needed as 0", () => {
    const s = progressSummary([c("2026-06-20T10:00:00Z", 9, [10, null, null, null]), c("2026-09-20T10:00:00Z", 8, [10, null, null, null], 10, true)]);
    expect(s[0]).toContain("(down 9)");
    expect(s[0]).toContain("still under the CDC line of 10");
    expect(s[0]).toContain("worth mentioning to the doctor");
  });
  it("asks for a second check when there is one", () => {
    expect(progressSummary([c("2026-06-20T10:00:00Z", 12, [10, 10, 10, 10])])[0]).toMatch(/^One chair-stand result so far \(12 on June 20\)/);
    expect(progressSummary([])).toEqual([]);
  });
});

describe("summary dates use the person's time zone", () => {
  it("an evening check in New York is dated that evening, not the next UTC day", () => {
    const s = progressSummary([c("2026-12-26T02:00:00Z", 9, [10, null, null, null])], "America/New_York");
    expect(s[0]).toMatch(/on December 25\)/);
  });
});
