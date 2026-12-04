-- 016: per-committee reset no longer saves an archive. Safe to re-run.
drop function if exists public.admin_reset_committee(uuid, text, boolean);
create or replace function public.admin_reset_committee(p_committee uuid, p_wipe_roster boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  if not public.is_high_command() then raise exception 'Only High Command or an advisor can reset a committee'; end if;
  select name into v_name from public.committees where id = p_committee;
  if v_name is null then raise exception 'Committee not found'; end if;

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
end $$;
grant execute on function public.admin_reset_committee(uuid, boolean) to authenticated;
