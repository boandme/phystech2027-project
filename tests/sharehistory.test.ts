import { describe, expect, it } from "vitest";
import { decodeHistory, encodeHistory, type SharedEntry } from "@/lib/sharehistory";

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
