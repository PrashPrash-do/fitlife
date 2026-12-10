import React, { useEffect, useRef, useState } from 'react';
import { macrosFor, searchBuiltIn, searchOnline, type FoodHit } from './foods';

type Filled = { calories: string; protein: string; carbs: string; fats: string; fiber: string };

// Name box with suggestions. Pick a food, set how much you ate, and calories/protein/carbs/fat fill in by themselves.
export default function FoodPicker({ name, onName, onFill }: { name: string; onName: (v: string) => void; onFill: (m: Filled) => void }) {
  const [hits, setHits] = useState<FoodHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<FoodHit | null>(null);
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState<'serving' | 'grams'>('serving');
  const [offline, setOffline] = useState(false);
  const seq = useRef(0);

  const apply = (h: FoodHit, q: string, u: 'serving' | 'grams') => {
    const n = Number(q);
    if (!(n > 0)) return;
    const grams = u === 'grams' ? n : n * h.servingG;
    const m = macrosFor(h, grams);
    onFill({ calories: String(m.calories), protein: String(m.protein), carbs: String(m.carbs), fats: String(m.fats), fiber: String(m.fiber) });
  };

  useEffect(() => {
    const q = name.trim();
    if (pick || q.length < 2) { setHits([]); setBusy(false); return; }
    const mine = ++seq.current;
    setHits(searchBuiltIn(q));
    setBusy(true);
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const online = await searchOnline(q, ctl.signal);
        if (mine !== seq.current) return;
        setOffline(false);
        setHits((prev) => [...prev.filter((x) => x.source === 'Built-in'), ...online]);
      } catch {
        if (mine === seq.current) setOffline(true);
      } finally {
        if (mine === seq.current) setBusy(false);
      }
    }, 500);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [name, pick]);

  const choose = (h: FoodHit) => {
    setPick(h); setOpen(false); setHits([]);
    const u = h.source === 'Built-in' ? 'serving' : 'grams';
    const q = h.source === 'Built-in' ? '1' : '100';
    setUnit(u); setQty(q);
    onName(h.name);
    apply(h, q, u);
  };

  return (
    <div className="relative">
      <input
        type="text"
        required
        placeholder="Type a food, e.g. egg roll, paneer, dal"
        value={name}
        onChange={(e) => { setPick(null); setOpen(true); onName(e.target.value); }}
        onFocus={() => setOpen(true)}
        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
        autoComplete="off"
      />
      {open && !pick && (hits.length > 0 || busy || offline) && (
        <div className="mt-1 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          {hits.map((h, i) => {
            const per = macrosFor(h, h.servingG);
            return (
              <button type="button" key={h.source + h.name + i} onClick={() => choose(h)} className="w-full text-left px-3 py-2 border-b border-slate-800/70 last:border-0 hover:bg-slate-900">
                <div className="text-sm text-white leading-snug">{h.name}</div>
                <div className="text-[11px] text-slate-400">{h.servingLabel} · {per.calories} kcal · {per.protein}P {per.carbs}C {per.fats}F · {h.source}</div>
              </button>
            );
          })}
          {busy && <div className="px-3 py-2 text-[11px] text-slate-500">Searching online databases…</div>}
          {!busy && offline && <div className="px-3 py-2 text-[11px] text-slate-500">Online search is not available now. Showing built-in foods only.</div>}
        </div>
      )}
      {pick && (
        <div className="mt-2 bg-slate-950 border border-emerald-500/30 rounded-xl p-3">
          <div className="text-[11px] text-emerald-400 mb-2">Filled from {pick.source}{pick.source === 'Built-in' ? ' (typical values, approximate)' : ''}. You can still edit the numbers below.</div>
          <div className="flex items-center gap-2">
            <input
              type="number" min="0" step="any" value={qty}
              onChange={(e) => { setQty(e.target.value); apply(pick, e.target.value, unit); }}
              className="w-20 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-sm text-white outline-none"
              aria-label="Amount"
            />
            <select
              value={unit}
              onChange={(e) => {
                const u = e.target.value as 'serving' | 'grams';
                const n = Number(qty) || 1;
                const q = u === 'grams' ? String(Math.round(n * pick.servingG)) : String(Math.round((n / pick.servingG) * 10) / 10);
                setUnit(u); setQty(q); apply(pick, q, u);
              }}
              className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-sm text-white outline-none"
            >
              <option value="serving">× {pick.servingLabel}</option>
              <option value="grams">grams</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
