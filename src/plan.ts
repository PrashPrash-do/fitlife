import { callAI } from './cloud';
import { isNativeAndroid } from './health';
import type { PlanDay } from './training';

export type MealOption = { name: string; protein: number; calories: number };
export type MealSlot = { when: string; time: string; title: string; note: string; options: MealOption[] };
export type PlanResult = {
  notAPlan: boolean;
  notes: string;
  workout: { days: { title: string; exercises: { name: string; detail: string }[] }[]; weekdays: number[]; rule: string };
  meals: { slots: MealSlot[] };
};

const REST: [string, string][] = [['Easy walk', '20-30 min'], ['Stretching', '10 min']];
const DEFAULT_DAYS: Record<number, number[]> = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
const num = (x: unknown, max: number) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(max, Math.round(Number(x)))) : 0);
const text = (x: unknown, n: number) => (typeof x === 'string' ? x.trim().slice(0, n) : '');

// Cleans whatever the AI returned so the app never stores odd values.
export function cleanPlan(r: any): PlanResult {
  const days = (Array.isArray(r?.workout?.days) ? r.workout.days : []).slice(0, 7).map((d: any) => ({
    title: text(d?.title, 50) || 'Workout',
    exercises: (Array.isArray(d?.exercises) ? d.exercises : []).slice(0, 15).map((e: any) => ({ name: text(e?.name, 60), detail: text(e?.detail, 40) })).filter((e: any) => e.name),
  })).filter((d: any) => d.exercises.length);
  const slots = (Array.isArray(r?.meals?.slots) ? r.meals.slots : []).slice(0, 10).map((s: any) => ({
    when: text(s?.when, 50), title: text(s?.title, 40) || 'Meal', note: text(s?.note, 120),
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s?.time)) ? String(s.time) : '',
    options: (Array.isArray(s?.options) ? s.options : []).slice(0, 8).map((o: any) => ({ name: text(o?.name, 80), protein: num(o?.protein, 200), calories: num(o?.calories, 2000) })).filter((o: any) => o.name),
  })).filter((s: any) => s.options.length);
  const weekdays = (Array.isArray(r?.workout?.weekdays) ? r.workout.weekdays : []).map(Number).filter((n: number) => Number.isInteger(n) && n >= 0 && n <= 6);
  return { notAPlan: !!r?.notAPlan || (!days.length && !slots.length), notes: text(r?.notes, 300), workout: { days, weekdays: [...new Set<number>(weekdays)], rule: text(r?.workout?.rule, 160) }, meals: { slots } };
}

export async function importPlan(images: string[], typed: string, diet: string): Promise<PlanResult> {
  const r = await callAI({ kind: 'plan', images, text: typed, diet });
  return cleanPlan(r.result);
}

// Spreads the imported training days over the week (index = Date.getDay()).
export function toWeekPlan(w: PlanResult['workout']): PlanDay[] {
  const n = Math.min(7, w.days.length);
  const wd = w.weekdays.length >= n && w.weekdays.length ? w.weekdays.slice(0, n) : DEFAULT_DAYS[n] || DEFAULT_DAYS[3];
  const order = [...wd];
  return Array.from({ length: 7 }, (_, d) => {
    const i = order.indexOf(d);
    if (i < 0) return { title: 'Rest / light walk', items: REST };
    const day = w.days[i % w.days.length];
    return { title: day.title, items: day.exercises.map((e) => [e.name, e.detail] as [string, string]) };
  });
}

// Which big muscle groups the plan misses (a simple, offline check).
const GROUPS: [string, RegExp][] = [
  ['chest', /chest|bench|fly|push-?up|pec/i], ['back', /row|pulldown|pull-?up|deadlift|lat\b/i], ['legs', /squat|leg |lunge|deadlift|glute/i],
  ['shoulders', /shoulder|lateral|overhead|delt/i], ['arms', /curl|tricep|bicep|pushdown|dip/i], ['core', /ab\b|abs|crunch|plank|core|leg raise/i], ['calves', /calf|calves/i],
];
export function missingGroups(plan: PlanDay[]): string[] {
  const all = plan.flatMap((d) => d.items.map(([n]) => n)).concat(plan.map((d) => d.title)).join(' | ');
  return GROUPS.filter(([, re]) => !re.test(all)).map(([g]) => g);
}

