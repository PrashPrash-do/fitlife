import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { supabase } from './cloud';

const WEB_URL = 'https://prashprash-do.github.io/fitlife/';
const APP_URL = 'com.prashanth.fitlife://auth';

// Returns an error message, or '' when the sign-in page was opened.
export async function signInWith(provider: 'google'): Promise<string> {
  const native = Capacitor.isNativePlatform();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: native ? APP_URL : location.origin + location.pathname, skipBrowserRedirect: native },
  });
  if (error) return /not enabled|unsupported provider/i.test(error.message) ? 'Google sign-in is not switched on yet.' : error.message;
  if (native && data.url) await Browser.open({ url: data.url });
  return '';
}

// Native app: finish the sign-in when the browser sends the user back.
export function listenForSignIn(onError: (m: string) => void) {
  if (!Capacitor.isNativePlatform()) return () => {};
  const handle = App.addListener('appUrlOpen', async ({ url }) => {
    if (!url.startsWith(APP_URL)) return;
    await Browser.close().catch(() => {});
    const code = new URL(url).searchParams.get('code');
    if (!code) return onError('Sign-in was cancelled.');
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) onError(error.message);
  });
  return () => { handle.then((h) => h.remove()); };
}
export { WEB_URL };
