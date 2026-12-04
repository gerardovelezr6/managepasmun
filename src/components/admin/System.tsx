'use client';
import { useDialog } from '../Dialogs';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { toast, toastError } from '@/lib/toast';
import { ArchiveRecord } from '@/lib/types';
import { useLiveReload } from '@/lib/hooks';
import { useAuth } from '../AuthProvider';
import { useSettings } from '../BrandProvider';
import { Empty, Field } from '../ui';

const CONFIRM_WORD = 'RESET';

export function System() {
  const { confirm: askConfirm } = useDialog();
  const { isAdvisor } = useAuth();
  const [archives, setArchives] = useState<ArchiveRecord[]>([]);
  const [label, setLabel] = useState('');
  const [wipe, setWipe] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const { settings, reload } = useSettings();
  const [code, setCode] = useState<string | null>(null);
  const [codeBusy, setCodeBusy] = useState(false);
  const [showCode, setShowCode] = useState(false);

  async function authHeader() {
    const { data } = await supabase().auth.getSession();
    return { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token}` };
  }
  useEffect(() => {
    if (!isAdvisor) return;
    authHeader().then((h) => fetch('/api/admin/access-code', { headers: h })).then((r) => r.json()).then((j) => setCode(j.code ?? '')).catch(() => setCode(''));
  }, [isAdvisor]);

  async function saveCode() {
    setCodeBusy(true);
    try {
      const res = await fetch('/api/admin/access-code', { method: 'PUT', headers: await authHeader(), body: JSON.stringify({ code }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not save the access code');
      toast('Access code changed. Everyone else will be asked for the new code.', 'success');
    } catch (e) {
      toastError(e);
    } finally {
      setCodeBusy(false);
    }
  }

  async function setChairsView(on: boolean) {
    const { data, error } = await supabase().from('settings').update({ chairs_view_others: on }).eq('id', 1).select('id');
    if (error) return toastError(error);
    if (!data?.length) return toastError(new Error('Nothing was saved: you may not have permission.'));
    reload();
    toast(on ? 'Chairs can now open the live view of other committees.' : 'Chairs can only open the live view of their own committees.', 'success');
  }

  const load = async () => {
    const { data } = await supabase().from('archive_records').select('id,label,counts,created_at').order('created_at', { ascending: false });
    setArchives((data || []) as ArchiveRecord[]);
  };
  useLiveReload([], load);

  async function archiveOnly() {
    setBusy(true);
    const { error } = await supabase().rpc('admin_create_archive', { p_label: label });
    setBusy(false);
    if (error) return toastError(error);
    toast('Archive saved. Nothing was deleted.', 'success');
    setLabel('');
    load();
  }

  async function reset() {
    if (confirm !== CONFIRM_WORD) return;
    setBusy(true);
    const { error } = await supabase().rpc('admin_reset_system', { p_label: label, p_wipe_structure: wipe });
    setBusy(false);
    if (error) return toastError(error);
    toast('System reset. A full archive was saved first.', 'success');
    setLabel('');
    setConfirm('');
    setWipe(false);
    load();
  }

  async function download(a: ArchiveRecord) {
    const { data, error } = await supabase().from('archive_records').select('snapshot').eq('id', a.id).single();
    if (error || !data) return toastError(error || 'Could not load archive');
    const blob = new Blob([JSON.stringify({ label: a.label, created_at: a.created_at, ...data.snapshot }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a');
    el.href = url;
    el.download = `${a.label.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'archive'}.json`;
    el.click();
    URL.revokeObjectURL(url);
  }

  async function removeArchive(a: ArchiveRecord) {
    if (!(await askConfirm(`Permanently delete the archive “${a.label}”? This cannot be undone.`, { title: 'Delete archive', confirmLabel: 'Delete', danger: true }))) return;
    const { error } = await supabase().from('archive_records').delete().eq('id', a.id);
    if (error) return toastError(error);
    load();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        {isAdvisor && (
          <div className="card space-y-3">
            <h3 className="font-bold">Website access code</h3>
            <p className="text-sm text-slate-600">The code everyone enters before they can open the site. Changing it signs every other device out of the site until they enter the new code.</p>
            {code === null ? (
              <div className="h-10 animate-pulse bg-slate-100" />
            ) : (
              <div className="flex flex-wrap gap-2">
                <input className="input max-w-xs flex-1 font-mono" type={showCode ? 'text' : 'password'} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" aria-label="Access code" />
                <button className="btn btn-secondary" onClick={() => setShowCode((v) => !v)}>{showCode ? 'Hide' : 'Show'}</button>
                <button className="btn btn-primary" disabled={codeBusy || code.trim().length < 4} onClick={saveCode}>{codeBusy ? 'Saving…' : 'Change code'}</button>
              </div>
            )}
          </div>
        )}
        <div className="card space-y-2">
          <h3 className="font-bold">Chairs and live views</h3>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={!!settings.chairs_view_others} onChange={(e) => setChairsView(e.target.checked)} />
            <span>Let chairs open the live view of committees they do not chair. When off, a chair only sees their own committees live.</span>
          </label>
        </div>
        <div className="card space-y-3">
          <h3 className="font-bold">Archive &amp; reset</h3>
          <p className="text-sm text-slate-600">
            Saves a full snapshot (committees, rosters, sessions and roll calls, speakers, motions, points, votes, participation grades, warnings, awards, announcements, document records) as an archive for future High Command teams. Then a reset clears the live session: attendance, sessions, speakers’ lists, motions, points, votes, grades, warnings, awards, announcements and timers. Accounts, branding and uploaded files are kept.
          </p>
          <Field label="Archive label"><input className="input" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
          <button className="btn btn-secondary" onClick={archiveOnly} disabled={busy}>Save archive only (no deletion)</button>
        </div>

        {isAdvisor ? (
        <div className="card space-y-3 border-red-200">
          <h3 className="font-bold text-red-700">Full administrative reset</h3>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={wipe} onChange={(e) => setWipe(e.target.checked)} />
            <span>Also delete committees, delegate rosters and chair assignments (start the next conference from a blank slate).</span>
          </label>
          <Field label={`Type ${CONFIRM_WORD} to confirm`}><input className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
          <button className="btn btn-danger w-full" disabled={busy || confirm !== CONFIRM_WORD} onClick={reset}>
            {busy ? 'Working…' : 'Archive everything and reset the system'}
          </button>
          <p className="text-xs text-slate-400">The archive is written first in the same database transaction. If it fails, nothing is deleted.</p>
        </div>
        ) : (
          <div className="card space-y-1 border-red-200">
            <h3 className="font-bold text-red-700">Full administrative reset</h3>
            <p className="text-sm text-slate-600">Only an advisor can run the full reset. Ask an advisor if the system needs to be cleared. You can still save an archive above.</p>
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="mb-3 font-bold">Archives ({archives.length})</h3>
        {archives.length === 0 ? <Empty>No archives yet.</Empty> : (
          <ul className="divide-y divide-slate-100">
            {archives.map((a) => (
              <li key={a.id} className="py-3">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{a.label}</div>
                    <div className="text-xs text-slate-500">{new Date(a.created_at).toLocaleString()}</div>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => download(a)}>Download JSON</button>
                  <button className="btn btn-ghost btn-sm text-red-600" onClick={() => removeArchive(a)}>Delete</button>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
                  {Object.entries(a.counts || {}).map(([k, v]) => <span key={k}>{k.replace(/_/g, ' ')}: <b>{String(v)}</b></span>)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
