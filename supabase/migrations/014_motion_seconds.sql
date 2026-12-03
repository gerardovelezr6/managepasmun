-- 014: "second the motion". Safe to re-run.
alter table public.events add column if not exists seconded boolean not null default false;
alter table public.events add column if not exists seconded_by uuid references public.delegates(id) on delete set null;
