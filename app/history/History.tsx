"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { positionsHeld, progressSummary } from "@/lib/progress";
import { LEVELS, levelFromCheck } from "@/lib/activity";
import { decodeHistory, encodeHistory, exampleHistory } from "@/lib/sharehistory";

const longDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

type Entry = { at: string; age: number; sex: string; chairStands: number | null; usedArms: boolean; balance: (number | null)[]; tug?: number | null; flags: number; cutoff: number | null; answers: Record<string, boolean | null> };

export default function History() {
  const [h, setH] = useState<Entry[] | null>(null);
  const [shared, setShared] = useState(false); // opened from a link: read-only, not saved here
  const [linkNote, setLinkNote] = useState("");
  const [example, setExample] = useState(false); // made-up checks shown on an empty page: read-only, not saved
  useEffect(() => {
    const m = /#shared=([^&]+)/.exec(window.location.hash);
    const fromLink = m ? decodeHistory(decodeURIComponent(m[1])) : null;
    if (fromLink) { setShared(true); setH(fromLink); return; }
    try { setH(JSON.parse(localStorage.getItem("steadyhome.v1") ?? "[]")); } catch { setH([]); }
  }, []);
  const copyLink = async () => {
    if (!h) return;
    const url = `${window.location.origin}${window.location.pathname}#shared=${encodeHistory(h)}`;
    try { await navigator.clipboard.writeText(url); setLinkNote("Link copied. It holds these results (no names), so send it only to your doctor or physical therapist."); }
    catch { setLinkNote(url); }
  };
  // Draw the chart at its on-screen width so its 14 px labels stay 14 px on a phone and nothing scrolls off.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const on = () => setW(Math.max(300, Math.round(el.clientWidth)));
    on();
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => ro.disconnect();
  }, [h]);
  if (h === null) return <div className="mx-auto max-w-4xl px-4 py-16 text-muted">Loading…</div>;
  const pts = h.filter((e) => e.chairStands !== null);
  const H = 260, L = 44, T = 16, B = 40;
  const summary = progressSummary(h);
  const ymax = Math.max(20, ...pts.map((p) => (p.usedArms ? 0 : p.chairStands ?? 0) + 2));
  // the first and last points sit 28 px inside the axes, so their labels never touch the y-axis numbers
  const x = (i: number) => L + 28 + (pts.length <= 1 ? (W - L - 96) / 2 : (i / (pts.length - 1)) * (W - L - 96));
  const y = (v: number) => T + (1 - v / ymax) * (H - T - B);
  const cut = pts.length ? pts[pts.length - 1].cutoff : null;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-4xl font-bold">{example ? "Example progress" : shared ? "Shared progress" : "My progress"}</h1>
      {example
        ? <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-y-2 border-ink py-2"><p>Made-up checks for a 76-year-old woman doing strength and balance exercise, to show what this page looks like after a few months. Nothing here is saved.</p><button className="btn btn-plain" onClick={() => { setExample(false); setShared(false); setH([]); }}>Back to my progress</button></div>
        : shared
        ? <p className="mt-2 border-y-2 border-ink py-2">A copy of {h.length} saved check{h.length === 1 ? "" : "s"}, sent as a link. It is read-only and is not saved on this device.</p>
        : <p className="mt-2 text-muted">Saved on this device only. Repeat the check every few months, or more often during an exercise program.</p>}
      {h.length === 0 ? (
        <div className="sheet mt-6 p-6 sm:p-8">
          <p className="text-xl font-bold">No checks saved on this device yet.</p>
          <p className="mt-2 max-w-2xl">After each check, this page lists the date, the chair-stand count against the CDC line for your age, and how many balance positions were held. Over a few months it shows whether strength and balance exercise is helping, which is worth bringing to the doctor too.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/check" className="btn btn-primary">Start the check</Link>
            <button className="btn btn-plain" onClick={() => { setExample(true); setShared(true); setH(exampleHistory()); }}>See an example from three checks</button>
          </div>
        </div>
      ) : (
        <>
          {summary.length > 0 && (
            <section className="sheet mt-6 p-4 sm:p-6" aria-label="What changed">
              <h2 className="text-xl font-bold">What changed</h2>
              <ul className="mt-2 list-disc space-y-2 pl-6">{summary.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}
          {pts.length > 0 && (
            <section className="sheet mt-6 p-4 sm:p-6">
              <h2 className="text-xl font-semibold">Chair stands in 30 seconds</h2>
              {cut !== null && <p className="text-[16px] text-muted">Red dashed line: the CDC line for this age ({cut}). Under it is below average.</p>}
              <div ref={box} className="mt-2"><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-none" role="img" aria-label="Chair stands over time">
                {[0, 5, 10, 15, 20].filter((v) => v <= ymax).map((v) => <g key={v}><line x1={L} x2={W - 10} y1={y(v)} y2={y(v)} stroke="#e3e8ef" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="14" fill="#454b54">{v}</text></g>)}
                {cut !== null && <g><line x1={L} x2={W - 10} y1={y(cut)} y2={y(cut)} stroke="#9b1c1c" strokeDasharray="6 4" /></g>}
                <path d={pts.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.usedArms ? 0 : p.chairStands!)}`).join(" ")} fill="none" stroke="#1f4fa3" strokeWidth={2.5} />
                {pts.map((p, i) => <g key={i}><circle cx={x(i)} cy={y(p.usedArms ? 0 : p.chairStands!)} r={6} fill="#1f4fa3" stroke="#fff" strokeWidth={2} /><text x={x(i)} y={y(p.usedArms ? 0 : p.chairStands!) - 12} textAnchor="middle" fontSize="15" fontWeight={600}>{p.usedArms ? 0 : p.chairStands}</text><text x={x(i)} y={H - 14} textAnchor="middle" fontSize="14" fill="#454b54">{new Date(p.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</text></g>)}
              </svg></div>
            </section>
          )}
          <section className="sheet mt-6 p-4 sm:p-6">
            <h2 className="text-xl font-semibold">All checks</h2>
            <ul className="mt-2 border-t-2 border-ink sm:hidden print:hidden">
              {[...h].reverse().map((e, i) => (
                <li key={i} className="border-b-2 border-rule py-3">
                  <p className="font-bold">{longDate(e.at)}</p>
                  <p>Chair stands: <span className="num">{e.chairStands === null ? "not done" : e.usedArms ? "0 (arms)" : e.chairStands}</span> · balance: {e.balance.every((b) => b === null) ? "not done" : `${positionsHeld(e.balance)} of 4`}{typeof e.tug === "number" && <> · walking test: <span className="num">{e.tug.toFixed(1)} s</span></>}</p>
                  <p className="text-muted">Questions answered yes: <span className="num">{Object.values(e.answers).filter((x) => x === true).length}</span> of 3 · results to discuss: <span className="num">{e.flags}</span></p>
                  {(() => { const l = levelFromCheck(e); return l ? <p>Activity plan: {LEVELS[l].name.toLowerCase()}</p> : null; })()}
                </li>
              ))}
            </ul>
            <table className="mt-2 hidden w-full text-left text-[16px] sm:table print:table">
              <caption className="sr-only">Every saved check, newest first</caption>
              <thead><tr className="border-b-2 border-ink"><th className="py-2 pr-3 font-semibold">Date</th><th className="pr-3 font-semibold">Questions (yes)</th><th className="pr-3 font-semibold">Chair stands</th><th className="pr-3 font-semibold">Balance positions held</th><th className="pr-3 font-semibold">Walking test</th><th className="pr-3 font-semibold">Results to discuss</th><th className="font-semibold">Activity plan</th></tr></thead>
              <tbody>{[...h].reverse().map((e, i) => (
                <tr key={i} className="border-b-2 border-rule"><td className="py-2 pr-3 whitespace-nowrap">{longDate(e.at)}</td><td className="pr-3">{Object.values(e.answers).filter((x) => x === true).length} of 3</td><td className="num pr-3">{e.chairStands === null ? "not done" : e.usedArms ? "0 (arms)" : e.chairStands}</td><td className="pr-3">{e.balance.every((b) => b === null) ? "not done" : `${positionsHeld(e.balance)} of 4`}</td><td className="num pr-3">{typeof e.tug === "number" ? `${e.tug.toFixed(1)} s` : "not done"}</td><td className="num pr-3">{e.flags}</td><td>{(() => { const l = levelFromCheck(e); return l ? LEVELS[l].name : "–"; })()}</td></tr>
              ))}</tbody>
            </table>
            <div className="no-print mt-4 flex flex-wrap gap-3">
              <button className="btn btn-plain" onClick={() => window.print()}>Print</button>
              {!shared && <button className="btn btn-plain" onClick={copyLink}>Copy a link for my physical therapist</button>}
              {!shared && <Link className="btn btn-plain" href="/plan">This week&apos;s activity plan</Link>}
              {!shared && <button className="btn btn-plain" onClick={() => { if (confirm("Delete all saved checks on this device?")) { localStorage.removeItem("steadyhome.v1"); setH([]); } }}>Delete history</button>}
            </div>
            {linkNote && <p role="status" className="no-print mt-2 break-all text-[15px] text-muted">{linkNote}</p>}
          </section>
        </>
      )}
    </div>
  );
}
