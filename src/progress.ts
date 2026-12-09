// Builds the weekly / monthly report from data already on the device. Pure and offline, so it costs no AI requests.
const dateKey = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export type Inputs = {
  food: { date?: string; calories?: number; protein?: number }[];
  steps: Record<string, { steps?: number }>;
  train: Record<string, { items?: { done: boolean }[] }>;
  weights: { date: string; kg: number }[];
  targets: { calories: number; protein: number; steps: number; startWeight: number; goalWeight: number };
  plannedPerWeek: number;
};
export type DayRow = { date: string; calories: number; protein: number; logged: boolean; steps: number; trained: boolean; exercisesDone: number };
export type Tip = { tone: 'good' | 'fix'; text: string };
export type Report = {
  days: DayRow[]; loggedDays: number; avgProtein: number; avgCalories: number; avgSteps: number;
  proteinHitDays: number; sessions: number; plannedSessions: number; exercisesDone: number;
  weightStart?: number; weightEnd?: number; prev: { avgProtein: number; avgSteps: number; sessions: number; loggedDays: number };
  tips: Tip[]; focus: string;
};

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);

function rows(i: Inputs, end: Date, n: number): DayRow[] {
  return Array.from({ length: n }, (_, k) => {
    const date = dateKey(addDays(end, -(n - 1 - k)));
    const meals = i.food.filter((f) => (f.date || '') === date);
    const items = i.train[date]?.items || [];
    const done = items.filter((x) => x.done).length;
    return {
      date, logged: meals.length > 0,
      calories: Math.round(meals.reduce((a, f) => a + Number(f.calories || 0), 0)),
      protein: Math.round(meals.reduce((a, f) => a + Number(f.protein || 0), 0)),
      steps: Number(i.steps[date]?.steps || 0), trained: done > 0, exercisesDone: done,
    };
  });
}

