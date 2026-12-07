import React, { useEffect, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Flame, Plus, Trash2 } from 'lucide-react';
import { Day, DEFAULT_ROUTINE, GOALS, Item, LEVELS, PlanDay, Prefs, STYLES, buildPlan, dateKey, deletePhoto, isActive, loadPhoto, savePhoto, shrink, streaks } from './training';

const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const card = 'bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5';
const field = 'bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500';
const green = 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm px-4 py-2';

const Row = ({ done, label, detail, onToggle, onDelete, disabled }: any) => (
  <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl p-3">
    <label className="flex items-center gap-3 flex-1 cursor-pointer">
      <input type="checkbox" checked={done} disabled={disabled} onChange={onToggle} className="w-5 h-5 accent-emerald-500" />
      <span>
        <span className={`block text-sm font-semibold ${done ? 'line-through text-slate-500' : 'text-white'}`}>{label}</span>
        {detail && <span className="block text-xs text-slate-400">{detail}</span>}
      </span>
    </label>
    <button aria-label={`Remove ${label}`} onClick={onDelete} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
  </div>
);

export default function Training({ notify }: { notify: (m: string) => void }) {
  const today = dateKey(new Date());
  const [prefs, setPrefs] = useState<Prefs>(() => read('profit_train_prefs', { style: 'Gym', level: 'Beginner', days: 3, goal: 'General Fitness' }));
  const [plan, setPlan] = useState<PlanDay[] | null>(() => read('profit_train_plan', null));
  const [days, setDays] = useState<Record<string, Day>>(() => read('profit_train_days', {}));
  const [routine, setRoutine] = useState<string[]>(() => read('profit_train_routine', DEFAULT_ROUTINE));
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [exName, setExName] = useState('');
  const [exDetail, setExDetail] = useState('');
  const [habit, setHabit] = useState('');
  const [photo, setPhoto] = useState<string>();

  useEffect(() => {
    try {
      localStorage.setItem('profit_train_prefs', JSON.stringify(prefs));
      localStorage.setItem('profit_train_plan', JSON.stringify(plan));
      localStorage.setItem('profit_train_days', JSON.stringify(days));
      localStorage.setItem('profit_train_routine', JSON.stringify(routine));
    } catch { notify('Storage is full. Changes may not be saved.'); }
  }, [prefs, plan, days, routine]);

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
          <button onClick={generate} className={`${green} col-span-2 lg:col-span-1 self-end`}>{plan ? 'Update Plan' : 'Create Plan'}</button>
        </div>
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
        <p className="text-[11px] text-slate-500 mt-2">General templates, not medical or coaching advice. Warm up first and stop if something hurts.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className={`${card} space-y-2`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-base font-bold text-white">{title}</h2>
            <input aria-label="Sheet date" type="date" max={today} value={date} onChange={(e) => e.target.value && e.target.value <= today && setDate(e.target.value)} className={field} />
          </div>
          <p className="text-xs text-slate-400">{items.filter((i) => i.done).length} of {items.length} done</p>
          {items.map((it) => (
            <Row key={it.id} done={it.done} label={it.name} detail={it.detail}
              onToggle={() => setItems(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
              onDelete={() => setItems(items.filter((x) => x.id !== it.id))} />
          ))}
          <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!exName.trim()) return; setItems([...items, { id: `c${Date.now()}`, name: exName.trim(), detail: exDetail.trim(), done: false }]); setExName(''); setExDetail(''); }}>
            <input placeholder="Add exercise" value={exName} onChange={(e) => setExName(e.target.value)} className={`${field} flex-1 min-w-0`} />
            <input placeholder="Sets x reps" value={exDetail} onChange={(e) => setExDetail(e.target.value)} className={`${field} w-28`} />
            <button aria-label="Add exercise" className={green}><Plus className="w-4 h-4" /></button>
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
          <p className="text-[11px] text-slate-500">Photos are saved privately to your account. A day counts toward your streak with a ticked box or a photo.</p>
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
    </div>
  );
}
