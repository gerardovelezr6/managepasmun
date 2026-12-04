-- 015: conference schedule. Safe to re-run.
create table if not exists public.schedule_items (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  start_time time not null,
  end_time time,
  title text not null,
  location text not null default '',
  notes text not null default '',
  kind text not null default 'session',
  created_at timestamptz not null default now()
);
alter table public.schedule_items enable row level security;
drop policy if exists sched_read on public.schedule_items;
create policy sched_read on public.schedule_items for select using (auth.uid() is not null);
drop policy if exists sched_write on public.schedule_items;
create policy sched_write on public.schedule_items for all using (public.is_high_command()) with check (public.is_high_command());
alter table public.schedule_items replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.schedule_items;
exception when duplicate_object then null;
end $$;
