import { score, type Input } from "@/lib/steadi";

export async function POST(req: Request) {
  let b: Partial<Input>;
  try { b = (await req.json()) ?? {}; } catch { return Response.json({ error: "Send JSON." }, { status: 400 }); }
  const age = Math.round(Number(b.age));
  if (!Number.isFinite(age) || age < 18 || age > 110) return Response.json({ error: "Enter an age between 18 and 110." }, { status: 400 });
  const yn = (v: unknown) => (v === true ? true : v === false ? false : null);
  const a = (b.answers ?? {}) as Record<string, unknown>;
  const num = (v: unknown, max: number) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.min(max, Number(v))));
  const balance = Array.from({ length: 4 }, (_, i) => num(Array.isArray(b.balance) ? b.balance[i] : null, 10));
  const input: Input = { age, sex: b.sex === "male" ? "male" : "female", answers: { fell: yn(a.fell), unsteady: yn(a.unsteady), worry: yn(a.worry) }, chairStands: num(b.chairStands, 60), usedArms: b.usedArms === true, balance, tug: (() => { const t = num(b.tug, 120); return t === null || t < 3 ? null : t; })() };
  return Response.json({ input, ...score(input) });
}
