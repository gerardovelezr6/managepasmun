'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';

// On-site replacements for the browser's confirm()/prompt() pop-ups.
interface Opts {
  title?: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
  input?: { label?: string; placeholder?: string; type?: 'text' | 'password'; allowEmpty?: boolean; initial?: string };
  checkbox?: string;
}
interface Result { ok: boolean; value: string; checked: boolean }
type Ask = (o: Opts) => Promise<Result>;

const Ctx = createContext<Ask | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ o: Opts; resolve: (r: Result) => void } | null>(null);
  const ask: Ask = useCallback((o) => new Promise((resolve) => setState({ o, resolve })), []);
  const close = (r: Result) => { state?.resolve(r); setState(null); };
  return (
    <Ctx.Provider value={ask}>
      {children}
      {state && <DialogBox key={Math.random()} o={state.o} onDone={close} />}
    </Ctx.Provider>
  );
}

function DialogBox({ o, onDone }: { o: Opts; onDone: (r: Result) => void }) {
  const t = useT();
  const [value, setValue] = useState(o.input?.initial || '');
  const [checked, setChecked] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const canOk = !o.input || o.input.allowEmpty || value.trim().length > 0;
  const cancel = () => onDone({ ok: false, value: '', checked: false });
  const ok = () => canOk && onDone({ ok: true, value, checked });
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && cancel()}>
      <form role="dialog" aria-modal="true" className="card w-full max-w-md space-y-4 shadow-xl" onSubmit={(e) => { e.preventDefault(); ok(); }}>
        {o.title && <h3 className="text-lg font-bold">{t(o.title)}</h3>}
        {o.message && <p className="whitespace-pre-line text-sm text-slate-600">{o.message}</p>}
        {o.input && (
          <label className="block space-y-1">
            {o.input.label && <span className="text-sm font-semibold">{o.input.label}</span>}
            <input ref={ref} type={o.input.type || 'text'} className="input" placeholder={o.input.placeholder} value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" />
          </label>
        )}
        {o.checkbox && (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            <span>{o.checkbox}</span>
          </label>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={cancel}>{t('Cancel')}</button>
          <button type="submit" disabled={!canOk} className={`btn ${o.danger ? 'bg-red-600 text-white hover:bg-red-700' : 'btn-primary'}`}>{t(o.confirmLabel || 'Confirm')}</button>
        </div>
      </form>
    </div>
  );
}

export function useDialog() {
  const ask = useContext(Ctx);
  if (!ask) throw new Error('DialogProvider missing');
  return {
    /** Resolves true when confirmed. */
    confirm: async (message: string, o: Omit<Opts, 'message' | 'input'> = {}) => (await ask({ ...o, message })).ok,
    /** Resolves the confirmed choice including the checkbox, or null when cancelled. */
    confirmWith: async (message: string, o: Omit<Opts, 'message' | 'input'>) => {
      const r = await ask({ ...o, message });
      return r.ok ? { checked: r.checked } : null;
    },
    /** Resolves the typed text, or null when cancelled. */
    prompt: async (label: string, o: Omit<Opts, 'input'> & { type?: 'text' | 'password'; allowEmpty?: boolean; placeholder?: string } = {}) => {
      const { type, allowEmpty, placeholder, ...rest } = o;
      const r = await ask({ ...rest, input: { label, type, allowEmpty, placeholder } });
      return r.ok ? r.value : null;
    },
  };
}
