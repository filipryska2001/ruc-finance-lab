-- RUC Finance Lab: opt-in leaderboard.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: it drops and recreates the functions, and keeps the data.
--
-- What is stored (and nothing else):
--   lb_players: a nickname, a hash of a random secret that only the student's browser knows,
--               the date the player joined and the time they last earned a point.
--   lb_points:  points per player per calendar month.
-- No email, no login, no IP address, no real name.
--
-- The browser never touches the tables directly. Row level security is on with NO policies, so the
-- public (publishable / anon) key cannot read or write them. Everything goes through the functions
-- below, which check every input on the server:
--   * nickname: 3-20 letters, digits, space . _ -, not offensive, not taken
--   * points:   1 to 3 per call, at least 8 seconds apart, at most 150 per day per player
--   * new players: at most 60 per hour for the whole site (stops mass sign-ups by a script)
--   * players who have not earned a point for 12 months are deleted automatically
--
-- Monthly board: points earned this calendar month (Danish time). It starts at zero on the 1st.
-- All-time board: all points ever earned. It is never reset.

create table if not exists public.lb_players (
  id          uuid primary key default gen_random_uuid(),
  token_hash  text not null unique,
  nickname    text not null,
  created_at  timestamptz not null default now(),
  last_at     timestamptz,
  day         date,
  day_points  int not null default 0
);
create unique index if not exists lb_players_nick_idx on public.lb_players (lower(nickname));
create index if not exists lb_players_created_idx on public.lb_players (created_at);

create table if not exists public.lb_points (
  player_id uuid not null references public.lb_players (id) on delete cascade,
  month     date not null,
  points    int  not null default 0 check (points >= 0),
  primary key (player_id, month)
);
create index if not exists lb_points_month_idx on public.lb_points (month, points desc);

alter table public.lb_players enable row level security;
alter table public.lb_points  enable row level security;
revoke all on public.lb_players, public.lb_points from anon, authenticated;

-- ---------- helpers (not callable from the browser) ----------

create or replace function public.lb_hash(p_token text) returns text
language sql immutable set search_path = '' as $$
  select encode(pg_catalog.sha256(convert_to(p_token, 'UTF8')), 'hex')
$$;

create or replace function public.lb_today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Copenhagen')::date
$$;

create or replace function public.lb_check_token(p_token text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32,64}$' then
    raise exception 'bad_token' using errcode = 'P0001';
  end if;
end $$;

