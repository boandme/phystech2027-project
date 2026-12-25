/**
 * CDC STEADI "Stay Independent" brochure: "Check Your Risk for Falling", 12 statements scored Yes 2 or 1, No 0.
 * A total of 4 or more means the person may be at risk for falling (validated self-assessment: Rubenstein et al.,
 * J Safety Res 2011;42(6):493-499). Wording and "why it matters" follow the CDC brochure.
 */
export const CHECKLIST = [
  { id: "fallen", points: 2, text: "I have fallen in the past year.", why: "People who have fallen once are likely to fall again." },
  { id: "cane", points: 2, text: "I use or have been advised to use a cane or walker to get around safely.", why: "People who have been advised to use a cane or walker may already be more likely to fall." },
  { id: "unsteady", points: 1, text: "Sometimes I feel unsteady when I am walking.", why: "Unsteadiness or needing support while walking are signs of poor balance." },
  { id: "furniture", points: 1, text: "I steady myself by holding onto furniture when walking at home.", why: "This is also a sign of poor balance." },
  { id: "worried", points: 1, text: "I am worried about falling.", why: "People who are worried about falling are more likely to fall." },
  { id: "push", points: 1, text: "I need to push with my hands to stand up from a chair.", why: "This is a sign of weak leg muscles, a major reason for falling." },
  { id: "curb", points: 1, text: "I have some trouble stepping up onto a curb.", why: "This is also a sign of weak leg muscles." },
  { id: "toilet", points: 1, text: "I often have to rush to the toilet.", why: "Rushing to the bathroom, especially at night, increases your chance of falling." },
  { id: "feet", points: 1, text: "I have lost some feeling in my feet.", why: "Numbness in your feet can cause stumbles and lead to falls." },
  { id: "dizzy", points: 1, text: "I take medicine that sometimes makes me feel light-headed or more tired than usual.", why: "Side effects from medicines can sometimes increase your chance of falling." },
  { id: "sleep", points: 1, text: "I take medicine to help me sleep or improve my mood.", why: "These medicines can sometimes increase your chance of falling." },
  { id: "sad", points: 1, text: "I often feel sad or depressed.", why: "Symptoms of depression, such as not feeling well or feeling slowed down, are linked to falls." },
] as const;

export type ChecklistAnswers = Partial<Record<(typeof CHECKLIST)[number]["id"], boolean>>;
export const CHECKLIST_LINE = 4;

export function checklistScore(a: ChecklistAnswers) {
  const answered = CHECKLIST.filter((q) => a[q.id] !== undefined).length;
  const score = CHECKLIST.reduce((s, q) => s + (a[q.id] ? q.points : 0), 0);
  const yes = CHECKLIST.filter((q) => a[q.id]);
  return { score, max: 14, answered, complete: answered === CHECKLIST.length, atRisk: score >= CHECKLIST_LINE, yes };
}
