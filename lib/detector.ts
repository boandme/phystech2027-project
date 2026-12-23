// Streaming postural-transition detector (sit-to-stand and stand-to-sit) for a phone worn at the waist or held
// against the chest. Same arithmetic as scripts/transitions.py, which validates it on UCI HAPT.
// Input: acceleration including gravity, in g (any sign convention: only angles and magnitudes are used).

export type DetectorParams = { tauF: number; tauS: number; tilt: number; move: number; gap: number; split: number };
export const DEFAULTS: DetectorParams = { tauF: 0.15, tauS: 2.0, tilt: 18, move: 0.09, gap: 0.6, split: 0.55 };

export class TransitionDetector {
  private f: number[] | null = null;
  private s: number[] | null = null;
  private buf: Float64Array;
  private bsum = 0;
  private i = 0;
  private state = 0;
  private peak = 0;
  private peakI = 0;
  private dipped = false;
  private lastEvent = -Infinity;
  private af: number; private as: number; private k: number;
  readonly events: number[] = [];
  lastScore = 0;
  lastTilt = 0;
  lastRms = 0;

  constructor(readonly fs: number, readonly p: DetectorParams = DEFAULTS) {
    this.af = 1 - Math.exp(-1 / (fs * p.tauF));
    this.as = 1 - Math.exp(-1 / (fs * p.tauS));
    this.k = Math.round(0.5 * fs);
    this.buf = new Float64Array(this.k);
  }

  /** Add one sample (g). Returns the sample index of a newly confirmed transition, or null. */
  push(x: number, y: number, z: number): number | null {
    const a = [x, y, z];
    if (!this.f || !this.s) { this.f = [...a]; this.s = [...a]; }
    const f = this.f, s = this.s;
    for (let j = 0; j < 3; j++) { f[j] += this.af * (a[j] - f[j]); s[j] += this.as * (a[j] - s[j]); }
    const nf = Math.hypot(f[0], f[1], f[2]), ns = Math.hypot(s[0], s[1], s[2]);
    const c = (f[0] * s[0] + f[1] * s[1] + f[2] * s[2]) / (nf * ns + 1e-9);
    const ang = (Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI;
    const d = Math.hypot(x, y, z) - 1;
    const slot = this.i % this.k;
    this.bsum += d * d - this.buf[slot];
    this.buf[slot] = d * d;
    const rms = Math.sqrt(Math.max(0, this.bsum) / Math.min(this.i + 1, this.k));
    const sc = ang / this.p.tilt + rms / this.p.move;
    this.lastScore = sc; this.lastTilt = ang; this.lastRms = rms;
    let out: number | null = null;
    const i = this.i;
    if (this.state === 0) {
      if (sc > 2) { this.state = 1; this.peak = sc; this.peakI = i; this.dipped = false; }
    } else {
      if (sc > this.peak && !this.dipped) { this.peak = sc; this.peakI = i; }
      if (sc < this.p.split * this.peak) this.dipped = true;
      if (sc < 1 || (this.dipped && sc > 2 && sc >= this.peak * 0.9)) {
        if ((this.peakI - this.lastEvent) / this.fs >= this.p.gap) { this.events.push(this.peakI); this.lastEvent = this.peakI; out = this.peakI; }
        if (sc < 1) this.state = 0;
        else { this.peak = sc; this.peakI = i; this.dipped = false; }
      }
    }
    this.i++;
    return out;
  }
}

/** Run the detector over a whole recording (rows of [x, y, z] in g). */
export function detectAll(rows: number[][], fs: number, p: DetectorParams = DEFAULTS): number[] {
  const d = new TransitionDetector(fs, p);
  for (const r of rows) d.push(r[0], r[1], r[2]);
  return d.events;
}

/** Balance monitor: flags a likely foot movement or loss of balance when the 0.5 s movement level or tilt jumps. */
export class BalanceMonitor {
  private det: TransitionDetector;
  private sum = 0; private n = 0; private peak = 0;
  moved = false;
  constructor(fs: number, readonly moveThreshold = 0.12, readonly tiltThreshold = 20) { this.det = new TransitionDetector(fs); }
  push(x: number, y: number, z: number) {
    this.det.push(x, y, z);
    this.sum += this.det.lastRms; this.n++;
    this.peak = Math.max(this.peak, this.det.lastRms);
    if (this.n > 25 && (this.det.lastRms > this.moveThreshold || this.det.lastTilt > this.tiltThreshold)) this.moved = true;
  }
  /** Mean movement level (g, 0.5 s RMS of |acc| − 1 g): lower is steadier. */
  get sway() { return this.n ? this.sum / this.n : 0; }
}
