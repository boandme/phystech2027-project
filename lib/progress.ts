/** Plain-language reading of saved checks, oldest first. */
export type SavedCheck = { at: string; chairStands: number | null; usedArms: boolean; balance: (number | null)[]; cutoff: number | null; tug?: number | null };

/** Balance positions held for the full 10 seconds, counting from the first. */
export function positionsHeld(balance: (number | null)[]): number {
  let n = 0;
  while (n < 4 && balance[n] !== null && (balance[n] as number) >= 10) n++;
  return n;
}

/** Dates in the person's own time zone (as the history table shows them); tz is for tests. */
export function progressSummary(checks: SavedCheck[], tz?: string): string[] {
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: tz });
  const out: string[] = [];
  const chair = checks.filter((c) => c.chairStands !== null).map((c) => ({ at: c.at, n: c.usedArms ? 0 : (c.chairStands as number), cut: c.cutoff }));
  if (chair.length >= 2) {
    const a = chair[0], b = chair[chair.length - 1], d = b.n - a.n;
    const dir = d > 0 ? `up ${d}` : d < 0 ? `down ${-d}` : "no change";
    let s = `Chair stands: ${a.n} on ${day(a.at)}, ${b.n} on ${day(b.at)} (${dir}).`;
    if (b.cut !== null) s += b.n >= b.cut ? ` The latest is at or above the CDC line of ${b.cut}.` : ` The latest is still under the CDC line of ${b.cut}.`;
    if (d < 0) s += " A drop is worth mentioning to the doctor.";
    out.push(s);
  } else if (chair.length === 1) {
    out.push(`One chair-stand result so far (${chair[0].n} on ${day(chair[0].at)}). Repeat the check in a few months to see a trend.`);
  }
  const bal = checks.filter((c) => c.balance.some((t) => t !== null));
  if (bal.length >= 2) {
    const a = positionsHeld(bal[0].balance), b = positionsHeld(bal[bal.length - 1].balance);
    out.push(`Balance: ${a} of 4 positions held at first, ${b} of 4 now${b > a ? ", better" : b < a ? ", worse; mention it to the doctor" : ""}.`);
  }
  const walk = checks.filter((c) => typeof c.tug === "number").map((c) => ({ at: c.at, t: c.tug as number }));
  if (walk.length >= 2) {
    const a = walk[0], b = walk[walk.length - 1], d = +(b.t - a.t).toFixed(1);
    let s = `Walking test: ${a.t.toFixed(1)} s on ${day(a.at)}, ${b.t.toFixed(1)} s on ${day(b.at)}${d < 0 ? ` (${(-d).toFixed(1)} s faster)` : d > 0 ? ` (${d.toFixed(1)} s slower)` : ""}.`;
    s += b.t >= 12 ? " The latest is still 12 seconds or more, the CDC line." : " The latest is under the CDC line of 12 seconds.";
    if (d >= 1) s += " Slower is worth mentioning to the doctor.";
    out.push(s);
  } else if (walk.length === 1) {
    out.push(`One walking-test time so far (${walk[0].t.toFixed(1)} s on ${day(walk[0].at)}).`);
  }
  return out;
}
