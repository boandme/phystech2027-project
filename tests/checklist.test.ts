import { describe, it, expect } from "vitest";
import { CHECKLIST, checklistScore } from "@/lib/checklist";

describe("Stay Independent checklist", () => {
  it("has the brochure's 12 statements, two worth 2 points, for a maximum of 14", () => {
    expect(CHECKLIST).toHaveLength(12);
    expect(CHECKLIST.filter((q) => q.points === 2).map((q) => q.id)).toEqual(["fallen", "cane"]);
    expect(CHECKLIST.reduce((s, q) => s + q.points, 0)).toBe(14);
  });
  it("4 or more points is at risk; 3 is not", () => {
    expect(checklistScore({ fallen: true, cane: true }).atRisk).toBe(true);
    expect(checklistScore({ unsteady: true, worried: true, curb: true }).atRisk).toBe(false);
    expect(checklistScore({ unsteady: true, worried: true, curb: true, sad: true }).score).toBe(4);
  });
  it("counts answers and lists the yes statements", () => {
    const r = checklistScore({ fallen: true, cane: false, sad: true });
    expect(r.answered).toBe(3);
    expect(r.complete).toBe(false);
    expect(r.yes.map((q) => q.id)).toEqual(["fallen", "sad"]);
  });
});
