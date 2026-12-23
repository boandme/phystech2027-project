// Scoring for the CDC STEADI home-assessment tests (2017 assessment sheets; 2019 provider pocket guide).
export type Sex = "female" | "male";

/** 30-Second Chair Stand: below-average scores by age (a below-average score indicates a risk for falls). */
export const CHAIR_CUTOFFS: { from: number; to: number; men: number; women: number }[] = [
  { from: 60, to: 64, men: 14, women: 12 }, { from: 65, to: 69, men: 12, women: 11 }, { from: 70, to: 74, men: 12, women: 10 },
  { from: 75, to: 79, men: 11, women: 10 }, { from: 80, to: 84, men: 10, women: 9 }, { from: 85, to: 89, men: 8, women: 8 },
  { from: 90, to: 94, men: 7, women: 4 },
];
export function chairCutoff(age: number, sex: Sex): number | null {
  const row = CHAIR_CUTOFFS.find((r) => age >= r.from && age <= r.to);
  return row ? (sex === "male" ? row.men : row.women) : null;
}

export const BALANCE_STAGES = [
  { n: 1, name: "Feet side by side", how: "Stand with your feet side by side." },
  { n: 2, name: "Instep to big toe", how: "Place the instep of one foot so it is touching the big toe of the other foot." },
  { n: 3, name: "Tandem stand", how: "Place one foot in front of the other, heel touching toe." },
  { n: 4, name: "Stand on one foot", how: "Stand on one foot." },
];

export const KEY_QUESTIONS = [
  { id: "fell", text: "Have you fallen in the past year?" },
  { id: "unsteady", text: "Do you feel unsteady when standing or walking?" },
  { id: "worry", text: "Do you worry about falling?" },
] as const;

export type Answers = Record<(typeof KEY_QUESTIONS)[number]["id"], boolean | null>;
export type Input = { age: number; sex: Sex; answers: Answers; chairStands: number | null; usedArms?: boolean; balance: (number | null)[] };
export type Finding = { level: "ok" | "flag" | "info"; text: string };

export function score(inp: Input) {
  const findings: Finding[] = [];
  const yes = Object.entries(inp.answers).filter(([, v]) => v === true).map(([k]) => k);
  const screen = yes.length > 0;
  if (screen) findings.push({ level: "flag", text: `You answered yes to ${yes.length} of the 3 key questions. CDC's STEADI guide treats any yes as a sign of higher fall risk worth discussing with a doctor.` });
  else if (Object.values(inp.answers).every((v) => v === false)) findings.push({ level: "ok", text: "No to all 3 key questions." });

  const cut = chairCutoff(inp.age, inp.sex);
  const stands = inp.usedArms ? 0 : inp.chairStands;
  let chairBelow: boolean | null = null;
  if (stands !== null && stands !== undefined) {
    if (cut === null) findings.push({ level: "info", text: `${stands} stands in 30 seconds. The CDC table covers ages 60–94, so there is no cutoff for age ${inp.age}.` });
    else {
      chairBelow = stands < cut;
      findings.push(chairBelow
        ? { level: "flag", text: `${stands} stands in 30 seconds is below average for ${inp.sex === "male" ? "men" : "women"} aged ${inp.age} (below ${cut}). A below-average score indicates a risk for falls.` }
        : { level: "ok", text: `${stands} stands in 30 seconds: not below average for your age (cutoff ${cut}).` });
    }
    if (inp.usedArms) findings.push({ level: "flag", text: "Needing your arms to stand means the test is scored 0." });
  }
  let tandemFail: boolean | null = null;
  const b = inp.balance;
  if (b.some((x) => x !== null)) {
    let held = 0;
    while (held < 4 && b[held] !== null && (b[held] as number) >= 10) held++;
    const stoppedEarly = held < 2 && b[held] !== null;
    tandemFail = b[2] !== null ? (b[2] as number) < 10 : stoppedEarly ? true : null;
    if (tandemFail) findings.push({ level: "flag", text: "Couldn't hold the tandem stand for 10 seconds. CDC: an older adult who cannot hold the tandem stand for at least 10 seconds is at increased risk of falling." });
    else findings.push({ level: tandemFail === false ? "ok" : "info", text: `Held ${held} of 4 positions for 10 seconds${held < 4 && b[held] !== null ? `; position ${held + 1} for ${(b[held] as number).toFixed(1)} s` : ""}.` });
  }
  const flags = findings.filter((f) => f.level === "flag").length;
  const summary = flags === 0
    ? "Nothing in these checks points to a higher fall risk today. Keep active, and repeat the check every few months."
    : "Some results point to a higher risk of falling. That is common and often improvable: share this summary with your doctor or a physical therapist, who can look for possible causes and suggest strength and balance exercise.";
  return { screenPositive: screen, chairCutoff: cut, chairBelow, tandemFail, flags, findings, summary };
}
