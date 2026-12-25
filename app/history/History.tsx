"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Entry = { at: string; age: number; sex: string; chairStands: number | null; usedArms: boolean; balance: (number | null)[]; flags: number; cutoff: number | null; answers: Record<string, boolean | null> };

export default function History() {
  const [h, setH] = useState<Entry[] | null>(null);
  useEffect(() => { try { setH(JSON.parse(localStorage.getItem("steadyhome.v1") ?? "[]")); } catch { setH([]); } }, []);
  if (h === null) return <div className="mx-auto max-w-4xl px-4 py-16 text-muted">Loading…</div>;
  const pts = h.filter((e) => e.chairStands !== null);
  const W = 720, H = 260, L = 44, T = 16, B = 40;
  const ymax = Math.max(20, ...pts.map((p) => (p.usedArms ? 0 : p.chairStands ?? 0) + 2));
  const x = (i: number) => L + (pts.length <= 1 ? (W - L - 20) / 2 : (i / (pts.length - 1)) * (W - L - 20));
  const y = (v: number) => T + (1 - v / ymax) * (H - T - B);
  const cut = pts.length ? pts[pts.length - 1].cutoff : null;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-4xl font-bold">My progress</h1>
      <p className="mt-2 text-muted">Saved on this device only. Repeat the check every few months, or more often during an exercise program.</p>
      {h.length === 0 ? (
        <div className="sheet mt-6 p-8 text-center"><p className="text-xl">No checks yet.</p><Link href="/check" className="btn btn-primary mt-4">Start the check</Link></div>
      ) : (
        <>
          {pts.length > 0 && (
            <section className="sheet mt-6 p-4 sm:p-6">
              <h2 className="text-xl font-semibold">Chair stands in 30 seconds</h2>
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Chair stands chart, scrolls sideways on small screens"><svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[560px]" role="img" aria-label="Chair stands over time">
                {[0, 5, 10, 15, 20].filter((v) => v <= ymax).map((v) => <g key={v}><line x1={L} x2={W - 10} y1={y(v)} y2={y(v)} stroke="#e3e8ef" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="14" fill="#454b54">{v}</text></g>)}
                {cut !== null && <g><line x1={L} x2={W - 10} y1={y(cut)} y2={y(cut)} stroke="#9b1c1c" strokeDasharray="6 4" /><text x={W - 12} y={y(cut) - 5} textAnchor="end" fontSize="14" fill="#9b1c1c">below average under {cut}</text></g>}
                <path d={pts.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.usedArms ? 0 : p.chairStands!)}`).join(" ")} fill="none" stroke="#1f4fa3" strokeWidth={2.5} />
                {pts.map((p, i) => <g key={i}><circle cx={x(i)} cy={y(p.usedArms ? 0 : p.chairStands!)} r={6} fill="#1f4fa3" stroke="#fff" strokeWidth={2} /><text x={x(i)} y={y(p.usedArms ? 0 : p.chairStands!) - 12} textAnchor="middle" fontSize="15" fontWeight={600}>{p.usedArms ? 0 : p.chairStands}</text><text x={x(i)} y={H - 14} textAnchor="middle" fontSize="14" fill="#454b54">{new Date(p.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</text></g>)}
              </svg></div>
            </section>
          )}
          <section className="sheet mt-6 overflow-x-auto p-4 sm:p-6">
            <h2 className="text-xl font-semibold">All checks</h2>
            <table className="mt-2 w-full min-w-[560px] text-left text-[15px] tabular">
              <thead><tr className="border-b-2 border-ink"><th className="py-2 font-semibold">Date</th><th className="font-semibold">Questions (yes)</th><th className="font-semibold">Chair stands</th><th className="font-semibold">Balance positions held</th><th className="font-semibold">Results to discuss</th></tr></thead>
              <tbody>{[...h].reverse().map((e, i) => {
                let held = 0; while (held < 4 && e.balance[held] !== null && (e.balance[held] as number) >= 10) held++;
                return <tr key={i} className="border-b border-b-2 border-rule"><td className="py-2">{new Date(e.at).toLocaleDateString()}</td><td>{Object.values(e.answers).filter((x) => x === true).length} of 3</td><td>{e.chairStands === null ? "–" : e.usedArms ? "0 (arms)" : e.chairStands}</td><td>{e.balance.every((b) => b === null) ? "–" : `${held} of 4`}</td><td>{e.flags}</td></tr>;
              })}</tbody>
            </table>
            <div className="no-print mt-4 flex gap-3"><button className="btn btn-plain" onClick={() => window.print()}>Print</button><button className="btn btn-plain" onClick={() => { if (confirm("Delete all saved checks on this device?")) { localStorage.removeItem("steadyhome.v1"); setH([]); } }}>Delete history</button></div>
          </section>
        </>
      )}
    </div>
  );
}