// Offline swaps for when a machine is busy or missing.
const SWAPS: [RegExp, string[]][] = [
  [/incline.*(dumbbell|db).*press|incline press/i, ['Incline push-ups', 'Incline machine press', 'Incline barbell press']],
  [/bench press|chest press/i, ['Dumbbell bench press', 'Push-ups', 'Machine chest press']],
  [/cable fly|pec deck|chest fly|dumbbell fly/i, ['Dumbbell fly', 'Pec deck', 'Cable fly']],
  [/shoulder press|overhead press/i, ['Dumbbell shoulder press', 'Pike push-ups', 'Machine shoulder press']],
  [/lateral raise/i, ['Cable lateral raise', 'Dumbbell lateral raise', 'Upright row']],
  [/pushdown|triceps? (extension|pushdown)/i, ['Overhead triceps extension', 'Bench dips', 'Close-grip push-ups']],
  [/barbell row|bent.?over row/i, ['Dumbbell row', 'Seated cable row', 'Inverted rows']],
  [/lat pulldown|pull-?up/i, ['Assisted pull-ups', 'Straight-arm pulldown', 'Lat pulldown']],
  [/cable row|seated row/i, ['Dumbbell row', 'Machine row', 'Inverted rows']],
  [/straight-arm/i, ['Dumbbell pullover', 'Lat pulldown']],
  [/rear delt/i, ['Face pulls', 'Reverse pec deck', 'Rear delt dumbbell raise']],
  [/curl/i, ['Dumbbell curl', 'Hammer curl', 'Cable curl']],
  [/leg extension/i, ['Bodyweight squats', 'Sissy squat', 'Step-ups']],
  [/squat/i, ['Leg press', 'Goblet squat', 'Hack squat']],
  [/romanian|deadlift/i, ['Dumbbell Romanian deadlift', 'Hip thrust', 'Back extension']],
  [/leg press/i, ['Goblet squat', 'Walking lunges', 'Step-ups']],
  [/leg curl/i, ['Hamstring slider curl', 'Glute bridge', 'Stability-ball leg curl']],
  [/crunch|abs?\b/i, ['Plank', 'Hanging knee raises', 'Dead bug']],
  [/calf/i, ['Seated calf raise', 'Single-leg calf raise']],
];
export function swapFor(name: string, tries = 0): string | undefined {
  const hit = SWAPS.find(([re]) => re.test(name));
  if (!hit) return undefined;
  const options = hit[1].filter((x) => x.toLowerCase() !== name.toLowerCase());
  return options[tries % options.length];
}

// Progressive overload: last logged weight for the same exercise before this date.
export function lastWeight(days: Record<string, { items?: { name: string; kg?: number }[] }>, name: string, before: string): number | undefined {
  const keys = Object.keys(days).filter((k) => k < before).sort().reverse();
  for (const k of keys) {
    const hit = days[k].items?.find((i) => i.name.toLowerCase() === name.toLowerCase() && i.kg && i.kg > 0);
    if (hit?.kg) return hit.kg;
  }
  return undefined;
}

// Reminders for meal times (Android only).
const REMIND_BASE = 7100;
export async function setMealReminders(slots: MealSlot[], on: boolean): Promise<'ok' | 'denied' | 'unsupported'> {
  if (!isNativeAndroid()) return 'unsupported';
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const ids = Array.from({ length: 10 }, (_, i) => ({ id: REMIND_BASE + i }));
  await LocalNotifications.cancel({ notifications: ids }).catch(() => {});
  if (!on) return 'ok';
  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return 'denied';
  const notifications = slots.map((s, i) => ({ s, i })).filter(({ s }) => s.time).map(({ s, i }) => {
    const [hour, minute] = s.time.split(':').map(Number);
    return { id: REMIND_BASE + i, title: `${s.title} time`, body: s.note || s.options[0]?.name || 'Time to eat', schedule: { on: { hour, minute }, allowWhileIdle: true } };
  });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
  return 'ok';
}

export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* fall through */ }
  try {
    const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok;
  } catch { return false; }
}
