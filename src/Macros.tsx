import React, { useEffect, useState } from 'react';
import { Check, Flame, Info } from 'lucide-react';
import Reports from './Reports';
import { ACTIVITY, DEFAULT_MACRO_PREFS, buildMacroPlan, type MacroPrefs } from './macros';

const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const sel = 'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500';

type Totals = { calories: number; protein: number; carbs: number; fats: number };

function Bar({ label, value, target, min, unit, color }: { label: string; value: number; target: number; min?: number; unit: string; color: string }) {
  const pct = Math.min(100, (value / Math.max(1, target)) * 100);
  const minPct = min ? Math.min(100, (min / Math.max(1, target)) * 100) : 0;
  const left = Math.max(0, Math.round(target - value));
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold text-white">{label}</span>
        <span className="text-slate-300"><b className="text-white">{Math.round(value)}</b> / {target} {unit}</span>
      </div>
      <div className="relative h-3 bg-slate-800 rounded-full overflow-hidden mt-1.5">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
        {min ? <div className="absolute top-0 bottom-0 w-0.5 bg-white/70" style={{ left: `${minPct}%` }} /> : null}
      </div>
      <p className="text-[11px] text-slate-400 mt-1">
        {value >= target ? 'Target reached' : `${left} ${unit} to go`}
        {min ? (value < min ? ` · below your daily minimum of ${min} ${unit}` : ` · minimum of ${min} ${unit} met`) : ''}
      </p>
    </div>
  );
}

