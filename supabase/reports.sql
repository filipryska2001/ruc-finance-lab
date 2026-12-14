-- RUC Finance Lab: "Report a mistake" inbox and keep-alive.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run. Safe to run again.
--
-- What is stored: where the report came from (lecture / exercise / exam problem and the random seed,
-- so the exact numbers can be rebuilt), the kind of problem and the student's own short text.
-- No name, no email, no IP address. Read the reports in Table Editor -> rfl_reports.
--
-- Row level security is on with NO policies, so the public key cannot read or change the table.
-- The site can only call rfl_report(), which checks the input and limits how much can be sent:
--   * text at most 1000 characters, place at most 200
--   * at most 40 reports per hour and 300 per day for the whole site
-- rfl_ping() does nothing but answer 'ok'. A weekly GitHub Action calls it so the free project
-- is never idle long enough to be paused.

create table if not exists public.rfl_reports (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  place       text not null,
  seed        bigint,
  kind        text not null,
  message     text not null default '',
  page        text,
  done        boolean not null default false
);
create index if not exists rfl_reports_created_idx on public.rfl_reports (created_at);
alter table public.rfl_reports enable row level security;
revoke all on public.rfl_reports from anon, authenticated;

drop function if exists public.rfl_report(text, bigint, text, text, text);
drop function if exists public.rfl_report(text, bigint, text, text, text, text); -- spam-guard.sql version: run spam-guard.sql again after this file
create function public.rfl_report(p_place text, p_seed bigint, p_kind text, p_message text, p_page text default null)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_place text := left(btrim(coalesce(p_place, '')), 200);
  v_msg text := btrim(coalesce(p_message, ''));
begin
  if v_place = '' then raise exception 'bad_report' using errcode = 'P0001'; end if;
  if p_kind is null or p_kind not in ('wrong_answer', 'unclear', 'broken', 'other') then
    raise exception 'bad_report' using errcode = 'P0001';
  end if;
  if char_length(v_msg) > 1000 then raise exception 'too_long' using errcode = 'P0001'; end if;
  if (select count(*) from public.rfl_reports where created_at > now() - interval '1 hour') >= 40
     or (select count(*) from public.rfl_reports where created_at > now() - interval '1 day') >= 300 then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  insert into public.rfl_reports (place, seed, kind, message, page)
  values (v_place, p_seed, p_kind, v_msg, left(p_page, 200));
  return json_build_object('ok', true);
end $$;

create or replace function public.rfl_ping() returns text
language sql stable security definer set search_path = '' as $$
  select 'ok'::text
$$;

revoke execute on function public.rfl_report(text, bigint, text, text, text), public.rfl_ping() from public;
grant execute on function public.rfl_report(text, bigint, text, text, text), public.rfl_ping() to anon, authenticated;
