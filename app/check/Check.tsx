"use client";
import { apiFetch, BASE_PATH } from "@/lib/api-client";
import { recheckDate, recheckIcs } from "@/lib/reminder";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BALANCE_STAGES, KEY_QUESTIONS, TUG_LINE, chairCutoff, nextSteps, type Answers, type Finding, type Sex } from "@/lib/steadi";
import { TransitionDetector, BalanceMonitor } from "@/lib/detector";
import { motionSupported, requestMotion, listenMotion, say, beep } from "@/lib/motion";
import { Feet } from "@/components/Feet";

/** A Timed Up and Go under 4 seconds is not humanly possible (3 m out, a turn, 3 m back, sitting): a mis-tap. */
const TUG_TOO_FAST = 4;
type Result = { findings: Finding[]; summary: string; flags: number; chairCutoff: number | null; chairBelow: boolean | null; tandemFail: boolean | null; tugSlow: boolean | null; screenPositive: boolean };
const STEPS = ["Before you start", "Three questions", "Chair stand", "Balance", "Walking test", "Summary for the doctor"];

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
  // timed up and go (optional)
  const [tugPhase, setTugPhase] = useState<"ready" | "run" | "done">("ready");
  const [tug, setTug] = useState<number | null>(null);
  const [tugNow, setTugNow] = useState(0);
  const tugStart = useRef(0);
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

  // ---------- keep timed tests honest ----------
  // Keep the screen on during a timed test (a phone in a pocket would otherwise lock), and if the page is hidden anyway
  // (screen locked, a call, another app) stop the test unsaved: timers and the motion sensor pause while hidden.
  const [interrupted, setInterrupted] = useState(false);
  const running = phase === "count" || phase === "run" || balPhase === "run" || tugPhase === "run";
  useEffect(() => {
    if (!running) return;
    let lock: { release: () => Promise<void> } | null = null;
    let gone = false;
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    wl?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {});
    const vis = () => {
      if (document.visibilityState !== "hidden") return;
      clear(); stopSensor.current?.(); stopSensor.current = null;
      if (phase === "count" || phase === "run") setPhase("ready");
      if (balPhase === "run") setBalPhase("ready");
      if (tugPhase === "run") { setTug(null); setTugPhase("ready"); }
      setInterrupted(true);
    };
    document.addEventListener("visibilitychange", vis);
    return () => { gone = true; document.removeEventListener("visibilitychange", vis); void lock?.release().catch(() => {}); };
  }, [running, phase, balPhase, tugPhase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (running) setInterrupted(false); }, [running]);

  // ---------- chair stand ----------
  const startChair = () => {
    clear(); window.scrollTo(0, 0); setTaps(0); tapsRef.current = 0; setPhoneStands(0); setFinalCount(""); setUsedArms(false);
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
    clear(); window.scrollTo(0, 0); setMoveFlag(false); setBalPhase("run"); setBalLeft(10); say("Ready, begin"); beep(990, 200);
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

  // ---------- timed up and go ----------
  const startTug = () => {
    clear(); window.scrollTo(0, 0); setTug(null); say("Go"); beep(990, 200);
    tugStart.current = performance.now(); setTugNow(0); setTugPhase("run");
    const iv = window.setInterval(() => setTugNow((performance.now() - tugStart.current) / 1000), 100);
    timers.current.push(iv);
  };
  const stopTug = () => { clear(); beep(440, 300); setTug(+((performance.now() - tugStart.current) / 1000).toFixed(1)); setTugPhase("done"); };

  // ---------- results ----------
  const finish = async (tugSeconds: number | null = tug) => {
    setErr(null);
    try {
      const r = await apiFetch("/api/score", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ age: Number(age), sex, answers, chairStands: finalCount === "" ? null : Number(finalCount), usedArms, balance: times, tug: tugSeconds }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      setResult(j); setStep(5);
      const hist = JSON.parse(localStorage.getItem("steadyhome.v1") ?? "[]");
      hist.push({ at: new Date().toISOString(), age: Number(age), sex, answers, chairStands: finalCount === "" ? null : Number(finalCount), usedArms, balance: times, sway, tug: tugSeconds, flags: j.flags, cutoff: j.chairCutoff });
      localStorage.setItem("steadyhome.v1", JSON.stringify(hist.slice(-100)));
    } catch (e) { setErr((e as Error).message); }
  };

  const ageOk = Number(age) >= 18 && Number(age) <= 110;
  const countOk = finalCount === "" || (Number.isInteger(Number(finalCount)) && Number(finalCount) >= 0 && Number(finalCount) <= 60);
  const stageDone = times[stage] !== null;
  const stoppedEarly = stageDone && (times[stage] as number) < 10;

  const reset = () => { setStep(0); setPhase("ready"); setStage(0); setTimes([null, null, null, null]); setBalPhase("ready"); setTug(null); setTugPhase("ready"); setResult(null); };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Steps of the check" className="no-print">
        <p className="font-bold lg:hidden">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
        <div className="mt-2 h-2 bg-rule lg:hidden" aria-hidden="true"><div className="h-2 bg-act" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <ol className="hidden border-t-2 border-ink lg:block">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={`flex items-center gap-3 border-b-2 border-rule py-3 ${i === step ? "font-bold" : i > step ? "text-muted" : ""}`}>
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
                <rect x="1" y="1" width="20" height="20" fill={i === step ? "#1f4fa3" : "#fff"} stroke={i <= step ? "#15171a" : "#6b7480"} strokeWidth="2" />
                {i < step && <path d="M5 11.5l4 4 8-9" fill="none" stroke="#15171a" strokeWidth="2.5" />}
              </svg>
              <span>{s}</span>
              <span className="sr-only">{i < step ? "(done)" : i === step ? "(current)" : ""}</span>
            </li>
          ))}
        </ol>
      </nav>

      <div className="min-w-0 max-w-3xl">
      {interrupted && !running && <p className="helper mb-4 font-bold" role="status">The test stopped because the screen locked or the page was left. Nothing from it was saved: start that test again.</p>}
      {step === 0 && (
        <section className="sheet space-y-6 p-4 sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Before you start</h1>
          <p>The check takes about 10 minutes: three questions, a 30-second chair stand and four balance positions. You need a sturdy chair without arms, pushed against a wall, and a helper.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-bold">Age<input className="field num" type="number" inputMode="numeric" min={18} max={110} value={age} onChange={(e) => setAge(e.target.value)} /></label>
            <label className="font-bold">Sex (for the CDC score table)<select className="field" value={sex} onChange={(e) => setSex(e.target.value as "female" | "male")}><option value="female">Female</option><option value="male">Male</option></select></label>
          </div>
          <div className="helper">
            <span className="who">Helper</span>
            <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-[#a84300]" checked={helper} onChange={(e) => setHelper(e.target.checked)} /><span><strong>I will stand right next to them</strong> during the chair stand and balance tests, ready to steady them. (CDC asks the tester to stand next to the person for safety.)</span></label>
          </div>
          <div className="you">
            <span className="who">Optional: let the phone help</span>
            <p>Hold the phone flat against your chest under your crossed arms, or put it in a front pocket or waistband. It counts stands and watches for foot movement. The helper&apos;s count is the one that goes on the sheet.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button className="btn btn-plain" onClick={enableSensor} disabled={sensor === "on"}>{sensor === "on" ? "Phone sensor on" : "Turn on the phone sensor"}</button>
              {sensor === "unavailable" && <span className="text-flag">No motion sensor here (common on computers). The helper can count instead.</span>}
            </div>
          </div>
          <button className="btn btn-primary w-full text-lg" disabled={!helper || !ageOk} onClick={() => setStep(1)}>Next: three questions</button>
          {!helper && ageOk && <p className="text-muted">Tick the helper box to go on. No helper today? <Link href="/checklist" className="font-bold text-act underline hover:decoration-2">Answer the 12-question checklist</Link> on your own instead.</p>}
          {!ageOk && <p className="text-flag">Enter an age between 18 and 110.</p>}
        </section>
      )}

      {step === 1 && (
        <section className="sheet space-y-6 p-4 sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Three questions</h1>
          <p>The questions CDC asks doctors to ask every older adult once a year. Answer for the past 12 months.</p>
          {KEY_QUESTIONS.map((q, n) => (
            <fieldset key={q.id} className="border-t-2 border-rule pt-4">
              <legend className="float-left w-full text-xl font-bold"><span className="num mr-2 text-muted">{n + 1}.</span>{q.text}</legend>
              <div className="clear-both grid grid-cols-2 gap-3 pt-3">
                {[true, false].map((v) => (
                  <button key={String(v)} aria-pressed={answers[q.id] === v} onClick={() => setAnswers((a) => ({ ...a, [q.id]: v }))} className="btn btn-pick">{v ? "Yes" : "No"}</button>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="flex gap-3"><button className="btn btn-plain" onClick={() => setStep(0)}>Back</button><button className="btn btn-primary flex-1 text-lg" disabled={Object.values(answers).some((v) => v === null)} onClick={() => setStep(2)}>Next: chair stand</button></div>
        </section>
      )}

      {step === 2 && (
        <section className="sheet space-y-6 p-4 sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">30-second chair stand</h1>
          {phase === "ready" && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="you">
                  <span className="who">You do</span>
                  <ol className="list-decimal space-y-1 pl-6">
                    <li>Sit in the middle of the chair, feet flat on the floor.</li>
                    <li>Cross your arms at the wrists, hands on the opposite shoulders.</li>
                    <li>On &ldquo;Go&rdquo;, stand all the way up, then sit back down. Keep going until &ldquo;Stop&rdquo;.</li>
                  </ol>
                </div>
                <div className="helper">
                  <span className="who">Helper does</span>
                  <ul className="list-disc space-y-1 pl-6">
                    <li>Stand next to the chair.</li>
                    <li>Tap the big button (or press the space bar) each time they come to a full stand.</li>
                    <li>If they need their arms to stand, stop. The score is 0.</li>
                  </ul>
                </div>
              </div>
              <button className="btn btn-primary w-full text-lg" onClick={startChair}>Start: 3, 2, 1, Go</button>
              <button className="btn btn-plain" onClick={() => setStep(3)}>Skip this test</button>
            </>
          )}
          {(phase === "count" || phase === "run") && (
            <div className="text-center">
              <p className="num text-6xl font-bold" aria-live="off">{phase === "count" ? "Get ready" : <>{Math.ceil(left)} s<span className="ml-3 align-middle text-2xl font-normal text-muted">left</span></>}</p>
              <div className="mx-auto mt-3 h-3 max-w-sm bg-rule" aria-hidden="true"><div className="h-3 bg-ink" style={{ width: `${(left / 30) * 100}%` }} /></div>
              <p className="mt-6 font-bold text-helper">Helper: tap each full stand</p>
              <button onClick={tap} disabled={phase !== "run"} className="mx-auto mt-2 flex h-52 w-52 flex-col items-center justify-center border-4 border-helper bg-helper text-white hover:bg-[#8a3700] disabled:opacity-50" aria-label="Tap for each full stand">
                <span className="num text-7xl font-bold">{taps}</span><span className="text-lg">stands</span>
              </button>
              {sensor === "on" && <p className="mt-4 text-lg text-muted">Phone count: <strong className="num text-ink">{phoneStands}</strong></p>}
            </div>
          )}
          {phase === "done" && (
            <div className="space-y-4">
              <p className="text-xl">Helper count: <strong className="num">{taps}</strong>{sensor === "on" && <> · phone count: <strong className="num">{phoneStands}</strong></>}</p>
              {sensor === "on" && taps > 0 && Math.abs(taps - phoneStands) >= 2 && <p className="helper">The counts differ. Trust the helper; the phone can miss quick stands.</p>}
              <label className="block font-bold">Number of full stands in 30 seconds<span className="block font-normal text-muted">Change it if a tap was missed or doubled.</span><input className="field num mt-2 block max-w-40" type="number" min={0} max={60} value={finalCount} onChange={(e) => setFinalCount(e.target.value)} /></label>
              {!countOk && <p className="text-flag" role="alert">Enter a whole number of stands from 0 to 60.</p>}
              <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="h-6 w-6 accent-[#1f4fa3]" checked={usedArms} onChange={(e) => setUsedArms(e.target.checked)} />Needed arms to stand up</label>
              <div className="flex gap-3"><button className="btn btn-plain" onClick={() => setPhase("ready")}>Redo</button><button className="btn btn-primary flex-1 text-lg" disabled={!countOk} onClick={() => setStep(3)}>Next: balance</button></div>
            </div>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="sheet space-y-6 p-4 sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Balance: position <span className="num">{stage + 1}</span> of 4</h1>
          {balPhase === "run" && <p className="text-xl font-bold">{BALANCE_STAGES[stage].name}: hold still. Helper, stay close.</p>}
          {/* While the clock runs, the instructions step aside so the timer and the red button fit on a phone screen. */}
          <div className={`flex flex-col items-start gap-6 sm:flex-row ${balPhase === "run" ? "hidden" : ""}`}>
            <Feet stage={stage} />
            <div className="space-y-4">
              <div className="you">
                <span className="who">You do: {BALANCE_STAGES[stage].name.toLowerCase()}</span>
                <p>{BALANCE_STAGES[stage].how} Hold for 10 seconds. You can hold your arms out or move your body, but don&apos;t move your feet. Eyes open, no cane or walker.</p>
              </div>
              <div className="helper">
                <span className="who">Helper does</span>
                <p>Hold their arm while they get into position, let go when they&apos;re steady, and stay ready to help. Press the red button if their feet move or they grab for support.</p>
              </div>
            </div>
          </div>
          {balPhase === "ready" && <button className="btn btn-primary w-full text-lg" onClick={startStage}>Steady? Start 10 seconds</button>}
          {balPhase === "run" && (
            <div className="text-center">
              <p className="num text-6xl font-bold" aria-live="off">{balLeft.toFixed(1)} s<span className="ml-3 align-middle text-2xl font-normal text-muted">left</span></p>
              <div className="mx-auto mt-3 h-3 max-w-sm bg-rule" aria-hidden="true"><div className="h-3 bg-ink" style={{ width: `${(balLeft / 10) * 100}%` }} /></div>
              {moveFlag && <p className="helper mt-4">The phone felt a big movement. Did the feet move?</p>}
              <button className="btn mt-6 w-full bg-flag text-lg text-white hover:bg-[#7a1515] hover:underline" onClick={feetMoved}>Feet moved or needed support</button>
            </div>
          )}
          {balPhase === "stopped" && (
            <div className="space-y-4">
              <p className="text-xl">Held <strong className="num">{times[stage]?.toFixed(1)} s</strong>{sway[stage] !== null && <span className="text-muted"> · movement level <span className="num">{sway[stage]}</span> mg</span>}</p>
              {stoppedEarly ? <p className="you">Under 10 seconds, so the test stops here, as the CDC protocol says.</p> : stage < 3 ? <p>Well held. On to the next position.</p> : <p>All four positions done.</p>}
              <div className="flex gap-3">
                <button className="btn btn-plain" onClick={() => { setTimes((t) => t.map((x, i) => (i === stage ? null : x))); setBalPhase("ready"); }}>Redo</button>
                {!stoppedEarly && stage < 3 ? <button className="btn btn-primary flex-1 text-lg" onClick={() => { setStage(stage + 1); setBalPhase("ready"); }}>Next position</button>
                  : <button className="btn btn-primary flex-1 text-lg" onClick={() => setStep(4)}>Next: walking test</button>}
              </div>
            </div>
          )}
          {err && <p className="bg-flag-soft p-3 text-flag" role="alert">{err}</p>}
        </section>
      )}

      {step === 4 && (
        <section className="sheet space-y-6 p-4 sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Walking test: Timed Up and Go</h1>
          <p className="text-lg">Optional, the third STEADI test. You need a chair, a mark on the floor 10 feet (3 meters) away, and room to turn.</p>
          {tugPhase !== "run" && (
            <div className="space-y-4">
              <div className="you">
                <span className="who">You do</span>
                <p>Sit back in the chair (arms on the chair are fine for this one). Wear your usual shoes and use your cane or walker if you normally do. On &ldquo;Go&rdquo;, stand up, walk at your normal pace to the mark, turn, walk back and sit down.</p>
              </div>
              <div className="helper">
                <span className="who">Helper does</span>
                <p>Walk beside them, ready to steady them. Press Go as you say it, and press Stop the moment they are sitting back down. Watch how they walk and turn: slow steps, shuffling or losing balance are worth telling the doctor.</p>
              </div>
            </div>
          )}
          {tugPhase === "ready" && (
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-primary flex-1 text-lg" onClick={startTug}>Go: start timing</button>
              <button className="btn btn-plain" onClick={() => { setTug(null); void finish(null); }}>Skip this test</button>
            </div>
          )}
          {tugPhase === "run" && (
            <div className="text-center">
              <p className="text-xl font-bold">Walking. Helper, stay close.</p>
              <p className="num mt-3 text-6xl font-bold" aria-live="off">{tugNow.toFixed(1)} s</p>
              <button autoFocus className="btn btn-primary mt-6 w-full text-lg" onClick={stopTug}>Sat back down: stop</button>
            </div>
          )}
          {tugPhase === "done" && tug !== null && (
            <div className="space-y-4">
              <p className="text-xl">Took <strong className="num">{tug.toFixed(1)} s</strong>.</p>
              {tug < TUG_TOO_FAST ? (
                <p className="bg-flag-soft p-3 text-flag" role="alert">That is faster than anyone can stand up, walk 10 feet, turn, walk back and sit down (it takes most people 7 seconds or more). Stop may have been tapped by mistake, so please redo it.</p>
              ) : (
                <p className={tug >= TUG_LINE ? "you" : ""}>{tug >= TUG_LINE ? `That is ${TUG_LINE} seconds or more, the CDC line for a higher risk of falling.` : `Under the CDC line of ${TUG_LINE} seconds.`}</p>
              )}
              <div className="flex gap-3">
                <button autoFocus={tug < TUG_TOO_FAST} className={tug < TUG_TOO_FAST ? "btn btn-primary flex-1 text-lg" : "btn btn-plain"} onClick={() => { setTug(null); setTugPhase("ready"); }}>Redo</button>
                {tug >= TUG_TOO_FAST && <button autoFocus className="btn btn-primary flex-1 text-lg" onClick={() => void finish(tug)}>See the summary</button>}
              </div>
            </div>
          )}
          {err && <p className="bg-flag-soft p-3 text-flag" role="alert">{err}</p>}
        </section>
      )}

      {step === 5 && result && <Summary result={result} age={age} sex={sex} answers={answers} finalCount={finalCount} usedArms={usedArms} times={times} tug={tug} onRestart={reset} />}
      </div>
    </div>
  );
}

type Row = { test: string; result: string; line: string; level: Finding["level"] };

function Summary({ result, age, sex, answers, finalCount, usedArms, times, tug, onRestart }: { result: Result; age: string; sex: "female" | "male"; answers: Answers; finalCount: string; usedArms: boolean; times: (number | null)[]; tug: number | null; onRestart: () => void }) {
  const yes = KEY_QUESTIONS.filter((q) => answers[q.id]).map((q) => ({ fell: "fallen", unsteady: "unsteady", worry: "worried" }[q.id]));
  const stands = finalCount === "" ? null : usedArms ? 0 : Number(finalCount);
  let held = 0; while (held < 4 && times[held] !== null && (times[held] as number) >= 10) held++;
  const rows: Row[] = [
    { test: "Three key questions", result: yes.length ? `Yes to ${yes.length} of 3 (${yes.join(", ")})` : "No to all 3", line: "Any yes", level: yes.length ? "flag" : "ok" },
    {
      test: "30-second chair stand", result: stands === null ? "Not done" : `${stands} ${stands === 1 ? "stand" : "stands"}${usedArms ? " (arms needed, scored 0)" : ""}`,
      line: result.chairCutoff === null ? "No CDC line for this age" : `Under ${result.chairCutoff} for ${sex === "male" ? "men" : "women"} this age`,
      level: result.chairBelow === null ? (usedArms ? "flag" : "info") : result.chairBelow ? "flag" : "ok",
    },
    {
      test: "4-stage balance", result: times.every((t) => t === null) ? "Not done" : `Held ${held} of 4${held < 4 && times[held] !== null ? `; position ${held + 1}: ${(times[held] as number).toFixed(1)} s` : ""}`,
      line: "Tandem stand (position 3) under 10 s", level: result.tandemFail === null ? "info" : result.tandemFail ? "flag" : "ok",
    },
    { test: "Timed Up and Go", result: tug === null ? "Not done (optional)" : `${tug.toFixed(1)} s`, line: `${TUG_LINE} s or more`, level: result.tugSlow === null ? "info" : result.tugSlow ? "flag" : "ok" },
  ];
  const nd = recheckDate(new Date());
  const downloadReminder = () => {
    const blob = new Blob([recheckIcs(nd, `${window.location.origin}${BASE_PATH}/check/`, new Date())], { type: "text/calendar" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "steadyhome-repeat-check.ics"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const next = nd.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  const steps = nextSteps({ answers, chairBelow: result.chairBelow, tandemFail: result.tandemFail, usedArms, tugSlow: result.tugSlow, flags: result.flags });
  const mark = (l: Finding["level"]) => (l === "flag" ? <span className="font-bold text-flag">Talk about it</span> : l === "ok" ? <span className="font-bold text-held">Fine</span> : <span className="text-muted">No score</span>);
  return (
    <section className="space-y-8">
      <div className="sheet p-4 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-3">
          <p className="text-lg font-bold">SteadyHome fall-risk check</p>
          <p>{new Date().toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })} · age {age}, {sex}</p>
        </div>
        <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{result.flags === 0 ? "No warning signs today" : `${result.flags} result${result.flags > 1 ? "s" : ""} to talk about with your doctor`}</h1>
        <p className="mt-3 text-lg">{result.summary}</p>
        {/* Phones: one block per test, so the verdict is never off-screen. */}
        <ul className="mt-6 border-t-2 border-ink sm:hidden print:hidden">
          {rows.map((r) => (
            <li key={r.test} className={`border-b-2 border-rule p-3 ${r.level === "flag" ? "bg-flag-soft print-plain" : ""}`}>
              <p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-bold">{r.test}</span>{mark(r.level)}</p>
              <p className="mt-1">{r.result}</p>
              <p className="mt-1 text-[16px] text-muted">CDC line for higher risk: {r.line}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 hidden overflow-x-auto sm:block print:block" tabIndex={0} role="region" aria-label="Results table">
          <table className="w-full min-w-[560px] text-left">
            <caption className="sr-only">Results of each test against the CDC line</caption>
            <thead><tr className="border-b-2 border-ink"><th className="py-2 pr-3">Test</th><th className="py-2 pr-3">Result</th><th className="py-2 pr-3">CDC line for higher risk</th><th className="py-2">Meaning</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.test} className={`border-b-2 border-rule align-top ${r.level === "flag" ? "bg-flag-soft print-plain" : ""}`}>
                  <th scope="row" className="py-3 pr-3 font-bold">{r.test}</th><td className="py-3 pr-3">{r.result}</td><td className="py-3 pr-3">{r.line}</td><td className="whitespace-nowrap py-3">{mark(r.level)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Glance stands={stands} cutoff={chairCutoff(Number(age), sex as Sex)} times={times} />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="border-b-2 border-ink pb-2 text-xl font-bold">{result.flags ? "Ask your doctor" : "For your next check-up"}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              {steps.filter((s) => s.for === "doctor").map((s) => <li key={s.text}>{s.text}</li>)}
              {!steps.some((s) => s.for === "doctor") && <li>Nothing to raise from today&apos;s check. Mention it if anything changes, such as a fall or feeling unsteady.</li>}
            </ul>
          </div>
          <div>
            <h2 className="border-b-2 border-ink pb-2 text-xl font-bold">At home</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6">{steps.filter((s) => s.for === "home").map((s) => <li key={s.text}>{s.text}{/^Repeat the check/.test(s.text) && <> Next check: around <strong>{next}</strong>. <button type="button" className="font-semibold underline underline-offset-4 hover:decoration-2 print:hidden" onClick={downloadReminder}>Add it to my calendar</button></>}</li>)}</ul>
          </div>
        </div>
        <p className="mt-6 text-[16px] text-muted">A screening aid based on the CDC STEADI materials, not a diagnosis. Scores come from the helper&apos;s count and the timer.</p>
      </div>
      <div className="no-print flex flex-wrap gap-3">
        <button className="btn btn-primary text-lg" onClick={() => window.print()}>Print for my doctor</button>
        <Link className="btn btn-plain" href="/plan">Plan a week of activity</Link>
        <Link className="btn btn-plain" href="/history">See my progress</Link>
        <button className="btn btn-plain" onClick={onRestart}>Start again</button>
      </div>
    </section>
  );
}

/** The two tests at a glance: chair stands against the CDC below-average line, and seconds held in each balance position. */
function Glance({ stands, cutoff, times }: { stands: number | null; cutoff: number | null; times: (number | null)[] }) {
  const max = Math.max(20, (cutoff ?? 0) + 6, stands ?? 0);
  return (
    <div className="no-print mt-8 grid gap-6 sm:grid-cols-2" aria-hidden="true">
      <div>
        <p className="font-bold">Chair stands in 30 seconds</p>
        <p className="mt-1 text-[16px]"><span className="num text-2xl font-bold">{stands ?? "Not done"}</span>{stands !== null && cutoff !== null && <span className="text-muted"> stands; the CDC line is <span className="num">{cutoff}</span></span>}</p>
        <svg viewBox="0 0 300 30" className="mt-1 block h-auto w-full">
          <rect x="0" y="8" width="300" height="20" fill="#e9eef4" />
          {stands !== null && <rect x="0" y="8" width={Math.max(4, (stands / max) * 300)} height="20" fill={cutoff !== null && stands < cutoff ? "#9b1c1c" : "#1f4fa3"} />}
          {cutoff !== null && <rect x={(cutoff / max) * 300 - 1.5} y="2" width="3" height="28" fill="#15171a" />}
        </svg>
      </div>
      <div>
        <p className="font-bold">Balance: seconds held (goal 10)</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {BALANCE_STAGES.map((b, i) => {
            const t = times[i];
            const h = t === null ? 0 : Math.min(1, t / 10);
            return (
              <div key={b.n} className="text-center">
                <svg viewBox="0 0 40 48" className="mx-auto block h-12 w-10">
                  <rect x="12" y="0" width="16" height="48" fill="#e9eef4" />
                  <rect x="12" y={48 - h * 48} width="16" height={h * 48} fill={t !== null && t >= 10 ? "#1e6b3a" : "#9b1c1c"} />
                </svg>
                <p className="num mt-1 text-[16px]">{t === null ? "not tried" : `${t} s`}</p>
                <p className="text-[14px] text-muted">Position {b.n}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
