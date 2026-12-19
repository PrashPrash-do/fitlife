import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, X } from 'lucide-react';
import { buildReport, type DayRow } from './progress';
import { copyText } from './plan';

const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Simple bar chart drawn with SVG: no chart library needed.
function Bars({ rows, pick, target, label, color }: { rows: DayRow[]; pick: (d: DayRow) => number; target?: number; label: string; color: string }) {
  const vals = rows.map(pick);
  const max = Math.max(...vals, target || 0, 1) * 1.1;
  const W = 300, H = 80, gap = rows.length > 14 ? 1.5 : 6, bw = (W - gap * (rows.length - 1)) / rows.length;
  return (
    <div role="img" aria-label={`${label} per day`}>
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full">
        {rows.map((d, i) => {
          const v = vals[i], h = (v / max) * H;
          return <rect key={d.date} x={i * (bw + gap)} y={H - h} width={bw} height={Math.max(h, v > 0 ? 1.5 : 0)} rx={2} fill={color} opacity={v ? 1 : 0.15} />;
        })}
        {target ? <line x1={0} x2={W} y1={H - (target / max) * H} y2={H - (target / max) * H} stroke="#FF7A1A" strokeDasharray="4 3" strokeWidth={1} /> : null}
        {rows.length <= 7 && rows.map((d, i) => <text key={d.date} x={i * (bw + gap) + bw / 2} y={H + 11} textAnchor="middle" fontSize="9" fill="#94a3b8">{LETTER[new Date(d.date + 'T12:00:00').getDay()]}</text>)}
      </svg>
    </div>
  );
}

const Delta = ({ now, before, unit = '' }: { now: number; before: number; unit?: string }) => {
  if (!before || !now || now === before) return null;
  const up = now > before;
  return <span className={`inline-flex items-center text-[10px] ml-1 ${up ? 'text-emerald-400' : 'text-amber-300'}`}>{up ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}{Math.abs(now - before).toLocaleString()}{unit}</span>;
};

