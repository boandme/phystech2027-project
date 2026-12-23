# Review (strict judge pass)

Scores (1-10): Impact 9 · Creativity 7 · Execution 8 · Presentation 8.

Three biggest weaknesses and what I did:
1. **Phone counting of back-to-back reps is unproven.** Added a split rule to the detector, built a spliced-sequence
   stress test from held-out volunteers, published the result (exact 41.7%, within one 66.7%) and made the helper's
   count the score, with an on-screen note when the counts differ.
2. **Safety.** The check is gated on a helper confirmation, quotes the CDC "stand next to the patient" note, tells the
   helper to hold the person's arm into position, and enforces the stopping rule.
3. **Judges without a phone can't see the sensor.** Added the replay page: a held-out real recording runs through the
   same detector in the browser and on the server.

Also fixed: each step now scrolls to the top (on phones the next step opened at the bottom), and the countdown timers no longer flood screen readers.

Verification: `npm run build` passes; 11 Vitest tests pass (including exact TypeScript–Python agreement); no secrets;
sources opened (CDC falls data, STEADI 30-second and 4-stage sheets, pocket guide, UCI HAPT licence page).
