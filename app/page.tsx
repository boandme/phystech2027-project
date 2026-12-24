import Link from "next/link";
import v from "@/data/validation.json";
import { Logo } from "@/components/Logo";
import { Feet } from "@/components/Feet";

export default function Home() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pb-10 pt-10 sm:pt-16 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <div className="flex items-center gap-3"><Logo size={52} /><span className="text-3xl font-bold tracking-tight">SteadyHome</span></div>
          <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">A 10-minute fall-risk check you can do at home.</h1>
          <p className="mt-5 max-w-xl text-xl text-muted">More than one in four people aged 65 and older fall each year, and fewer than half tell their doctor (CDC). SteadyHome walks you and a helper through the same strength and balance checks doctors use, scores them, and gives you a one-page summary to take to your next appointment.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/check" className="btn btn-primary px-7 text-lg">Start the check</Link>
            <Link href="/demo" className="btn btn-ghost px-7 text-lg">See the phone sensor</Link>
          </div>
          <p className="mt-4 text-[15px] text-muted">Free, no account. Have someone stand next to you during the tests.</p>
        </div>
        <div className="card min-w-0 p-6">
          <h2 className="text-xl font-semibold">What you&apos;ll do</h2>
          <ol className="mt-4 space-y-4">
            <li className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand-dark">1</span><div><p className="font-semibold">Three questions</p><p className="text-[15px] text-muted">Have you fallen in the past year? Do you feel unsteady? Do you worry about falling?</p></div></li>
            <li className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand-dark">2</span><div><p className="font-semibold">30-second chair stand</p><p className="text-[15px] text-muted">Leg strength and endurance. A voice says &ldquo;Go&rdquo; and &ldquo;Stop&rdquo;; your helper taps each stand and the phone counts too.</p></div></li>
            <li className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand-dark">3</span><div><p className="font-semibold">4-stage balance test</p><p className="text-[15px] text-muted">Four positions, 10 seconds each, timed for you, with the phone watching for a step.</p><div className="mt-2 flex flex-wrap gap-2">{[0, 1, 2, 3].map((s) => <div key={s} className="scale-75 origin-left -mr-6"><Feet stage={s} /></div>)}</div></div></li>
          </ol>
        </div>
      </section>
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["1 in 4+", "people aged 65 and older fall each year (CDC)"],
            ["4.5 million", "emergency department visits a year for falls among older people (CDC)"],
            [`${(v.test.recall * 100).toFixed(0)}%`, `of real sit-to-stand and stand-to-sit movements detected by the phone, on volunteers it was never tuned on`],
            ["Nothing", "stored on a server: results stay on your device, ready to print"],
          ].map(([n, t]) => <div key={t} className="rounded-xl bg-paper p-4"><p className="text-3xl font-bold tabular text-brand-dark">{n}</p><p className="mt-1 text-[15px] text-muted">{t}</p></div>)}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-3xl font-bold">Built for the people who use it</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            ["Large and calm", "Big type, big buttons, spoken prompts and beeps, and one thing on the screen at a time."],
            ["Safe by design", "The check won't start until you confirm a helper is beside you, follows the CDC stopping rules, and never pushes past a failed position."],
            ["Honest about the phone", "The helper's count is the score. The phone assists, and the accuracy page shows where it falls short."],
          ].map(([h, p]) => <div key={h} className="card p-5"><h3 className="text-xl font-semibold">{h}</h3><p className="mt-2 text-muted">{p}</p></div>)}
        </div>
      </section>
    </div>
  );
}
