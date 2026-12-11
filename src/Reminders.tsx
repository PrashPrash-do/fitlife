import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { isNativeAndroid } from './health';
import { Reminder, applyReminders, loadReminders, saveReminders } from './reminders';

export default function Reminders({ notify }: { notify: (m: string) => void }) {
  const [list, setList] = useState<Reminder[]>(loadReminders);
  const native = isNativeAndroid();

  const change = async (id: string, patch: Partial<Reminder>) => {
    const next = list.map((r) => (r.id === id ? { ...r, ...patch } : r));
    setList(next);
    saveReminders(next);
    if (!native) return;
    const res = await applyReminders(next).catch(() => 'denied' as const);
    if (res === 'denied') {
      const back = next.map((r) => (r.id === id ? { ...r, on: false } : r));
      setList(back); saveReminders(back);
      notify('Allow notifications for ProFit AI in your phone settings to get reminders.');
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-4">
      <p className="text-sm font-bold text-white flex items-center gap-2 mb-1"><Bell className="w-4 h-4 text-emerald-400" />Reminders</p>
      <p className="text-[11px] text-slate-400 mb-2">{native ? 'A gentle nudge every day at the time you choose.' : 'Reminders work in the Android app.'}</p>
      <div className="space-y-2">
        {list.map((r) => (
          <label key={r.id} className="flex items-center gap-3 text-sm text-slate-200">
            <input type="checkbox" checked={r.on} disabled={!native} onChange={(e) => change(r.id, { on: e.target.checked })} className="w-4 h-4 accent-emerald-500" />
            <span className="flex-1">{r.label}</span>
            <input type="time" value={r.time} disabled={!native} onChange={(e) => e.target.value && change(r.id, { time: e.target.value })} className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white" />
          </label>
        ))}
      </div>
    </div>
  );
}
