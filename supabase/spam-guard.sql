-- Study Greenhouse: spam guard for joining the leaderboard and for "Report a mistake".
-- Run once in the Supabase dashboard AFTER leaderboard.sql and reports.sql:
-- SQL Editor -> New query -> paste -> Run. Safe to run again.
--
-- Two parts:
--   1. Limits per visitor (below).
--   2. An "I am human" check with Cloudflare Turnstile. It is only switched on once the Turnstile
--      SECRET key is saved in Supabase Vault under the name  turnstile_secret  (and the public site key
--      is in js/config.js). Until then this part does nothing. The secret key is never in this file.
--
-- Before this, joining and reporting only had limits for the whole site (60 new players and 40 reports
-- per hour). One person with a script could use those up and block everyone else for an hour.
-- Now each visitor also has their own small limit:
--   * at most 3 new players per hour from one internet address
--   * at most 6 reports per hour from one internet address
-- and the site-wide limits are raised (200 new players, 100 reports per hour), because they are now
-- only a last safety net.
--
-- Privacy: the internet (IP) address is never saved. Only a scrambled code (a keyed SHA-256 hash with a
-- random secret that never leaves the database) is kept, and only for one hour, then it is deleted.
-- The hash cannot be turned back into the address.

create table if not exists public.rl_secret (id int primary key default 1 check (id = 1), salt text not null);
insert into public.rl_secret (salt) values (encode(extensions.gen_random_bytes(32), 'hex')) on conflict do nothing;

create table if not exists public.rl_hits (
  who    text not null,
  action text not null,
  at     timestamptz not null default now()
);
create index if not exists rl_hits_idx on public.rl_hits (who, action, at);

alter table public.rl_secret enable row level security;
alter table public.rl_hits   enable row level security;
revoke all on public.rl_secret, public.rl_hits from anon, authenticated;

-- The visitor's address, as seen by Supabase's own proxy. cf-connecting-ip is set by Cloudflare in
-- front of Supabase and cannot be faked by the browser. Returns null if no address is found.
create or replace function public.rl_ip() returns text
language plpgsql stable set search_path = '' as $$
declare
  h json := nullif(current_setting('request.headers', true), '')::json;
begin
  if h is null then return null; end if;
  return nullif(btrim(coalesce(h->>'cf-connecting-ip', h->>'x-real-ip', '')), '');
end $$;

-- Raises 'slow_down' if this visitor already did p_action p_max times in the last hour.
create or replace function public.rl_check(p_action text, p_max int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_ip text := public.rl_ip();
  v_who text;
begin
  delete from public.rl_hits where at < now() - interval '1 hour';
  if v_ip is null then return; end if; -- no address: only the site-wide limits apply
  v_who := encode(extensions.hmac(v_ip, (select salt from public.rl_secret where id = 1), 'sha256'), 'hex');
  if (select count(*) from public.rl_hits where who = v_who and action = p_action) >= p_max then
    raise exception 'slow_down' using errcode = 'P0001';
  end if;
  insert into public.rl_hits (who, action) values (v_who, p_action);
end $$;

revoke execute on function public.rl_ip(), public.rl_check(text, int) from public, anon, authenticated;

-- Shows only WHICH header was found (never the address), so the setup can be checked from the site.
create or replace function public.rl_selftest() returns json
language plpgsql stable security definer set search_path = '' as $$
declare h json := nullif(current_setting('request.headers', true), '')::json;
begin
  return json_build_object(
    'cf', h->>'cf-connecting-ip' is not null,
    'real', h->>'x-real-ip' is not null,
    'xff', h->>'x-forwarded-for' is not null);
end $$;
revoke execute on function public.rl_selftest() from public;
grant execute on function public.rl_selftest() to anon, authenticated;

-- ---------- "I am human" check ----------
-- Asks Cloudflare whether the token from the Turnstile widget is real. Uses the http extension, which
-- waits for the answer (pg_net does not). If Cloudflare cannot be reached at all, the check is skipped,
-- so an outage at Cloudflare never blocks students; the per-visitor limits still apply.
create extension if not exists http with schema extensions;

create or replace function public.rl_human(p_captcha text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_secret text;
  v_res extensions.http_response;
begin
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'turnstile_secret' limit 1;
  if v_secret is null then return; end if; -- not switched on yet
  if p_captcha is null or char_length(p_captcha) < 10 or char_length(p_captcha) > 2048 then
    raise exception 'captcha' using errcode = 'P0001';
  end if;
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '6000');
    v_res := extensions.http_post(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      'secret=' || extensions.urlencode(v_secret) || '&response=' || extensions.urlencode(p_captcha),
      'application/x-www-form-urlencoded');
  exception when others then
    return; -- Cloudflare unreachable: do not block real students
  end;
  if v_res.status <> 200 then return; end if;
  if coalesce((v_res.content::json->>'success')::boolean, false) is not true then
    raise exception 'captcha' using errcode = 'P0001';
  end if;
end $$;
revoke execute on function public.rl_human(text) from public, anon, authenticated;

-- ---------- lb_join with a per-visitor limit for NEW players ----------
drop function if exists public.lb_join(text, text);
create or replace function public.lb_join(p_token text, p_nick text, p_captcha text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_nick text;
  v_id uuid;
begin
  perform public.lb_check_token(p_token);
  v_nick := public.lb_clean_nick(p_nick);
  select id into v_id from public.lb_players where token_hash = public.lb_hash(p_token);
  if exists (select 1 from public.lb_players
             where lower(nickname) = lower(v_nick) and id is distinct from v_id) then
    raise exception 'nick_taken' using errcode = 'P0001';
  end if;
  if v_id is null then
    perform public.rl_check('join', 3);
    perform public.rl_human(p_captcha);
    if (select count(*) from public.lb_players where created_at > now() - interval '1 hour') >= 200 then
      raise exception 'busy' using errcode = 'P0001';
    end if;
    insert into public.lb_players (token_hash, nickname) values (public.lb_hash(p_token), v_nick);
  else
    update public.lb_players set nickname = v_nick where id = v_id;
  end if;
  return json_build_object('nickname', v_nick);
end $$;

-- ---------- rfl_report with a per-visitor limit ----------
drop function if exists public.rfl_report(text, bigint, text, text, text);
create or replace function public.rfl_report(p_place text, p_seed bigint, p_kind text, p_message text, p_page text default null, p_captcha text default null)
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
  perform public.rl_check('report', 6);
  perform public.rl_human(p_captcha);
  if (select count(*) from public.rfl_reports where created_at > now() - interval '1 hour') >= 100
     or (select count(*) from public.rfl_reports where created_at > now() - interval '1 day') >= 300 then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  insert into public.rfl_reports (place, seed, kind, message, page)
  values (v_place, p_seed, p_kind, v_msg, left(p_page, 200));
  return json_build_object('ok', true);
end $$;

revoke execute on function public.lb_join(text, text, text), public.rfl_report(text, bigint, text, text, text, text) from public;
grant execute on function public.lb_join(text, text, text), public.rfl_report(text, bigint, text, text, text, text) to anon, authenticated;
