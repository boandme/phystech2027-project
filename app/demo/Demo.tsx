"use client";
import { apiFetch, BASE_PATH } from "@/lib/api-client";
import { useEffect, useRef, useState } from "react";
import { TransitionDetector } from "@/lib/detector";

type Rec = { source: string; fs: number; mg: number[][]; labels: { act: number; start: number; end: number }[] };
const ACT: Record<number, { name: string; color: string }> = {
  4: { name: "Sitting", color: "#e3f1e9" }, 5: { name: "Standing", color: "#eef2f6" },
  7: { name: "Stand-to-sit", color: "#fde3c8" }, 8: { name: "Sit-to-stand", color: "#fde3c8" },
};

export default function Demo() {
  const [rec, setRec] = useState<Rec | null>(null);
  const [pos, setPos] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [events, setEvents] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const [server, setServer] = useState<string | null>(null);
  const det = useRef<TransitionDetector | null>(null);
  const raf = useRef(0);

  useEffect(() => { fetch(`${BASE_PATH}/data/hapt-user16.json`).then((r) => r.json()).then(setRec); }, []);
  const reset = () => { cancelAnimationFrame(raf.current); setPlaying(false); setPos(0); setScores([]); setEvents([]); det.current = null; };

  useEffect(() => {
    if (!playing || !rec) return;
    let last = performance.now();
    let p = pos; const sc = [...scores]; const ev = [...events];
    if (!det.current) det.current = new TransitionDetector(rec.fs);
    const loop = (now: number) => {
      const n = Math.floor(((now - last) / 1000) * rec.fs * speed);
      if (n > 0) {
        last = now;
        for (let k = 0; k < n && p < rec.mg.length; k++, p++) {
          const [x, y, z] = rec.mg[p];
          const e = det.current!.push(x / 1000, y / 1000, z / 1000);
          if (p % 5 === 0) sc.push(det.current!.lastScore);
          if (e !== null) ev.push(e);
        }
        setPos(p); setScores([...sc]); setEvents([...ev]);
      }
      if (p >= rec.mg.length) { setPlaying(false); return; }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const checkServer = async () => {
    if (!rec) return;
    const r = await apiFetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fs: rec.fs, rows: rec.mg.map((r) => r.map((v) => v / 1000)) }) });
    const j = await r.json();
    setServer(r.ok ? `The full analysis found ${j.transitions} transitions at ${j.events.map((e: number) => (e / rec.fs).toFixed(1) + " s").join(" and ")} in ${j.seconds.toFixed(0)} seconds of data.` : j.error);
  };

  if (!rec) return <div className="mx-auto max-w-5xl px-4 py-16 text-muted">Loading the recording…</div>;
  const N = rec.mg.length, W = 1000, H = 260, L = 40, T = 16, B = 46, ymax = 6;
  const x = (i: number) => L + (i / N) * (W - L - 10);
  const y = (v: number) => T + (1 - Math.min(v, ymax) / ymax) * (H - T - B);
  const trans = rec.labels.filter((l) => l.act === 7 || l.act === 8);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-4xl font-bold">See the sensor at work</h1>
      <p className="mt-2 max-w-3xl text-muted">A real recording from a public research dataset: a volunteer with a phone on the waist stands, sits down, sits, then stands up again. This volunteer was held out when the detector was tuned. Press play to run SteadyHome&apos;s detector on it, sample by sample, exactly as it runs on a phone.</p>
      <div className="sheet mt-6 p-4 sm:p-6">
        <div className="no-print mb-3 flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" onClick={() => (pos >= N ? (reset(), setTimeout(() => setPlaying(true), 50)) : setPlaying(!playing))}>{playing ? "Pause" : pos >= N ? "Replay" : pos > 0 ? "Resume" : "Play"}</button>
          <label className="flex items-center gap-2 text-[16px]">Speed
            <select className="field mt-0 w-auto" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}><option value={1}>1×</option><option value={4}>4×</option><option value={10}>10×</option></select>
          </label>
          <button className="btn btn-plain" onClick={reset}>Reset</button>
          <span className="text-[16px] text-muted num">{(pos / rec.fs).toFixed(1)} s of {(N / rec.fs).toFixed(0)} s</span>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Detector chart, scrolls sideways on small screens"><svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[640px]" role="img" aria-label="Detector score over time with labelled activities and detected transitions">
          {rec.labels.map((l, i) => (
            <g key={i}><rect x={x(l.start)} y={T} width={x(l.end) - x(l.start)} height={H - T - B} fill={ACT[l.act]?.color ?? "#fff"} />
              <text x={(x(l.start) + x(l.end)) / 2} y={H - B + 16} textAnchor="middle" fontSize="14" fill="#454b54">{ACT[l.act]?.name}</text></g>
          ))}
          <line x1={L} x2={W - 10} y1={y(2)} y2={y(2)} stroke="#a84300" strokeDasharray="5 4" />
          <text x={W - 14} y={y(2) - 5} textAnchor="end" fontSize="14" fill="#454b54">trigger level</text>
          {[0, 2, 4, 6].map((v) => <text key={v} x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="14" fill="#454b54">{v}</text>)}
          <path d={scores.map((v, i) => `${i ? "L" : "M"}${x(i * 5).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="#1f4fa3" strokeWidth={2} />
          {events.map((e) => <g key={e}><circle cx={x(e)} cy={y(Math.min(5.6, scores[Math.floor(e / 5)] ?? 3))} r={8} fill="#a84300" stroke="#fff" strokeWidth={2} /></g>)}
        </svg></div>
        <p className="mt-2 text-[16px] text-muted">Labels from the dataset (orange = real transitions). Line = detector score (tilt + movement). Dots = detections.</p>
        <table className="mt-4 w-full max-w-md text-left">
          <caption className="sr-only">Detector tally</caption>
          <tbody>
            <tr className="border-b-2 border-rule"><th scope="row" className="py-2 pr-4 font-normal">Transitions in the labels</th><td className="num py-2 text-right text-2xl font-bold">{trans.length}</td></tr>
            <tr className="border-b-2 border-rule"><th scope="row" className="py-2 pr-4 font-normal">Detected so far</th><td className="num py-2 text-right text-2xl font-bold text-act">{events.length}</td></tr>
            <tr className="border-b-2 border-rule"><th scope="row" className="py-2 pr-4 font-normal">False alarms so far</th><td className="num py-2 text-right text-2xl font-bold">{events.filter((e) => !trans.some((t) => e >= t.start - rec.fs && e <= t.end + rec.fs)).length}</td></tr>
          </tbody>
        </table>
        <div className="no-print mt-4 flex flex-wrap items-center gap-3"><button className="btn btn-plain" onClick={checkServer}>Analyse the whole recording at once</button>{server && <p className="text-[15px]">{server}</p>}</div>
        <p className="mt-3 text-[15px] text-muted">{rec.source}. Reyes-Ortiz J, Anguita D, Oneto L, Parra X (2015), Smartphone-Based Recognition of Human Activities and Postural Transitions, UCI Machine Learning Repository, doi:10.24432/C54G7M.</p>
      </div>
    </div>
  );
}
