import { NextResponse } from "next/server";
import { detectAll } from "@/lib/detector";

/** Count transitions in an uploaded accelerometer trace: { fs, rows: [[x,y,z] in g, ...] }. */
export async function POST(req: Request) {
  let b: { fs?: number; rows?: unknown };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Send JSON: { fs, rows }" }, { status: 400 }); }
  const fs = Number(b.fs);
  if (!Number.isFinite(fs) || fs < 10 || fs > 400) return NextResponse.json({ error: "fs must be between 10 and 400 Hz." }, { status: 400 });
  if (!Array.isArray(b.rows) || b.rows.length < fs * 2) return NextResponse.json({ error: "Send at least 2 seconds of [x, y, z] rows in g." }, { status: 400 });
  if (b.rows.length > fs * 900) return NextResponse.json({ error: "Up to 15 minutes per request." }, { status: 400 });
  const rows = (b.rows as unknown[]).map((r) => (Array.isArray(r) ? r.slice(0, 3).map(Number) : [NaN, NaN, NaN])).filter((r) => r.every(Number.isFinite));
  const events = detectAll(rows, fs);
  return NextResponse.json({ samples: rows.length, seconds: rows.length / fs, events, transitions: events.length, stands: Math.round(events.length / 2) });
}