-- Returns the cleaned nickname, or raises bad_nick / rude_nick.
create or replace function public.lb_clean_nick(p_nick text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := regexp_replace(btrim(coalesce(p_nick, '')), '\s+', ' ', 'g');
  flat text;
  w text;
begin
  if char_length(v) < 3 or char_length(v) > 20
     or v !~ '^[A-Za-z0-9ÆØÅæøåÄÖÜäöüÉéÈè][A-Za-z0-9ÆØÅæøåÄÖÜäöüÉéÈè ._-]*$' then
    raise exception 'bad_nick' using errcode = 'P0001';
  end if;
  -- undo common tricks (sh1t, f.u.c.k, b1tch) before looking for bad words
  flat := translate(lower(v), '013457@$', 'oieastas');
  flat := regexp_replace(flat, '[^a-zæøåäöüéè]', '', 'g');
  -- bad words anywhere inside the name
  foreach w in array array[
    'fuck','shit','cunt','pussy','bitch','whore','slut','nigg','retard','hitler','porn','penis','vagina',
    'jizz','wank','twat','asshole','kusse','fisse','luder','røvhul','kælling','perker','neger','spast'
  ] loop
    if position(w in flat) > 0 then
      raise exception 'rude_nick' using errcode = 'P0001';
    end if;
  end loop;
  -- short words that are only a problem on their own (so "analyst" and "Dickens" are fine)
  if regexp_split_to_array(translate(lower(v), '013457@$', 'oieastas'), '[^a-zæøåäöüéè]+')
     && array['dick','cock','cum','anal','fag','rape','pik','idiot','sex','nazi','admin','moderator','official','support','staff'] then
    raise exception 'rude_nick' using errcode = 'P0001';
  end if;
  return v;
end $$;

-- ---------- functions the site calls ----------

drop function if exists public.lb_join(text, text);
drop function if exists public.lb_join(text, text, text); -- spam-guard.sql version: run spam-guard.sql again after this file
create function public.lb_join(p_token text, p_nick text) returns json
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
    if (select count(*) from public.lb_players where created_at > now() - interval '1 hour') >= 60 then
      raise exception 'busy' using errcode = 'P0001';
    end if;
    insert into public.lb_players (token_hash, nickname) values (public.lb_hash(p_token), v_nick);
  else
    update public.lb_players set nickname = v_nick where id = v_id;
  end if;
  return json_build_object('nickname', v_nick);
end $$;

drop function if exists public.lb_add(text, int);
create function public.lb_add(p_token text, p_points int default 1) returns json
language plpgsql security definer set search_path = '' as $$
declare
  p public.lb_players;
  v_today date := public.lb_today();
  v_month date := date_trunc('month', v_today)::date;
  v_n int;
begin
  perform public.lb_check_token(p_token);
  if p_points is null or p_points < 1 or p_points > 3 then
    raise exception 'bad_points' using errcode = 'P0001';
  end if;
  select * into p from public.lb_players where token_hash = public.lb_hash(p_token) for update;
  if not found then raise exception 'not_joined' using errcode = 'P0001'; end if;
  if p.last_at is not null and p.last_at > now() - interval '8 seconds' then
    raise exception 'too_fast' using errcode = 'P0001';
  end if;
  v_n := least(p_points, 150 - case when p.day = v_today then p.day_points else 0 end);
  if v_n <= 0 then raise exception 'day_cap' using errcode = 'P0001'; end if;

  update public.lb_players
     set last_at = now(),
         day = v_today,
         day_points = case when day = v_today then day_points else 0 end + v_n
   where id = p.id;
  insert into public.lb_points (player_id, month, points) values (p.id, v_month, v_n)
  on conflict (player_id, month) do update set points = public.lb_points.points + excluded.points;

  -- housekeeping: forget players who have been inactive for 12 months
  delete from public.lb_players
   where coalesce(last_at, created_at) < now() - interval '12 months';

  return json_build_object(
    'month', (select points from public.lb_points where player_id = p.id and month = v_month),
    'total', (select sum(points) from public.lb_points where player_id = p.id));
end $$;

drop function if exists public.lb_remove(text);
create function public.lb_remove(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lb_check_token(p_token);
  delete from public.lb_players where token_hash = public.lb_hash(p_token); -- points go with it (cascade)
  return json_build_object('removed', true);
end $$;

-- p_board: 'month' or 'all'. Returns the top 50, plus the caller's own row if they are further down.
drop function if exists public.lb_board(text, text);
create function public.lb_board(p_board text default 'month', p_token text default null) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_month date := date_trunc('month', public.lb_today())::date;
  v_me uuid;
  v_rows json;
begin
  if p_token is not null and p_token ~ '^[0-9a-f]{32,64}$' then
    select id into v_me from public.lb_players where token_hash = public.lb_hash(p_token);
  end if;
  with scores as (
    select pl.id, pl.nickname, sum(pt.points)::int as points, (pl.last_at at time zone 'Europe/Copenhagen')::date as last_day
      from public.lb_players pl
      join public.lb_points pt on pt.player_id = pl.id
     where p_board = 'all' or pt.month = v_month
     group by pl.id
    having sum(pt.points) > 0
  ), ranked as (
    select *, rank() over (order by points desc) as rnk,
           row_number() over (order by points desc, last_day asc, nickname) as rn
      from scores
  )
  select coalesce(json_agg(json_build_object(
           'rank', rnk, 'nickname', nickname, 'points', points, 'last', last_day, 'me', coalesce(id = v_me, false))
         order by rn), '[]'::json)
    into v_rows
    from ranked
   where rn <= 50 or id = v_me;
  return json_build_object(
    'board', p_board,
    'month', to_char(v_month, 'YYYY-MM'),
    'players', (select count(*) from public.lb_players),
    'rows', v_rows,
    'joined', v_me is not null);
end $$;

-- Only the four public functions can be called with the public key.
revoke execute on function public.lb_hash(text), public.lb_today(), public.lb_check_token(text),
  public.lb_clean_nick(text) from public, anon, authenticated;
revoke execute on function public.lb_join(text, text), public.lb_add(text, int),
  public.lb_remove(text), public.lb_board(text, text) from public;
grant execute on function public.lb_join(text, text), public.lb_add(text, int),
  public.lb_remove(text), public.lb_board(text, text) to anon, authenticated;
