-- 013: advisor-changeable access code, last-seen tracking, chair live-view switch, per-committee reset.
-- Additive and safe to re-run.

-- Website access code. Row-level security with no policies = only the server (service role) can read or write it.
create table if not exists public.access_settings (
  id int primary key default 1 check (id = 1),
  code text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.access_settings (id, code) values (1, '') on conflict (id) do nothing;
alter table public.access_settings enable row level security;

-- Last time someone was actually connected (not just when they signed in).
alter table public.profiles add column if not exists last_seen_at timestamptz;
create or replace function public.touch_last_seen() returns void
language sql security definer set search_path = public as $$
  update public.profiles set last_seen_at = now() where id = auth.uid();
$$;
grant execute on function public.touch_last_seen() to authenticated;

-- High Command switch: may chairs open the live view of committees they do not chair?
alter table public.settings add column if not exists chairs_view_others boolean not null default false;

-- Resets one committee: live session data only (a full archive is saved first). Optionally clears the roster too.
create or replace function public.admin_reset_committee(p_committee uuid, p_label text default '', p_wipe_roster boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_name text;
begin
  if not public.is_high_command() then raise exception 'Only High Command or an advisor can reset a committee'; end if;
  select name into v_name from public.committees where id = p_committee;
  if v_name is null then raise exception 'Committee not found'; end if;
  v_id := public.admin_create_archive(coalesce(nullif(trim(p_label), ''), 'Before resetting ' || v_name));

  delete from public.vote_records where committee_id = p_committee;
  delete from public.votes where committee_id = p_committee;
  delete from public.events where committee_id = p_committee;
  delete from public.speakers_list where committee_id = p_committee;
  delete from public.participation_entries where committee_id = p_committee;
  delete from public.participation_notes where committee_id = p_committee;
  delete from public.warnings where committee_id = p_committee;
  delete from public.delegate_absences where committee_id = p_committee;
  delete from public.awards where committee_id = p_committee;
  delete from public.session_attendance where committee_id = p_committee;

  update public.committee_state set
    status = 'not_started', mode = 'formal', current_speaker_id = null, current_session_id = null,
    speaker_timer = '{"duration_ms":0,"remaining_ms":0,"running":false,"started_at":null}',
    caucus_timer = '{"duration_ms":0,"remaining_ms":0,"running":false,"started_at":null}',
    caucus_topic = null, caucus_speaking_sec = null, unmod_speaking = false, session_started_at = null, updated_at = now()
  where committee_id = p_committee;
  delete from public.sessions where committee_id = p_committee;

  if p_wipe_roster then
    delete from public.delegates where committee_id = p_committee;
  else
    update public.delegates set attendance = 'absent' where committee_id = p_committee;
  end if;
  return v_id;
end $$;
grant execute on function public.admin_reset_committee(uuid, text, boolean) to authenticated;
