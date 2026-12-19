import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import { callAI } from './cloud';
import { streaks } from './training';

type Msg = { role: 'user' | 'model'; text: string };
const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const QUICK = ['What should I eat to finish my protein today?', 'Rate my day so far', 'How was yesterday?', 'Summarise my last 7 days', 'Give me a 20-minute workout I can do at home', 'Plan a cheap high-protein vegetarian day'];

export default function Coach({ facts, withConsent }: { facts: Record<string, unknown>; withConsent: (run: () => void) => void }) {
  const [msgs, setMsgsRaw] = useState<Msg[]>(() => read('profit_coach_chat', []));
  const setMsgs = (m: Msg[]) => { const kept = m.slice(-40); setMsgsRaw(kept); try { localStorage.setItem('profit_coach_chat', JSON.stringify(kept)); } catch {} };
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy]);

  const context = () => {
    const days = read('profit_train_days', {});
    const plan = read('profit_train_plan', null);
    return { ...facts, streakDays: streaks(days).current, todaysWorkout: plan ? plan[new Date().getDay()].title : 'no plan yet' };
  };

  const send = (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: 'user', text: q }];
    setMsgs(next);
    setText('');
    withConsent(async () => {
      setBusy(true);
      try {
        const r = await callAI({ kind: 'coach', messages: next, context: context() });
        setMsgs([...next, { role: 'model', text: r.text }]);
        setLeft(r.remaining);
      } catch (e: any) {
        setMsgs([...next, { role: 'model', text: e?.message || 'The coach could not answer. Try again.' }]);
      } finally {
        setBusy(false);
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-emerald-400" />
        <h2 className="text-lg font-bold text-white">AI Coach</h2>
        {msgs.length > 0 && <button onClick={() => setMsgs([])} aria-label="Clear chat" className="ml-auto text-slate-400 hover:text-white p-1"><Trash2 className="w-4 h-4" /></button>}
      </div>
      <p className="text-xs text-slate-400">Ask about food, workouts and habits. The coach sees your targets and today's totals. AI can be wrong and this is not medical advice.</p>

      <div className="flex flex-col gap-2 min-h-[220px] max-h-[55vh] overflow-y-auto" aria-live="polite">
        {!msgs.length && (
          <div className="flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button key={q} onClick={() => send(q)} className="text-xs text-left bg-slate-950 border border-slate-800 hover:border-emerald-500/50 rounded-xl px-3 py-2 text-slate-200">{q}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'self-end bg-emerald-500 text-slate-950 font-medium' : 'self-start bg-slate-950 border border-slate-800 text-slate-100'}`}>{m.text}</div>
        ))}
        {busy && <div className="self-start text-xs text-slate-400">Coach is thinking…</div>}
        <div ref={end} />
      </div>

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Ask your coach" aria-label="Message" className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500" />
        <button disabled={busy || !text.trim()} aria-label="Send" className="bg-emerald-500 disabled:opacity-50 text-slate-950 rounded-xl px-4"><Send className="w-4 h-4" /></button>
      </form>
      {left !== null && <p className="text-[11px] text-slate-500">{left} free AI requests left today.</p>}
    </div>
  );
}
