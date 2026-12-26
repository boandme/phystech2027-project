# SteadyHome

**Live site: https://boandme.github.io/steadyhome/**

A 10-minute fall-risk check at home. SteadyHome guides an older adult and a helper through the CDC STEADI
screening (three key questions, the 30-second chair stand, the 4-stage balance test and an optional Timed Up and Go) with spoken prompts and
timers, scores the results against the CDC tables, and produces a printable summary sheet for the doctor (each test
against its CDC line, with the questions to bring and what to do at home) a progress history (with a made-up example to look at before the first check), and an activity plan for the week after the check: balance on three days and strength on two, walking matched to the result, stop signs and whom to ask, each tied to a page of the Physical Activity Guidelines for Americans (2nd edition). Every test screen
splits what the person does from what the helper does. A phone held against the chest or worn at the waist can count stands and watch for steps; its detector is
validated on a public research dataset.

Who it is for: older adults doing the check at home with a family member or carer, and the physical therapists
and fall-prevention programs who want checks repeated between visits.

![The summary sheet for the doctor](docs/screenshots/05-summary.png)

![A first week of activity matched to the result](docs/screenshots/06-activity-plan.png)

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

- `lib/checklist.ts`: the CDC Stay Independent 12-question checklist (Yes 2 or 1 points, 4 or more may be at risk), for someone without a helper
- `lib/reminder.ts`: the repeat-check calendar file; `lib/sharehistory.ts`: saved checks as a link for a physical therapist (after the `#`, opened read-only, never saved)
- `lib/activity.ts`: the week after the check, by result level, with the guideline page for each amount
- `lib/steadi.ts`: STEADI scoring (CDC chair-stand table, tandem-stand rule, Timed Up and Go at 12 seconds, key questions) and next steps
- `lib/detector.ts`: streaming sit-to-stand / stand-to-sit detector and balance monitor
- `scripts/transitions.py`: the same detector in Python, tuned on UCI HAPT volunteers 1–15 and tested on 16–30 (`data/validation.json`)
- `app/api/score`, `app/api/analyze`: scoring and trace analysis
- `public/data/hapt-user16.json`: one held-out HAPT recording used by the replay demo and the cross-language test

Reproduce the validation: download the HAPT dataset from the UCI repository (doi:10.24432/C54G7M) and run
`python3 scripts/transitions.py <path to RawData>` (needs NumPy).

A screening aid based on public CDC STEADI materials; not made by or affiliated with the CDC; not a medical device.
Data: UCI HAPT, CC BY 4.0 (Reyes-Ortiz, Anguita, Oneto, Parra, 2015). Code: MIT licence.
