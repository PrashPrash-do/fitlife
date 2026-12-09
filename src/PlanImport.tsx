import React, { useRef, useState } from 'react';
import { Camera, Loader2, ShieldCheck, X } from 'lucide-react';
import { importPlan, type PlanResult } from './plan';
import { shrink } from './training';

const field = 'bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500';

// Upload screenshots (or type) of a workout and/or meal plan. The AI turns them into a plan you can edit.
export default function PlanImport({ diet, withConsent, onResult, onClose }: { diet: string; withConsent: (run: () => void) => void; onResult: (r: PlanResult) => void; onClose: () => void }) {
  const [images, setImages] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setErr('');
    const next = [...images];
    for (const f of Array.from(files).slice(0, 8 - next.length)) {
      if (!f.type.startsWith('image/')) { setErr('Please choose screenshots or photos only.'); continue; }
      try { next.push(await shrink(f)); } catch { setErr('One image could not be read.'); }
    }
    setImages(next.slice(0, 8));
  };

  const run = () => withConsent(async () => {
    setBusy(true); setErr('');
    try {
      const r = await importPlan(images.map((d) => d.split(',')[1]), typed, diet);
      if (r.notAPlan) setErr('I could not find a workout or meal plan in that. Try clearer screenshots, or type it in.');
      else onResult(r);
    } catch (e: any) {
      setErr(e?.message || 'The AI could not read that. Try again.');
    } finally { setBusy(false); }
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-bold text-white">Import a plan</h3>
          <button aria-label="Close" onClick={onClose} className="text-slate-400"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-sm text-slate-300">Upload screenshots of a workout routine and/or an eating plan (up to 8), or type it. The AI reads them and builds your plan. You can edit it afterwards.</p>
        <div className="grid grid-cols-4 gap-2">
          {images.map((d, i) => (
            <div key={i} className="relative">
              <img src={d} alt={`Screenshot ${i + 1}`} className="h-16 w-full object-cover rounded-lg bg-slate-950" />
              <button aria-label="Remove screenshot" onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute -top-1 -right-1 bg-slate-800 rounded-full p-0.5"><X className="w-3 h-3" /></button>
            </div>
          ))}
          {images.length < 8 && (
            <button onClick={() => file.current?.click()} className="h-16 rounded-lg border border-dashed border-slate-600 text-slate-400 flex items-center justify-center"><Camera className="w-5 h-5" /></button>
          )}
        </div>
        <input ref={file} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        <textarea value={typed} onChange={(e) => setTyped(e.target.value.slice(0, 4000))} rows={4} placeholder="Or type it. Example: Mon chest 4 exercises, Wed back, Fri legs. Breakfast eggs and oats, lunch rice and dal..." className={`${field} w-full`} />
        <p className="text-[11px] text-slate-400 flex gap-1.5"><ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />Screenshots are sent once to read the plan and are not stored. Use plans you may use for yourself, and do not re-share other people's content. Uses 1 of your 20 daily AI requests.</p>
        {err && <p className="text-xs text-rose-300">{err}</p>}
        <button disabled={busy || (!images.length && !typed.trim())} onClick={run} className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm disabled:opacity-50 flex items-center justify-center gap-2">
          {busy ? <><Loader2 className="w-4 h-4 animate-spin" />Reading your plan…</> : 'Build my plan'}
        </button>
      </div>
    </div>
  );
}
