"""
Postural-transition detector (sit-to-stand and stand-to-sit) from a waist or chest phone accelerometer,
validated on UCI HAPT. Mirrors lib/detector.ts.

  fast = low-pass(acc, TAU_F); slow = low-pass(acc, TAU_S)       (acc in g)
  tilt = angle between fast and slow gravity estimates (degrees)
  move = 0.5 s moving RMS of (|acc| - 1 g)
  score = tilt / TILT + move / MOVE ; an event is a peak of score above 1, at least GAP s after the previous one
In a 30-second chair-stand test every repetition is one stand-up and one sit-down, so reps = events / 2.
"""
import numpy as np, glob, os, sys, json

FS = 50.0

def lowpass(x, tau, fs=FS):
    a = 1 - np.exp(-1 / (fs * tau)); y = np.empty_like(x); s = x[0].copy()
    for i in range(len(x)):
        s = s + a * (x[i] - s); y[i] = s
    return y

def detect(acc, tau_f=0.15, tau_s=2.0, tilt=18.0, move=0.09, gap=0.6, split=0.55, fs=FS):
    """Streaming-equivalent detector (same arithmetic as lib/detector.ts)."""
    af = 1 - np.exp(-1 / (fs * tau_f)); as_ = 1 - np.exp(-1 / (fs * tau_s)); k = int(round(0.5 * fs))
    f = acc[0].astype(float).copy(); s = acc[0].astype(float).copy()
    buf = np.zeros(k); bsum = 0.0
    ev = []; state = 0; peak = 0.0; peak_i = 0; dipped = False
    score = np.zeros(len(acc))
    for i, a in enumerate(acc):
        f = f + af * (a - f); s = s + as_ * (a - s)
        c = float(np.dot(f, s) / (np.linalg.norm(f) * np.linalg.norm(s) + 1e-9))
        ang = np.degrees(np.arccos(min(1.0, max(-1.0, c))))
        d = float(np.linalg.norm(a)) - 1.0
        bsum += d * d - buf[i % k]; buf[i % k] = d * d
        rms = np.sqrt(max(0.0, bsum) / min(i + 1, k))
        sc = ang / tilt + rms / move; score[i] = sc
        if state == 0:
            if sc > 2.0: state, peak, peak_i, dipped = 1, sc, i, False
        else:
            if sc > peak and not dipped: peak, peak_i = sc, i
            if sc < split * peak: dipped = True
            if sc < 1.0 or (dipped and sc > 2.0 and sc >= peak * 0.9):
                if not ev or (peak_i - ev[-1]) / fs >= gap: ev.append(peak_i)
                if sc < 1.0: state = 0
                else: peak, peak_i, dipped = sc, i, False
    return ev, score

SIT_STAND = {4, 5, 7, 8}

