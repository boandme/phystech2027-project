// A first week of activity after the check, matched to its result. Every amount and activity comes from the
// Physical Activity Guidelines for Americans, 2nd edition (HHS, 2018); page numbers are in SOURCE_PAGES.
import type { SavedCheck } from "./progress";

export type Level = "keep" | "build" | "support";

export const LEVELS: Record<Level, { name: string; when: string }> = {
  keep: { name: "Keep going", when: "Every test at or above its CDC line" },
  build: { name: "Build strength", when: "Chair stands below the CDC line for your age, or needed arms to stand" },
  support: { name: "Balance with support", when: "Tandem stand under 10 seconds, or the walking test 12 seconds or more" },
};

/** The plan level from a saved check: balance or walking below the line outranks the chair stand. */
export function levelFromCheck(c: SavedCheck): Level | null {
  const b = c.balance;
  const anyBalance = b.some((t) => t !== null);
  const tandemFail = b[2] !== null && b[2] !== undefined ? (b[2] as number) < 10 : anyBalance && (b[0] !== null && (b[0] as number) < 10 || b[1] !== null && (b[1] as number) < 10);
  const tugSlow = typeof c.tug === "number" && c.tug >= 12;
  if (tandemFail || tugSlow) return "support";
  const chairBelow = c.usedArms || (c.chairStands !== null && c.cutoff !== null && c.chairStands < c.cutoff);
  if (chairBelow) return "build";
  if (c.chairStands === null && !anyBalance && c.tug == null) return null;
  return "keep";
}

export type Block = { kind: "walk" | "strength" | "balance"; minutes?: number; text: string };
export type Day = { day: string; blocks: Block[] };

export const SOURCE = "Physical Activity Guidelines for Americans, 2nd edition, U.S. Department of Health and Human Services, 2018";
export const SOURCE_URL = "https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf";
export const SOURCE_PAGES = {
  adults: 8, // 150 to 300 minutes a week of moderate activity; muscle strengthening on 2 or more days
  olderAdults: 9, // multicomponent activity including balance; effort relative to fitness; as active as conditions allow
  falls: 38, // multicomponent programs reduce falls; low-intensity walking alone does not seem to reduce fall injuries
  balance: 73, // about three balance sessions a week; heel-to-toe walking, standing from a sitting position
  oneLeg: 30, // standing on one leg as a balance activity
  intensity: 72, // moderate effort: able to talk but not sing; one set of 8 to 12 repetitions is effective
  safe: 88, // start low and go slow; under a provider's care with chronic conditions or symptoms
  startSmall: 90, // walking 5 to 15 minutes, 2 to 3 times a week, is a low-risk start
  symptoms: 93, // new symptoms such as chest pain or pressure, dizziness, or joint pain: consult a provider
};

const STAND: Record<Level, string> = {
  keep: "Stand up from a chair and sit back down slowly, arms crossed: one set of 8 to 12.",
  build: "Stand up from a firm chair and sit back down slowly, hands on the armrests if you need them, as many times as feels comfortable, building toward one set of 8 to 12.",
  support: "Stand up from a firm chair with armrests and sit back down slowly, hands on the armrests and your helper nearby, as many times as feels comfortable.",
};
const BAL: Record<Level, string> = {
  keep: "Walk heel to toe along a hallway, turn, and walk back; then stand on one leg for up to 10 seconds each side.",
  build: "Walk heel to toe beside a kitchen counter, a hand ready on it; then stand with one foot in front of the other for up to 10 seconds.",
  support: "Stand with one foot in front of the other for up to 10 seconds, both hands on the kitchen counter and your helper beside you; then switch feet.",
};
const WALK: Record<Level, number> = { keep: 30, build: 15, support: 10 };

/** One week: balance on three days, strength on two, walking on the rest, with one rest day. */
export function weekFor(level: Level): Day[] {
  const w = WALK[level];
  const walk = (): Block => ({ kind: "walk", minutes: w, text: level === "keep" ? `Walk ${w} minutes at a pace where you can talk but not sing.` : `Walk ${w} minutes at an easy pace, somewhere flat and well lit.` });
  const strength = (): Block => ({ kind: "strength", text: STAND[level] });
  const balance = (): Block => ({ kind: "balance", text: BAL[level] });
  return [
    { day: "Monday", blocks: [balance(), walk()] },
    { day: "Tuesday", blocks: [strength(), ...(level === "support" ? [] : [walk()])] },
    { day: "Wednesday", blocks: [balance(), walk()] },
    { day: "Thursday", blocks: [strength(), ...(level === "support" ? [] : [walk()])] },
    { day: "Friday", blocks: [balance(), walk()] },
    { day: "Saturday", blocks: level === "keep" ? [walk()] : [] },
    { day: "Sunday", blocks: [] },
  ];
}

export function weeklyMinutes(week: Day[]): number {
  return week.reduce((s, d) => s + d.blocks.reduce((t, b) => t + (b.minutes ?? 0), 0), 0);
}

/** How the plan grows: a little at a time, toward the 150 minutes a week of the guidelines. */
export function nextWeeks(level: Level): string {
  const m = weeklyMinutes(weekFor(level));
  if (m >= 150) return `This week already reaches ${m} minutes of walking, within the guidelines' 150 to 300 minutes a week. Keep the balance and strength days.`;
  return `This week is ${m} minutes of walking. Add 5 minutes to each walk every week or two while it feels comfortable, toward 150 minutes a week; if a health condition doesn't allow that, be as active as it does allow.`;
}

export const STOP_SIGNS = [
  "Chest pain or pressure",
  "Dizziness",
  "New joint pain",
];

export const WHOM: Record<Level, string[]> = {
  keep: ["Your doctor at the next visit: bring the summary sheet from the check."],
  build: [
    "Your doctor: ask whether a strength and balance program or physical therapy would help, and bring the summary sheet.",
    "If you have a chronic condition, ask what kinds and amounts of activity suit you before adding more.",
  ],
  support: [
    "Your doctor, soon: ask for a referral to a physical therapist for gait and balance, and bring the summary sheet.",
    "A physical therapist can show you which balance exercises are safe to do without holding on, and when.",
    "Do the balance practice only with your helper there until then.",
  ],
};
