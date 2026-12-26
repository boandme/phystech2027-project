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
export type Input = { age: number; sex: Sex; answers: Answers; chairStands: number | null; usedArms?: boolean; balance: (number | null)[]; tug?: number | null };

/** Timed Up and Go: CDC STEADI says an older adult who takes 12 seconds or more is at risk for falling. */
export const TUG_LINE = 12;
export type Finding = { level: "ok" | "flag" | "info"; text: string };

export function score(inp: Input) {
  const findings: Finding[] = [];
  const yes = Object.entries(inp.answers).filter(([, v]) => v === true).map(([k]) => k);
  const screen = yes.length > 0;
  if (screen) findings.push({ level: "flag", text: `You answered yes to ${yes.length} of the 3 key questions. CDC's STEADI guide treats any yes as a sign of higher fall risk worth discussing with a doctor.` });
  else if (Object.values(inp.answers).every((v) => v === false)) findings.push({ level: "ok", text: "No to all 3 key questions." });

  const cut = chairCutoff(inp.age, inp.sex);
  const stands = inp.usedArms ? 0 : inp.chairStands;
  const standsText = (n: number) => `${n} ${n === 1 ? "stand" : "stands"} in 30 seconds`;
  let chairBelow: boolean | null = null;
  if (stands !== null && stands !== undefined) {
    if (cut === null) findings.push({ level: "info", text: `${standsText(stands)}. The CDC table covers ages 60–94, so there is no cutoff for age ${inp.age}.` });
    else {
      chairBelow = stands < cut;
      findings.push(chairBelow
        ? { level: "flag", text: `${standsText(stands)} is below average for ${inp.sex === "male" ? "men" : "women"} aged ${inp.age} (below ${cut}). A below-average score indicates a risk for falls.` }
        : { level: "ok", text: `${standsText(stands)}: not below average for your age (cutoff ${cut}).` });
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
    if (tandemFail && stoppedEarly && b[2] === null)
      findings.push({ level: "flag", text: `Couldn't hold position ${held + 1} (${BALANCE_STAGES[held].name.toLowerCase()}) for 10 seconds, so the test stopped before the tandem stand. CDC: an older adult who cannot hold the tandem stand for at least 10 seconds is at increased risk of falling.` });
    else if (tandemFail) findings.push({ level: "flag", text: "Couldn't hold the tandem stand for 10 seconds. CDC: an older adult who cannot hold the tandem stand for at least 10 seconds is at increased risk of falling." });
    else findings.push({ level: tandemFail === false ? "ok" : "info", text: `Held ${held} of 4 positions for 10 seconds${held < 4 && b[held] !== null ? `; position ${held + 1} for ${(b[held] as number).toFixed(1)} s` : ""}.` });
  }
  let tugSlow: boolean | null = null;
  if (inp.tug !== null && inp.tug !== undefined) {
    tugSlow = inp.tug >= TUG_LINE;
    findings.push(tugSlow
      ? { level: "flag", text: `The walking test (Timed Up and Go) took ${inp.tug.toFixed(1)} seconds. CDC: an older adult who takes ${TUG_LINE} seconds or more is at risk for falling.` }
      : { level: "ok", text: `The walking test (Timed Up and Go) took ${inp.tug.toFixed(1)} seconds, under the CDC line of ${TUG_LINE}.` });
  }
  const flags = findings.filter((f) => f.level === "flag").length;
  const summary = flags === 0
    ? "Nothing in these checks points to a higher fall risk today. Keep active, and repeat the check every few months."
    : "Some results point to a higher risk of falling. That is common and often improvable: share this summary with your doctor or a physical therapist, who can look for possible causes and suggest strength and balance exercise.";
  return { screenPositive: screen, chairCutoff: cut, chairBelow, tandemFail, tugSlow, flags, findings, summary };
}

export type Step = { for: "doctor" | "home"; text: string };

/**
 * What to do after the check, built from the results. Phrased as questions to bring and things to do at home,
 * drawn from the actions the CDC STEADI materials list for people who screen at risk; never a diagnosis.
 */
export function nextSteps(r: { answers: Answers; chairBelow: boolean | null; tandemFail: boolean | null; usedArms?: boolean; tugSlow?: boolean | null; flags: number }): Step[] {
  const s: Step[] = [];
  if (r.answers.fell) s.push({ for: "doctor", text: "Tell your doctor about the fall: when it happened, what you were doing, and whether you were hurt." });
  if (r.usedArms) s.push({ for: "doctor", text: "You needed your arms to stand up from the chair, which scores the chair-stand test 0. Ask whether a strength and balance program or physical therapy would help." });
  else if (r.chairBelow) s.push({ for: "doctor", text: "Your chair-stand score was below average for your age. Ask whether a strength and balance program or physical therapy would help." });
  if (r.tandemFail) s.push({ for: "doctor", text: "The balance test didn't reach 10 seconds in the tandem stand. Ask about physical therapy for gait and balance, or an evidence-based program such as Tai Chi." });
  if (r.tugSlow) s.push({ for: "doctor", text: `The walking test took ${TUG_LINE} seconds or more. Ask your doctor or a physical therapist to watch you walk and turn, and whether a cane or walker would help.` });
  if (r.answers.unsteady || r.answers.worry) s.push({ for: "doctor", text: "You feel unsteady or worry about falling. Say so, even if you haven't fallen: it is one of the three questions CDC asks doctors to cover." });
  if (r.flags > 0) {
    s.push({ for: "doctor", text: "Ask whether any of your medicines can make you dizzy or sleepy, and bring the list or the bottles." });
    s.push({ for: "doctor", text: "Ask when your eyes and feet were last checked, and about vitamin D." });
    s.push({ for: "home", text: "Clear the walkways, light the stairs, and put grab bars by the toilet and in the shower." });
    s.push({ for: "home", text: "Bring this sheet to your next appointment, or ask for one sooner." });
    s.push({ for: "home", text: "Start gently with the activity plan's first week of strength, balance and walking, matched to this check, and show it to your doctor." });
  } else {
    s.push({ for: "home", text: "Stay active: the activity plan gives a first week of walking and of exercise that works strength and balance." });
  }
  s.push({ for: "home", text: "Repeat the check in a few months, at the same time of day, with the same chair." });
  return s;
}
