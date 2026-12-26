import { describe, expect, it } from "vitest";
import { decodeHistory, encodeHistory, exampleHistory, type SharedEntry } from "@/lib/sharehistory";
import { score } from "@/lib/steadi";
import { progressSummary } from "@/lib/progress";

const e = (at: string, chair: number | null, tug: number | null): SharedEntry => ({ at, age: 74, sex: "female", chairStands: chair, usedArms: false, balance: [10, 10, 3.6, null], tug, flags: 2, cutoff: 10, answers: { fell: false, unsteady: true, worry: null } });

describe("history link", () => {
  it("round-trips saved checks", () => {
    const h = [e("2026-09-20T15:00:00.000Z", 6, 13.2), e("2026-12-20T15:00:00.000Z", 9, null)];
    expect(decodeHistory(encodeHistory(h))).toEqual(h);
  });
  it("keeps only the latest 24 and rejects junk", () => {
    const many = Array.from({ length: 30 }, (_, i) => e(new Date(Date.UTC(2026, 0, 1 + i)).toISOString(), i % 20, null));
    expect(decodeHistory(encodeHistory(many))).toHaveLength(24);
    expect(decodeHistory("SH1.bm90IGpzb24")).toBeNull();
    expect(decodeHistory("nope")).toBeNull();
  });
});

describe("example history", () => {
  it("three made-up checks ending today, each flag count what the scoring gives", () => {
    const now = new Date("2026-12-26T10:00:00Z");
    const h = exampleHistory(now);
    expect(h).toHaveLength(3);
    expect(h[2].at.slice(0, 10)).toBe("2026-12-26");
    for (const e of h) expect(score({ age: e.age, sex: "female", answers: e.answers as never, chairStands: e.chairStands, usedArms: e.usedArms, balance: e.balance, tug: e.tug }).flags).toBe(e.flags);
    expect(progressSummary(h as never, "UTC").join(" ")).toContain("up 4");
    expect(decodeHistory(encodeHistory(h))).toHaveLength(3);
  });
});
