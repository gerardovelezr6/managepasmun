'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { toast, toastError } from '@/lib/toast';
import { ScheduleItem } from '@/lib/types';
import { Empty, Field, Seg } from '../ui';
import { useDialog } from '../Dialogs';
import { fmtDay, fmtTime, useSchedule } from '../ScheduleView';

type Draft = { day: string; start_time: string; end_time: string; title: string; location: string; notes: string; kind: ScheduleItem['kind'] };
const blank = (day = ''): Draft => ({ day, start_time: '09:00', end_time: '', title: '', location: '', notes: '', kind: 'session' });

export function ScheduleEditor() {
  const items = useSchedule();
  const { confirm } = useDialog();
  const [d, setD] = useState<Draft>(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (d.end_time && d.end_time <= d.start_time) return toastError('The end time must be after the start time.');
    setBusy(true);
    const row = { day: d.day, start_time: d.start_time, end_time: d.end_time || null, title: d.title.trim(), location: d.location.trim(), notes: d.notes.trim(), kind: d.kind };
    const q = supabase().from('schedule_items');
    // Blocked writes come back as 0 rows, not errors, so always read the row back.
    const { data, error } = editing ? await q.update(row).eq('id', editing).select() : await q.insert(row).select();
    setBusy(false);
    if (error) return toastError(error);
    if (!data?.length) return toastError('Not saved. You may not have permission, or the item was deleted.');
    toast(editing ? 'Item updated' : 'Item added', 'success');
    setEditing(null);
    setD(blank(d.day)); // keep the day for quick entry
  }
  async function remove(i: ScheduleItem) {
    if (!(await confirm(`“${i.title}” disappears from every chair’s schedule.`, { title: 'Delete item', confirmLabel: 'Delete', danger: true }))) return;
    const { data, error } = await supabase().from('schedule_items').delete().eq('id', i.id).select();
    if (error) return toastError(error);
    if (!data?.length) toastError('Not deleted. You may not have permission.');
  }
  function edit(i: ScheduleItem) {
    setEditing(i.id);
    setD({ day: i.day, start_time: i.start_time.slice(0, 5), end_time: i.end_time?.slice(0, 5) || '', title: i.title, location: i.location, notes: i.notes, kind: i.kind });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const days = Array.from(new Set((items || []).map((i) => i.day)));
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form onSubmit={save} className="card h-fit space-y-3">
        <h3 className="font-bold">{editing ? 'Edit item' : 'Add to schedule'}</h3>
        <Field label="Date"><input type="date" required className="input" value={d.day} onChange={(e) => set({ day: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Starts"><input type="time" required className="input" value={d.start_time} onChange={(e) => set({ start_time: e.target.value })} /></Field>
          <Field label="Ends (optional)"><input type="time" className="input" value={d.end_time} onChange={(e) => set({ end_time: e.target.value })} /></Field>
        </div>
        <Field label="Title"><input required className="input" value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Location (optional)"><input className="input" value={d.location} onChange={(e) => set({ location: e.target.value })} /></Field>
        <Field label="Notes (optional)"><textarea className="input h-20" value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        <Field label="Type">
          <Seg<Draft['kind']> value={d.kind} onChange={(kind) => set({ kind })} options={[
            { value: 'session', label: 'Session' }, { value: 'break', label: 'Break' }, { value: 'ceremony', label: 'Ceremony' }, { value: 'other', label: 'Other' },
          ]} />
        </Field>
        <div className="flex gap-2">
          <button className="btn btn-primary" disabled={busy}>{editing ? 'Save changes' : 'Add'}</button>
          {editing && <button type="button" className="btn btn-secondary" onClick={() => { setEditing(null); setD(blank(d.day)); }}>Cancel</button>}
        </div>
      </form>
      <div className="space-y-5 lg:col-span-2">
        {items && !items.length && <Empty>No items yet. Chairs see this page as soon as you add the first one.</Empty>}
        {days.map((day) => (
          <section key={day}>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-slate-500">{fmtDay(day)}</h3>
            <ul className="space-y-2">
              {items!.filter((i) => i.day === day).map((i) => (
                <li key={i.id} className="card flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <div className="font-bold">{i.title} <span className="ml-1 text-xs font-semibold uppercase text-slate-400">{i.kind}</span></div>
                    <div className="text-sm text-slate-600 tabular-nums">{fmtTime(i.start_time)}{i.end_time ? ` – ${fmtTime(i.end_time)}` : ''}{i.location ? ` · ${i.location}` : ''}</div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn btn-secondary btn-sm" onClick={() => edit(i)}>Edit</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => remove(i)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
