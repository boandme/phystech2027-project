import type { Metadata } from "next";
import v from "@/data/validation.json";

export const metadata: Metadata = { title: "Accuracy · SteadyHome" };
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

export default function Accuracy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-bold">How accurate is the phone?</h1>
      <p className="mt-3 text-lg text-muted">The scores come from the helper&apos;s count and the stopwatch, exactly as in the CDC sheets. The phone is an assistant: it counts stands and watches for foot movement. Here is how well it does that, measured on public data.</p>

      <h2 className="mt-10 border-t-2 border-ink pt-4 text-2xl font-bold">Detecting sit-to-stand and stand-to-sit</h2>
      <p className="mt-2">Data: the UCI &ldquo;Smartphone-Based Recognition of Human Activities and Postural Transitions&rdquo; dataset (CC BY 4.0): 30 volunteers aged 19–48 with a phone on the waist, 50 samples a second, every activity labelled by hand from video. I tuned the detector&apos;s three settings on volunteers 1–15 and tested once on volunteers 16–30, counting only stretches of sitting, standing and the transitions between them (what a chair-stand test contains).</p>
      <table className="mt-4 w-full text-left">
        <caption className="sr-only">Held-out test results</caption>
        <tbody>
        {[[pct(v.test.recall), `of ${v.test.transitions} real transitions found (held-out volunteers)`], [pct(v.test.precision), "of detections were real transitions"], [`${v.test.falseAlarmsPerHourStill}`, `false alarms per hour of sitting or standing still (${v.test.stillMinutes} minutes tested)`]].map(([n, t]) => (
          <tr key={t} className="border-b-2 border-rule align-baseline"><td className="num w-32 py-3 pr-4 text-2xl font-bold text-act">{n}</td><td className="py-3">{t}</td></tr>
        ))}
        </tbody>
      </table>
      <p className="mt-3 text-[16px] text-muted">Tuning volunteers: {pct(v.dev.recall)} found, {pct(v.dev.precision)} real. Median timing error {v.test.timingMedianAbsS} s. Settings chosen: tilt {v.params.tilt}°, movement {v.params.move} g, slow gravity filter {v.params.tau_s} s.</p>

      <h2 className="mt-10 border-t-2 border-ink pt-4 text-2xl font-bold">Back-to-back repetitions: weaker</h2>
      <p className="mt-2">The dataset has single transitions with pauses between them, not a 30-second test. As a stress test I spliced real stand-ups and sit-downs from the held-out volunteers into continuous sequences of {v.spliced.repsTested.join(", ")} repetitions ({v.spliced.trials} sequences). The phone counted exactly right in {pct(v.spliced.exact)} and within one stand in {pct(v.spliced.within1)}, and it tended to undercount (average {v.spliced.meanError} stands). The spliced movements are slower than a real test (about {v.spliced.meanSecondsPerRep} s per repetition), and splicing adds artefacts, so this is a rough check, not a measurement.</p>
      <p className="mt-2 font-semibold">That is why the helper&apos;s count is the score, and the app says so when the two counts disagree.</p>

      <h2 className="mt-10 border-t-2 border-ink pt-4 text-2xl font-bold">Limits</h2>
      <ul className="mt-2 list-disc space-y-2 pl-5">
        <li>The volunteers were 19–48. Older adults move more slowly and may lean differently; the detector has not been tested on them.</li>
        <li>The dataset&apos;s phone was on the waist. Holding the phone against the chest under crossed arms should give a stronger tilt signal, but that has not been measured here.</li>
        <li>Phones report motion at different rates and with different filtering; the detector adapts to the rate but not to every device.</li>
        <li>The balance monitor flags large movements; it can&apos;t see the feet. The helper decides whether the feet moved.</li>
        <li>SteadyHome is a screening aid based on CDC STEADI tests. It does not diagnose and is not a medical device.</li>
      </ul>

      <h2 className="mt-10 border-t-2 border-ink pt-4 text-2xl font-bold">How the detector works</h2>
      <p className="mt-2">Two filtered copies of the acceleration, a fast one (0.15 s) and a slow one (2 s), estimate where gravity points now and a moment ago. When you stand up or sit down your trunk tilts and the body accelerates, so the angle between the two and the jitter of the acceleration size both rise. Their sum, scaled by the two settings, makes a score; each peak above the trigger level is a transition, and a stand is counted at the first, third, fifth… transition. Using only angles and magnitudes makes it work whichever way the phone is held and on both iPhone and Android sign conventions. The same code runs in the browser and in the Python validation, and a test checks that both find the same transitions on a held-out recording.</p>

      <h2 className="mt-10 border-t-2 border-ink pt-4 text-2xl font-bold">Sources</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-[16px]">
        <li>CDC STEADI. Assessment: 30-Second Chair Stand (2017). <a className="break-all text-act underline" href="https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-30Sec-508.pdf">cdc.gov/steadi</a></li>
        <li>CDC STEADI. Assessment: The 4-Stage Balance Test (2017). <a className="break-all text-act underline" href="https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-4Stage-508.pdf">cdc.gov/steadi</a></li>
        <li>CDC STEADI. Pocket Guide: Preventing Falls in Older Patients (2019). <a className="break-all text-act underline" href="https://www.cdc.gov/steadi/media/pdfs/steadi-pocketguide-508.pdf">cdc.gov/steadi</a></li>
        <li>CDC. Older Adult Falls Data. <a className="break-all text-act underline" href="https://www.cdc.gov/falls/data-research/facts-stats/index.html">cdc.gov/falls</a></li>
        <li>Reyes-Ortiz J, Anguita D, Oneto L, Parra X (2015). Smartphone-Based Recognition of Human Activities and Postural Transitions. UCI Machine Learning Repository. <a className="break-all text-act underline" href="https://doi.org/10.24432/C54G7M">doi:10.24432/C54G7M</a></li>
      </ol>
    </div>
  );
}
