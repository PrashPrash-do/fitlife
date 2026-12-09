import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Copy, Sparkles, Trash2 } from 'lucide-react';
import PlanImport from './PlanImport';
import { copyText, setMealReminders, toWeekPlan, type MealSlot, type PlanResult } from './plan';
import { dateKey } from './training';
import type { Idea } from './pantry';

const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

// Daily eating timeline: pick one option per meal, see the protein total and get reminders.
export default function MealPlan({ diet, proteinTarget, withConsent, onLog, notify }: { diet: string; proteinTarget: number; withConsent: (run: () => void) => void; onLog: (i: Idea) => void; notify: (m: string) => void }) {
  const today = dateKey(new Date());
  const [slots, setSlots] = useState<MealSlot[]>(() => read('profit_meal_plan', []));
  const [picks, setPicks] = useState<Record<string, Record<number, number>>>(() => read('profit_meal_picks', {}));
  const [remind, setRemind] = useState<boolean>(() => read('profit_meal_remind', false));
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    const reload = () => setSlots(read('profit_meal_plan', []));
    window.addEventListener('profit-meal-plan', reload);
    return () => window.removeEventListener('profit-meal-plan', reload);
  }, []);
  useEffect(() => {
    const keep = Object.fromEntries(Object.entries(picks).sort().slice(-14));
    save('profit_meal_picks', keep);
  }, [picks]);

  const update = (next: MealSlot[]) => {
    setSlots(next);
    save('profit_meal_plan', next);
    if (remind) setMealReminders(next, true).catch(() => {});
  };

  const mine = picks[today] || {};
  const picked = slots.reduce((a, s, i) => a + (mine[i] !== undefined ? s.options[mine[i]]?.protein || 0 : 0), 0);
  const typical = slots.reduce((a, s) => a + (s.options[0]?.protein || 0), 0);
  const pickedCount = Object.keys(mine).length;

  const toggleRemind = async () => {
    const want = !remind;
    try {
      const r = await setMealReminders(slots, want);
      if (r === 'unsupported') return notify('Reminders work in the Android app.');
      if (r === 'denied') return notify('Allow notifications for ProFit AI in Android settings to get reminders.');
    } catch { return notify('Could not set reminders on this phone.'); }
    setRemind(want); save('profit_meal_remind', want);
    notify(want ? 'Meal reminders on' : 'Meal reminders off');
  };

  const onResult = (r: PlanResult) => {
    if (r.meals.slots.length) { update(r.meals.slots); setPicks({}); }
    if (r.workout.days.length) {
      save('profit_train_plan', toWeekPlan(r.workout)); save('profit_plan_rule', r.workout.rule); save('profit_plan_src', 'import');
      const all = read('profit_train_days', {});
      if (all[today] && !all[today].items?.some((i: any) => i.done)) { all[today] = { ...all[today], items: undefined, title: undefined }; save('profit_train_days', all); }
    }
    setShowImport(false);
    notify(`Imported ${[r.meals.slots.length && `${r.meals.slots.length} meals`, r.workout.days.length && `${r.workout.days.length} workout days (see the Train tab)`].filter(Boolean).join(' and ')}${r.notes ? `. ${r.notes}` : ''}`);
  };

  const copy = () => copyText(`My ProFit AI eating plan\n\n${slots.map((s) => `${s.time ? s.time + ' ' : ''}${s.title} (${s.when})\n${s.options.map((o) => `  - ${o.name} (~${o.protein} g protein)`).join('\n')}${s.note ? `\n  ${s.note}` : ''}`).join('\n\n')}`).then((ok) => notify(ok ? 'Plan copied. Paste it in any chat.' : 'Could not copy.'));

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-white">My Eating Plan</h2>
          <p className="text-xs text-slate-400">Import a plan from screenshots, then pick one option per meal.</p>
        </div>
        <button onClick={() => setShowImport(true)} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-sm px-3 py-2"><Sparkles className="w-4 h-4 text-emerald-400" />Import plan</button>
      </div>

      {!slots.length && <p className="text-sm text-slate-400">No eating plan yet. Upload screenshots of a meal plan, or type what you eat regularly, and the AI builds your daily timeline.</p>}

      {slots.length > 0 && (
        <>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm">
            <p className="text-white font-semibold">Protein today: {picked} g <span className="text-slate-400 font-normal">of {proteinTarget} g target</span></p>
            <p className="text-xs text-slate-400 mt-0.5">
              {pickedCount === 0
                ? `Eating the first option of every meal gives about ${typical} g.`
                : picked >= proteinTarget ? 'You have reached your target with these picks.' : `${proteinTarget - picked} g to go. Add eggs or egg whites, curd, paneer, dal or a whey scoop.`}
              {pickedCount === 0 && typical < proteinTarget * 0.9 && ` That is ${proteinTarget - typical} g short of your target, so plan an extra protein snack.`}
            </p>
          </div>

          {slots.map((s, i) => (
            <div key={i} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white">{s.title} <span className="text-xs font-normal text-slate-400">· {s.when}</span></p>
                  {s.note && <p className="text-[11px] text-emerald-300">{s.note}</p>}
                </div>
                <input aria-label={`Time for ${s.title}`} type="time" value={s.time} onChange={(e) => update(slots.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))} className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white" />
                <button aria-label={`Remove ${s.title}`} onClick={() => update(slots.filter((_, j) => j !== i))} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
              </div>
              <div className="space-y-1">
                {s.options.map((o, k) => (
                  <label key={k} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm cursor-pointer ${mine[i] === k ? 'bg-emerald-500/15 text-white' : 'text-slate-300'}`}>
                    <input type="radio" name={`slot-${i}`} checked={mine[i] === k} onChange={() => setPicks({ ...picks, [today]: { ...mine, [i]: k } })} className="accent-emerald-500" />
                    <span className="flex-1">{o.name}</span>
                    <span className="text-[11px] text-slate-400">{o.protein} g · {o.calories} kcal</span>
                  </label>
                ))}
              </div>
              {mine[i] !== undefined && s.options[mine[i]] && (
                <button onClick={() => { const o = s.options[mine[i]]; onLog({ title: o.name, minutes: 0, protein: o.protein, calories: o.calories, carbs: 0, fats: 0, uses: [], missing: [], steps: [] }); }} className="text-xs text-emerald-400 underline">Log this meal</button>
              )}
            </div>
          ))}

          <div className="flex flex-wrap gap-3 text-xs">
            <button onClick={toggleRemind} className="flex items-center gap-1 text-emerald-400">{remind ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}{remind ? 'Turn reminders off' : 'Remind me at meal times'}</button>
            <button onClick={copy} className="flex items-center gap-1 text-emerald-400"><Copy className="w-3.5 h-3.5" />Copy plan to share</button>
            <button onClick={() => { update([]); setPicks({}); setRemind(false); save('profit_meal_remind', false); setMealReminders([], false).catch(() => {}); }} className="text-slate-400 underline">Clear plan</button>
          </div>
          <p className="text-[11px] text-slate-500">Calories and protein are AI estimates for one normal serving. Not medical or dietitian advice.</p>
        </>
      )}
      {showImport && <PlanImport diet={diet} withConsent={withConsent} onResult={onResult} onClose={() => setShowImport(false)} />}
    </div>
  );
}
