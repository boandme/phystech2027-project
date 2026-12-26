"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { SavedCheck } from "@/lib/progress";
import { LEVELS, SOURCE, SOURCE_PAGES, SOURCE_URL, STOP_SIGNS, WHOM, levelFromCheck, nextWeeks, weekFor, type Block, type Level } from "@/lib/activity";

const KIND: Record<Block["kind"], { label: string; cls: string }> = {
  balance: { label: "Balance", cls: "bg-act-soft text-act-dark" },
  strength: { label: "Strength", cls: "bg-helper-soft text-helper" },
  walk: { label: "Walk", cls: "bg-held-soft text-held" },
};

export default function ActivityPlan() {
  const [level, setLevel] = useState<Level>("build");
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    try {
      const h = JSON.parse(localStorage.getItem("steadyhome.v1") ?? "[]") as SavedCheck[];
      const last = h[h.length - 1];
      const l = last ? levelFromCheck(last) : null;
      if (last && l) { setLevel(l); setFrom(new Date(last.at).toLocaleDateString("en-US", { month: "long", day: "numeric" })); }
    } catch { /* no history */ }
  }, []);
  const week = weekFor(level);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="no-print">
        <h1 className="text-4xl font-bold">After the check: a first week of activity</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Activity that works strength and balance together is what reduces falls in older adults; walking alone at an easy pace does not seem to (Physical Activity Guidelines, p. {SOURCE_PAGES.falls}). This week follows the guidelines and is matched to the check&apos;s result. Print it, keep it on the fridge, and tick each day.
        </p>
        <fieldset className="mt-6">
          <legend className="text-lg font-bold">{from ? `Matched to your check on ${from}. Change it if your doctor or therapist says otherwise:` : "Which result is closest to your check?"}</legend>
          <div className="mt-2 grid gap-3 md:grid-cols-3">
            {(Object.keys(LEVELS) as Level[]).map((l) => (
              <button key={l} type="button" className="btn btn-pick !justify-start text-left" aria-pressed={level === l} onClick={() => setLevel(l)}>
                <span><span className="block">{LEVELS[l].name}</span><span className="block text-[15px] font-normal">{LEVELS[l].when}</span></span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <section className="sheet mt-8 p-5 print:mt-0 print:border-0 print:p-0 print:text-[14px] print:leading-snug" aria-labelledby="week-h">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="week-h" className="text-2xl font-bold">Week 1: {LEVELS[level].name.toLowerCase()}</h2>
          <button className="btn btn-plain no-print" onClick={() => window.print()}>Print this week</button>
        </div>
        <p className="mt-1 text-[17px]">Balance on three days and strength on two, as the guidelines describe; walking on most days; at least one day off. Moderate effort means you can talk, but not sing.</p>
        <ol className="mt-4 divide-y-2 divide-rule border-y-2 border-ink print:mt-2">
          {week.map((d) => (
            <li key={d.day} className="grid gap-2 py-3 print:gap-1 print:py-1 sm:grid-cols-[8rem_1fr_3rem] sm:items-start">
              <p className="text-lg font-bold">{d.day}</p>
              {d.blocks.length ? (
                <ul className="space-y-2 print:space-y-0">
                  {d.blocks.map((b, i) => (
                    <li key={i} className="flex gap-3">
                      <span className={`num inline-block h-fit min-w-[5.5rem] rounded px-2 py-0.5 text-center text-[15px] font-bold ${KIND[b.kind].cls}`}>{KIND[b.kind].label}{b.minutes ? ` ${b.minutes}m` : ""}</span>
                      <span>{b.text}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-muted">Rest day.</p>}
              <span className="hidden h-8 w-8 border-2 border-ink sm:block" aria-hidden="true" title="tick when done" />
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[17px]"><strong>The weeks after:</strong> {nextWeeks(level)}</p>

        <div className="mt-6 grid gap-6 md:grid-cols-2 print:mt-3 print:grid-cols-2 print:gap-3">
          <div className="break-inside-avoid bg-flag-soft p-4 ring-2 ring-flag print:p-2">
            <h3 className="text-xl font-bold text-flag">Stop and call your doctor if you notice</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">{STOP_SIGNS.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mt-2 text-[15px]">New symptoms while getting more active are a reason to check with a health care provider (p. {SOURCE_PAGES.symptoms}). If you fall, tell your doctor.</p>
          </div>
          <div className="break-inside-avoid p-4 ring-2 ring-ink print:p-2">
            <h3 className="text-xl font-bold">Whom to ask</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">{WHOM[level].map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mt-2 text-[15px]">With a chronic condition, stay under a provider&apos;s care and ask which activities suit you (p. {SOURCE_PAGES.safe}).</p>
          </div>
        </div>
        <p className="mt-6 text-sm text-muted print:hidden">
          From the {SOURCE}: 150 to 300 minutes a week of moderate activity and muscle strengthening on 2 or more days (p. {SOURCE_PAGES.adults}); multicomponent activity with balance training for older adults, effort relative to fitness, and as active as conditions allow (p. {SOURCE_PAGES.olderAdults}); about three balance sessions a week, heel-to-toe walking and standing from sitting (p. {SOURCE_PAGES.balance}); standing on one leg (p. {SOURCE_PAGES.oneLeg}); talk-but-not-sing effort and one set of 8 to 12 (p. {SOURCE_PAGES.intensity}); start low and go slow (p. {SOURCE_PAGES.safe}); walks of 5 to 15 minutes, 2 to 3 times a week, as a low-risk start (p. {SOURCE_PAGES.startSmall}). <a className="underline" href={SOURCE_URL}>The guidelines (PDF)</a>. A general plan, not a prescription.
        </p>
        <p className="hidden print:block print:mt-2 print:text-[9pt]">Source: {SOURCE}, pages {SOURCE_PAGES.adults}, {SOURCE_PAGES.olderAdults}, {SOURCE_PAGES.oneLeg}, {SOURCE_PAGES.intensity}, {SOURCE_PAGES.balance}, {SOURCE_PAGES.safe}, {SOURCE_PAGES.startSmall}, {SOURCE_PAGES.symptoms}. A general plan, not a prescription. SteadyHome, boandme.github.io/steadyhome</p>
      </section>
      <p className="no-print mt-6"><Link className="font-bold underline" href="/check">Do the check</Link> · <Link className="font-bold underline" href="/history">My progress</Link></p>
    </div>
  );
}
