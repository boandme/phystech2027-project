import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { TransitionDetector, detectAll, BalanceMonitor } from "@/lib/detector";
import { score, chairCutoff, nextSteps } from "@/lib/steadi";

const rec = JSON.parse(readFileSync("public/data/hapt-user16.json", "utf8"));
const rows: number[][] = rec.mg.map((r: number[]) => r.map((v) => v / 1000));

describe("transition detector", () => {
  it("finds exactly the transitions the Python validation found on a held-out HAPT recording", () => {
    expect(detectAll(rows, 50)).toEqual(rec.pythonEvents);
  });
  it("each detection falls inside a labelled sit-to-stand or stand-to-sit (±1 s)", () => {
    const trans = rec.labels.filter((l: { act: number }) => l.act === 7 || l.act === 8);
    for (const e of detectAll(rows, 50)) expect(trans.some((l: { start: number; end: number }) => e >= l.start - 50 && e <= l.end + 50)).toBe(true);
  });
  it("stays quiet when the phone is still, whatever its orientation or sign convention", () => {
    for (const g of [[0, 0, 1], [0, -1, 0], [0.6, 0, -0.8]]) {
      const d = new TransitionDetector(50);
      for (let i = 0; i < 3000; i++) d.push(g[0] + (Math.sin(i) * 0.002), g[1], g[2]);
      expect(d.events).toEqual([]);
    }
  });
  it("detects a clear tilt-and-move transition in a synthetic signal", () => {
    const d = new TransitionDetector(50);
    for (let i = 0; i < 500; i++) {
      const t = i / 50;
      const th = t > 4 && t < 6 ? Math.sin(((t - 4) / 2) * Math.PI) * 0.6 : 0; // lean forward ~35° and back
      const bump = t > 4.5 && t < 5.5 ? 0.25 * Math.sin((t - 4.5) * 2 * Math.PI) : 0;
      d.push(Math.sin(th), 0, Math.cos(th) * (1 + bump));
    }
    expect(d.events.length).toBe(1);
  });
  it("is invariant to flipping the sign of every axis (iOS vs Android)", () => {
    expect(detectAll(rows.map((r) => r.map((v) => -v)), 50)).toEqual(rec.pythonEvents);
  });
});

describe("balance monitor", () => {
  it("still standing is steady; a step is flagged", () => {
    const m = new BalanceMonitor(50);
    for (let i = 0; i < 500; i++) m.push(0.003 * Math.sin(i / 3), 0, 1);
    expect(m.moved).toBe(false);
    for (let i = 0; i < 50; i++) m.push(0.3 * Math.sin(i / 2), 0.1, 1 + 0.4 * Math.sin(i / 3));
    expect(m.moved).toBe(true);
  });
});

describe("STEADI scoring", () => {
  const no = { fell: false, unsteady: false, worry: false };
  it("uses the CDC chair-stand table", () => {
    expect(chairCutoff(62, "male")).toBe(14);
    expect(chairCutoff(67, "female")).toBe(11);
    expect(chairCutoff(92, "female")).toBe(4);
    expect(chairCutoff(55, "male")).toBeNull();
  });
  it("flags below-average stands, a failed tandem stand and any yes", () => {
    const r = score({ age: 72, sex: "female", answers: { ...no, worry: true }, chairStands: 8, balance: [10, 10, 6.2, null] });
    expect(r.chairBelow).toBe(true); expect(r.tandemFail).toBe(true); expect(r.screenPositive).toBe(true); expect(r.flags).toBe(3);
  });
  it("passes a strong result", () => {
    const r = score({ age: 68, sex: "male", answers: no, chairStands: 15, balance: [10, 10, 10, 7] });
    expect(r.flags).toBe(0); expect(r.chairBelow).toBe(false); expect(r.tandemFail).toBe(false);
  });
  it("scores 0 when arms were needed, and treats stopping at stage 1 as a failed tandem stand", () => {
    const r = score({ age: 80, sex: "male", answers: no, chairStands: 9, usedArms: true, balance: [4, null, null, null] });
    expect(r.chairBelow).toBe(true); expect(r.tandemFail).toBe(true);
  });
  it("handles ages outside the table", () => {
    const r = score({ age: 50, sex: "female", answers: no, chairStands: 14, balance: [null, null, null, null] });
    expect(r.chairBelow).toBeNull(); expect(r.findings[1].text).toMatch(/no cutoff/);
  });
});

describe("next steps", () => {
  it("builds doctor questions from each finding", async () => {
    const { nextSteps } = await import("@/lib/steadi");
    const all = nextSteps({ answers: { fell: true, unsteady: true, worry: false }, chairBelow: true, tandemFail: true, flags: 3 });
    const doc = all.filter((s) => s.for === "doctor").map((s) => s.text).join(" ");
    expect(doc).toMatch(/about the fall/);
    expect(doc).toMatch(/strength and balance program/);
    expect(doc).toMatch(/tandem stand/);
    expect(doc).toMatch(/medicines/);
    expect(all.at(-1)?.text).toMatch(/Repeat the check/);
  });
  it("gives no doctor questions when nothing is flagged", async () => {
    const { nextSteps } = await import("@/lib/steadi");
    const s = nextSteps({ answers: { fell: false, unsteady: false, worry: false }, chairBelow: false, tandemFail: false, flags: 0 });
    expect(s.every((x) => x.for === "home")).toBe(true);
    expect(s).toHaveLength(2);
  });
  it("counts needing arms as a weak chair stand", async () => {
    const { nextSteps } = await import("@/lib/steadi");
    const s = nextSteps({ answers: { fell: false, unsteady: false, worry: false }, chairBelow: null, tandemFail: null, usedArms: true, flags: 1 });
    expect(s.some((x) => /chair-stand/.test(x.text))).toBe(true);
  });
});

describe("balance test that stops before the tandem stand", () => {
  it("names the position that wasn't held", () => {
    const r = score({ age: 75, sex: "female", answers: { fell: false, unsteady: false, worry: false }, chairStands: 12, balance: [10, 4.2, null, null] });
    expect(r.tandemFail).toBe(true);
    expect(r.findings.find((f) => f.level === "flag")?.text).toMatch(/^Couldn't hold position 2 \(instep to big toe\) for 10 seconds, so the test stopped before the tandem stand/);
  });
});

describe("chair-stand wording", () => {
  it("says 1 stand, not 1 stands", () => {
    const r = score({ age: 75, sex: "female", answers: { fell: false, unsteady: false, worry: false }, chairStands: 1, balance: [null, null, null, null] });
    expect(r.findings.some((f) => f.text.startsWith("1 stand in 30 seconds"))).toBe(true);
  });
  it("needing arms is named as the reason, also with no cutoff for the age", () => {
    const r = score({ age: 55, sex: "male", answers: { fell: false, unsteady: false, worry: false }, chairStands: 12, usedArms: true, balance: [null, null, null, null] });
    const steps = nextSteps({ ...r, answers: { fell: false, unsteady: false, worry: false }, usedArms: true });
    expect(steps[0].text).toMatch(/needed your arms/);
    expect(steps.some((s) => /below average for your age/.test(s.text))).toBe(false);
  });
});
