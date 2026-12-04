'use client';
import { AppHeader } from '@/components/AppHeader';
import { RequireAuth } from '@/components/RequireAuth';
import { ScheduleView } from '@/components/ScheduleView';
import { useT } from '@/lib/i18n';

function Inner() {
  const t = useT();
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
      <div>
        <h1 className="page-title">{t('Conference schedule')}</h1>
        <p className="text-sm text-slate-500">{t('Set by High Command. Updates live.')}</p>
      </div>
      <ScheduleView />
    </main>
  );
}

export default function SchedulePage() {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <Inner />
      </RequireAuth>
    </>
  );
}
