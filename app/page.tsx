import Link from "next/link";
import v from "@/data/validation.json";
import { Feet } from "@/components/Feet";
import { BALANCE_STAGES, nextSteps, score, type Input } from "@/lib/steadi";

// An example check, scored by the same code the check uses.
const EXAMPLE: Input = { age: 76, sex: "female", answers: { fell: true, unsteady: false, worry: true }, chairStands: 8, balance: [10, 10, 6.2, null] };

export default function Home() {
  const r = score(EXAMPLE);
  const ask = nextSteps({ answers: EXAMPLE.answers, chairBelow: r.chairBelow, tandemFail: r.tandemFail, flags: r.flags }).filter((s) => s.for === "doctor").slice(0, 3);
  const rows = [
    ["Three key questions", "Yes to 2 of 3 (fallen, worried)", true],
    ["30-second chair stand", `${EXAMPLE.chairStands} stands; CDC line ${r.chairCutoff}`, r.chairBelow],
    ["4-stage balance", "Held 2 of 4; tandem 6.2 s", r.tandemFail],
  ] as const;
  return (
    <div>
      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pb-12 pt-8 sm:pt-12 lg:grid-cols-[1fr_1fr] lg:gap-12">
        <div className="min-w-0">
          <h1 className="text-4xl font-bold sm:text-5xl">A 10-minute fall-risk check you can do at home</h1>
          <p className="mt-4 text-xl">For older adults and the family member who helps them. SteadyHome reads out the same three questions, chair stand and balance test doctors use (CDC STEADI), times them, scores them, prints a sheet to take to the next appointment, and then plans a first week of strength, balance and walking matched to the result.</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link href="/check" className="btn btn-primary px-8 text-lg">Start the check</Link>
            <Link href="/plan" className="py-3 font-bold text-act underline hover:decoration-2">See the activity plan</Link>
          </div>
          <p className="mt-4 text-muted">You need a sturdy chair without arms, about 10 minutes, and someone to stand next to you. Free, no account, nothing leaves this device.</p>
          <p className="mt-2 text-muted">No helper today? <Link href="/checklist" className="font-bold text-act underline hover:decoration-2">Answer the CDC&apos;s 12-question checklist</Link> on your own first.</p>
        </div>

        <figure className="sheet min-w-0 p-4 sm:p-6" aria-labelledby="ex-cap">
          <figcaption id="ex-cap" className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2">
            <span className="font-bold">Example summary sheet</span><span className="text-[16px] text-muted">age 76, female</span>
          </figcaption>
          <p className="mt-3 text-xl font-bold">{r.flags} results to talk about with your doctor</p>
          <table className="mt-3 w-full text-left text-[17px]">
            <caption className="sr-only">Example results</caption>
            <tbody>
              {rows.map(([t, res, flag]) => (
                <tr key={t} className="border-b-2 border-rule align-top"><th scope="row" className="py-2 pr-3 font-bold">{t}</th><td className="py-2 pr-3">{res}</td><td className={`whitespace-nowrap py-2 font-bold ${flag ? "text-flag" : "text-held"}`}>{flag ? "Talk about it" : "Fine"}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 font-bold">Ask your doctor</p>
          <ul className="mt-1 list-disc space-y-1 pl-6 text-[17px]">{ask.map((s) => <li key={s.text}>{s.text}</li>)}</ul>
        </figure>
      </section>

      <section className="border-y-2 border-ink bg-sheet">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-3xl font-bold">What happens in the check</h2>
          <div className="mt-6">
            <table className="stack-table w-full text-left">
              <caption className="sr-only">Each part of the check, what the person does and what the helper does</caption>
              <thead><tr className="border-b-2 border-ink"><th className="py-2 pr-4">Part</th><th className="py-2 pr-4">You do</th><th className="py-2 text-helper">Helper does</th></tr></thead>
              <tbody>
                <tr className="border-b-2 border-rule align-top"><th scope="row" className="py-3 pr-4">Three questions<span className="block font-normal text-muted">1 minute</span></th><td data-label="You do" className="py-3 pr-4">Answer yes or no: fallen in the past year, feel unsteady, worry about falling.</td><td data-label="Helper does" className="helper-cell py-3">Reads them out if that helps.</td></tr>
                <tr className="border-b-2 border-rule align-top"><th scope="row" className="py-3 pr-4">Chair stand<span className="block font-normal text-muted">30 seconds</span></th><td data-label="You do" className="py-3 pr-4">Arms crossed, stand up fully and sit down as many times as you can between &ldquo;Go&rdquo; and &ldquo;Stop&rdquo;.</td><td data-label="Helper does" className="helper-cell py-3">Stands beside the chair and taps a large button for each full stand.</td></tr>
                <tr className="border-b-2 border-rule align-top">
                  <th scope="row" className="py-3 pr-4">Balance<span className="block font-normal text-muted">4 × 10 seconds</span></th>
                  <td data-label="You do" className="py-3 pr-4">Hold four foot positions, each harder than the last. The test stops at the first one you can&apos;t hold.
                    <span className="mt-3 flex flex-wrap gap-2" aria-hidden="true">{BALANCE_STAGES.map((b, i) => <span key={b.n} className="origin-top-left scale-75 -mb-8 -mr-7"><Feet stage={i} /></span>)}</span>
                  </td>
                  <td data-label="Helper does" className="helper-cell py-3">Holds your arm into position, lets go, and presses a button if your feet move.</td>
                </tr>
                <tr className="border-b-2 border-rule align-top"><th scope="row" className="py-3 pr-4">Walking test<span className="block font-normal text-muted">optional, under a minute</span></th><td data-label="You do" className="py-3 pr-4">Timed Up and Go: stand up from a chair, walk 10 feet at your normal pace, turn, walk back and sit down.</td><td data-label="Helper does" className="helper-cell py-3">Walks beside you, presses Go and Stop, and watches how you walk and turn.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-2 lg:gap-12">
        <div>
          <h2 className="text-3xl font-bold">Why do it</h2>
          <p className="mt-4">More than one in four people aged 65 and older fall each year, fewer than half tell their doctor, and falls lead to about 4.5 million emergency department visits a year among older people (CDC). The checks take minutes but mostly happen in clinics, if at all.</p>
        </div>
        <div>
          <h2 className="text-3xl font-bold">What the phone does</h2>
          <p className="mt-4">Held against the chest or worn at the waist, it counts stands and watches for a step. On research volunteers it was never tuned on, it found <strong className="num">{(v.test.recall * 100).toFixed(0)}%</strong> of real sit-to-stand and stand-to-sit movements. The helper&apos;s count is still the score. <Link href="/accuracy" className="font-bold text-act underline hover:decoration-2">How accurate is it?</Link></p>
        </div>
      </section>
    </div>
  );
}
