import { describe, it, expect } from "vitest";
import { score, nextSteps, TUG_LINE } from "@/lib/steadi";
import { POST } from "@/app/api/score/route.api";

const base = { age: 76, sex: "female" as const, answers: { fell: false, unsteady: false, worry: false }, chairStands: 12, balance: [10, 10, 10, 10] };

describe("Timed Up and Go", () => {
  it("uses the CDC line of 12 seconds: 12 or more flags, under 12 is fine", () => {
    expect(TUG_LINE).toBe(12);
    expect(score({ ...base, tug: 12 }).tugSlow).toBe(true);
    expect(score({ ...base, tug: 11.9 }).tugSlow).toBe(false);
    expect(score({ ...base, tug: 13.4 }).flags).toBe(1);
    expect(score({ ...base, tug: 9 }).flags).toBe(0);
  });
  it("is optional: no time, no finding and no flag", () => {
    const r = score({ ...base, tug: null });
    expect(r.tugSlow).toBeNull();
    expect(r.findings.some((f) => /Up and Go/.test(f.text))).toBe(false);
    expect(score(base).tugSlow).toBeNull();
  });
  it("a slow walk adds a question for the doctor", () => {
    const r = score({ ...base, tug: 14 });
    const s = nextSteps({ answers: base.answers, chairBelow: r.chairBelow, tandemFail: r.tandemFail, tugSlow: r.tugSlow, flags: r.flags });
    expect(s.some((x) => x.for === "doctor" && /walking test/.test(x.text))).toBe(true);
  });
  it("the scoring API keeps a plausible time and drops an implausible one", async () => {
    const call = async (tug: unknown) => (await (await POST(new Request("http://x/api/score", { method: "POST", body: JSON.stringify({ ...base, tug }) }))).json()).tugSlow;
    expect(await call(15.2)).toBe(true);
    expect(await call(8)).toBe(false);
    expect(await call(1)).toBeNull();
    expect(await call("abc")).toBeNull();
  });
});

import { progressSummary } from "@/lib/progress";
describe("walking test in progress", () => {
  const c = (at: string, tug: number | null) => ({ at, chairStands: null, usedArms: false, balance: [null, null, null, null], cutoff: null, tug });
  it("reports the change between the first and latest walking test against the 12-second line", () => {
    const s = progressSummary([c("2026-01-10T10:00:00Z", 13.6), c("2026-03-10T10:00:00Z", null), c("2026-04-12T10:00:00Z", 11.2)]);
    expect(s).toContain("Walking test: 13.6 s on January 10, 11.2 s on April 12 (2.4 s faster). The latest is under the CDC line of 12 seconds.");
  });
  it("flags getting a second or more slower", () => {
    const s = progressSummary([c("2026-01-10T10:00:00Z", 10.5), c("2026-04-12T10:00:00Z", 12.4)]);
    expect(s.join(" ")).toMatch(/1\.9 s slower\). The latest is still 12 seconds or more, the CDC line\. Slower is worth mentioning/);
  });
  it("older checks without a walking test are ignored", () => {
    expect(progressSummary([c("2026-01-10T10:00:00Z", null)]).some((x) => /Walking/.test(x))).toBe(false);
  });
});