export default function Progress({ foodLog, activityByDay, weightLog, profile, onClose }: { foodLog: any[]; activityByDay: any; weightLog: any[]; profile: any; onClose: () => void }) {
  const [period, setPeriod] = useState<7 | 30>(7);
  const [back, setBack] = useState(0); // how many periods before today: every past week or month keeps its report
  const [note, setNote] = useState('');
  const r = useMemo(() => {
    const plan = read('profit_train_plan', null) as { title: string; items: unknown[] }[] | null;
    const plannedPerWeek = plan ? plan.filter((d) => d.items?.length && !/^Rest/i.test(d.title)).length : 0;
    return buildReport({
      food: foodLog, steps: activityByDay, train: read('profit_train_days', {}), weights: weightLog.map((w) => ({ date: w.date, kg: Number(w.kg) })),
      targets: { calories: Number(profile.calorieTarget) || 2000, protein: Number(profile.proteinTarget) || 120, steps: Number(profile.stepGoal) || 10000, startWeight: Number(profile.startWeight) || 0, goalWeight: Number(profile.goalWeight) || 0 },
      plannedPerWeek,
    }, period, new Date(Date.now() - back * period * 86400000));
  }, [foodLog, activityByDay, weightLog, profile, period, back]);
  const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const rangeLabel = r.days.length ? `${fmt(r.days[0].date)} to ${fmt(r.days[r.days.length - 1].date)}` : '';

  const word = period === 7 ? 'week' : 'month';
  const empty = r.loggedDays === 0 && r.sessions === 0 && !r.avgSteps;
  const text = () => `My ProFit AI ${word}\nFood logged: ${r.loggedDays}/${period} days · Avg protein ${r.avgProtein} g · Avg calories ${r.avgCalories}\nWorkout days: ${r.sessions}${r.plannedSessions ? `/${r.plannedSessions}` : ''} · Avg steps ${r.avgSteps.toLocaleString()}\n${r.tips.map((t) => `${t.tone === 'good' ? '+' : '-'} ${t.text}`).join('\n')}\nNext ${word}: ${r.focus}`;
  const card = 'bg-slate-900/90 border border-slate-800 rounded-2xl p-4';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 overflow-y-auto">
      <div className="max-w-2xl mx-auto p-4 pb-24 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Your {word} report</h2>
          <button aria-label="Close report" onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-6 h-6" /></button>
        </div>
        <div className="flex gap-2">
          {([7, 30] as const).map((p) => (
            <button key={p} onClick={() => { setPeriod(p); setBack(0); }} className={`flex-1 rounded-xl py-2 text-sm font-semibold ${period === p ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-300'}`}>{p === 7 ? 'Last 7 days' : 'Last 30 days'}</button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button aria-label="Earlier period" onClick={() => setBack(back + 1)} className="bg-slate-900 border border-slate-800 rounded-xl p-2 text-slate-300"><ChevronLeft className="w-5 h-5" /></button>
          <div className="flex-1 text-center text-sm text-slate-300">{rangeLabel}</div>
          <button aria-label="Later period" disabled={back === 0} onClick={() => setBack(Math.max(0, back - 1))} className="bg-slate-900 border border-slate-800 rounded-xl p-2 text-slate-300 disabled:opacity-40"><ChevronRight className="w-5 h-5" /></button>
        </div>

        {empty ? (
          <div className={`${card} text-sm text-slate-300`}>No data in this period yet. Log your meals, tick your exercises and sync your steps for a few days, then come back. The report builds itself from what you log.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { l: 'Avg protein', v: `${r.avgProtein} g`, sub: `target ${profile.proteinTarget} g`, d: <Delta now={r.avgProtein} before={r.prev.avgProtein} unit=" g" /> },
                { l: 'Workout days', v: `${r.sessions}${r.plannedSessions ? ` / ${r.plannedSessions}` : ''}`, sub: `${r.exercisesDone} exercises ticked`, d: <Delta now={r.sessions} before={r.prev.sessions} /> },
                { l: 'Avg steps', v: r.avgSteps.toLocaleString(), sub: `goal ${Number(profile.stepGoal).toLocaleString()}`, d: <Delta now={r.avgSteps} before={r.prev.avgSteps} /> },
                { l: 'Food logged', v: `${r.loggedDays} / ${period}`, sub: `avg ${r.avgCalories} kcal`, d: <Delta now={r.loggedDays} before={r.prev.loggedDays} /> },
              ].map((t) => (
                <div key={t.l} className={card}>
                  <p className="text-[11px] text-slate-400">{t.l}</p>
                  <p className="text-xl font-extrabold text-white">{t.v}{t.d}</p>
                  <p className="text-[11px] text-slate-500">{t.sub}</p>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 -mt-2">Arrows compare with the previous {word}.</p>

            <div className={card}>
              <p className="text-sm font-bold text-white mb-1">Protein per day <span className="text-[11px] font-normal text-slate-400">(dashed line is your target)</span></p>
              <Bars rows={r.days} pick={(d) => d.protein} target={Number(profile.proteinTarget)} label="Protein" color="#C8FF00" />
            </div>
            <div className={card}>
              <p className="text-sm font-bold text-white mb-1">Calories per day</p>
              <Bars rows={r.days} pick={(d) => d.calories} target={Number(profile.calorieTarget)} label="Calories" color="#38bdf8" />
            </div>
            <div className={card}>
              <p className="text-sm font-bold text-white mb-1">Steps per day</p>
              <Bars rows={r.days} pick={(d) => d.steps} target={Number(profile.stepGoal)} label="Steps" color="#34d399" />
            </div>
            <div className={card}>
              <p className="text-sm font-bold text-white mb-2">Workout days</p>
              <div className="flex flex-wrap gap-1.5" role="img" aria-label="Workout days">
                {r.days.map((d) => <span key={d.date} title={d.date} className={`h-5 ${period === 7 ? 'w-8' : 'w-4'} rounded ${d.trained ? 'bg-emerald-500' : 'bg-slate-800'}`} />)}
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">Green = at least one exercise ticked. Only ticked exercises count.</p>
            </div>
            {r.weightStart && r.weightEnd && r.weightStart !== r.weightEnd ? (
              <div className={card}><p className="text-sm font-bold text-white">Weight</p><p className="text-sm text-slate-300">{r.weightStart} kg to {r.weightEnd} kg ({r.weightEnd > r.weightStart ? '+' : ''}{Math.round((r.weightEnd - r.weightStart) * 10) / 10} kg)</p></div>
            ) : null}

            <div className={card}>
              <p className="text-sm font-bold text-white mb-2">What the numbers say</p>
              <ul className="space-y-2">
                {r.tips.map((t, i) => (
                  <li key={i} className="flex gap-2 text-sm"><span className={`shrink-0 font-bold ${t.tone === 'good' ? 'text-emerald-400' : 'text-amber-300'}`}>{t.tone === 'good' ? '✓' : '!'}</span><span className="text-slate-200">{t.text}</span></li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <p className="text-[11px] uppercase tracking-wide text-emerald-300">Focus for next {word}</p>
              <p className="text-base font-bold text-white">{r.focus}</p>
            </div>
            <button onClick={() => copyText(text()).then((ok) => setNote(ok ? 'Report copied. Paste it in any chat.' : 'Could not copy.'))} className="flex items-center gap-1.5 text-xs text-emerald-400"><Copy className="w-3.5 h-3.5" />Copy report as text</button>
            {note && <p className="text-xs text-slate-400">{note}</p>}
            <p className="text-[11px] text-slate-500">Built from what you logged on this phone. Days you did not log are left out of averages. General guidance, not medical advice.</p>
          </>
        )}
      </div>
    </div>
  );
}