export function buildReport(i: Inputs, period: 7 | 30, now = new Date()): Report {
  const days = rows(i, now, period);
  const before = rows(i, addDays(now, -period), period);
  const stat = (r: DayRow[]) => {
    const logged = r.filter((d) => d.logged);
    return { loggedDays: logged.length, avgProtein: avg(logged.map((d) => d.protein)), avgCalories: avg(logged.map((d) => d.calories)), avgSteps: avg(r.filter((d) => d.steps > 0).map((d) => d.steps)), sessions: r.filter((d) => d.trained).length };
  };
  const cur = stat(days), prev = stat(before);
  const t = i.targets;
  const proteinHitDays = days.filter((d) => d.logged && d.protein >= t.protein * 0.9).length;
  const plannedSessions = Math.round((i.plannedPerWeek * period) / 7);
  const inRange = i.weights.filter((w) => w.date >= days[0].date && w.date <= days[days.length - 1].date).sort((a, b) => (a.date < b.date ? -1 : 1));
  const weightStart = inRange[0]?.kg, weightEnd = inRange[inRange.length - 1]?.kg;

  const tips: Tip[] = [];
  const word = period === 7 ? 'week' : 'month';
  if (cur.loggedDays < Math.ceil(period * 0.6)) tips.push({ tone: 'fix', text: `You logged food on ${cur.loggedDays} of ${period} days. Averages are only reliable when you log most days, so aim for ${Math.ceil(period * 0.8)}.` });
  else if (cur.loggedDays >= Math.ceil(period * 0.8)) tips.push({ tone: 'good', text: `Great logging: ${cur.loggedDays} of ${period} days. That makes this report trustworthy.` });
  if (cur.loggedDays) {
    if (cur.avgProtein < t.protein * 0.9) tips.push({ tone: 'fix', text: `Protein averaged ${cur.avgProtein} g against a ${t.protein} g target (${t.protein - cur.avgProtein} g short). Add one protein-rich item per day: eggs, curd, paneer, dal, soya or a whey scoop.` });
    else tips.push({ tone: 'good', text: `Protein is on target: ${cur.avgProtein} g average, hit on ${proteinHitDays} of ${cur.loggedDays} logged days.` });
    if (cur.avgCalories > t.calories * 1.12) tips.push({ tone: 'fix', text: `Calories averaged ${cur.avgCalories}, about ${cur.avgCalories - t.calories} above your ${t.calories} target. Look at snacks and drinks first.` });
    else if (cur.avgCalories < t.calories * 0.75) tips.push({ tone: 'fix', text: `Calories averaged only ${cur.avgCalories} against ${t.calories}. Eating far too little makes training and recovery harder.` });
  }
  if (plannedSessions > 0) {
    if (cur.sessions >= plannedSessions) tips.push({ tone: 'good', text: `You completed ${cur.sessions} workout days, matching your plan of ${plannedSessions}.` });
    else tips.push({ tone: 'fix', text: `You did ${cur.sessions} of ${plannedSessions} planned workout days. Pick fixed days and tick exercises right after you finish them.` });
  } else if (cur.sessions === 0) tips.push({ tone: 'fix', text: `No workouts ticked this ${word}. Create or import a plan in the Train tab and tick each exercise when done.` });
  if (cur.avgSteps && cur.avgSteps < t.steps * 0.7) tips.push({ tone: 'fix', text: `Steps averaged ${cur.avgSteps.toLocaleString()} against a ${t.steps.toLocaleString()} goal. A 15-minute walk after two meals adds about 3,000 steps.` });
  else if (cur.avgSteps >= t.steps * 0.9) tips.push({ tone: 'good', text: `Steps are strong: ${cur.avgSteps.toLocaleString()} a day on average.` });
  if (weightStart && weightEnd && weightStart !== weightEnd) {
    const change = Math.round((weightEnd - weightStart) * 10) / 10;
    const losing = t.goalWeight < t.startWeight;
    const weeks = period / 7;
    if (Math.abs(change) / weeks > weightEnd * 0.01) tips.push({ tone: 'fix', text: `Weight moved ${change > 0 ? '+' : ''}${change} kg this ${word}, which is quite fast. A steadier pace is easier to keep.` });
    else if ((losing && change < 0) || (!losing && change > 0)) tips.push({ tone: 'good', text: `Weight moved ${change > 0 ? '+' : ''}${change} kg, in the direction of your goal.` });
    else tips.push({ tone: 'fix', text: `Weight moved ${change > 0 ? '+' : ''}${change} kg, away from your goal. Check calories first, then protein and sleep.` });
  }
  if (prev.avgProtein && cur.avgProtein && cur.avgProtein - prev.avgProtein >= 10) tips.push({ tone: 'good', text: `Protein is up ${cur.avgProtein - prev.avgProtein} g a day compared with the previous ${word}.` });

  // One clear focus for next period: the first "fix" in priority order.
  let focus = `Keep going. Repeat what worked this ${word}.`;
  if (cur.loggedDays < Math.ceil(period * 0.6)) focus = `Log your food on at least ${period === 7 ? 5 : 20} days next ${word}.`;
  else if (cur.avgProtein < t.protein * 0.9) focus = `Reach ${t.protein} g of protein on at least ${period === 7 ? 5 : 20} days next ${word}.`;
  else if (plannedSessions && cur.sessions < plannedSessions) focus = `Complete ${plannedSessions} workout days next ${word}.`;
  else if (cur.avgSteps && cur.avgSteps < t.steps * 0.7) focus = `Add 2,000 steps a day next ${word}.`;

  return { days, ...cur, proteinHitDays, plannedSessions, exercisesDone: days.reduce((a, d) => a + d.exercisesDone, 0), weightStart, weightEnd, prev: { avgProtein: prev.avgProtein, avgSteps: prev.avgSteps, sessions: prev.sessions, loggedDays: prev.loggedDays }, tips: tips.slice(0, 5), focus };
}
