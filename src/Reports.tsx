import React, { useRef, useState } from 'react';
import { AlertTriangle, FileText, Loader2, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { callAI } from './cloud';
import type { Diet } from './macros';

type Marker = { name: string; value: string; unit?: string; range?: string; status: 'low' | 'normal' | 'high' | 'borderline'; meaning: string };
type Result = { notAReport?: boolean; summary: string; markers: Marker[]; improvements: { marker: string; foods: string[]; habits: string[] }[]; seeDoctor: boolean; seeDoctorReason: string };
type Saved = { id: string; date: string; result: Result };

const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const CHIP: Record<string, string> = {
  low: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  borderline: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  normal: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
};

// Lab reports have small print, so keep more detail than a food photo.
async function prepare(f: File): Promise<{ data: string; mime: string }> {
  if (f.type === 'application/pdf') {
    if (f.size > 3_400_000) throw new Error('That PDF is too big. Use a photo, or a PDF under 3 MB.');
    const buf = new Uint8Array(await f.arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { data: btoa(bin), mime: 'application/pdf' };
  }
  if (!f.type.startsWith('image/')) throw new Error('Choose a photo or a PDF.');
  const img = await createImageBitmap(f);
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return { data: c.toDataURL('image/jpeg', 0.85).split(',')[1], mime: 'image/jpeg' };
}

const GUIDE: [string, string, string][] = [
  ['Low iron or hemoglobin', 'Ragi, spinach and other greens, dates, jaggery, lentils, chickpeas, rajma, eggs, chicken or fish.', 'Add a vitamin C food (lemon, amla, orange) to the meal. Keep tea and coffee away from meals.'],
  ['Low vitamin B12', 'Milk, curd, paneer, eggs, fish, chicken. Fortified foods if vegan.', 'Vegans and many vegetarians need a doctor-guided supplement. Ask before buying one.'],
  ['Low vitamin D', 'Egg yolk, fatty fish, fortified milk, mushrooms.', '15-30 minutes of midday sun on arms and legs on most days. Ask your doctor before taking a supplement.'],
  ['Low folate', 'Green leafy vegetables, dals, chickpeas, citrus fruit, sprouts.', 'Do not overcook greens.'],
  ['High cholesterol or triglycerides', 'Oats, barley, nuts, flax or chia, fish, plenty of vegetables and fruit.', 'Cut fried food, bakery items and sugary drinks. Walk 30 minutes a day and lift weights.'],
  ['High blood sugar or HbA1c', 'Millets, whole grains, dals, vegetables. Pair carbs with protein and fibre.', 'Walk 10-15 minutes after meals. Sleep 7-8 hours. Needs a doctor review.'],
  ['High uric acid', 'Plenty of water, low-fat dairy, vegetables, cherries.', 'Limit alcohol, sugary drinks, organ meat and red meat.'],
  ['Thyroid out of range', 'Iodised salt in normal amounts, enough protein, selenium from nuts and eggs.', 'Thyroid problems need a doctor. Food alone will not fix them.']
];

export default function Reports({ diet, withConsent }: { diet: Diet; withConsent: (run: () => void) => void }) {
  const [saved, setSavedRaw] = useState<Saved[]>(() => read('profit_reports', []));
  const setSaved = (v: Saved[]) => { setSavedRaw(v); try { localStorage.setItem('profit_reports', JSON.stringify(v)); } catch { /* ignore */ } };
  const [selected, setSelected] = useState<string | null>(() => read('profit_reports', [])[0]?.id ?? null);
  const [agreed, setAgreed] = useState(() => localStorage.getItem('profit_report_consent') === '1');
  const [askConsent, setAskConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const start = () => (agreed ? file.current?.click() : setAskConsent(true));
  const agree = () => { try { localStorage.setItem('profit_report_consent', '1'); } catch { /* ignore */ } setAgreed(true); setAskConsent(false); file.current?.click(); };

  const onFile = (f?: File) => {
    if (!f) return;
    setError('');
    withConsent(async () => {
      setBusy(true);
      try {
        const { data, mime } = await prepare(f);
        const r = await callAI({ kind: 'report', image: data, mime, diet });
        const result: Result = r.result;
        if (result.notAReport || !result.markers?.length) { setError('That does not look like a lab report. Try a clearer photo of the results page.'); return; }
        const entry = { id: String(Date.now()), date: new Date().toISOString(), result };
        setSaved([entry, ...saved].slice(0, 10));
        setSelected(entry.id);
      } catch (e: any) {
        setError(e?.message || 'Could not read that report. Try a clearer photo.');
      } finally {
        setBusy(false);
      }
    });
  };

  const current = saved.find((s) => s.id === selected) || null;
  const res = current?.result;
  const out = res ? res.markers.filter((m) => m.status !== 'normal') : [];

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
        <h2 className="text-lg font-bold text-white flex items-center gap-2"><FileText className="w-5 h-5 text-emerald-400" />Health reports</h2>
        <p className="text-xs text-slate-400">Upload a blood test or other lab report (photo or PDF). The AI lists each result, flags what is low or high, and suggests foods and habits that can help.</p>
        <input ref={file} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <button onClick={start} disabled={busy} className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-full text-sm disabled:opacity-60">
          {busy ? <><Loader2 className="w-4 h-4 animate-spin" />Reading your report…</> : <><Upload className="w-4 h-4" />Upload a report</>}
        </button>
        {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
        <p className="text-[11px] text-slate-400 flex gap-1.5"><ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />The file is read once and not stored on our server. Results are kept only on this phone. Hide your name and ID before uploading if you can.</p>
      </div>

      {askConsent && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-bold text-white">Before you upload a health report</h3>
            <ul className="text-sm text-slate-300 list-disc pl-5 space-y-1.5">
              <li>Your report is sent through our server to Google's Gemini AI so it can be read.</li>
              <li>On Gemini's free tier, Google may use content to improve its products. If that worries you, do not upload.</li>
              <li>We do not keep the file. The results stay on this phone, and you can delete them any time.</li>
              <li>This is general information, not a diagnosis. It does not replace your doctor.</li>
            </ul>
            <button onClick={agree} className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm">I understand, continue</button>
            <button onClick={() => setAskConsent(false)} className="w-full bg-slate-800 text-slate-200 font-semibold py-2 rounded-xl text-xs">Not now</button>
          </div>
        </div>
      )}

      {res && current && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-white">Your report · {new Date(current.date).toLocaleDateString()}</h3>
            <button onClick={() => { const rest = saved.filter((s) => s.id !== current.id); setSaved(rest); setSelected(rest[0]?.id ?? null); }} aria-label="Delete this report" className="text-slate-400 hover:text-white p-1"><Trash2 className="w-4 h-4" /></button>
          </div>
          {saved.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {saved.map((s) => <button key={s.id} onClick={() => setSelected(s.id)} className={`text-xs px-2.5 py-1 rounded-full border ${s.id === selected ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{new Date(s.date).toLocaleDateString()}</button>)}
            </div>
          )}
          {res.seeDoctor && (
            <div role="alert" className="rounded-xl bg-amber-500/15 border border-amber-500/40 p-3 text-sm text-amber-200 flex gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0" /><div><p className="font-bold">Talk to a doctor</p><p>{res.seeDoctorReason || 'Some results are outside the normal range.'}</p></div>
            </div>
          )}
          <p className="text-sm text-slate-300">{res.summary}</p>

          <div className="space-y-2">
            {[...out, ...res.markers.filter((m) => m.status === 'normal')].map((m, i) => (
              <div key={m.name + i} className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-white text-sm">{m.name}</p>
                  <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${CHIP[m.status]}`}>{m.status}</span>
                </div>
                <p className="text-sm text-white mt-0.5">{m.value} {m.unit}<span className="text-xs text-slate-400">{m.range ? `  ·  range ${m.range}` : ''}</span></p>
                <p className="text-xs text-slate-400 mt-0.5">{m.meaning}</p>
              </div>
            ))}
          </div>

          {res.improvements.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-white">How to improve</h4>
              {res.improvements.map((im, i) => (
                <div key={im.marker + i} className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm">
                  <p className="font-semibold text-emerald-300">{im.marker}</p>
                  {im.foods.length > 0 && <p className="text-slate-300 mt-1"><b className="text-white">Foods:</b> {im.foods.join(', ')}</p>}
                  {im.habits.length > 0 && <p className="text-slate-300 mt-1"><b className="text-white">Habits:</b> {im.habits.join(', ')}</p>}
                </div>
              ))}
              <p className="text-[11px] text-slate-400">Ask your doctor before starting any supplement or medicine. If the AI misread a value, trust your report.</p>
            </div>
          )}
        </div>
      )}

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
        <h3 className="text-base font-bold text-white">If your report says low or high</h3>
        <p className="text-xs text-slate-400">General food guidance that works without AI. Not a substitute for medical advice.</p>
        {GUIDE.map(([t, food, tip]) => (
          <details key={t} className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-300">
            <summary className="font-semibold text-white cursor-pointer">{t}</summary>
            <p className="mt-2"><b className="text-white">Foods:</b> {food}</p>
            <p className="mt-1"><b className="text-white">Habits:</b> {tip}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
