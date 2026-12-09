// Turns the phone's step-counter readings (total since the phone last restarted)
// into "steps taken today". Pure function so it can be tested.
export type Snap = { t: number; c: number; b: number }; // time, counter, boot time

const startOfDay = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };

export function stepsToday(snapsIn: Snap[], now = Date.now()): number {
  const snaps = [...snapsIn].filter((s) => s.t <= now).sort((a, b) => a.t - b.t);
  if (snaps.length < 2) return 0;
  const dayStart = startOfDay(now);
  let total = 0;
  for (let i = 1; i < snaps.length; i++) {
    const p = snaps[i - 1], s = snaps[i];
    const rebooted = s.c < p.c || Math.abs(s.b - p.b) > 120_000;
    const delta = rebooted ? s.c : s.c - p.c;
    if (delta <= 0 || s.t <= dayStart) continue;
    if (p.t >= dayStart) { total += delta; continue; }
    // Interval crosses midnight: split if short, otherwise count it as today.
    const span = s.t - p.t;
    total += span <= 30 * 60_000 ? delta * ((s.t - dayStart) / span) : delta;
  }
  return Math.round(total);
}
