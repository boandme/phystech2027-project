# Project name
SteadyHome

# Tagline
A 10-minute fall-risk check at home: the same strength and balance tests doctors use, guided step by step with a helper, scored, and printed for your next appointment. A phone can help count.

# About the project

## Inspiration
More than one in four people aged 65 and older fall each year, and fewer than half tell their doctor (CDC). Falls lead to about 4.5 million emergency department visits a year among older people. Yet the screening that catches fall risk early is simple. The CDC's STEADI program gives clinicians three questions, a 30-second chair stand and a 4-stage balance test that need only a chair and a stopwatch.

The problem is that these checks mostly happen in a clinic, if at all. A family at home doesn't know the protocol, the cutoffs, or what a result means. I wanted to put the check in a browser so an older adult and a helper (a daughter, a neighbour, a carer) could do it safely in ten minutes and walk into the next appointment with a result in hand.

## What it does
SteadyHome is a guided, five-step check:

1. **About you and safety.** Age and sex (for the CDC score table), and a required confirmation that someone will stand right next to the person. The check won't start without it. An optional step turns on the phone's motion sensor.
2. **Three questions** from CDC's STEADI guide: *Have you fallen in the past year? Do you feel unsteady when standing or walking? Do you worry about falling?* Big Yes/No buttons.
3. **30-second chair stand.** Plain instructions (sit in the middle of the chair, arms crossed at the wrists against the chest), a spoken "3, 2, 1, Go" and "Stop", and a huge button the helper taps for each full stand (or the space bar). If the phone is held against the chest or worn at the waist, it counts stands too. If the two counts differ by two or more, the app says to trust the helper. There is a checkbox for "needed arms to stand", which scores 0 as the protocol says.
4. **4-stage balance test.** Footprint diagrams for each position (feet side by side, instep to big toe, tandem, one foot), "Ready, begin" spoken, a 10-second timer, and a big "Feet moved or needed support" button. The phone watches for large movements and prompts the helper if it feels one. The test stops at the first position held for less than 10 seconds, as the CDC protocol says.
5. **Your summary.** Scored against the CDC tables: any "yes" to the key questions, chair stands below average for age and sex, and failing to hold the tandem stand for 10 seconds are each flagged with the CDC's own wording. Two small charts show the chair-stand count against the below-average line for that age and sex, and the seconds held in each balance position against the 10-second goal. A plain summary follows, with what helps (strength and balance exercise; CDC suggests physical therapy or programs such as Tai Chi for people who can't hold the tandem stand). The summary prints on one page.

**My progress** keeps every check on the device and charts chair stands over time against the cutoff line. **See the sensor** replays a real held-out research recording through the detector sample by sample, so anyone can watch it work without a phone. **Accuracy** reports how well the phone does and where it falls short.

## How we built it
- **Next.js (App Router, TypeScript) and Tailwind CSS.** Large type (17 px base), 48 px minimum touch targets, high contrast, one task per screen, spoken prompts (Web Speech API) and beeps (Web Audio).
- **Scoring** (`/api/score`): the CDC 30-Second Chair Stand table (ages 60–94, by sex), the tandem-stand rule, the stopping rule and the key questions, with inputs validated and nothing stored.
- **Phone sensor** (DeviceMotionEvent, with the iOS permission prompt): acceleration including gravity, converted to g.
- **The detector** (`lib/detector.ts`): two filtered copies of the acceleration (0.15 s and 2 s) estimate where gravity points now and a moment ago. Standing up or sitting down tilts the trunk and jolts the body, so the angle between the two copies and the jitter of the acceleration size both rise. Their scaled sum is a score, and each peak above the trigger level is a transition. A stand is counted at the first, third, fifth... transition. Using only angles and magnitudes makes it independent of how the phone is held and of the opposite sign conventions on iPhone and Android, and a test proves it.
- **Validation in Python** (`scripts/transitions.py`) with the same arithmetic, on the UCI "Smartphone-Based Recognition of Human Activities and Postural Transitions" dataset (CC BY 4.0): 30 volunteers with a waist phone at 50 Hz, every activity labelled by hand. I tuned three settings on volunteers 1–15 and tested once on volunteers 16–30.
- **Cross-language check:** a Vitest test runs the TypeScript detector on a held-out recording and requires exactly the same detections as the Python script.
- **Whole-trace analysis** (`/api/analyze`) counts transitions in a complete recording; the replay page uses it to confirm the live count. The live site is a static build on GitHub Pages that runs the API handlers in the browser.
- **Tests (11):** the cross-language match, detections inside labelled transitions, silence when the phone is still in any orientation, sign-flip invariance, a synthetic lean-and-rise, the balance monitor, and the CDC scoring cases (table lookups, below-average stands, failed tandem stand, arms used, ages outside the table).

