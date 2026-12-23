# SteadyHome: 7-minute talk (plus about 3 minutes of Q&A)

Setup: laptop with Chrome on the landing page, a phone with the site open and the motion sensor allowed, a sturdy armless chair, and a helper (or a volunteer from the audience) for the live chair stand. Backup: the replay page works with no phone at all.

## 0:00–1:00 · The problem
- More than 1 in 4 people aged 65 and older fall each year; fewer than half tell their doctor (CDC). About 4.5 million emergency visits a year.
- The screening is simple: CDC STEADI's three questions, 30-second chair stand and 4-stage balance test. But it happens in clinics, if at all.
- At home, families don't know the protocol, the cutoffs or what a result means.

## 1:00–1:30 · The idea
"SteadyHome brings the CDC check home: guided step by step with a helper, scored with the CDC tables, printed for the doctor, and a phone that helps count."

## 1:30–4:30 · Live demo
1. **Safety first (20 s):** the check won't start until the helper box is ticked. Turn on the phone sensor.
2. **Three questions (20 s).**
3. **Chair stand, live (60 s):** I hold the phone against my chest with arms crossed; the helper taps. Show both counts after "Stop".
4. **Balance (40 s):** show the tandem stand screen; press "Feet moved" partway through to show the CDC stopping rule.
5. **Summary (30 s):** the flags in the CDC's wording, "What helps", Print. Then My progress.

## 4:30–5:45 · Does the phone work?
- Open "See the sensor": play the held-out research recording at 10×; both real transitions found, no false alarms; the server confirms.
- Accuracy: 94.9% of real transitions found on 15 held-out volunteers, 93.3% of detections real, 4.8 false alarms per hour of sitting still.
- The story of the bug: vertical motion pointed the wrong way, and the trunk tilt turned out to be the signal.

## 5:45–7:00 · Honest limits and what's next
- Back-to-back reps are harder (stress test: exact in 42%, within one in 67%), so the helper's count is the score.
- The dataset's volunteers were 19–48; the next step is validating with older adults and video-counted stands.
- Next: the Timed Up and Go test, a share link for physical therapists, more languages.

## Likely judge questions
**Isn't it dangerous to do balance tests at home?** That's why a helper is required before the check starts, the helper is told to stand right next to the person and hold their arm into position (as the CDC sheet says), and the test stops at the first position not held for 10 seconds.

**How do you know the phone counts correctly?** I tuned it on 15 volunteers from a public dataset and tested once on 15 others: it found 94.9% of real transitions with 93.3% precision. For continuous reps it is weaker, and I publish that, which is why the helper's count is the score.

**Why not use the camera?** Camera pose estimation needs good framing and lighting, and many people don't want a camera on at home. The motion sensor works in a pocket, offline, with no images.

**Does it diagnose anything?** No. It runs the same screening steps the CDC gives clinicians, reports results in the CDC's words, and tells people to share them with a doctor or physical therapist.

**What about privacy?** Answers are sent only to be scored and aren't stored. History stays on the device.

**Who would use it?** Older adults and families, and physical therapists or community fall-prevention programs who want patients to repeat the checks between visits.

**What was hardest?** Realising my detector was measuring the wrong thing: tilt, not rise. Switching to tilt took the detector from mostly wrong to almost always right on the tuning data.
