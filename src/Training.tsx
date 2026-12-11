import React, { useEffect, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Copy, Flame, Plus, Repeat, Sparkles, Trash2 } from 'lucide-react';
import PlanImport from './PlanImport';
import { track } from './analytics';
import { copyText, lastWeight, missingGroups, swapFor, toWeekPlan, type PlanResult } from './plan';
import { Day, DEFAULT_ROUTINE, GOALS, Item, LEVELS, PlanDay, Prefs, STYLES, buildPlan, dateKey, deletePhoto, isActive, loadPhoto, savePhoto, shrink, streaks } from './training';

const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const card = 'bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5';
const field = 'bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500';
const green = 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm px-4 py-2';

const Row = ({ done, label, detail, onToggle, onDelete, disabled, kg, hint, onKg, onSwap }: any) => (
  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
    <div className="flex items-center gap-3">
      <label className="flex items-center gap-3 flex-1 cursor-pointer">
        <input type="checkbox" checked={done} disabled={disabled} onChange={onToggle} className="w-5 h-5 accent-emerald-500" />
        <span>
          <span className={`block text-sm font-semibold ${done ? 'line-through text-slate-500' : 'text-white'}`}>{label}</span>
          {detail && <span className="block text-xs text-slate-400">{detail}</span>}
        </span>
      </label>
      {onKg && (
        <input aria-label={`Weight for ${label} in kg`} type="number" inputMode="decimal" min={0} max={500} step={0.5} placeholder="kg" value={kg ?? ''}
          onChange={(e) => onKg(e.target.value === '' ? undefined : Math.max(0, Math.min(500, Number(e.target.value))))}
          className="w-16 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-emerald-500" />
      )}
      {onSwap && <button aria-label={`Swap ${label}`} onClick={onSwap} className="text-slate-500 hover:text-emerald-400"><Repeat className="w-4 h-4" /></button>}
      <button aria-label={`Remove ${label}`} onClick={onDelete} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
    </div>
    {hint && <p className="text-[11px] text-emerald-300 mt-1 ml-8">{hint}</p>}
  </div>
);