export default function Macros({ profile, setProfile, totals, notify, withConsent }: { profile: any; setProfile: (p: any) => void; totals: Totals; notify: (m: string) => void; withConsent: (run: () => void) => void }) {
  const [prefs, setPrefs] = useState<MacroPrefs>(() => ({ ...DEFAULT_MACRO_PREFS, ...read('profit_macro_prefs', {}) }));
  useEffect(() => { try { localStorage.setItem('profit_macro_prefs', JSON.stringify(prefs)); } catch { /* ignore */ } }, [prefs]);
  const set = (patch: Partial<MacroPrefs>) => setPrefs((p) => ({ ...p, ...patch }));
  const num = (v: string, lo: number, hi: number, fb: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(hi, Math.max(lo, n)) : fb; };

  const [view, setView] = useState<'macros' | 'reports'>('macros');
  const plan = buildMacroPlan(prefs, Number(profile.currentWeight) || 70);
  const applied = profile.calorieTarget === plan.calories && profile.proteinTarget === plan.protein && profile.carbsTarget === plan.carbs && profile.fatsTarget === plan.fats;
  const apply = () => {
    setProfile({ ...profile, calorieTarget: plan.calories, proteinTarget: plan.protein, carbsTarget: plan.carbs, fatsTarget: plan.fats });
    notify('Daily targets updated');
  };

  const tabs = (
    <div className="flex gap-2">
      {([['macros', 'Macros'], ['reports', 'Health reports']] as const).map(([id, label]) => (
        <button key={id} onClick={() => setView(id)} className={`flex-1 py-2 rounded-full text-sm font-bold border ${view === id ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>{label}</button>
      ))}
    </div>
  );
  if (view === 'reports') return <div className="space-y-6">{tabs}<Reports diet={prefs.diet} withConsent={withConsent} /></div>;

  return (
    <div className="space-y-6">
      {tabs}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2"><Flame className="w-5 h-5 text-emerald-400" />Today's macros</h2>
        <Bar label="Calories" value={totals.calories} target={profile.calorieTarget} unit="kcal" color="#C8FF00" />
        <Bar label="Protein" value={totals.protein} target={profile.proteinTarget} min={plan.min.protein} unit="g" color="#C8FF00" />
        <Bar label="Carbs" value={totals.carbs} target={profile.carbsTarget} min={plan.min.carbs} unit="g" color="#38BDF8" />
        <Bar label="Fats" value={totals.fats} target={profile.fatsTarget} min={plan.min.fats} unit="g" color="#FF7A1A" />
        <p className="text-[11px] text-slate-400">The white line on each bar is your daily minimum.</p>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <h3 className="text-base font-bold text-white">Work out my numbers</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-slate-400">Sex
            <select className={sel} value={prefs.sex} onChange={(e) => set({ sex: e.target.value as MacroPrefs['sex'] })}><option value="male">Male</option><option value="female">Female</option></select>
          </label>
          <label className="text-xs text-slate-400">Age
            <input className={sel} type="number" inputMode="numeric" min={18} max={80} value={prefs.age} onChange={(e) => set({ age: num(e.target.value, 18, 80, 25) })} />
          </label>
          <label className="text-xs text-slate-400">Height (cm)
            <input className={sel} type="number" inputMode="numeric" min={120} max={230} value={prefs.heightCm} onChange={(e) => set({ heightCm: num(e.target.value, 120, 230, 170) })} />
          </label>
          <label className="text-xs text-slate-400">Weight (kg)
            <input className={sel} type="number" inputMode="decimal" min={30} max={250} step="0.1" value={profile.currentWeight} onChange={(e) => setProfile({ ...profile, currentWeight: num(e.target.value, 30, 250, 70) })} />
          </label>
          <label className="text-xs text-slate-400 col-span-2">Activity
            <select className={sel} value={prefs.activity} onChange={(e) => set({ activity: Number(e.target.value) })}>{ACTIVITY.map((a) => <option key={a.v} value={a.v}>{a.label}</option>)}</select>
          </label>
          <label className="text-xs text-slate-400">Goal
            <select className={sel} value={prefs.goal} onChange={(e) => set({ goal: e.target.value as MacroPrefs['goal'] })}><option value="lose">Lose fat</option><option value="maintain">Maintain</option><option value="gain">Build muscle</option></select>
          </label>
          <label className="text-xs text-slate-400">Diet
            <select className={sel} value={prefs.diet} onChange={(e) => set({ diet: e.target.value as MacroPrefs['diet'] })}><option value="nonveg">Non-veg</option><option value="egg">Vegetarian + egg</option><option value="veg">Vegetarian</option><option value="vegan">Vegan</option></select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Resting burn', value: plan.bmr, tone: 'border-slate-800', text: 'text-slate-400' },
            { label: 'Maintenance', value: plan.maintenance, tone: 'border-slate-800', text: 'text-slate-400' },
            { label: 'Your target', value: plan.calories, tone: 'border-emerald-500/40', text: 'text-emerald-400' },
          ].map((t) => (
            <div key={t.label} className={`bg-slate-950 rounded-xl px-1 py-3 border ${t.tone} flex flex-col items-center justify-center gap-1 min-h-[76px]`}>
              <p className={`text-[10px] leading-none whitespace-nowrap ${t.text}`}>{t.label}</p>
              <p className="text-xl font-bold text-white leading-none">{t.value}</p>
              <p className="text-[9px] leading-none text-slate-500">kcal / day</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {[['Protein', plan.protein, plan.pct.protein, plan.min.protein, '#C8FF00'], ['Carbs', plan.carbs, plan.pct.carbs, plan.min.carbs, '#38BDF8'], ['Fats', plan.fats, plan.pct.fats, plan.min.fats, '#FF7A1A']].map(([n, g, p, m, c]) => (
            <div key={n as string} className="bg-slate-950 rounded-xl p-3 border border-slate-800">
              <p className="text-xs font-semibold" style={{ color: c as string }}>{n}</p>
              <p className="text-xl font-extrabold text-white">{g}g</p>
              <p className="text-[11px] text-slate-400">{p}% of calories</p>
              <p className="text-[11px] text-slate-300 mt-1">min {m}g</p>
            </div>
          ))}
        </div>

        <div className="text-xs text-slate-300 space-y-1">
          <p>Fibre: at least <b className="text-white">{plan.fiber} g</b> a day (14 g per 1,000 kcal). Water: about <b className="text-white">{plan.waterL} L</b>. Added sugar: under <b className="text-white">{plan.addedSugarMax} g</b>.</p>
          {plan.note && <p className="text-amber-300">{plan.note}</p>}
        </div>

        <button onClick={apply} disabled={applied} className="w-full bg-emerald-500 disabled:bg-emerald-500/30 disabled:text-emerald-200 text-slate-950 font-bold py-2.5 rounded-full text-sm flex items-center justify-center gap-2">
          {applied ? <><Check className="w-4 h-4" />These are your targets</> : 'Use these as my daily targets'}
        </button>
        <p className="text-[11px] text-slate-400">Estimates for healthy adults. Under 18, pregnant, or with a medical condition: ask a doctor or dietitian. Eating below your minimums for days is not a goal.</p>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3 text-sm text-slate-300">
        <h3 className="text-base font-bold text-white flex items-center gap-2"><Info className="w-5 h-5 text-sky-400" />Macro basics</h3>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><b className="text-white">Energy:</b> protein 4 kcal/g, carbs 4 kcal/g, fat 9 kcal/g.</li>
          <li><b className="text-white">Protein:</b> the basic adult need is 0.8 g per kg. People who train hard do best on about 1.4-2.0 g per kg, and the higher end while cutting. ICMR-NIN says more than about 1.6 g per kg adds no extra muscle from lifting.</li>
          <li><b className="text-white">Carbs:</b> 45-65% of calories is the standard range, with at least 130 g a day. Prefer whole grains, millets, pulses, fruit and vegetables.</li>
          <li><b className="text-white">Fat:</b> 20-35% of calories. ICMR-NIN advises 30% or less, with limited ghee, palm and coconut oil.</li>
          <li><b className="text-white">Fibre:</b> 14 g per 1,000 kcal. <b className="text-white">Added sugar:</b> under 5% of calories (ICMR-NIN).</li>
          <li><b className="text-white">Protein spread:</b> 20-40 g per meal works well. ICMR-NIN advises against relying on protein powder, so food first.</li>
        </ul>
        <p className="font-semibold text-white pt-1">Protein in common foods (approximate)</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          {[['Chicken breast, cooked, 100 g', '31 g'], ['Soya chunks, dry, 50 g', '26 g'], ['Paneer, 100 g', '18 g'], ['Egg, 1 large', '6 g'], ['Greek yogurt, 100 g', '10 g'], ['Tofu, firm, 100 g', '8-12 g'], ['Cooked dal, 1 cup', '12-18 g'], ['Rajma or chana, cooked, 1 cup', '14-15 g'], ['Peanuts, 30 g', '8 g'], ['Milk, 250 ml', '8 g']].map(([f, p]) => (
            <React.Fragment key={f}><span>{f}</span><span className="text-right text-emerald-400">{p}</span></React.Fragment>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 pt-1">Sources: <a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/28642676/" target="_blank" rel="noreferrer">ISSN protein position stand</a>, <a className="underline" href="https://www.nationalacademies.org/read/27957/chapter/5" target="_blank" rel="noreferrer">National Academies macronutrient ranges</a>, <a className="underline" href="https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf" target="_blank" rel="noreferrer">ICMR-NIN Dietary Guidelines for Indians 2024</a>.</p>
      </div>
    </div>
  );
}
