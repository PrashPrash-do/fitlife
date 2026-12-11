import { downloadPhoto, queuePhoto } from './cloud';
import { readPhoto, removePhoto, writePhoto } from './photos';
export type Item = { id: string; name: string; detail: string; done: boolean; kg?: number };
export type Day = { title?: string; items?: Item[]; routine?: Record<string, boolean>; photo?: boolean };
export type PlanDay = { title: string; items: [string, string][] };
export type Prefs = { style: string; level: string; days: number; goal: string };

export const STYLES = ['Calisthenics', 'Home / Regular', 'Gym', 'Bodybuilding', 'Circuit'];
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const GOALS = ['Fat Loss', 'Muscle Gain', 'General Fitness'];
export const DEFAULT_ROUTINE = ['Wake up on time', 'Morning stretch (10 min)', 'Drink 3 L water', 'Hit protein target', 'Sleep 7-8 hours'];

type Split = Record<string, string[]>;
const LIB: Record<string, Split> = {
  Calisthenics: {
    Push: ['Push-ups', 'Pike push-ups', 'Bench or chair dips', 'Diamond push-ups', 'Plank'],
    Pull: ['Inverted rows', 'Pull-ups or negatives', 'Chin-ups or negatives', 'Superman hold', 'Hanging knee raises'],
    Legs: ['Bodyweight squats', 'Walking lunges', 'Glute bridges', 'Bulgarian split squats', 'Calf raises']
  },
  'Home / Regular': {
    'Full Body A': ['Bodyweight squats', 'Incline push-ups', 'Glute bridges', 'Bird dog', 'Brisk walk or skipping'],
    'Full Body B': ['Reverse lunges', 'Knee push-ups', 'Backpack rows', 'Dead bug', 'Jumping jacks']
  },
  Gym: {
    'Upper Body': ['Bench press', 'Lat pulldown', 'Dumbbell shoulder press', 'Seated cable row', 'Triceps pushdown'],
    'Lower Body': ['Squat or leg press', 'Romanian deadlift', 'Leg curl', 'Leg extension', 'Standing calf raise']
  },
  Bodybuilding: {
    'Chest + Triceps': ['Barbell bench press', 'Incline dumbbell press', 'Cable fly', 'Overhead triceps extension', 'Triceps pushdown'],
    'Back + Biceps': ['Lat pulldown', 'Barbell row', 'Seated cable row', 'Dumbbell curl', 'Hammer curl'],
    'Legs': ['Back squat', 'Leg press', 'Romanian deadlift', 'Leg curl', 'Calf raise'],
    'Shoulders + Abs': ['Overhead press', 'Lateral raise', 'Rear delt fly', 'Cable crunch', 'Hanging leg raise']
  },
  Circuit: {
    'Circuit A': ['Jumping jacks', 'Squats', 'Push-ups', 'Mountain climbers', 'Plank'],
    'Circuit B': ['High knees', 'Lunges', 'Burpees', 'Glute bridges', 'Bicycle crunches']
  }
};
const WEEKDAYS: Record<number, number[]> = { 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] };

// Returns 7 days indexed like Date.getDay() (0 = Sunday).
export function buildPlan(p: Prefs): PlanDay[] {
  const lv = Math.max(0, LEVELS.indexOf(p.level));
  const sets = [2, 3, 4][lv];
  const reps = p.goal === 'Muscle Gain' ? '8-12 reps' : p.goal === 'Fat Loss' ? '12-15 reps' : '10-12 reps';
  const detail = (name: string) => {
    if (p.style === 'Circuit') return `${[30, 40, 45][lv]}s work / ${[30, 20, 15][lv]}s rest x ${[3, 4, 5][lv]} rounds`;
    if (/plank|hold/i.test(name)) return `${sets} x ${[20, 40, 60][lv]}s`;
    if (/walk or|jumping jacks/i.test(name)) return `${[10, 15, 20][lv]} min`;
    return `${sets} x ${reps}`;
  };
  const split = Object.entries(LIB[p.style] || LIB.Gym);
  const train = WEEKDAYS[p.days] || WEEKDAYS[3];
  return Array.from({ length: 7 }, (_, wd) => {
    const i = train.indexOf(wd);
    if (i < 0) return { title: 'Rest / light walk', items: [['Easy walk', '20-30 min'], ['Stretching', '10 min']] as [string, string][] };
    const [title, names] = split[i % split.length];
    return { title, items: names.map((n) => [n, detail(n)] as [string, string]) };
  });
}

export const dateKey = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const isActive = (d?: Day) => !!d && (!!d.photo || !!d.items?.some((i) => i.done) || Object.values(d.routine || {}).some(Boolean));

// A streak forgives one missed day: two active days up to two days apart stay in the same streak.
export const STREAK_GRACE = 1;
export function streaks(days: Record<string, Day>, now = new Date()) {
  const gap = (a: string, b: string) => Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000);
  const active = Object.keys(days).filter((k) => isActive(days[k])).sort();
  let best = 0, run = 0, prev = '';
  for (const k of active) {
    run = prev && gap(prev, k) <= STREAK_GRACE + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  // The streak is alive if the last active day is today or no more than one missed day ago.
  const alive = prev && gap(prev, dateKey(now)) <= STREAK_GRACE + 1;
  return { current: alive ? run : 0, best };
}

export const savePhoto = async (k: string, v: string) => { await writePhoto(k, v); queuePhoto(k, 'put'); };
export const loadPhoto = async (k: string) => {
  const local = await readPhoto(k);
  if (local) return local;
  const remote = await downloadPhoto(k);
  if (remote) await writePhoto(k, remote);
  return remote;
};
export const deletePhoto = async (k: string) => { await removePhoto(k); queuePhoto(k, 'del'); };

export async function shrink(file: File, max = 1000, quality = 0.8): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
