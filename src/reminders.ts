import { isNativeAndroid } from './health';

// Daily reminders (Android only). Stored on this phone, not in the cloud.
export type Reminder = { id: string; label: string; time: string; on: boolean; body: string };
const KEY = 'profit_reminders';
const BASE = 7200;

export const DEFAULT_REMINDERS: Reminder[] = [
  { id: 'workout', label: 'Workout', time: '18:00', on: false, body: "Time for today's workout. Tick your exercises when you finish." },
  { id: 'lunch', label: 'Log lunch', time: '14:00', on: false, body: 'Log your lunch so your protein count stays right.' },
  { id: 'dinner', label: 'Log dinner', time: '21:00', on: false, body: 'Log dinner and finish the day strong.' },
  { id: 'water', label: 'Drink water', time: '16:00', on: false, body: 'Have a glass of water.' },
];

export function loadReminders(): Reminder[] {
  try {
    const saved: Reminder[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    return DEFAULT_REMINDERS.map((d) => ({ ...d, ...(saved.find((s) => s.id === d.id) || {}), label: d.label, body: d.body }));
  } catch { return DEFAULT_REMINDERS; }
}
export const saveReminders = (list: Reminder[]) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ } };

export async function applyReminders(list: Reminder[]): Promise<'ok' | 'denied' | 'unsupported'> {
  if (!isNativeAndroid()) return 'unsupported';
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: DEFAULT_REMINDERS.map((_, i) => ({ id: BASE + i })) }).catch(() => {});
  const active = list.filter((r) => r.on);
  if (!active.length) return 'ok';
  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return 'denied';
  await LocalNotifications.schedule({
    notifications: active.map((r) => {
      const [hour, minute] = r.time.split(':').map(Number);
      return { id: BASE + DEFAULT_REMINDERS.findIndex((d) => d.id === r.id), title: r.label, body: r.body, schedule: { on: { hour, minute }, allowWhileIdle: true } };
    }),
  });
  return 'ok';
}
