# SteadyHome

**Live site: https://boandme.github.io/phystech2027-project/**

A 10-minute fall-risk check at home. SteadyHome guides an older adult and a helper through the CDC STEADI
screening (three key questions, the 30-second chair stand and the 4-stage balance test) with spoken prompts and
timers, scores the results against the CDC tables, and produces a printable summary for the doctor and a progress
history. A phone held against the chest or worn at the waist can count stands and watch for steps; its detector is
validated on a public research dataset.

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

- `lib/steadi.ts`: STEADI scoring (CDC chair-stand table, tandem-stand rule, key questions)
- `lib/detector.ts`: streaming sit-to-stand / stand-to-sit detector and balance monitor
- `scripts/transitions.py`: the same detector in Python, tuned on UCI HAPT volunteers 1–15 and tested on 16–30 (`data/validation.json`)
- `app/api/score`, `app/api/analyze`: scoring and trace analysis
- `public/data/hapt-user16.json`: one held-out HAPT recording used by the replay demo and the cross-language test

Reproduce the validation: download the HAPT dataset from the UCI repository (doi:10.24432/C54G7M) and run
`python3 scripts/transitions.py <path to RawData>` (needs NumPy).

A screening aid based on public CDC STEADI materials; not made by or affiliated with the CDC; not a medical device.
Data: UCI HAPT, CC BY 4.0 (Reyes-Ortiz, Anguita, Oneto, Parra, 2015). Code: MIT licence.
