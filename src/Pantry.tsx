import React, { useRef, useState } from 'react';
import { Camera, ChefHat, Loader2, Plus, X } from 'lucide-react';
import { callAI } from './cloud';
import { shrink } from './training';
import { QUICK_ITEMS, offlineIdeas, type Idea } from './pantry';
import type { Diet } from './macros';

const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };

export default function Pantry({ diet, proteinLeft, withConsent, onLog }: { diet: Diet; proteinLeft: number; withConsent: (run: () => void) => void; onLog: (i: Idea) => void }) {
  const [items, setItemsRaw] = useState<string[]>(() => read('profit_pantry', []));
  const setItems = (v: string[]) => { setItemsRaw(v); try { localStorage.setItem('profit_pantry', JSON.stringify(v)); } catch { /* ignore */ } };
  const [text, setText] = useState('');
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const add = (names: string[]) => {
    const next = [...items];
    for (const n of names.map((x) => x.trim().slice(0, 40)).filter(Boolean)) if (!next.some((i) => i.toLowerCase() === n.toLowerCase())) next.push(n);
    setItems(next.slice(0, 40));
  };
  const submitText = (e: React.FormEvent) => { e.preventDefault(); add(text.split(',')); setText(''); };

  const quick = () => {
    setNote(items.length ? '' : 'Add what you have first.');
    const found = offlineIdeas(items, diet);
    setIdeas(found);
    if (items.length && !found.length) setNote('No built-in idea matches yet. Add a protein such as eggs, paneer, dal, soya, chicken, tofu or curd.');
    else if (found.length) setNote('Built-in high-protein ideas, matched to your list.');
  };

  const ask = (image?: string) => withConsent(async () => {
    setBusy(true);
    setNote('');
    try {
      const r = await callAI({ kind: 'pantry', items, diet, proteinLeft: Math.max(0, Math.round(proteinLeft)), ...(image ? { image, mime: 'image/jpeg' } : {}) });
      const res = r.result || {};
      if (Array.isArray(res.ingredients)) add(res.ingredients.map(String));
      setIdeas(Array.isArray(res.meals) ? res.meals : []);
      setNote(res.meals?.length ? `AI ideas. ${r.remaining} AI requests left today.` : 'The AI found no meals. Add more ingredients.');
    } catch (e: any) {
      const local = offlineIdeas(items, diet);
      setIdeas(local);
      setNote(`${e?.message || 'AI is unavailable.'}${local.length ? ' Showing built-in ideas instead.' : image ? ' Type your ingredients instead.' : ''}`);
    } finally {
      setBusy(false);
    }
  });

  const onPhoto = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return setNote('Please choose a photo.');
    try { ask((await shrink(f)).split(',')[1]); } catch { setNote('Could not read that photo. Try another one.'); }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
      <h2 className="text-lg font-bold text-white flex items-center gap-2"><ChefHat className="w-5 h-5 text-emerald-400" />What can I cook?</h2>
      <p className="text-xs text-slate-400">Photograph your ingredients, or type what you have. You get high-protein meals you can make{proteinLeft > 0 ? `. You have about ${Math.round(proteinLeft)} g of protein left today` : ''}.</p>

      <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      <button onClick={() => file.current?.click()} disabled={busy} className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-full text-sm disabled:opacity-60">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}Photo of my ingredients
      </button>

      <form onSubmit={submitText} className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type items, e.g. eggs, paneer, rice" aria-label="Ingredient" className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500" />
        <button aria-label="Add" className="bg-slate-800 border border-slate-700 text-emerald-400 rounded-xl px-3"><Plus className="w-5 h-5" /></button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_ITEMS.filter((q) => !items.some((i) => i.toLowerCase() === q.toLowerCase())).slice(0, 12).map((q) => (
          <button key={q} onClick={() => add([q])} className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">+ {q}</button>
        ))}
      </div>

      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {items.map((i) => (
            <span key={i} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              {i}<button aria-label={`Remove ${i}`} onClick={() => setItems(items.filter((x) => x !== i))}><X className="w-3 h-3" /></button>
            </span>
          ))}
          <button onClick={() => { setItems([]); setIdeas([]); setNote(''); }} className="text-xs text-slate-400 underline px-1">Clear</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => ask()} disabled={busy || !items.length} className="bg-slate-800 border border-emerald-500/40 text-emerald-300 font-semibold py-2.5 rounded-full text-sm disabled:opacity-50">Suggest with AI</button>
        <button onClick={quick} disabled={busy} className="bg-slate-800 border border-slate-700 text-white font-semibold py-2.5 rounded-full text-sm">Quick ideas</button>
      </div>
      {note && <p role="status" className="text-xs text-amber-300">{note}</p>}

      <div className="space-y-3">
        {ideas.map((m, idx) => (
          <div key={m.title + idx} className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold text-white">{m.title}</p>
                <p className="text-xs text-slate-400">{m.minutes} min · {m.calories} kcal · C {m.carbs}g · F {m.fats}g</p>
              </div>
              <span className="text-emerald-400 font-extrabold whitespace-nowrap">{m.protein}g protein</span>
            </div>
            {m.why && <p className="text-xs text-slate-300 mt-1">{m.why}</p>}
            <p className="text-xs text-slate-300 mt-2">Uses: <span className="text-emerald-300">{(m.uses || []).join(', ') || 'your items'}</span>{m.missing?.length ? <> · Nice to add: <span className="text-slate-400">{m.missing.join(', ')}</span></> : null}</p>
            {open === idx && <ol className="text-xs text-slate-300 list-decimal pl-5 mt-2 space-y-1">{(m.steps || []).map((s, i) => <li key={i}>{s}</li>)}</ol>}
            <div className="flex gap-2 mt-3">
              <button onClick={() => setOpen(open === idx ? null : idx)} className="flex-1 bg-slate-800 text-slate-200 text-xs font-semibold py-2 rounded-full">{open === idx ? 'Hide steps' : 'How to cook'}</button>
              <button onClick={() => onLog(m)} className="flex-1 bg-emerald-500 text-slate-950 text-xs font-bold py-2 rounded-full">Log this meal</button>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-500">Calories and protein are estimates for one serving.</p>
    </div>
  );
}
