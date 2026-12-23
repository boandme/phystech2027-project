"use client";
// Phone motion sensor access (DeviceMotionEvent). Gives acceleration including gravity in g and the sample rate.

export type MotionSample = { x: number; y: number; z: number; t: number };

export function motionSupported(): boolean {
  return typeof window !== "undefined" && "DeviceMotionEvent" in window;
}

/** iOS needs an explicit permission request from a tap; other browsers grant it with the page. */
export async function requestMotion(): Promise<boolean> {
  const DME = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
  if (!DME) return false;
  if (typeof DME.requestPermission === "function") {
    try { return (await DME.requestPermission()) === "granted"; } catch { return false; }
  }
  return true;
}

/** Listen to motion. Calls onSample with g units; onRate once the sample rate is known. Returns a stop function. */
export function listenMotion(onSample: (s: MotionSample) => void, onRate?: (hz: number) => void): () => void {
  let rateSent = false;
  const h = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null || a.y === null || a.z === null) return;
    if (!rateSent && e.interval) { rateSent = true; onRate?.(e.interval > 1 ? 1000 / e.interval : 1 / e.interval); }
    onSample({ x: a.x / 9.81, y: a.y / 9.81, z: a.z / 9.81, t: performance.now() });
  };
  window.addEventListener("devicemotion", h);
  return () => window.removeEventListener("devicemotion", h);
}

export function say(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text); u.rate = 0.95;
  window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
}

let ctx: AudioContext | null = null;
export function beep(freq = 880, ms = 160) {
  try {
    ctx = ctx ?? new AudioContext();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; g.gain.value = 0.15;
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + ms / 1000);
  } catch { /* audio unavailable */ }
}