def evaluate(root, users, params, tol=1.0):
    labels = np.loadtxt(os.path.join(root, "labels.txt"), dtype=int)
    tp = fp = fn = 0; static_s = 0.0; terr = []
    for f in sorted(glob.glob(os.path.join(root, "acc_exp*_user*.txt"))):
        b = os.path.basename(f); exp = int(b.split("exp")[1][:2]); user = int(b.split("user")[1][:2])
        if user not in users: continue
        acc = np.loadtxt(f); L = labels[labels[:, 0] == exp]
        ev, _ = detect(acc, **params)
        regions = []; cur = None
        for _, _, act, s, e in L:
            if act in SIT_STAND:
                if cur and s - cur[1] <= 60: cur[1] = e
                else:
                    if cur: regions.append(cur)
                    cur = [s, e]
            else:
                if cur: regions.append(cur); cur = None
        if cur: regions.append(cur)
        # trim 2 s at region edges (neighbouring walking or lying transitions bleed in)
        regions = [(s + 100, e - 100) for s, e in regions if e - s > 300]
        inreg = lambda i: any(s <= i <= e for s, e in regions)
        truth = [(s, e) for _, _, act, s, e in L if act in (7, 8) and inreg((s + e) // 2)]
        evs = [i for i in ev if inreg(i)]
        used = set()
        for s, e in truth:
            m = [r for r in evs if s - tol * FS <= r <= e + tol * FS and r not in used]
            if m: tp += 1; used.add(m[0]); terr.append(abs(m[0] - (s + e) / 2) / FS)
            else: fn += 1
        fp += len([r for r in evs if r not in used])
        static_s += sum(e - s for _, _, act, s, e in L if act in (4, 5) and inreg((s + e) // 2)) / FS
    prec = tp / max(1, tp + fp); rec = tp / max(1, tp + fn)
    return {"transitions": tp + fn, "tp": tp, "fp": fp, "fn": fn, "precision": round(prec, 3), "recall": round(rec, 3),
            "f1": round(2 * prec * rec / max(1e-9, prec + rec), 3), "falseAlarmsPerHourStill": round(fp / max(1e-9, static_s) * 3600, 1),
            "stillMinutes": round(static_s / 60, 1), "timingMedianAbsS": round(float(np.median(terr)), 2) if terr else None}

def spliced(root, users, params, reps_list=(8, 12, 16), seed=0):
    """Robustness check for back-to-back repetitions: splice real labelled sit-to-stand and stand-to-sit segments
    from held-out users into continuous sequences (0.2 s crossfades) and count. Not a substitute for real test data."""
    rng = np.random.default_rng(seed)
    labels = np.loadtxt(os.path.join(root, "labels.txt"), dtype=int)
    ups, downs = [], []
    for f in sorted(glob.glob(os.path.join(root, "acc_exp*_user*.txt"))):
        b = os.path.basename(f); exp = int(b.split("exp")[1][:2]); user = int(b.split("user")[1][:2])
        if user not in users: continue
        acc = np.loadtxt(f)
        for _, _, act, s, e in labels[labels[:, 0] == exp]:
            if act == 8: ups.append(acc[s:e + 1])
            if act == 7: downs.append(acc[s:e + 1])
    out = []
    for reps in reps_list:
        for trial in range(20):
            seq = [np.tile(downs[0][:1], (100, 1))]
            for r in range(reps):
                for seg in (ups[rng.integers(len(ups))], downs[rng.integers(len(downs))]):
                    prev = seq[-1]; x = int(0.2 * FS)
                    w = np.linspace(0, 1, x)[:, None]
                    blend = prev[-1] * (1 - w) + seg[0] * w
                    seq.append(blend); seq.append(seg)
            sig = np.concatenate(seq)
            ev, _ = detect(sig, **params)
            out.append({"reps": reps, "counted": int(round(len(ev) / 2)), "events": len(ev), "seconds": round(len(sig) / FS, 1)})
    err = [o["counted"] - o["reps"] for o in out]
    return {"trials": len(out), "exact": round(float(np.mean([e == 0 for e in err])), 3), "within1": round(float(np.mean([abs(e) <= 1 for e in err])), 3),
            "meanError": round(float(np.mean(err)), 2), "repsTested": list(reps_list), "meanSecondsPerRep": round(float(np.mean([o["seconds"] / o["reps"] for o in out])), 2)}

if __name__ == "__main__":
    root = sys.argv[1]; dev = set(range(1, 16)); test = set(range(16, 31))
    grid = []
    for tilt in [12.0, 18.0, 24.0]:
        for move in [0.06, 0.09, 0.12]:
            for tau_s in [2.0, 3.0]:
                p = {"tilt": tilt, "move": move, "tau_s": tau_s}
                r = evaluate(root, dev, p); grid.append({**p, **r}); print(p, r, flush=True)
    grid.sort(key=lambda g: -g["f1"]); best = {k: grid[0][k] for k in ["tilt", "move", "tau_s"]}
    rt = evaluate(root, test, best)
    sp = spliced(root, test, best)
    print("BEST", grid[0]); print("TEST", rt); print("SPLICED", sp)
    json.dump({"params": best, "dev": {"users": "1-15", **{k: v for k, v in grid[0].items() if k not in best}}, "test": {"users": "16-30", **rt}, "spliced": sp, "grid": grid[:8]},
              open("data/validation.json", "w"), indent=1)