## Results
On the 15 held-out volunteers (59 real sit-to-stand and stand-to-sit transitions, 50 minutes of sitting and standing still):
- **94.9% of real transitions detected** (56 of 59), and **93.3% of detections were real**.
- **4.8 false alarms per hour** of sitting or standing still. Median timing error was 0.27 s.
- On the tuning volunteers: 100% found and 98.2% real.

Back-to-back repetitions are weaker. The dataset only has single transitions with pauses between them, so as a stress test I spliced real stand-ups and sit-downs from the held-out volunteers into continuous sequences of 8, 12 and 16 repetitions (60 sequences). The phone counted exactly right in 41.7% of them and within one stand in 66.7%, and it tended to undercount (by 0.72 stands on average). That is why the helper's count is the score and the phone is an assistant. The accuracy page says this in plain words.

## Challenges we ran into
- **My first detector was wrong-footed by physics.** I started by integrating vertical acceleration to find the rise of standing up. On real data, sit-to-stand produced *negative* vertical velocity, because the trunk tilts forward and the gravity estimate lags, and the tilt swamped the small rise of a waist-worn phone. Turning that around (using the tilt itself as the signal) took F1 on the tuning volunteers from 0.26 to 0.99.
- **Continuous repetitions merge.** A threshold detector sees a 30-second burst of sit-stand-sit as one long event. I added a split rule (a dip below 55% of the peak followed by a new peak counts as a new transition), but I couldn't fully test it without real continuous data, so I built the stress test and reported it.
- **Safety over automation.** It was tempting to let the phone run the balance test alone. The CDC sheet says to stand next to the person and hold their arm into position, so the app requires a helper and gives them the decisive button.

## Accomplishments that we're proud of
- A complete STEADI home check that a family can do in ten minutes, with the CDC's own cutoffs and wording.
- A sensor detector validated on held-out people from public data, cross-checked between Python and TypeScript, with its weak spot published.
- A replay demo that shows the detector working on a real recording, live in the browser.

## What I learned
I learned that the simplest signal can be the right one: the tilt I first treated as noise was the most reliable sign of standing up. I also learned how much a screening tool's design is about safety and trust: who presses the button, when the test stops, and what the result tells you to do next.

## What's next
- Validate with older adults doing real 30-second tests, phone against the chest, with video-counted stands as ground truth.
- Add the Timed Up and Go test, which the phone could time from the first stand-up to the final sit-down.
- A share link or PDF for a physical therapist, and reminders to repeat the check.
- Spanish and other languages for both text and spoken prompts.

# Presentation abstract
SteadyHome is a free web app that brings the CDC's STEADI fall-risk screening home. More than one in four adults aged 65 and older fall each year, and fewer than half tell their doctor, yet the screening is simple: three questions, a 30-second chair stand and a 4-stage balance test. SteadyHome guides an older adult and a helper through each step with large type, spoken prompts, timers and the CDC stopping rules, requires the helper to stand by, scores the results against the CDC tables, and prints a one-page summary for the doctor, with progress tracked over time. A phone held against the chest or worn at the waist can count stands and watch for steps. Its detector uses the tilt and jolt of standing up, works on any phone orientation, and was validated on a public research dataset: on 15 volunteers held out from tuning it found 94.9% of real sit-to-stand and stand-to-sit movements, with 93.3% of detections real. Back-to-back repetitions are harder, so the helper's count stays the official score.

# Built with
Next.js, React, TypeScript, Tailwind CSS, Web Audio API, Web Speech API, DeviceMotion API, Python, NumPy, Vitest, Playwright, GitHub Pages, UCI HAPT dataset

# References
1. CDC. Older Adult Falls Data. https://www.cdc.gov/falls/data-research/facts-stats/index.html
2. CDC STEADI. Assessment: 30-Second Chair Stand (2017). https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-30Sec-508.pdf
3. CDC STEADI. Assessment: The 4-Stage Balance Test (2017). https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-4Stage-508.pdf
4. CDC STEADI. Pocket Guide: Preventing Falls in Older Patients (2019). https://www.cdc.gov/steadi/media/pdfs/steadi-pocketguide-508.pdf
5. Reyes-Ortiz J, Anguita D, Oneto L, Parra X (2015). Smartphone-Based Recognition of Human Activities and Postural Transitions [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C54G7M (CC BY 4.0)

# Links
- GitHub: https://github.com/boandme/steadyhome
- Website: https://boandme.github.io/steadyhome/
