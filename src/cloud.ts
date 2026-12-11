import { createClient } from '@supabase/supabase-js';
import { clearPhotos, listPhotos, readPhoto } from './photos';
import { track } from './analytics';

// The publishable key is meant to ship in apps; Row Level Security protects the data.
export const SUPABASE_URL = 'https://ilrhkmwjzmknajngwyqk.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Gkwd8LOra9yMoFhx5Qa-dw_9Wf6BYQm';
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'pkce' } });

const AI_ERRORS: Record<string, string> = {
  daily_limit: "You've used today's 20 free AI requests. They reset at midnight. Add your own Gemini key in Settings for unlimited use.",
  ai_busy: 'The AI is busy right now. Try again in a minute.',
  ai_not_configured: 'The AI is not switched on yet.',
  login_required: 'Please log in again.',
  ai_slow: 'The AI took too long. Please try again.',
  bad_image: 'That photo could not be used. Try another one.',
};

// Calls the ProFit AI server function (the Gemini key stays on the server).
export async function callAI(body: object): Promise<any> {
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  if (!token) throw new Error('Please log in again.');
  track('ai_used', { kind: String((body as any).kind || '') });
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45_000),
    });
  } catch (e: any) {
    if (e?.name === 'TimeoutError' || e?.name === 'AbortError') throw new Error('This is taking too long. Your connection may be slow, so please try again.');
    throw new Error('Could not connect. Check your internet connection.');
  }
  const json = await res.json().catch(() => ({}));
  if (res.ok) return json;
  throw new Error(AI_ERRORS[json.error] || 'The AI could not answer. Try again.');
}

export const DATA_KEYS = ['profit_profile', 'profit_food_log', 'profit_weight_log', 'profit_activity', 'profit_train_prefs', 'profit_train_plan', 'profit_train_days', 'profit_train_routine', 'profit_coach_chat', 'profit_macro_prefs', 'profit_pantry', 'profit_meal_plan', 'profit_meal_picks', 'profit_meal_ate', 'profit_plan_rule', 'profit_plan_src', 'profit_water'];
const OWNER = 'profit_owner';
const SYNCED = 'profit_synced'; // last values known to be in the cloud
const PENDING = 'profit_photo_pending'; // date -> 'put' | 'del'

const json = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
const keep = (k: string, v: object) => localStorage.setItem(k, JSON.stringify(v));
let uid = '';
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(job: () => Promise<T>) => { const next = queue.then(job, job); queue = next.catch(() => {}); return next; };

export async function wipeDevice() {
  uid = '';
  [...DATA_KEYS, OWNER, SYNCED, PENDING, 'profit_ai_key', 'profit_ai_model', 'profit_meal_remind', 'profit_reminders', 'profit_rest_len', 'profit_reports', 'profit_report_consent'].forEach((k) => localStorage.removeItem(k));
  await clearPhotos().catch(() => {});
}

export function queuePhoto(date: string, op: 'put' | 'del') {
  keep(PENDING, { ...json(PENDING), [date]: op });
  push().catch(() => {});
}

export const downloadPhoto = async (date: string) => {
  if (!uid || json(PENDING)[date] === 'del') return undefined;
  const { data } = await supabase.storage.from('photos').download(`${uid}/${date}.jpg`);
  if (!data) return undefined;
  return new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(data); });
};

// Uploads whatever changed on this device since the last successful sync.
export const push = () => serial(async () => {
  const user = uid;
  if (!user) return;
  const synced = json(SYNCED);
  const rows = DATA_KEYS.flatMap((key) => {
    const raw = localStorage.getItem(key);
    return raw !== null && raw !== synced[key] ? [{ user_id: user, key, value: JSON.parse(raw), updated_at: new Date().toISOString(), raw }] : [];
  });
  if (rows.length) {
    const { error } = await supabase.from('user_data').upsert(rows.map(({ raw, ...r }) => r));
    if (error) throw error;
    rows.forEach((r) => (synced[r.key] = r.raw));
    keep(SYNCED, synced);
  }
  for (const [date, op] of Object.entries(json(PENDING))) {
    const path = `${user}/${date}.jpg`;
    const local = op === 'put' ? await readPhoto(date) : undefined;
    if (op === 'put' && local) {
      const blob = await (await fetch(local)).blob();
      const { error } = await supabase.storage.from('photos').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (error) throw error;
    } else if (op === 'del') {
      const { error } = await supabase.storage.from('photos').remove([path]);
      if (error) throw error;
    }
    const left = json(PENDING);
    if (left[date] === op) { delete left[date]; keep(PENDING, left); }
  }
});

// Run before the app renders: brings this device in line with the signed-in account.
export async function startSync(userId: string) {
  const owner = localStorage.getItem(OWNER);
  if (owner && owner !== userId) await wipeDevice(); // never mix two people's data
  uid = userId;
  const { data, error } = await supabase.from('user_data').select('key,value');
  if (error) {
    if (owner === userId) return; // offline: keep working with the local copy
    uid = '';
    throw error;
  }
  const synced = json(SYNCED);
  for (const { key, value } of data) {
    if (!DATA_KEYS.includes(key)) continue;
    const local = localStorage.getItem(key);
    const unsent = owner === userId && local !== null && local !== synced[key];
    if (!unsent) {
      const raw = JSON.stringify(value);
      localStorage.setItem(key, raw);
      synced[key] = raw;
    }
  }
  keep(SYNCED, synced);
  if (owner !== userId) {
    // Photos saved before logins existed get uploaded to this account.
    const dates = await listPhotos().catch(() => [] as string[]);
    keep(PENDING, { ...Object.fromEntries(dates.map((d) => [d, 'put'])), ...json(PENDING) });
    localStorage.setItem(OWNER, userId);
  }
  await push().catch(() => {});
}

async function removeCloudPhotos() {
  const bucket = supabase.storage.from('photos');
  for (;;) {
    const { data, error } = await bucket.list(uid, { limit: 100 });
    if (error) throw error;
    if (!data.length) return;
    const res = await bucket.remove(data.map((f) => `${uid}/${f.name}`));
    if (res.error) throw res.error;
    if (!res.data.length) throw new Error('Could not delete photos');
  }
}

export const eraseData = async () => {
  await queue;
  await removeCloudPhotos();
  const { error } = await supabase.from('user_data').delete().eq('user_id', uid);
  if (error) throw error;
  const user = uid;
  await wipeDevice();
  localStorage.setItem(OWNER, user);
};

export async function deleteAccount() {
  await queue;
  await removeCloudPhotos();
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  await wipeDevice();
  await supabase.auth.signOut({ scope: 'local' });
}

export async function logOut() {
  try { await push(); } catch {
    if (!confirm('Some changes are not uploaded yet and will be lost. Log out anyway?')) return;
  }
  await wipeDevice();
  await supabase.auth.signOut({ scope: 'local' });
}
