"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BALANCE_STAGES, KEY_QUESTIONS, chairCutoff, type Answers, type Finding, type Sex } from "@/lib/steadi";
import { TransitionDetector, BalanceMonitor } from "@/lib/detector";
import { motionSupported, requestMotion, listenMotion, say, beep } from "@/lib/motion";
import { Feet } from "@/components/Feet";

type Result = { findings: Finding[]; summary: string; flags: number; chairCutoff: number | null; chairBelow: boolean | null; tandemFail: boolean | null; screenPositive: boolean };
const STEPS = ["About you", "3 questions", "Chair stand", "Balance", "Your summary"];

export default function Check() {
  const [step, setStep] = useState(0);
  const [age, setAge] = useState("72");
  const [sex, setSex] = useState<"female" | "male">("female");
  const [helper, setHelper] = useState(false);
  const [answers, setAnswers] = useState<Answers>({ fell: null, unsteady: null, worry: null });
  const [sensor, setSensor] = useState<"off" | "on" | "unavailable">("off");
  // chair stand
  const [phase, setPhase] = useState<"ready" | "count" | "run" | "done">("ready");
  const [left, setLeft] = useState(30);
  const [taps, setTaps] = useState(0);
  const [phoneStands, setPhoneStands] = useState(0);
  const [finalCount, setFinalCount] = useState("");
  const [usedArms, setUsedArms] = useState(false);
  // balance
  const [stage, setStage] = useState(0);
  const [times, setTimes] = useState<(number | null)[]>([null, null, null, null]);
  const [balPhase, setBalPhase] = useState<"ready" | "run" | "stopped">("ready");
  const [balLeft, setBalLeft] = useState(10);
  const [moveFlag, setMoveFlag] = useState(false);
  const [sway, setSway] = useState<(number | null)[]>([null, null, null, null]);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const stopSensor = useRef<(() => void) | null>(null);
  const t0 = useRef(0);
  const tapsRef = useRef(0);

  useEffect(() => { window.scrollTo(0, 0); }, [step, stage]);
  const clear = () => { timers.current.forEach((t) => clearInterval(t)); timers.current = []; stopSensor.current?.(); stopSensor.current = null; };
  useEffect(() => clear, []);

  const enableSensor = async () => {
    if (!motionSupported()) { setSensor("unavailable"); return; }
    const ok = await requestMotion();
    if (!ok) { setSensor("unavailable"); return; }
    // confirm samples actually arrive (desktop browsers expose the API but never fire it)
    let got = false;
    const stop = listenMotion(() => { got = true; });
    setTimeout(() => { stop(); setSensor(got ? "on" : "unavailable"); }, 800);
  };

  // ---------- chair stand ----------
  const startChair = () => {
    clear(); setTaps(0); tapsRef.current = 0; setPhoneStands(0); setFinalCount(""); setUsedArms(false);
    setPhase("count"); let c = 3; setLeft(30);
    say("Arms crossed. Ready."); beep(660);
    const cd = window.setInterval(() => {
      c--; if (c > 0) { beep(660); return; }
      clearInterval(cd); beep(990, 300); say("Go"); setPhase("run"); t0.current = performance.now();
      if (sensor === "on") {
        let det: TransitionDetector | null = null; let fs = 60;
        stopSensor.current = listenMotion((s) => {
          if (!det) det = new TransitionDetector(fs);
          if (det.push(s.x, s.y, s.z) !== null) setPhoneStands(Math.ceil(det.events.length / 2));
        }, (hz) => { fs = hz; });
      }
      const run = window.setInterval(() => {
        const l = Math.max(0, 30 - (performance.now() - t0.current) / 1000);
        setLeft(l);
        if (l <= 0) { clearInterval(run); stopSensor.current?.(); stopSensor.current = null; beep(440, 500); say("Stop"); setPhase("done"); }
      }, 100);
      timers.current.push(run);
    }, 1000);
    timers.current.push(cd);
  };
  const tap = () => { if (phase !== "run") return; tapsRef.current++; setTaps(tapsRef.current); beep(1200, 60); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === "Space" && phase === "run") { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  useEffect(() => { if (phase === "done") setFinalCount(String(taps > 0 ? taps : phoneStands)); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- balance ----------
  const startStage = () => {
    clear(); setMoveFlag(false); setBalPhase("run"); setBalLeft(10); say("Ready, begin"); beep(990, 200);
    const start = performance.now();
    let mon: BalanceMonitor | null = null; let fs = 60;
    if (sensor === "on") stopSensor.current = listenMotion((s) => { if (!mon) mon = new BalanceMonitor(fs); mon.push(s.x, s.y, s.z); if (mon.moved) setMoveFlag(true); }, (hz) => { fs = hz; });
    const iv = window.setInterval(() => {
      const l = Math.max(0, 10 - (performance.now() - start) / 1000); setBalLeft(l);
      if (l <= 0) { finishStage(10, mon); clearInterval(iv); }
    }, 100);
    timers.current.push(iv);
    stageStart.current = start; monRef.current = () => mon;
  };
  const stageStart = useRef(0);
  const monRef = useRef<() => BalanceMonitor | null>(() => null);
  const finishStage = (held: number, mon: BalanceMonitor | null) => {
    clear(); say(held >= 10 ? "Stop. Well done." : "Stop."); beep(440, 300);
    setTimes((t) => t.map((x, i) => (i === stage ? +held.toFixed(1) : x)));
    if (mon) setSway((s) => s.map((x, i) => (i === stage ? +(mon.sway * 1000).toFixed(0) : x)));
    setBalPhase("stopped");
  };
  const feetMoved = () => { if (balPhase === "run") finishStage((performance.now() - stageStart.current) / 1000, monRef.current()); };

  // ---------- results ----------
  const finish = async () => {
    setErr(null);
    try {
      const r = await apiFetch("/api/score", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ age: Number(age), sex, answers, chairStands: finalCount === "" ? null : Number(finalCount), usedArms, balance: times }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      setResult(j); setStep(4);
      const hist = JSON.parse(localStorage.getItem("steadyhome.v1") ?? "[]");
      hist.push({ at: new Date().toISOString(), age: Number(age), sex, answers, chairStands: finalCount === "" ? null : Number(finalCount), usedArms, balance: times, sway, flags: j.flags, cutoff: j.chairCutoff });
      localStorage.setItem("steadyhome.v1", JSON.stringify(hist.slice(-100)));
    } catch (e) { setErr((e as Error).message); }
  };

  const ageOk = Number(age) >= 18 && Number(age) <= 110;
  const stageDone = times[stage] !== null;
  const stoppedEarly = stageDone && (times[stage] as number) < 10;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <ol className="no-print mb-6 flex flex-wrap gap-2" aria-label="Progress">
        {STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={`rounded-full px-3 py-1 text-sm font-semibold ${i === step ? "bg-brand text-white" : i < step ? "bg-brand-soft text-brand-dark" : "bg-white text-muted border border-line"}`}>{i + 1}. {s}</li>)}
      </ol>

      {step === 0 && (
        <section className="card space-y-5 p-6">
          <h1 className="text-3xl font-bold">Before you start</h1>
          <p className="text-muted">The check takes about 10 minutes: three questions, a 30-second chair stand and four balance positions. You need a sturdy chair without arms, against a wall, and a helper.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-semibold">Age<input className="field" type="number" inputMode="numeric" min={18} max={110} value={age} onChange={(e) => setAge(e.target.value)} /></label>
            <label className="font-semibold">Sex (for the CDC score table)<select className="field" value={sex} onChange={(e) => setSex(e.target.value as "female" | "male")}><option value="female">Female</option><option value="male">Male</option></select></label>
          </div>
          <div className="rounded-xl bg-sun-soft p-4">
            <label className="flex items-start gap-3 text-[17px]"><input type="checkbox" className="mt-1 h-5 w-5 accent-[#24694a]" checked={helper} onChange={(e) => setHelper(e.target.checked)} /><span><strong>Someone will stand right next to me</strong> during the chair stand and balance tests, ready to steady me. (CDC asks the tester to stand next to the person for safety.)</span></label>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="font-semibold">Optional: let the phone help</p>
            <p className="mt-1 text-sm text-muted">Hold the phone flat against your chest under your crossed arms, or put it in a front pocket or waistband. It counts stands and watches for foot movement. The helper&apos;s count is still the one that counts.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button className="btn btn-ghost" onClick={enableSensor} disabled={sensor === "on"}>{sensor === "on" ? "Phone sensor on" : "Turn on the phone sensor"}</button>
              {sensor === "unavailable" && <span className="text-sm text-flag">No motion sensor here (common on computers). You can do the check with the helper counting.</span>}
            </div>
          </div>
          <button className="btn btn-primary w-full" disabled={!helper || !ageOk} onClick={() => setStep(1)}>Next</button>
          {!ageOk && <p className="text-sm text-flag">Enter an age between 18 and 110.</p>}
        </section>
      )}

      {step === 1 && (
        <section className="card space-y-5 p-6">
          <h1 className="text-3xl font-bold">Three questions</h1>
          <p className="text-muted">The questions CDC asks doctors to ask every older adult once a year.</p>
          {KEY_QUESTIONS.map((q) => (
            <fieldset key={q.id} className="rounded-xl border border-line p-4">
              <legend className="float-left w-full text-lg font-semibold">{q.text}</legend>
              <div className="clear-both grid grid-cols-2 gap-3 pt-3">
                {[true, false].map((v) => (
                  <button key={String(v)} aria-pressed={answers[q.id] === v} onClick={() => setAnswers((a) => ({ ...a, [q.id]: v }))}
                    className={`btn ${answers[q.id] === v ? "btn-primary" : "btn-ghost"}`}>{v ? "Yes" : "No"}</button>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="flex gap-3"><button className="btn btn-ghost" onClick={() => setStep(0)}>Back</button><button className="btn btn-primary flex-1" disabled={Object.values(answers).some((v) => v === null)} onClick={() => setStep(2)}>Next</button></div>
        </section>
      )}

      {step === 2 && (
        <section className="card space-y-5 p-6">
          <h1 className="text-3xl font-bold">30-second chair stand</h1>
          {phase === "ready" && (
            <>
              <ol className="list-decimal space-y-1 pl-6 text-[17px]">
                <li>Sit in the middle of the chair, feet flat on the floor.</li>
                <li>Cross your arms at the wrists, hands on the opposite shoulders, arms against your chest.</li>
                <li>On &ldquo;Go&rdquo;, stand all the way up, then sit back down. Repeat for 30 seconds.</li>
              </ol>
              <p className="rounded-xl bg-sun-soft p-3 text-[15px]"><strong>Helper:</strong> stand next to the chair. Tap the big button (or press the space bar) each time they come to a full stand. If they need their arms to stand, stop: the score is 0.</p>
              <button className="btn btn-primary w-full text-lg" onClick={startChair}>Start: 3, 2, 1, Go</button>
            </>
          )}
          {(phase === "count" || phase === "run") && (
            <div className="text-center">
              <p className="text-6xl font-bold tabular" aria-live="off">{phase === "count" ? "Get ready" : `${Math.ceil(left)} s`}</p>
              <button onClick={tap} disabled={phase !== "run"} className="mx-auto mt-6 flex h-48 w-48 flex-col items-center justify-center rounded-full bg-brand text-white shadow-lg disabled:opacity-50" aria-label="Tap for each full stand">
                <span className="text-6xl font-bold tabular">{taps}</span><span className="text-lg">tap each stand</span>
              </button>
              {sensor === "on" && <p className="mt-4 text-lg text-muted">Phone count: <strong className="tabular text-ink">{phoneStands}</strong></p>}
            </div>
          )}
          {phase === "done" && (
            <div className="space-y-4">
              <p className="text-xl">Helper count: <strong className="tabular">{taps}</strong>{sensor === "on" && <> · phone count: <strong className="tabular">{phoneStands}</strong></>}</p>
              {sensor === "on" && taps > 0 && Math.abs(taps - phoneStands) >= 2 && <p className="rounded-lg bg-sun-soft p-3 text-[15px]">The counts differ. Trust the helper; the phone can miss quick stands.</p>}
              <label className="block font-semibold">Number of full stands in 30 seconds<input className="field max-w-40" type="number" min={0} max={60} value={finalCount} onChange={(e) => setFinalCount(e.target.value)} /></label>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#24694a]" checked={usedArms} onChange={(e) => setUsedArms(e.target.checked)} />Needed arms to stand up</label>
              <div className="flex gap-3"><button className="btn btn-ghost" onClick={() => setPhase("ready")}>Redo</button><button className="btn btn-primary flex-1" onClick={() => setStep(3)}>Next: balance</button></div>
            </div>
          )}
          {phase === "ready" && <button className="btn btn-ghost" onClick={() => setStep(3)}>Skip this test</button>}
        </section>
      )}

      {step === 3 && (
        <section className="card space-y-5 p-6">
          <h1 className="text-3xl font-bold">Balance: position {stage + 1} of 4</h1>
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <Feet stage={stage} />
            <div>
              <p className="text-2xl font-semibold">{BALANCE_STAGES[stage].name}</p>
              <p className="mt-1 text-[17px]">{BALANCE_STAGES[stage].how} Hold for 10 seconds. You can hold your arms out or move your body, but don&apos;t move your feet. Eyes open, no cane or walker.</p>
              <p className="mt-2 text-[15px] text-muted"><strong>Helper:</strong> hold their arm while they get into position, let go when they&apos;re steady, and stay ready to help.</p>
            </div>
          </div>
          {balPhase === "ready" && <button className="btn btn-primary w-full text-lg" onClick={startStage}>Steady? Start 10 seconds</button>}
          {balPhase === "run" && (
            <div className="text-center">
              <p className="text-6xl font-bold tabular" aria-live="off">{balLeft.toFixed(1)} s</p>
              {moveFlag && <p className="mt-2 rounded-lg bg-sun-soft p-2">The phone felt a big movement. Did the feet move?</p>}
              <button className="btn mt-4 w-full bg-flag text-lg text-white" onClick={feetMoved}>Feet moved or needed support</button>
            </div>
          )}
          {balPhase === "stopped" && (
            <div className="space-y-3">
              <p className="text-xl">Held <strong className="tabular">{times[stage]?.toFixed(1)} s</strong>{sway[stage] !== null && <span className="text-muted"> · movement level {sway[stage]} mg</span>}</p>
              {stoppedEarly ? <p className="rounded-lg bg-sun-soft p-3">Under 10 seconds, so the test stops here, as the CDC protocol says.</p> : stage < 3 ? <p>Well held. On to the next position.</p> : <p>All four positions done.</p>}
              <div className="flex gap-3">
                <button className="btn btn-ghost" onClick={() => { setTimes((t) => t.map((x, i) => (i === stage ? null : x))); setBalPhase("ready"); }}>Redo</button>
                {!stoppedEarly && stage < 3 ? <button className="btn btn-primary flex-1" onClick={() => { setStage(stage + 1); setBalPhase("ready"); }}>Next position</button>
                  : <button className="btn btn-primary flex-1" onClick={finish}>See my summary</button>}
              </div>
            </div>
          )}
          {err && <p className="rounded-lg bg-flag-soft p-3 text-flag" role="alert">{err}</p>}
        </section>
      )}

      {step === 4 && result && (
        <section className="space-y-5">
          <div className="card p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand">Your summary · {new Date().toLocaleDateString()}</p>
            <h1 className="mt-1 text-3xl font-bold">{result.flags === 0 ? "No warning signs today" : `${result.flags} result${result.flags > 1 ? "s" : ""} to talk about with your doctor`}</h1>
            <p className="mt-3 text-[17px]">{result.summary}</p>
            <ul className="mt-4 space-y-2">
              {result.findings.map((f, i) => (
                <li key={i} className={`rounded-xl p-3 text-[16px] ${f.level === "flag" ? "bg-flag-soft" : f.level === "ok" ? "bg-good-soft" : "bg-paper"}`}>
                  <span className={`mr-2 font-bold ${f.level === "flag" ? "text-flag" : f.level === "ok" ? "text-good" : "text-muted"}`}>{f.level === "flag" ? "Check" : f.level === "ok" ? "Good" : "Note"}</span>{f.text}
                </li>
              ))}
            </ul>
            <Glance stands={finalCount === "" ? null : usedArms ? 0 : Number(finalCount)} cutoff={chairCutoff(Number(age), sex as Sex)} times={times} />
            <p className="mt-4 text-sm text-muted">Age {age}, {sex}. Chair stands: {finalCount || "not done"}{usedArms ? " (arms needed: scored 0)" : ""}. Balance held: {times.map((t, i) => `${i + 1}: ${t === null ? "–" : `${t}s`}`).join(", ")}.</p>
          </div>
          <div className="card p-6">
            <h2 className="text-2xl font-bold">What helps</h2>
            <ul className="mt-2 list-disc space-y-1 pl-6 text-[16px]">
              <li>Strength and balance exercise. For people who can&apos;t hold the tandem stand, CDC suggests physical therapy for gait and balance or an evidence-based program such as Tai Chi.</li>
              <li>Ask your doctor what might be raising your risk and what to do about it; bring this summary.</li>
              <li>Repeat this check every few months: SteadyHome keeps your results on this device so you can see the trend.</li>
            </ul>
          </div>
          <div className="no-print flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={() => window.print()}>Print for my doctor</button>
            <Link className="btn btn-ghost" href="/history">See my progress</Link>
            <button className="btn btn-ghost" onClick={() => { setStep(0); setPhase("ready"); setStage(0); setTimes([null, null, null, null]); setBalPhase("ready"); setResult(null); }}>Start again</button>
          </div>
        </section>
      )}
    </div>
  );
}

/** The two tests at a glance: chair stands against the CDC below-average line, and seconds held in each balance position. */
function Glance({ stands, cutoff, times }: { stands: number | null; cutoff: number | null; times: (number | null)[] }) {
  const max = Math.max(20, (cutoff ?? 0) + 6, stands ?? 0);
  return (
    <div className="mt-5 grid gap-5 sm:grid-cols-2" aria-hidden="true">
      <div>
        <p className="text-sm font-semibold">Chair stands in 30 seconds</p>
        <div className="relative mt-2 h-6 rounded-full bg-paper">
          {stands !== null && (
            <div className={`h-6 rounded-full ${cutoff !== null && stands < cutoff ? "bg-flag/70" : "bg-brand"}`} style={{ width: `${Math.max(3, (stands / max) * 100)}%` }} />
          )}
          {cutoff !== null && (
            <div className="absolute inset-y-[-4px] w-0.5 bg-ink" style={{ left: `${(cutoff / max) * 100}%` }} />
          )}
        </div>
        <p className="mt-1 text-xs text-muted tabular">
          {stands ?? "not done"}{cutoff !== null && <> · below average for your age and sex: under {cutoff} (black line)</>}
        </p>
      </div>
      <div>
        <p className="text-sm font-semibold">Balance: seconds held (goal 10)</p>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {BALANCE_STAGES.map((b, i) => {
            const t = times[i];
            const full = t !== null && t >= 10;
            return (
              <div key={b.n} className="rounded-lg bg-paper p-1.5 text-center">
                <div className="mx-auto h-10 w-3 overflow-hidden rounded-full bg-line">
                  <div className={`w-3 ${full ? "bg-brand" : "bg-flag/70"}`} style={{ height: `${t === null ? 0 : Math.min(100, (t / 10) * 100)}%`, marginTop: `${t === null ? 40 : 40 - Math.min(40, (t / 10) * 40)}px` }} />
                </div>
                <p className="mt-1 text-xs tabular">{t === null ? "–" : `${t}s`}</p>
                <p className="text-[11px] text-muted">{b.n}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
