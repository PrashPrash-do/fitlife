import React, { useEffect, useState } from 'react';
import { push, startSync, supabase } from './cloud';
import App from './App';

const field = 'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500';
const Screen = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
    <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
      <h1 className="text-2xl font-extrabold text-emerald-400">ProFit AI</h1>
      {children}
    </div>
  </div>
);

export default function AuthGate() {
  const [user, setUser] = useState<string | null | undefined>(undefined);
  const [ready, setReady] = useState('');
  const [failed, setFailed] = useState(false);
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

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

  if (user && ready === user) return <App key={user} />;
  if (failed) return (
    <Screen>
      <p className="text-sm text-slate-300">Could not load your data. Check your internet connection.</p>
      <button onClick={() => location.reload()} className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm">Try again</button>
    </Screen>
  );
  if (user !== null) return <Screen><p className="text-sm text-slate-400">Loading…</p></Screen>;

  return (
    <Screen>
      <p className="text-sm text-slate-400">{signup ? 'Create your account' : 'Log in to your account'}</p>
      <form onSubmit={submit} className="space-y-3">
        {signup && <input className={field} placeholder="Full name" aria-label="Full name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />}
        <input className={field} type="email" placeholder="Email" aria-label="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={field} type="password" placeholder="Password (8+ characters)" aria-label="Password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={busy} className="w-full bg-emerald-500 disabled:opacity-60 text-slate-950 font-bold py-2.5 rounded-xl text-sm">{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
      </form>
      {message && <p role="alert" className="text-sm text-amber-300">{message}</p>}
      <button onClick={() => { setSignup(!signup); setMessage(''); }} className="text-sm text-emerald-400">{signup ? 'I already have an account' : 'New here? Create an account'}</button>
      <a href="./privacypolicy.html" className="block text-xs text-slate-500 underline">Privacy policy</a>
    </Screen>
  );
}
