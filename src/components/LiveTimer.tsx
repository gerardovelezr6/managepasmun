'use client';
import { useTick } from '@/lib/hooks';
import { nowMs } from '@/lib/clock';
import { addTime, fmtMs, pauseTimer, remainingMs, resetTimer, startTimer } from '@/lib/timer';
import { TimerState } from '@/lib/types';
import { useT } from '@/lib/i18n';

export function LiveTimer({ timer, className = '', warnAtMs = 10_000 }: { timer: TimerState; className?: string; warnAtMs?: number }) {
  useTick(timer.running ? 200 : 1000);
  const ms = remainingMs(timer, nowMs());
  const expired = ms <= 0 && timer.duration_ms > 0;
  const warn = timer.running && ms <= warnAtMs;
  return (
    <span className={`tabular-nums ${expired ? 'text-red-500' : warn ? 'animate-pulseRing text-red-400' : ''} ${className}`}>{fmtMs(ms)}</span>
  );
}

// Chair-side timer with transport controls. `onChange` receives the next TimerState.
export function TimerPanel({
  label,
  timer,
  onChange,
  presetsSec = [],
  big = true,
}: {
  label: string;
  timer: TimerState;
  onChange: (t: TimerState) => void;
  presetsSec?: number[];
  big?: boolean;
}) {
  const t = useT();
  useTick(timer.running ? 200 : 1000);
  const now = nowMs();
  const ms = remainingMs(timer, now);
  const expired = ms <= 0 && timer.duration_ms > 0;
  return (
    <div className="border border-slate-800 bg-slate-900 p-5 text-white on-dark">
      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
        <span>{label}</span>
        <span className={expired ? 'text-red-300' : timer.running ? 'text-emerald-300' : ''}>{expired ? t('Time elapsed') : timer.running ? t('Running') : t('Paused')}</span>
      </div>
      <div className={`py-3 text-center font-extrabold tabular-nums tracking-tight ${big ? 'text-7xl' : 'text-5xl'} ${expired ? 'text-red-300' : timer.running && ms <= 10_000 ? 'text-red-300' : 'text-white'}`}>
        {fmtMs(ms)}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {timer.running ? (
          <button className="btn btn-sm !bg-white !text-slate-900 hover:!bg-slate-200" onClick={() => onChange(pauseTimer(timer, nowMs()))}>
            {t('Pause')}
          </button>
        ) : (
          <button className="btn btn-sm !bg-white !text-slate-900 hover:!bg-slate-200 disabled:opacity-40" disabled={timer.duration_ms <= 0} onClick={() => onChange(startTimer(timer, nowMs()))}>
            {ms > 0 && ms < timer.duration_ms ? t('Resume') : t('Start')}
          </button>
        )}
        {[
          { label: t('Reset'), run: () => onChange(resetTimer(timer)) },
          { label: '−15s', run: () => onChange(addTime(timer, -15_000, nowMs())) },
          { label: '+15s', run: () => onChange(addTime(timer, 15_000, nowMs())) },
        ].map((b) => (
          <button key={b.label} className="btn btn-sm !border !border-white/25 !bg-transparent !text-white hover:!bg-white/10" onClick={b.run}>{b.label}</button>
        ))}
      </div>
      {presetsSec.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 border-t border-white/10 pt-3">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">{t('Set')}</span>
          {presetsSec.map((s) => (
            <button key={s} className="border border-white/20 px-2.5 py-1 text-xs font-semibold text-slate-100 transition hover:border-white hover:bg-white hover:text-slate-900" onClick={() => onChange(resetTimer(timer, s * 1000))}>
              {s >= 60 && s % 60 === 0 ? `${s / 60}m` : `${s}s`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
