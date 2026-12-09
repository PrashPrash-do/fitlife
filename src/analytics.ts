// Anonymous usage counts with PostHog. Off until the user says yes, and nothing is sent without a project key.
// Only event names are sent. Never food, weight, health report or message content. Session recording is off.
export const POSTHOG_KEY = ''; // public project key (starts with phc_). Safe to ship in the app.
export const POSTHOG_HOST = 'https://us.i.posthog.com';

const FLAG = 'profit_analytics'; // 'on' | 'off' | unset = not asked yet
let ph: any = null;
let loading: Promise<any> | null = null;

export const analyticsAvailable = () => !!POSTHOG_KEY;
export const analyticsChoice = (): 'on' | 'off' | null => {
  try { const v = localStorage.getItem(FLAG); return v === 'on' || v === 'off' ? v : null; } catch { return null; }
};

async function load() {
  if (!POSTHOG_KEY) return null;
  if (ph) return ph;
  loading ||= import('posthog-js').then(({ default: posthog }) => {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      persistence: 'localStorage',
      person_profiles: 'identified_only',
    });
    ph = posthog;
    return posthog;
  }).catch(() => null);
  return loading;
}

export function setAnalytics(on: boolean) {
  try { localStorage.setItem(FLAG, on ? 'on' : 'off'); } catch { /* ignore */ }
  if (on) load().then((p) => p?.opt_in_capturing?.());
  else if (ph) { ph.opt_out_capturing?.(); ph.reset?.(); }
}

export function track(event: string, props?: Record<string, string | number | boolean>) {
  if (analyticsChoice() !== 'on') return;
  load().then((p) => p?.capture(event, props)).catch(() => {});
}