export default function Training({ notify, diet, withConsent }: { notify: (m: string) => void; diet: string; withConsent: (run: () => void) => void }) {
  const today = dateKey(new Date());
  const [prefs, setPrefs] = useState<Prefs>(() => read('profit_train_prefs', { style: 'Gym', level: 'Beginner', days: 3, goal: 'General Fitness' }));
  const [plan, setPlan] = useState<PlanDay[] | null>(() => read('profit_train_plan', null));
  const [days, setDays] = useState<Record<string, Day>>(() => read('profit_train_days', {}));
  const [routine, setRoutine] = useState<string[]>(() => read('profit_train_routine', DEFAULT_ROUTINE));
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [exName, setExName] = useState('');
  const [restLen, setRestLen] = useState<number>(() => { try { return Number(localStorage.getItem('profit_rest_len') ?? 90); } catch { return 90; } });
  const [restLeft, setRestLeft] = useState(0);
  useEffect(() => {
    if (restLeft <= 0) return;
    const t = setTimeout(() => {
      setRestLeft((n) => n - 1);
      if (restLeft === 1) { try { navigator.vibrate?.([250, 120, 250]); } catch { /* ignore */ } }
    }, 1000);
    return () => clearTimeout(t);
  }, [restLeft]);
  const startRest = () => { if (restLen > 0) setRestLeft(restLen); };
  const [exSets, setExSets] = useState('');
  const [exReps, setExReps] = useState('');
  const [habit, setHabit] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [showImport, setShowImport] = useState(false);
  const [rule, setRule] = useState<string>(() => read('profit_plan_rule', ''));
  const [imported, setImported] = useState<boolean>(() => read('profit_plan_src', '') === 'import');
  const [swapTry, setSwapTry] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      localStorage.setItem('profit_train_prefs', JSON.stringify(prefs));
      localStorage.setItem('profit_train_plan', JSON.stringify(plan));
      localStorage.setItem('profit_train_days', JSON.stringify(days));
      localStorage.setItem('profit_train_routine', JSON.stringify(routine));
      localStorage.setItem('profit_plan_rule', JSON.stringify(rule));
      localStorage.setItem('profit_plan_src', JSON.stringify(imported ? 'import' : ''));
    } catch { notify('Storage is full. Changes may not be saved.'); }
  }, [prefs, plan, days, routine, rule, imported]);

  useEffect(() => {
    let live = true;
    setPhoto(undefined);
    loadPhoto(date).then((p) => live && setPhoto(p)).catch(() => {});
    return () => { live = false; };
  }, [date]);

  const planned = (k: string): Item[] =>
    plan ? plan[new Date(k + 'T12:00:00').getDay()].items.map(([name, detail], i) => ({ id: `p${i}`, name, detail, done: false })) : [];
  const day: Day = days[date] || {};
  const items = day.items || planned(date);
  const title = day.title || (plan ? plan[new Date(date + 'T12:00:00').getDay()].title : 'Your exercise sheet');
  const patch = (p: Partial<Day>) => setDays((all) => ({ ...all, [date]: { ...all[date], ...p } }));
  const setItems = (next: Item[]) => patch({ items: next, title });
  const { current, best } = streaks(days);

  const applyImport = (r: PlanResult) => {
    const parts: string[] = [];
    if (r.workout.days.length) {
      setPlan(toWeekPlan(r.workout));
      setRule(r.workout.rule);
      setImported(true);
      setDays((all) => {
        const old = all[today];
        if (old?.items?.some((i) => i.done)) return all;
        return { ...all, [today]: { ...old, items: undefined, title: undefined } };
      });
      parts.push(`${r.workout.days.length} workout days`);
    }
    if (r.meals.slots.length) {
      try { localStorage.setItem('profit_meal_plan', JSON.stringify(r.meals.slots)); } catch { /* ignore */ }
      window.dispatchEvent(new Event('profit-meal-plan'));
      parts.push(`${r.meals.slots.length} meals (see the Chef tab)`);
    }
    setShowImport(false);
    notify(`Imported ${parts.join(' and ')}${r.notes ? `. ${r.notes}` : ''}`);
  };

  const swap = (it: Item) => {
    const n = swapTry[it.name] ?? 0;
    const alt = swapFor(it.name, n);
    if (!alt) return notify('No built-in swap for that one. Delete it and add your own below.');
    setSwapTry({ ...swapTry, [it.name]: n + 1 });
    setItems(items.map((x) => (x.id === it.id ? { ...x, name: alt, kg: undefined } : x)));
  };

  const week = (() => {
    const keys = Array.from({ length: 7 }, (_, i) => dateKey(new Date(Date.now() - i * 86400000)));
    const first = keys[keys.length - 1];
    let sessions = 0, done = 0, total = 0;
    const prs: string[] = [];
    for (const k of keys) {
      const list = days[k]?.items || planned(k);
      const d = list.filter((i) => i.done).length;
      if (d) sessions++;
      done += d; total += list.length;
      for (const it of list) {
        if (!it.done || !it.kg) continue;
        const before = Object.keys(days).filter((x) => x < first).flatMap((x) => (days[x].items || []).filter((i) => i.name.toLowerCase() === it.name.toLowerCase() && i.kg).map((i) => i.kg as number));
        if (before.length && it.kg > Math.max(...before) && !prs.includes(it.name)) prs.push(`${it.name} ${it.kg} kg`);
      }
    }
    return { sessions, done, total, prs };
  })();

  const shareText = () => {
    if (!plan) return;
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const t = [1, 2, 3, 4, 5, 6, 0].filter((d) => !/^Rest/.test(plan[d].title)).map((d) => `${names[d]}: ${plan[d].title}\n${plan[d].items.map(([n, x]) => `  - ${n}${x ? ` (${x})` : ''}`).join('\n')}`).join('\n\n');
    copyText(`My ProFit AI workout plan\n\n${t}${rule ? `\n\n${rule}` : ''}`).then((ok) => notify(ok ? 'Plan copied. Paste it in any chat.' : 'Could not copy.'));
  };

  const generate = () => {
    const next = buildPlan(prefs);
    setPlan(next);
    // Refresh today's sheet, keeping anything already ticked or added by hand.
    setDays((all) => {
      const old = all[today];
      if (!old?.items) return all;
      const wd = next[new Date().getDay()];
      const kept = old.items.filter((i) => i.done || i.id.startsWith('c'));
      const fresh = wd.items.filter(([n]) => !kept.some((k) => k.name === n)).map(([name, detail], i) => ({ id: `p${Date.now()}${i}`, name, detail, done: false }));
      return { ...all, [today]: { ...old, title: wd.title, items: [...kept, ...fresh] } };
    });
    notify('Your weekly plan is ready');
  };

  const upload = async (file?: File) => {
    if (!file) return;
    try {
      const data = await shrink(file);
      await savePhoto(date, data);
      setPhoto(data);
      patch({ photo: true });
      notify('Photo saved');
    } catch { notify('Could not save that photo'); }
  };

  const [y, m] = month.split('-').map(Number);
  const monthDays = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const shift = (n: number) => setMonth(dateKey(new Date(y, m - 1 + n, 15)).slice(0, 7));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3 text-center">
        {[['Current streak', current], ['Best streak', best], ['Active days', Object.values(days).filter(isActive).length]].map(([l, v]) => (
          <div key={l} className={card}>
            <p className="text-2xl font-extrabold text-orange-400 flex items-center justify-center gap-1"><Flame className="w-5 h-5" />{v}</p>
            <p className="text-[11px] text-slate-400">{l}</p>
          </div>
        ))}
      </div>

      <div className={card}>
        <h2 className="text-lg font-bold text-white mb-3">Exercise Planner</h2>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
          {([['style', 'Training type', STYLES], ['level', 'Level', LEVELS], ['goal', 'Goal', GOALS], ['days', 'Days per week', [3, 4, 5, 6]]] as const).map(([k, label, opts]) => (
            <label key={k} className="text-xs text-slate-400">{label}
              <select value={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: k === 'days' ? Number(e.target.value) : e.target.value })} className={`${field} w-full mt-1`}>
                {(opts as readonly (string | number)[]).map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          ))}
          <button onClick={() => { setImported(false); setRule(''); generate(); }} className={`${green} col-span-2 lg:col-span-1 self-end`}>{plan ? 'Update Plan' : 'Create Plan'}</button>
        </div>
        <button onClick={() => setShowImport(true)} className="mt-3 w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-sm py-2.5">
          <Sparkles className="w-4 h-4 text-emerald-400" />Import my plan from screenshots
        </button>
        {plan && (
          <div className="mt-3 space-y-1">
            {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
              <details key={wd} className="bg-slate-950 rounded-xl px-3 py-2 text-xs">
                <summary className="cursor-pointer text-white">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wd]}: {plan[wd].title}</summary>
                <ul className="mt-1 text-slate-400">{plan[wd].items.map(([n, d]) => <li key={n}>{n}: {d}</li>)}</ul>
              </details>
            ))}
          </div>
        )}
        {plan && imported && (
          <div className="mt-3 space-y-1 text-xs">
            {rule && <p className="text-emerald-300">Plan rule: {rule}</p>}
            {missingGroups(plan).length > 0 && <p className="text-amber-300">Plan check: nothing here trains {missingGroups(plan).join(', ')}. Consider adding it if you want a balanced week.</p>}
          </div>
        )}
        {plan && <button onClick={shareText} className="mt-2 text-xs text-emerald-400 flex items-center gap-1"><Copy className="w-3.5 h-3.5" />Copy plan as text to share</button>}
        <p className="text-[11px] text-slate-500 mt-2">General templates, not medical or coaching advice. Warm up first and stop if something hurts.</p>
      </div>

      <div className={card}>
        <h2 className="text-base font-bold text-white mb-2">Your week</h2>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div><p className="text-xl font-extrabold text-emerald-400">{week.sessions}</p><p className="text-[11px] text-slate-400">workout days</p></div>
          <div><p className="text-xl font-extrabold text-emerald-400">{week.total ? Math.round((week.done / week.total) * 100) : 0}%</p><p className="text-[11px] text-slate-400">exercises done</p></div>
          <div><p className="text-xl font-extrabold text-emerald-400">{week.prs.length}</p><p className="text-[11px] text-slate-400">new best lifts</p></div>
        </div>
        <p className="text-[11px] text-slate-400 mt-2">{week.prs.length ? `New bests: ${week.prs.join(', ')}.` : 'Log your weights next to each exercise to see new bests here.'}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 [&>*]:min-w-0">
        <div className={`${card} space-y-2`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-base font-bold text-white">{title}</h2>
            <input aria-label="Sheet date" type="date" max={today} value={date} onChange={(e) => e.target.value && e.target.value <= today && setDate(e.target.value)} className={field} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-400">{items.filter((i) => i.done).length} of {items.length} done</p>
            <label className="text-[11px] text-slate-400 flex items-center gap-1.5">Rest timer
              <select value={restLen} onChange={(e) => { const v = Number(e.target.value); setRestLen(v); try { localStorage.setItem('profit_rest_len', String(v)); } catch { /* ignore */ } }} className="bg-slate-950 border border-slate-800 rounded-lg px-1.5 py-1 text-xs text-white">
                <option value={0}>Off</option><option value={60}>60 s</option><option value={90}>90 s</option><option value={120}>2 min</option><option value={180}>3 min</option>
              </select>
            </label>
          </div>
          {items.map((it) => (
            <Row key={it.id} done={it.done} label={it.name} detail={it.detail} kg={it.kg}
              onKg={(v: number | undefined) => setItems(items.map((x) => (x.id === it.id ? { ...x, kg: v } : x)))}
              onSwap={swapFor(it.name) ? () => swap(it) : undefined}
              hint={(() => { const w = lastWeight(days, it.name, date); return w && !it.done ? `Last: ${w} kg. Add a rep, or try ${Math.round((w + 2.5) * 2) / 2} kg.` : ''; })()}
              onToggle={() => { if (!it.done) { track('exercise_done'); startRest(); } setItems(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x))); }}
              onDelete={() => setItems(items.filter((x) => x.id !== it.id))} />
          ))}
          <form className="space-y-2" onSubmit={(e) => {
            e.preventDefault();
            if (!exName.trim()) return;
            const sets = exSets.trim(), reps = exReps.trim();
            const detail = sets && reps ? `${sets}×${reps}` : sets ? `${sets} sets` : reps ? `${reps} reps` : '';
            setItems([...items, { id: `c${Date.now()}`, name: exName.trim(), detail, done: false }]);
            setExName(''); setExSets(''); setExReps('');
          }}>
            <input placeholder="Exercise name" value={exName} onChange={(e) => setExName(e.target.value)} className={`${field} w-full`} />
            <div className="flex gap-2">
              <input inputMode="numeric" placeholder="Sets" value={exSets} onChange={(e) => setExSets(e.target.value)} className={`${field} flex-1 min-w-0`} />
              <input inputMode="numeric" placeholder="Reps" value={exReps} onChange={(e) => setExReps(e.target.value)} className={`${field} flex-1 min-w-0`} />
              <button aria-label="Add exercise" className={green}><Plus className="w-4 h-4" /></button>
            </div>
          </form>
        </div>

        <div className={`${card} space-y-2`}>
          <h2 className="text-base font-bold text-white">Daily Routine</h2>
          {routine.map((r) => (
            <Row key={r} done={!!day.routine?.[r]} label={r}
              onToggle={() => patch({ routine: { ...day.routine, [r]: !day.routine?.[r] } })}
              onDelete={() => { setRoutine(routine.filter((x) => x !== r)); patch({ routine: { ...day.routine, [r]: false } }); }} />
          ))}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const h = habit.trim(); if (h && !routine.includes(h)) setRoutine([...routine, h]); setHabit(''); }}>
            <input placeholder="Add habit" value={habit} onChange={(e) => setHabit(e.target.value)} className={`${field} flex-1 min-w-0`} />
            <button aria-label="Add habit" className={green}><Plus className="w-4 h-4" /></button>
          </form>

          <h2 className="text-base font-bold text-white pt-3">Daily Photo</h2>
          {photo && <img src={photo} alt={`Progress on ${date}`} className="w-full max-h-72 object-contain rounded-xl bg-slate-950" />}
          <div className="flex gap-2">
            <label className={`${green} cursor-pointer flex items-center gap-2`}>
              <Camera className="w-4 h-4" />{photo ? 'Replace photo' : 'Upload photo'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            {photo && <button onClick={() => deletePhoto(date).then(() => { setPhoto(undefined); patch({ photo: false }); }).catch(() => notify('Could not delete the photo'))} className="text-xs text-slate-400 hover:text-rose-400">Delete</button>}
          </div>
          <p className="text-[11px] text-slate-500">Photos are saved privately to your account. One missed day will not break your streak. A day counts toward your streak with a ticked box or a photo.</p>
        </div>
      </div>

      <div className={card}>
        <div className="flex items-center justify-between mb-3">
          <button aria-label="Previous month" onClick={() => shift(-1)} className="text-slate-300"><ChevronLeft /></button>
          <h2 className="text-base font-bold text-white">Monthly Sheet: {new Date(y, m - 1, 1).toLocaleDateString([], { month: 'long', year: 'numeric' })}</h2>
          <button aria-label="Next month" onClick={() => shift(1)} className="text-slate-300"><ChevronRight /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400"><tr><th className="py-1">Date</th><th>Workout</th><th>Exercises</th><th>Routine</th><th>Photo</th></tr></thead>
            <tbody>
              {monthDays.map((k) => {
                const d = days[k] || {};
                const list = d.items || planned(k);
                const future = k > today;
                return (
                  <tr key={k} onClick={() => !future && setDate(k)} className={`border-t border-slate-800 ${future ? 'text-slate-600' : 'cursor-pointer text-slate-200'} ${k === date ? 'bg-emerald-500/10' : ''}`}>
                    <td className="py-1.5">{Number(k.slice(8))}</td>
                    <td>{d.title || (plan ? plan[new Date(k + 'T12:00:00').getDay()].title : '-')}</td>
                    <td>{list.filter((i) => i.done).length}/{list.length}</td>
                    <td>{routine.filter((r) => d.routine?.[r]).length}/{routine.length}</td>
                    <td>{d.photo ? <Check className="w-4 h-4 text-emerald-400" /> : '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">Tap a past date to open its sheet above.</p>
      </div>
      {restLeft > 0 && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-40 bg-slate-900 border border-emerald-500/50 rounded-2xl shadow-2xl px-4 py-3 flex items-center gap-3">
          <div>
            <p className="text-[11px] text-slate-400 leading-none">Rest</p>
            <p className="text-2xl font-extrabold text-emerald-400 leading-none mt-1 tabular-nums">{Math.floor(restLeft / 60)}:{String(restLeft % 60).padStart(2, '0')}</p>
          </div>
          <button onClick={() => setRestLeft((n) => n + 30)} className="bg-slate-800 text-white text-xs font-semibold px-3 py-2 rounded-lg whitespace-nowrap">+30 s</button>
          <button onClick={() => setRestLeft(0)} className="bg-emerald-500 text-slate-950 text-xs font-bold px-3 py-2 rounded-lg">Skip</button>
        </div>
      )}
      {showImport && <PlanImport diet={diet} withConsent={withConsent} onResult={applyImport} onClose={() => setShowImport(false)} />}
    </div>
  );
}
