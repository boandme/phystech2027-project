/**
 * Saved checks as a link for a physical therapist or doctor. The checks ride in the part of the link after "#",
 * which browsers never send to a server; opening it shows a read-only copy that is not saved.
 */
export type SharedEntry = { at: string; age: number; sex: string; chairStands: number | null; usedArms: boolean; balance: (number | null)[]; tug?: number | null; flags: number; cutoff: number | null; answers: Record<string, boolean | null> };

const QS = ["fell", "unsteady", "worry"] as const;
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
const tri = (v: boolean | null | undefined) => (v === true ? 1 : v === false ? 0 : null);
const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null);

/** The latest 24 checks, compact. */
export function encodeHistory(h: SharedEntry[]): string {
  const rows = h.slice(-24).map((e) => [e.at, e.age, e.sex === "male" ? "m" : "f", e.chairStands, e.usedArms ? 1 : 0, e.balance.slice(0, 4), e.tug ?? null, e.flags, e.cutoff, QS.map((q) => tri(e.answers[q]))]);
  return "SH1." + b64(JSON.stringify(rows));
}

/** Reads a link made by encodeHistory; rows that don't check out are dropped. Null if nothing is usable. */
export function decodeHistory(code: string): SharedEntry[] | null {
  if (!code.startsWith("SH1.")) return null;
  try {
    const rows = JSON.parse(unb64(code.slice(4)));
    if (!Array.isArray(rows)) return null;
    const out: SharedEntry[] = [];
    for (const r of rows.slice(0, 24)) {
      if (!Array.isArray(r) || typeof r[0] !== "string" || Number.isNaN(Date.parse(r[0]))) continue;
      const age = num(r[1], 18, 120);
      if (age === null) continue;
      const bal = Array.isArray(r[5]) ? [0, 1, 2, 3].map((i) => num(r[5][i], 0, 60)) : [null, null, null, null];
      const ans = Array.isArray(r[9]) ? r[9] : [];
      out.push({
        at: new Date(r[0]).toISOString(), age, sex: r[2] === "m" ? "male" : "female", chairStands: num(r[3], 0, 60), usedArms: r[4] === 1,
        balance: bal, tug: num(r[6], 1, 300), flags: num(r[7], 0, 10) ?? 0, cutoff: num(r[8], 0, 30),
        answers: Object.fromEntries(QS.map((q, i) => [q, ans[i] === 1 ? true : ans[i] === 0 ? false : null])),
      });
    }
    return out.length ? out : null;
  } catch { return null; }
}
