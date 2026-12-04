'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useLiveReload } from '@/lib/hooks';
import { ScheduleItem } from '@/lib/types';
import { Empty, Skeleton } from './ui';
import { useT } from '@/lib/i18n';

export const fmtTime = (t: string | null) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
export const fmtDay = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

export const KIND_STYLE: Record<ScheduleItem['kind'], string> = {
  session: 'border-l-brand',
  break: 'border-l-slate-300 bg-slate-50',
  ceremony: 'border-l-amber-500',
  other: 'border-l-slate-500',
};

export function useSchedule() {
  const [items, setItems] = useState<ScheduleItem[] | null>(null);
  useLiveReload(['schedule_items'], async () => {
    const { data } = await supabase().from('schedule_items').select('*').order('day').order('start_time');
    setItems((data || []) as ScheduleItem[]);
  });
  return items;
}

export function ScheduleView() {
  const items = useSchedule();
  const t = useT();
  if (!items) return <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (!items.length) return <Empty>{t('The schedule has not been published yet.')}</Empty>;
  const days = Array.from(new Set(items.map((i) => i.day)));
  const today = new Date().toLocaleDateString('en-CA');
  return (
    <div className="space-y-6">
      {days.map((d) => (
        <section key={d}>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-slate-500">
            {fmtDay(d)}{d === today ? ` · ${t('Today')}` : ''}
          </h2>
          <ul className="space-y-2">
            {items.filter((i) => i.day === d).map((i) => (
              <li key={i.id} className={`card flex flex-col gap-x-6 gap-y-1 sm:flex-row border-l-4 py-3 ${KIND_STYLE[i.kind] || ''}`}>
                <div className="w-full shrink-0 whitespace-nowrap font-bold tabular-nums text-slate-900 sm:w-56">
                  {fmtTime(i.start_time)}{i.end_time ? ` – ${fmtTime(i.end_time)}` : ''}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-slate-900">{i.title}</div>
                  {i.location && <div className="text-sm text-slate-600">{i.location}</div>}
                  {i.notes && <div className="mt-1 whitespace-pre-line text-sm text-slate-500">{i.notes}</div>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
