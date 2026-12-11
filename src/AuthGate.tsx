import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { SUPABASE_KEY, SUPABASE_URL, push, startSync, supabase } from './cloud';
import App from './App';
import { listenForSignIn, signInWith } from './social';
import Splash from './Splash';

const field = 'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500';

function PasswordField(props: { value: string; onChange: (v: string) => void; placeholder: string; label: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input className={field + ' pr-11'} type={show ? 'text' : 'password'} placeholder={props.placeholder} aria-label={props.label} autoComplete={props.autoComplete} minLength={8} required value={props.value} onChange={(e) => props.onChange(e.target.value)} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white">
        {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
      </button>
    </div>
  );
}
const Screen = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
    <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-[0_0_60px_-20px_rgba(200,255,0,0.25)]">
      <div>
        <h1 className="text-5xl font-extrabold uppercase text-white leading-none">Pro<span className="text-emerald-400">Fit</span> AI</h1>
        <p className="text-sm text-slate-400 mt-2">Scan meals. Hit your protein. Keep the streak.</p>
      </div>
      <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
        {['AI meal scan', 'Workout planner', 'Daily streaks'].map((t) => <span key={t} className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-200">{t}</span>)}
      </div>
      {children}
    </div>
  </div>
);

// The launch animation shows at least this long on a cold start, and longer only if the app is still loading.
const BORN = Date.now();
const MIN_SPLASH_MS = 2100;

export default function AuthGate() {
  const [minDone, setMinDone] = useState(() => Date.now() - BORN >= MIN_SPLASH_MS);
  useEffect(() => {
    if (minDone) return;
    const t = setTimeout(() => setMinDone(true), Math.max(0, MIN_SPLASH_MS - (Date.now() - BORN)));
    return () => clearTimeout(t);
  }, []);
  const [user, setUser] = useState<string | null | undefined>(undefined);
  const [ready, setReady] = useState('');
  const [failed, setFailed] = useState(false);
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [confirmed, setConfirmed] = useState(() => {
    const q = new URLSearchParams(location.search);
    return q.has('code') || new URLSearchParams(location.hash.slice(1)).get('type') === 'signup';
  });
  const [linkError] = useState(() => new URLSearchParams(location.hash.slice(1)).get('error_description') || new URLSearchParams(location.search).get('error_description') || '');
  useEffect(() => { if (confirmed || linkError) history.replaceState(null, '', location.pathname); }, []);
  const [busy, setBusy] = useState(false);
  const [googleOn, setGoogleOn] = useState(false);
  const [mode, setMode] = useState<'auth' | 'forgot' | 'reset'>('auth');

  // Show the Google button only once Google sign-in is switched on in Supabase.
  useEffect(() => {
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
      .then((r) => r.json())
      .then((s) => setGoogleOn(!!s?.external?.google))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setMode('reset');
      setUser(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => listenForSignIn(setMessage), []);

  useEffect(() => {
    if (!user) { setReady(''); return; }
    if (ready === user) return;
    setFailed(false);
    startSync(user).then(() => setReady(user)).catch(() => setFailed(true));
  }, [user]);

  useEffect(() => {
    if (!ready) return;
    const sync = () => { push().catch(() => {}); };
    const timer = setInterval(sync, 4000);
    document.addEventListener('visibilitychange', sync);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', sync); };
  }, [ready]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const { data, error } = signup
        ? await supabase.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: 'https://prashprash-do.github.io/fitlife/' } })
        : await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else if (signup && !data.session) { setSignup(false); setMessage('Check your email to confirm your account, then log in.'); }
      setPassword('');
    } catch {
      setMessage('Could not connect. Check your internet connection.');
    } finally {
      setBusy(false);
    }
  };

  const recover = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://prashprash-do.github.io/fitlife/' });
        setMessage(error ? error.message : 'If that email has an account, a reset link is on its way. Open it on this device.');
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) setMessage(error.message);
        else { setPassword(''); setMode('auth'); }
      }
    } catch {
      setMessage('Could not connect. Check your internet connection.');
    } finally {
      setBusy(false);
    }
  };

  if (!minDone) return <Splash />;
  if (mode === 'reset' && user) return (
    <Screen>
      <p className="text-sm text-slate-300">Choose a new password</p>
      <form onSubmit={recover} className="space-y-3">
        <PasswordField value={password} onChange={setPassword} placeholder="New password (8+ characters)" label="New password" autoComplete="new-password" />
        <button disabled={busy} className="w-full bg-emerald-500 disabled:opacity-60 text-slate-950 font-bold py-2.5 rounded-full text-sm">{busy ? 'Please wait…' : 'Save new password'}</button>
      </form>
      {message && <p role="alert" className="text-sm text-amber-300">{message}</p>}
    </Screen>
  );
  if (user && ready === user) return <App key={user} />;
  if (failed) return (
    <Screen>
      <p className="text-sm text-slate-300">Could not load your data. Check your internet connection.</p>
      <button onClick={() => location.reload()} className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm">Try again</button>
    </Screen>
  );
  if (user !== null) return <Splash />;

  if (mode === 'forgot') return (
    <Screen>
      <p className="text-sm text-slate-300">Enter your email and we will send a reset link.</p>
      <form onSubmit={recover} className="space-y-3">
        <input className={field} type="email" placeholder="Enter Email" aria-label="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <button disabled={busy} className="w-full bg-emerald-500 disabled:opacity-60 text-slate-950 font-bold py-2.5 rounded-full text-sm">{busy ? 'Please wait…' : 'Send reset link'}</button>
      </form>
      {message && <p role="alert" className="text-sm text-amber-300">{message}</p>}
      <button onClick={() => { setMode('auth'); setMessage(''); }} className="block mx-auto text-sm text-emerald-400">Back to log in</button>
    </Screen>
  );

  const social = async (p: 'google') => { setMessage(''); setMessage(await signInWith(p)); };
  const pill = 'flex-1 flex items-center justify-center gap-2 bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-full py-2.5 text-sm font-semibold text-white';

  return (
    <Screen>
      {confirmed && (
        <div role="status" className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3 text-sm text-emerald-300">
          <p className="font-bold">Email confirmed ✓</p>
          <p>Your account is ready. Log in below.</p>
          {!Capacitor.isNativePlatform() && /Android/i.test(navigator.userAgent) && (
            <a href="com.prashanth.fitlife://auth" className="inline-block mt-2 font-bold underline">Open the ProFit AI app</a>
          )}
        </div>
      )}
      {linkError && !confirmed && <p role="alert" className="text-sm text-amber-300">{linkError.replace(/\+/g, ' ')}. Try signing up again or log in.</p>}
      <p className="text-sm text-slate-300">Sign in or create your account</p>
      {googleOn && (
        <>
      <div className="flex">
        <button type="button" onClick={() => social('google')} className={pill}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.500 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>
          Google
        </button>
      </div>
      <div className="flex items-center gap-3 text-xs text-slate-500"><span className="flex-1 h-px bg-slate-800" />Or continue with email<span className="flex-1 h-px bg-slate-800" /></div>
        </>
      )}
      <form onSubmit={submit} className="space-y-3">
        {signup && <input className={field} placeholder="Full name" aria-label="Full name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />}
        <input className={field} type="email" placeholder="Enter Email" aria-label="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordField value={password} onChange={setPassword} placeholder="Password (8+ characters)" label="Password" autoComplete={signup ? 'new-password' : 'current-password'} />
        <button disabled={busy} className="w-full bg-emerald-500 disabled:opacity-60 text-slate-950 font-bold py-2.5 rounded-full text-sm">{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
      </form>
      {message && <p role="alert" className="text-sm text-amber-300">{message}</p>}
      {!signup && <button type="button" onClick={() => { setMode('forgot'); setMessage(''); }} className="block mx-auto text-sm text-slate-400 underline">Forgot password?</button>}
      <button onClick={() => { setSignup(!signup); setMessage(''); }} className="block mx-auto text-sm text-emerald-400">{signup ? 'I already have an account' : 'New here? Create an account'}</button>
      <p className="text-center text-[11px] text-slate-500">By signing in, you accept our <a href="./privacypolicy.html" className="underline">Privacy Policy</a>.</p>
    </Screen>
  );
}
