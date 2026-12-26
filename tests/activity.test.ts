import { describe, expect, it } from "vitest";
import { LEVELS, SOURCE_PAGES, STOP_SIGNS, WHOM, levelFromCheck, nextWeeks, weekFor, weeklyMinutes, type Level } from "@/lib/activity";
import type { SavedCheck } from "@/lib/progress";

const base: SavedCheck = { at: "2026-12-01T10:00:00Z", chairStands: 14, usedArms: false, balance: [10, 10, 10, 10], cutoff: 12, tug: 9 };

describe("activity plan", () => {
  it("reads the level from a saved check", () => {
    expect(levelFromCheck(base)).toBe("keep");
    expect(levelFromCheck({ ...base, chairStands: 8 })).toBe("build");
    expect(levelFromCheck({ ...base, usedArms: true })).toBe("build");
    expect(levelFromCheck({ ...base, balance: [10, 10, 6, null] })).toBe("support");
    expect(levelFromCheck({ ...base, balance: [10, 4, null, null] })).toBe("support");
    expect(levelFromCheck({ ...base, tug: 12.4 })).toBe("support");
    expect(levelFromCheck({ ...base, chairStands: 8, tug: 13 })).toBe("support");
    expect(levelFromCheck({ ...base, chairStands: null, balance: [null, null, null, null], tug: null })).toBeNull();
  });
  it("puts balance on three days and strength on two, as the guidelines describe", () => {
    for (const l of Object.keys(LEVELS) as Level[]) {
      const w = weekFor(l);
      expect(w).toHaveLength(7);
      expect(w.filter((d) => d.blocks.some((b) => b.kind === "balance")).length).toBe(3);
      expect(w.filter((d) => d.blocks.some((b) => b.kind === "strength")).length).toBe(2);
      expect(w.some((d) => d.blocks.length === 0)).toBe(true);
    }
  });
  it("keeps walks to 5 to 15 minutes, 2 to 3 times a week, for the support level", () => {
    const walks = weekFor("support").flatMap((d) => d.blocks).filter((b) => b.kind === "walk");
    expect(walks.length).toBeGreaterThanOrEqual(2);
    expect(walks.length).toBeLessThanOrEqual(3);
    for (const b of walks) { expect(b.minutes).toBeGreaterThanOrEqual(5); expect(b.minutes).toBeLessThanOrEqual(15); }
  });
  it("reaches 150 minutes a week only at the keep level, and says how to grow otherwise", () => {
    expect(weeklyMinutes(weekFor("keep"))).toBeGreaterThanOrEqual(150);
    expect(weeklyMinutes(weekFor("build"))).toBeLessThan(150);
    expect(nextWeeks("build")).toMatch(/toward 150 minutes/);
    expect(nextWeeks("keep")).toMatch(/150 to 300/);
  });
  it("support plans keep a helper and something to hold in every balance session", () => {
    for (const d of weekFor("support")) for (const b of d.blocks.filter((x) => x.kind === "balance")) expect(b.text).toMatch(/counter.*helper|helper.*counter/);
    expect(WHOM.support.join(" ")).toMatch(/physical therapist/);
  });
  it("names stop signs and cites every page", () => {
    expect(STOP_SIGNS.join(" ")).toMatch(/Chest pain/);
    for (const v of Object.values(SOURCE_PAGES)) expect(v).toBeGreaterThan(0);
  });
});
