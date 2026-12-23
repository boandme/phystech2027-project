# Idea: SteadyHome — a 10-minute fall-risk check at home

## Problem
More than one in four people aged 65 and older fall each year, fewer than half tell their doctor, and falls lead to
about 4.5 million emergency department visits a year among older people (CDC, Older Adult Falls Data). The CDC's
STEADI program gives clinicians three key questions, a 30-second chair stand and a 4-stage balance test that take
minutes and need only a chair and a stopwatch, yet they mostly happen in clinics, if at all. At home, families don't
know the protocol, the cutoffs or what a result means.

## Who it helps
Older adults and the family member or carer who helps them; physical therapists and community fall-prevention
programs that want patients to repeat the checks between visits.

## Solution
A web app that runs the STEADI checks step by step with large type, spoken "Go"/"Stop" prompts, timers and the
CDC stopping rules; insists a helper stands by; scores against the CDC tables; prints a one-page summary; and tracks
results over time. An optional phone sensor (held against the chest or worn at the waist) counts stands and watches
for steps using a transition detector validated on a public research dataset (UCI HAPT), with the helper's count as
the score of record.

## Ideas considered (8)
1. SteadyHome: guided STEADI check with phone assistance and validation (chosen).
2. Ankle-sprain re-injury prevention: home balance program with phone sway tests.
3. Heat-safe practice planner from forecast WBGT for youth sports.
4. Wheelchair push counting and activity goals from a phone on the frame.
5. Concussion return-to-activity step tracker with symptom checks.
6. Running-load spike monitor from exported GPS runs.
7. Pregnancy-safe activity planner.
8. Cardiac-rehab home session logger with heart-rate zones.

Uniqueness: research apps count chair stands with phones or watches (iPhone sensor studies, Wear OS pilots, an
Android thigh sensor), and a consumer iPhone app markets a sit-to-stand "longevity test", but I found no free,
browser-based tool that runs the whole STEADI home check (questions, chair stand and 4-stage balance) with a helper
protocol, CDC scoring, a printable summary and openly validated sensor assistance. Heat planning overlaps an earlier
queue project; the sprain and concussion ideas have many existing apps.

## Scoring (1-10; weights equal: Impact, Creativity, Execution, Presentation)
| Idea | Impact | Creativity | Execution | Presentation | Mean |
|---|---|---|---|---|---|
| SteadyHome | 9 | 7 | 8 | 9 | 8.25 |
| Sprain balance program | 7 | 7 | 7 | 7 | 7.00 |
| Heat planner | 8 | 6 | 8 | 7 | 7.25 |
| Wheelchair push counter | 7 | 8 | 5 | 7 | 6.75 |

## Critique rounds
**Round 1:** "Unsupervised balance tests are dangerous." Fix: the check won't start until a helper is confirmed,
the helper is told to stand by and hold the person's arm into position, and the CDC stopping rule ends the test.
**Round 1b:** "Phone counting is unreliable." Fix: validate on real public data with a held-out test set, publish
where it is weak (back-to-back reps, young volunteers), and keep the helper's count as the score.
**Round 2:** "A screen is not a diagnosis." Fix: present as a screening aid, CDC wording for what results mean,
and the output is a summary to take to a doctor or physical therapist.
**Round 2b:** "Is it creative?" Fix: the replay demo runs the detector live on a real held-out recording in the
browser, the same code is cross-checked against the Python validation, and the design is built for older users.

## Final scope
Next.js site: landing, guided check (5 steps), progress history, sensor replay demo, accuracy page; API routes
`/api/score`, `/api/analyze`; Python validation script; tests; presentation outline.

## Sources
- CDC, Older Adult Falls Data: https://www.cdc.gov/falls/data-research/facts-stats/index.html
- CDC STEADI assessment sheets (2017) and provider pocket guide (2019): https://www.cdc.gov/steadi/
- Reyes-Ortiz J et al. (2015), UCI HAPT dataset, doi:10.24432/C54G7M (CC BY 4.0)
