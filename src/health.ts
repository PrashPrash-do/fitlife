import { Capacitor } from '@capacitor/core';
import { Health } from '@capgo/capacitor-health';

export const isNativeAndroid = () => Capacitor.getPlatform() === 'android';

const TYPES = ['steps', 'calories', 'heartRate', 'workouts'] as const;

export type SyncedActivity = {
  steps?: number;
  activeCalories?: number;
  avgHeartRate?: number;
  workoutMinutes?: number;
  workoutName?: string;
};

// Reads today's totals. Only fields Health Connect actually has are returned,
// so manually entered values are not overwritten with zeros.
export async function readToday(askPermission: boolean): Promise<{ activity: SyncedActivity; sources: string[] }> {
  const { available, reason } = await Health.isAvailable();
  if (!available) throw new Error(reason || 'Health Connect is not available on this phone');

  const read = [...TYPES];
  const auth = askPermission
    ? await Health.requestAuthorization({ read })
    : await Health.checkAuthorization({ read });
  const allowed = new Set<string>(auth.readAuthorized);
  if (!allowed.size) throw new Error('Health Connect permission not granted');

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const range = { startDate: start.toISOString(), endDate: new Date().toISOString() };
  const out: SyncedActivity = {};

  const total = async (dataType: 'steps' | 'calories' | 'heartRate', aggregation: 'sum' | 'average') => {
    if (!allowed.has(dataType)) return undefined;
    const { samples } = await Health.queryAggregated({ ...range, dataType, aggregation, bucket: 'day' });
    if (!samples.length) return undefined;
    const sum = samples.reduce((a, s) => a + s.value, 0);
    return Math.round(aggregation === 'average' ? sum / samples.length : sum);
  };

  const steps = await total('steps', 'sum');
  const calories = await total('calories', 'sum');
  const heart = await total('heartRate', 'average');
  if (steps !== undefined) out.steps = steps;
  if (calories !== undefined) out.activeCalories = calories;
  if (heart !== undefined) out.avgHeartRate = heart;

  if (allowed.has('workouts')) {
    const { workouts } = await Health.queryWorkouts({ ...range, limit: 100 });
    if (workouts.length) {
      out.workoutMinutes = Math.round(workouts.reduce((a, w) => a + w.duration, 0) / 60);
      out.workoutName = [...new Set(workouts.map((w) => String(w.workoutType)))].join(', ');
    }
  }
  // Which apps put data into Health Connect today (shown as "connected" in the app).
  const sources = new Set<string>();
  for (const dataType of ['steps', 'heartRate', 'calories'] as const) {
    if (!allowed.has(dataType)) continue;
    try {
      const { samples } = await Health.readSamples({ ...range, dataType, limit: 200 });
      samples.forEach((s) => { if (s.sourceName) sources.add(s.sourceName); });
    } catch { /* names are optional */ }
  }
  return { activity: out, sources: [...sources] };
}

export const openHealthConnect = () => Health.openHealthConnectSettings().catch(() => {});
