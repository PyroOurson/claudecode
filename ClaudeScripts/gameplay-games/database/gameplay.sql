-- Gameplay Games database: the one file for every Supabase project (a new empty project or production).
-- Safe to run any number of times. It never deletes or rewrites user data, apart from the one-time clean-ups in
-- the last section, each recorded in private.once_done so it runs once. Change this file only, and put the date
-- of the change at the top of the section you change.

-- ============================================================================
-- 2026-11-13 Base schema: accounts, games, friends, messages, parties, admin, analytics (rounds 1 to 19)
-- ============================================================================
create schema if not exists private;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists admin;
revoke all on schema private from public, anon, authenticated;
revoke all on schema admin from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.username_ok(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return private.username_issue(p_name, false) is null
    and p_name not in ('admin', 'administrator', 'gameplay', 'support', 'help', 'root', 'system', 'moderator', 'mod', 'staff', 'official', 'owner', 'null', 'undefined', 'guest', 'anonymous', 'everyone', 'nobody', 'me', 'you');
end;
$$;

create or replace function private.clean_text(p_text text, p_max integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(left(btrim(regexp_replace(regexp_replace(coalesce(p_text, ''), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), p_max), '');
$$;

create or replace function private.cap_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_col text := tg_argv[0];
  v_limit integer := tg_argv[1]::integer;
  v_key_col text := tg_argv[2];
  v_owner uuid := (to_jsonb(new) ->> v_owner_col)::uuid;
  v_exists boolean := false;
  v_count integer;
begin
  if v_key_col is not null then
    execute format('select exists (select 1 from %I.%I where %I = $1 and %I = $2)', tg_table_schema, tg_table_name, v_owner_col, v_key_col)
      into v_exists using v_owner, to_jsonb(new) ->> v_key_col;
    if v_exists then
      return new;
    end if;
  end if;
  execute format('select count(*) from %I.%I where %I = $1', tg_table_schema, tg_table_name, v_owner_col)
    into v_count using v_owner;
  if v_count >= v_limit then
    raise exception 'Too many rows in %', tg_table_name using errcode = '54000';
  end if;
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles drop constraint if exists profiles_username_check;
alter table public.profiles add constraint profiles_username_check check (username is null or (username ~ '^[a-z0-9_.]{3,20}$' and username !~ '^\.|\.$|\.\.' and username <> all (array['admin', 'administrator', 'gameplay', 'support', 'help', 'root', 'system', 'moderator', 'mod', 'staff', 'official', 'owner', 'null', 'undefined', 'guest', 'anonymous', 'everyone', 'nobody', 'me', 'you'])));
alter table public.profiles drop constraint if exists profiles_display_name_check;
alter table public.profiles add constraint profiles_display_name_check check (display_name is null or (char_length(display_name) between 1 and 32 and display_name !~ '[[:cntrl:]]'));
alter table public.profiles drop constraint if exists profiles_avatar_url_check;
alter table public.profiles add constraint profiles_avatar_url_check check (avatar_url is null or (char_length(avatar_url) <= 500 and avatar_url ~ '^https://'));
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.profiles add column if not exists locked boolean not null default false;
alter table public.profiles add column if not exists locked_reason text;
alter table public.profiles add column if not exists last_seen timestamptz;
alter table public.profiles add column if not exists last_lang text;
alter table public.profiles add column if not exists last_game text;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('user', 'admin', 'owner'));
alter table public.profiles drop constraint if exists profiles_locked_reason_check;
alter table public.profiles add constraint profiles_locked_reason_check check (locked_reason is null or char_length(locked_reason) <= 500);
alter table public.profiles drop constraint if exists profiles_last_lang_check;
alter table public.profiles add constraint profiles_last_lang_check check (last_lang is null or last_lang ~ '^[a-z]{2}$');
alter table public.profiles drop constraint if exists profiles_last_game_check;
alter table public.profiles add constraint profiles_last_game_check check (last_game is null or last_game ~ '^[a-z0-9][a-z0-9-]{0,39}$');
create index if not exists profiles_role_idx on public.profiles (role) where role <> 'user';

create unique index if not exists profiles_username_lower_key on public.profiles (lower(username));
create index if not exists profiles_username_prefix_idx on public.profiles (lower(username) text_pattern_ops) where username is not null;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text := private.clean_text(coalesce(v_meta ->> 'display_name', v_meta ->> 'full_name', v_meta ->> 'name'), 32);
  v_avatar text := coalesce(v_meta ->> 'avatar_url', v_meta ->> 'picture');
  v_user text := lower(v_meta ->> 'username');
begin
  if v_avatar is not null and (v_avatar !~ '^https://' or char_length(v_avatar) > 500) then
    v_avatar := null;
  end if;
  if not private.username_ok(v_user) then
    v_user := null;
  end if;
  begin
    insert into public.profiles (id, username, display_name, avatar_url)
    values (new.id, v_user, v_name, v_avatar)
    on conflict (id) do nothing;
  exception when unique_violation or check_violation then
    insert into public.profiles (id, display_name, avatar_url)
    values (new.id, v_name, v_avatar)
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

insert into public.profiles (id, display_name)
select u.id, private.clean_text(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'), 32)
from auth.users u
on conflict (id) do nothing;

create table if not exists public.game_stats (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game_id text not null,
  plays integer not null default 0,
  seconds_played double precision not null default 0,
  best_score double precision,
  best_better text not null default 'high',
  last_played timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

alter table public.game_stats drop constraint if exists game_stats_game_id_check;
alter table public.game_stats add constraint game_stats_game_id_check check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table public.game_stats drop constraint if exists game_stats_plays_check;
alter table public.game_stats add constraint game_stats_plays_check check (plays between 0 and 10000000);
alter table public.game_stats drop constraint if exists game_stats_seconds_check;
alter table public.game_stats add constraint game_stats_seconds_check check (seconds_played >= 0 and seconds_played <= 1000000000);
alter table public.game_stats drop constraint if exists game_stats_best_check;
alter table public.game_stats add constraint game_stats_best_check check (best_score is null or (best_score <> 'NaN'::double precision and abs(best_score) < 1e15));
alter table public.game_stats drop constraint if exists game_stats_better_check;
alter table public.game_stats add constraint game_stats_better_check check (best_better in ('high', 'low'));

create index if not exists game_stats_game_idx on public.game_stats (game_id);

drop trigger if exists game_stats_touch on public.game_stats;
create trigger game_stats_touch before update on public.game_stats
  for each row execute function private.touch_updated_at();
drop trigger if exists game_stats_cap on public.game_stats;
create trigger game_stats_cap before insert on public.game_stats
  for each row execute function private.cap_rows('user_id', '500', 'game_id');

create table if not exists private.sync_batches (
  user_id uuid not null references auth.users (id) on delete cascade,
  batch_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, batch_id)
);

create or replace function public.sync_game_stats(p_batch uuid default null, p_rows jsonb default '[]'::jsonb)
returns setof public.game_stats
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row jsonb;
  v_new integer := 0;
  v_plays integer;
  v_secs double precision;
  v_best double precision;
  v_better text;
  v_last timestamptz;
  v_prev timestamptz;
  v_budget double precision;
  v_pbudget integer := 20000;
  v_req double precision;
  v_take double precision;
  v_c record;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 300 then
    raise exception 'p_rows must be an array of at most 300 rows' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) > 0 then
    if p_batch is null then
      raise exception 'p_batch is required' using errcode = '22023';
    end if;
    perform private.rate_check('sync', 150, interval '10 minutes');
    select max(b.created_at) into v_prev from private.sync_batches b where b.user_id = v_uid;
    v_budget := case when v_prev is null then 604800 else least(604800, 3 * greatest(0, extract(epoch from (now() - v_prev))) + 3600) end;
    insert into private.sync_batches (user_id, batch_id) values (v_uid, p_batch) on conflict do nothing;
    get diagnostics v_new = row_count;
    if v_new = 1 then
      for v_c in select c.game_id, c.seconds from private.sync_carry c where c.user_id = v_uid order by c.game_id for update loop
        exit when v_budget <= 0;
        v_take := least(v_c.seconds, v_budget);
        v_budget := v_budget - v_take;
        insert into public.game_stats as s (user_id, game_id, plays, seconds_played) values (v_uid, v_c.game_id, 0, v_take)
          on conflict (user_id, game_id) do update set seconds_played = least(s.seconds_played + excluded.seconds_played, 1000000000);
        if v_c.seconds - v_take <= 0.5 then
          delete from private.sync_carry where user_id = v_uid and game_id = v_c.game_id;
        else
          update private.sync_carry set seconds = v_c.seconds - v_take where user_id = v_uid and game_id = v_c.game_id;
        end if;
      end loop;
      for v_row in select value from jsonb_array_elements(p_rows) loop
        continue when jsonb_typeof(v_row) <> 'object';
        continue when coalesce(v_row ->> 'game_id', '') !~ '^[a-z0-9][a-z0-9-]{0,39}$';
        v_plays := case when jsonb_typeof(v_row -> 'plays') = 'number' then floor(least(greatest((v_row ->> 'plays')::numeric, 0), 5000))::integer else 0 end;
        v_plays := least(v_plays, v_pbudget);
        v_pbudget := v_pbudget - v_plays;
        v_secs := case when jsonb_typeof(v_row -> 'seconds') = 'number' then least(greatest((v_row ->> 'seconds')::numeric, 0), 604800)::double precision else 0 end;
        v_req := v_secs;
        v_secs := least(v_secs, v_budget);
        v_budget := v_budget - v_secs;
        if v_req - v_secs > 0.5 then
          insert into private.sync_carry as c (user_id, game_id, seconds) values (v_uid, v_row ->> 'game_id', v_req - v_secs)
            on conflict (user_id, game_id) do update set seconds = least(c.seconds + excluded.seconds, 604800);
        end if;
        v_best := case when jsonb_typeof(v_row -> 'best') = 'number' and abs((v_row ->> 'best')::numeric) < 1e15 then (v_row ->> 'best')::double precision end;
        v_better := case when v_row ->> 'better' = 'low' then 'low' else 'high' end;
        v_last := case when jsonb_typeof(v_row -> 'last_played') = 'string' and (v_row ->> 'last_played') ~ '^\d{4}-\d{2}-\d{2}' then least(now(), (v_row ->> 'last_played')::timestamptz) end;
        continue when v_plays = 0 and v_secs = 0 and v_best is null and v_last is null;
        insert into public.game_stats as s (user_id, game_id, plays, seconds_played, best_score, best_better, last_played)
        values (v_uid, v_row ->> 'game_id', v_plays, v_secs, v_best, v_better, v_last)
        on conflict (user_id, game_id) do update set
          plays = least(s.plays + excluded.plays, 10000000),
          seconds_played = least(s.seconds_played + excluded.seconds_played, 1000000000),
          best_better = excluded.best_better,
          best_score = case
            when excluded.best_score is null then s.best_score
            when s.best_score is null then excluded.best_score
            when excluded.best_better = 'low' then least(s.best_score, excluded.best_score)
            else greatest(s.best_score, excluded.best_score)
          end,
          last_played = greatest(s.last_played, excluded.last_played);
      end loop;
    end if;
    if random() < 0.02 then
      delete from private.sync_batches where user_id = v_uid and created_at < now() - interval '60 days';
    end if;
  end if;
  return query select * from public.game_stats where user_id = v_uid order by game_id;
end;
$$;

create table if not exists public.game_saves (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

alter table public.game_saves drop constraint if exists game_saves_game_id_check;
alter table public.game_saves add constraint game_saves_game_id_check check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table public.game_saves drop constraint if exists game_saves_size_check;
alter table public.game_saves add constraint game_saves_size_check check (octet_length(data::text) <= 262144);

drop trigger if exists game_saves_touch_ins on public.game_saves;
create trigger game_saves_touch_ins before insert on public.game_saves
  for each row execute function private.touch_updated_at();
drop trigger if exists game_saves_touch on public.game_saves;
create trigger game_saves_touch before update on public.game_saves
  for each row execute function private.touch_updated_at();
drop trigger if exists game_saves_cap on public.game_saves;
create trigger game_saves_cap before insert on public.game_saves
  for each row execute function private.cap_rows('user_id', '200', 'game_id');

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  client_at timestamptz,
  session_id text not null,
  visitor_id text,
  user_id uuid references auth.users (id) on delete set null,
  event text not null,
  game_id text,
  props jsonb not null default '{}'::jsonb,
  device text
);

alter table public.analytics_events drop constraint if exists analytics_session_check;
alter table public.analytics_events add constraint analytics_session_check check (session_id ~ '^[a-z0-9]{4,40}$');
alter table public.analytics_events drop constraint if exists analytics_visitor_check;
alter table public.analytics_events add constraint analytics_visitor_check check (visitor_id is null or visitor_id ~ '^[a-z0-9]{4,40}$');
alter table public.analytics_events drop constraint if exists analytics_event_check;
alter table public.analytics_events add constraint analytics_event_check check (event ~ '^[a-z0-9_]{1,40}$');
alter table public.analytics_events drop constraint if exists analytics_game_check;
alter table public.analytics_events add constraint analytics_game_check check (game_id is null or game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table public.analytics_events drop constraint if exists analytics_props_check;
alter table public.analytics_events add constraint analytics_props_check check (jsonb_typeof(props) = 'object' and octet_length(props::text) <= 4096);
alter table public.analytics_events drop constraint if exists analytics_device_check;
alter table public.analytics_events add constraint analytics_device_check check (device is null or device in ('phone', 'tablet', 'desktop'));

create index if not exists analytics_created_idx on public.analytics_events (created_at);
create index if not exists analytics_event_created_idx on public.analytics_events (event, created_at);
create index if not exists analytics_game_idx on public.analytics_events (game_id, event) where game_id is not null;
create index if not exists analytics_user_idx on public.analytics_events (user_id) where user_id is not null;

create table if not exists private.analytics_rate (
  k text not null,
  w timestamptz not null,
  n integer not null default 0,
  primary key (k, w)
);

create or replace function private.analytics_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := date_trunc('hour', now());
  v_ip text := private.client_ip();
  v_cc text := '';
  v_n integer;
  v_uid uuid := auth.uid();
begin
  if v_ip <> '' then
    perform pg_advisory_xact_lock(hashtextextended('an:i:' || v_ip, 0));
  end if;
  if v_uid is not null then
    perform pg_advisory_xact_lock(hashtextextended('an:u:' || v_uid::text, 0));
  end if;
  if new.visitor_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('an:v:' || new.visitor_id, 0));
  end if;
  new.created_at := now();
  if new.client_at is null or new.client_at > now() + interval '10 minutes' or new.client_at < now() - interval '30 days' then
    new.client_at := now();
  end if;
  begin
    v_cc := upper(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-ipcountry', ''));
  exception when others then
    v_cc := '';
  end;
  if new.event = 'env_geo' and v_cc ~ '^[A-Z]{2}$' and v_cc not in ('XX', 'T1') then
    new.props := new.props || jsonb_build_object('scc', v_cc);
  end if;
  insert into private.analytics_rate as r (k, w, n) values ('s:' || new.session_id, v_window, 1)
    on conflict (k, w) do update set n = r.n + 1
    returning r.n into v_n;
  if v_n > 3000 then
    return null;
  end if;
  if new.user_id is not null then
    insert into private.analytics_rate as r (k, w, n) values ('u:' || new.user_id::text, v_window, 1)
      on conflict (k, w) do update set n = r.n + 1
      returning r.n into v_n;
    if v_n > 4000 then
      return null;
    end if;
  end if;
  if v_ip <> '' then
    insert into private.analytics_rate as r (k, w, n) values ('i:' || md5(v_ip), v_window, 1)
      on conflict (k, w) do update set n = r.n + 1
      returning r.n into v_n;
    if v_n > 20000 then
      return null;
    end if;
  end if;
  if random() < 0.002 then
    delete from private.analytics_rate where w < now() - interval '3 hours';
  end if;
  if random() < 0.0002 then
    delete from public.analytics_events where created_at < now() - interval '2 years';
  end if;
  return new;
end;
$$;

drop trigger if exists analytics_guard on public.analytics_events;
create trigger analytics_guard before insert on public.analytics_events
  for each row execute function private.analytics_guard();

create table if not exists public.friend_requests (
  id bigint generated always as identity primary key,
  from_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_id, to_id)
);

alter table public.friend_requests drop constraint if exists friend_requests_status_check;
alter table public.friend_requests add constraint friend_requests_status_check check (status in ('pending', 'accepted', 'declined'));
alter table public.friend_requests drop constraint if exists friend_requests_self_check;
alter table public.friend_requests add constraint friend_requests_self_check check (from_id <> to_id);

create index if not exists friend_requests_to_idx on public.friend_requests (to_id, status);

drop trigger if exists friend_requests_touch on public.friend_requests;
create trigger friend_requests_touch before update on public.friend_requests
  for each row execute function private.touch_updated_at();
drop trigger if exists friend_requests_cap on public.friend_requests;
create trigger friend_requests_cap before insert on public.friend_requests
  for each row execute function private.cap_rows('from_id', '500');

create table if not exists public.friends (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);

alter table public.friends drop constraint if exists friends_self_check;
alter table public.friends add constraint friends_self_check check (user_id <> friend_id);
create index if not exists friends_friend_idx on public.friends (friend_id);

create table if not exists public.account_deletion_requests (
  user_id uuid primary key references auth.users (id) on delete cascade,
  requested_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.game_stats enable row level security;
alter table public.game_saves enable row level security;
alter table public.analytics_events enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friends enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table private.sync_batches enable row level security;
alter table private.analytics_rate enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
drop policy if exists "profiles: read friends" on public.profiles;
create policy "profiles: read friends" on public.profiles for select to authenticated
  using (
    exists (select 1 from public.friends f where f.user_id = (select auth.uid()) and f.friend_id = profiles.id)
    or exists (select 1 from public.friend_requests r where (r.from_id = (select auth.uid()) and r.to_id = profiles.id) or (r.to_id = (select auth.uid()) and r.from_id = profiles.id))
  );
drop policy if exists "profiles: insert own" on public.profiles;
create policy "profiles: insert own" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "game_stats: read own" on public.game_stats;
create policy "game_stats: read own" on public.game_stats for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "game_stats: insert own" on public.game_stats;
create policy "game_stats: insert own" on public.game_stats for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "game_stats: update own" on public.game_stats;
create policy "game_stats: update own" on public.game_stats for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "game_stats: delete own" on public.game_stats;
create policy "game_stats: delete own" on public.game_stats for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "game_saves: read own" on public.game_saves;
create policy "game_saves: read own" on public.game_saves for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "game_saves: insert own" on public.game_saves;
create policy "game_saves: insert own" on public.game_saves for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "game_saves: update own" on public.game_saves;
create policy "game_saves: update own" on public.game_saves for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "game_saves: delete own" on public.game_saves;
create policy "game_saves: delete own" on public.game_saves for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "analytics: insert anonymous" on public.analytics_events;
create policy "analytics: insert anonymous" on public.analytics_events for insert to anon
  with check (user_id is null);
drop policy if exists "analytics: insert signed in" on public.analytics_events;
create policy "analytics: insert signed in" on public.analytics_events for insert to authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "friend_requests: read own" on public.friend_requests;
create policy "friend_requests: read own" on public.friend_requests for select to authenticated
  using (from_id = (select auth.uid()) or to_id = (select auth.uid()));
drop policy if exists "friend_requests: delete own" on public.friend_requests;
create policy "friend_requests: delete own" on public.friend_requests for delete to authenticated
  using (from_id = (select auth.uid()) or to_id = (select auth.uid()));

drop policy if exists "friends: read own" on public.friends;
create policy "friends: read own" on public.friends for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.profiles, public.game_stats, public.game_saves, public.analytics_events, public.friend_requests, public.friends, public.account_deletion_requests from anon, authenticated;
revoke all on private.sync_batches, private.analytics_rate from anon, authenticated;
grant all on public.profiles, public.game_stats, public.game_saves, public.analytics_events, public.friend_requests, public.friends, public.account_deletion_requests to service_role;

grant select (id, username, display_name, avatar_url, created_at, updated_at) on public.profiles to authenticated;
grant insert (id, username, display_name, avatar_url) on public.profiles to authenticated;
grant update (username, display_name, avatar_url) on public.profiles to authenticated;

grant select, delete on public.game_stats to authenticated;

grant select, delete on public.game_saves to authenticated;
grant insert (user_id, game_id, data) on public.game_saves to authenticated;
grant update (user_id, game_id, data) on public.game_saves to authenticated;

grant insert (client_at, session_id, visitor_id, user_id, event, game_id, props, device) on public.analytics_events to anon, authenticated;

grant select, delete on public.friend_requests to authenticated;
grant select on public.friends to authenticated;

create or replace function public.username_available(p_name text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.rate_check('username_check', case when auth.uid() is null then 240 else 60 end, interval '1 minute');
  perform private.rate_check('username_check_h', case when auth.uid() is null then 2400 else 600 end, interval '1 hour');
  return private.username_issue(lower(btrim(coalesce(p_name, ''))), private.is_staff(auth.uid())) is null
    and not exists (select 1 from public.profiles p where lower(p.username) = lower(btrim(p_name)) and p.id is distinct from auth.uid());
end;
$$;

drop function if exists public.find_profiles(text);

create or replace function public.search_profiles(prefix text)
returns table (username text, display_name text, avatar_url text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_q text := lower(btrim(coalesce(prefix, '')));
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  v_q := regexp_replace(v_q, '^@', '');
  if char_length(v_q) < 2 or char_length(v_q) > 20 or v_q !~ '^[a-z0-9_.]+$' then
    return;
  end if;
  perform private.rate_check('search', 40, interval '1 minute');
  perform private.rate_check('search_h', 400, interval '1 hour');
  if not private.is_staff(v_uid) then
    return query
      select p.username, p.display_name, p.avatar_url
      from public.profiles p
      where p.username is not null
        and lower(p.username) = v_q
        and p.id <> v_uid
        and not p.locked
        and not private.blocked_between(v_uid, p.id)
        and private.friend_reachable(v_uid, p.id)
        and (not exists (select 1 from public.test_accounts t where t.user_id = p.id) or exists (select 1 from public.test_accounts t where t.user_id = v_uid))
      limit 1;
    return;
  end if;
  return query
    select p.username, p.display_name, p.avatar_url
    from public.profiles p
    where p.username is not null
      and p.id <> v_uid
      and lower(p.username) like replace(v_q, '_', '\_') || '%'
      and not exists (select 1 from public.user_blocks b where b.blocker = p.id and b.blocked = v_uid)
    order by lower(p.username) = v_q desc, char_length(p.username), lower(p.username)
    limit 20;
end;
$$;

create or replace function public.login_email(p_login text, p_password text)
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select null::text;
$$;

create or replace function public.send_friend_request(p_username text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_to uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  select id into v_to from public.profiles where lower(username) = lower(btrim(coalesce(p_username, '')));
  if v_to is null or private.blocked_between(v_uid, v_to) or (v_to <> v_uid and not private.friend_reachable(v_uid, v_to)) then
    return 'not_found';
  end if;
  return private.friend_ask(v_uid, v_to);
end;
$$;

create or replace function public.respond_friend_request(p_id bigint, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_from uuid;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select from_id into v_from from public.friend_requests where id = p_id and to_id = v_uid and status = 'pending';
  if v_from is null then
    return 'not_found';
  end if;
  perform private.rate_check('friend_respond', 120, interval '1 hour');
  if p_accept then
    if private.blocked_between(v_uid, v_from) then
      delete from public.friend_requests where id = p_id;
      return 'not_found';
    end if;
    update public.friend_requests set status = 'accepted' where id = p_id;
    insert into public.friends (user_id, friend_id) values (v_uid, v_from), (v_from, v_uid) on conflict do nothing;
    delete from private.friend_declines where (from_id = v_uid and to_id = v_from) or (from_id = v_from and to_id = v_uid);
    return 'accepted';
  end if;
  update public.friend_requests set status = 'declined' where id = p_id;
  insert into private.friend_declines (from_id, to_id, at) values (v_from, v_uid, now())
    on conflict (from_id, to_id) do update set at = excluded.at;
  return 'declined';
end;
$$;

create or replace function public.remove_friend(p_friend uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  delete from public.friends where (user_id = v_uid and friend_id = p_friend) or (user_id = p_friend and friend_id = v_uid);
  delete from public.friend_requests where (from_id = v_uid and to_id = p_friend) or (from_id = p_friend and to_id = v_uid);
end;
$$;

create or replace function public.my_friends()
returns table (friend_id uuid, username text, display_name text, avatar_url text, since timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select f.friend_id, p.username, p.display_name, p.avatar_url, f.created_at
  from public.friends f
  join public.profiles p on p.id = f.friend_id
  where f.user_id = auth.uid()
  order by lower(coalesce(p.display_name, p.username));
$$;

create or replace function public.my_friend_requests()
returns table (id bigint, direction text, other_id uuid, username text, display_name text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id,
    case when r.to_id = auth.uid() then 'incoming' else 'outgoing' end,
    case when r.to_id = auth.uid() then r.from_id else r.to_id end,
    p.username, p.display_name, r.created_at
  from public.friend_requests r
  join public.profiles p on p.id = case when r.to_id = auth.uid() then r.from_id else r.to_id end
  where r.status = 'pending' and (r.to_id = auth.uid() or r.from_id = auth.uid())
  order by r.created_at desc;
$$;

create or replace function public.export_my_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return null;
  end if;
  perform private.rate_check('export', 5, interval '1 hour');
  return jsonb_build_object(
    'exported_at', now(),
    'account', (select jsonb_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at, 'providers', u.raw_app_meta_data -> 'providers') from auth.users u where u.id = auth.uid()),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = auth.uid()),
    'game_stats', coalesce((select jsonb_agg(to_jsonb(s) order by s.game_id) from public.game_stats s where s.user_id = auth.uid()), '[]'::jsonb),
    'game_saves', coalesce((select jsonb_agg(to_jsonb(s) order by s.game_id) from public.game_saves s where s.user_id = auth.uid()), '[]'::jsonb),
    'friends', coalesce((select jsonb_agg(to_jsonb(f)) from public.my_friends() f), '[]'::jsonb),
    'friend_requests', coalesce((select jsonb_agg(to_jsonb(r)) from public.my_friend_requests() r), '[]'::jsonb),
    'blocks', coalesce((select jsonb_agg(jsonb_build_object('blocked', b.blocked, 'created_at', b.created_at)) from public.user_blocks b where b.blocker = auth.uid()), '[]'::jsonb),
    'find_and_profile', private.profile_export(auth.uid()),
    'analytics_events', coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at) from (select created_at, session_id, event, game_id, props, device from public.analytics_events where user_id = auth.uid() order by created_at desc limit 20000) e), '[]'::jsonb),
    'ideas', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'kind', i.kind, 'title', i.title, 'body', i.body, 'game', i.game, 'context', i.ctx, 'attachments', i.attachments, 'status', i.status, 'reply', i.reply, 'reply_at', i.reply_at, 'created_at', i.created_at) order by i.id) from public.ideas i where i.user_id = auth.uid()), '[]'::jsonb),
    'tickets', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'subject', t.subject, 'status', t.status, 'created_at', t.created_at,
      'messages', coalesce((select jsonb_agg(jsonb_build_object('from_staff', m.is_admin, 'body', m.body, 'attachments', m.attachments, 'created_at', m.created_at) order by m.id) from public.ticket_messages m where m.ticket_id = t.id), '[]'::jsonb)) order by t.id) from public.tickets t where t.user_id = auth.uid()), '[]'::jsonb),
    'files', coalesce((select jsonb_agg(jsonb_build_object('bucket', o.bucket_id, 'path', o.name, 'size', o.metadata -> 'size', 'type', o.metadata -> 'mimetype', 'created_at', o.created_at) order by o.created_at) from storage.objects o where o.bucket_id in ('ideas', 'tickets', 'dm', 'stories') and o.name like auth.uid()::text || '/%'), '[]'::jsonb),
    'shared_levels', coalesce((select jsonb_agg(jsonb_build_object('code', c.code, 'game', c.game, 'level', c.body, 'created_at', c.created_at, 'last_used_at', c.used_at) order by c.created_at) from private.level_codes c where c.owner = auth.uid()), '[]'::jsonb),
    'messages_sent', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind,
        'to', case when d.group_id is null then (select p.username from public.profiles p where p.id = d.to_id) end, 'to_id', d.to_id,
        'group', d.group_id, 'group_name', (select g.name from public.chat_groups g where g.id = d.group_id),
        'text', d.body, 'meta', d.meta, 'reply_to', d.reply_to, 'sent_at', d.created_at, 'read_at', case when d.group_id is null and private.chat_rr(d.from_id) and private.chat_rr(d.to_id) then d.read_at end,
        'edited_at', d.edited_at, 'deleted_at', d.deleted_at, 'deleted_by_you', case when d.deleted_at is not null then d.deleted_by = auth.uid() end,
        'earlier_versions', (select jsonb_agg(jsonb_build_object('text', e.body, 'written_at', e.written_at, 'replaced_at', e.replaced_at) order by e.id) from public.dm_edits e where e.msg_id = d.id)) order by d.id)
      from (select x.* from public.dms x where x.from_id = auth.uid() order by x.id desc limit 20000) d), '[]'::jsonb),
    'group_chats', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'picture', g.pic, 'your_role', m.role, 'joined_at', m.joined_at,
        'added_by', (select p.username from public.profiles p where p.id = m.added_by), 'created_by_you', g.created_by = auth.uid(), 'created_at', g.created_at, 'deleted_at', g.deleted_at) order by m.joined_at)
      from public.chat_members m join public.chat_groups g on g.id = m.group_id where m.user_id = auth.uid()), '[]'::jsonb),
    'reactions', coalesce((select jsonb_agg(jsonb_build_object('message', a.msg_id, 'emoji', a.emoji, 'at', a.created_at) order by a.created_at) from public.dm_reactions a where a.user_id = auth.uid()), '[]'::jsonb),
    'conversation_settings', coalesce((select jsonb_agg(jsonb_build_object('kind', c.kind, 'conversation', c.conv,
        'with', case when c.kind = 'dm' then (select p.username from public.profiles p where p.id = c.conv) else (select g.name from public.chat_groups g where g.id = c.conv) end,
        'muted_until', c.muted_until, 'pinned_at', c.pinned_at, 'marked_unread', c.unread_mark, 'archived_at', c.archived_at, 'cleared_up_to_message', c.cleared_upto, 'updated_at', c.updated_at) order by c.updated_at) from public.chat_prefs c where c.user_id = auth.uid()), '[]'::jsonb),
    'group_blocks', coalesce((select jsonb_agg(jsonb_build_object('group', b.group_id, 'name', g.name, 'at', b.created_at) order by b.created_at) from public.chat_group_blocks b left join public.chat_groups g on g.id = b.group_id where b.user_id = auth.uid()), '[]'::jsonb),
    'calls_from', coalesce((select x.who from private.call_prefs x where x.user_id = auth.uid()), 'friends'),
    'chat_privacy_and_groups', private.cg_export(auth.uid()),
    'online_status_hidden', private.presence_hidden(auth.uid()),
    'stories', private.story_export(auth.uid()),
    'calls', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'group', c.group_id, 'video', c.video, 'started_by_you', c.started_by = auth.uid(),
        'with', case when c.kind = 'dm' then (select pr.username from private.call_people o join public.profiles pr on pr.id = o.user_id where o.call_id = c.id and o.user_id <> auth.uid() limit 1) end,
        'started_at', c.created_at, 'answered_at', c.answered_at, 'ended_at', c.ended_at, 'your_state', p.state, 'you_joined_at', p.joined_at, 'you_left_at', p.left_at,
        'people_who_joined', (select count(*) from private.call_people o where o.call_id = c.id and o.joined_at is not null)) order by c.created_at)
      from private.call_people p join private.calls c on c.id = p.call_id where p.user_id = auth.uid()), '[]'::jsonb),
    'parties_joined', coalesce((select jsonb_agg(jsonb_build_object('game', s.game, 'code', s.code, 'at', s.at) order by s.at) from private.party_seen s where s.uid = auth.uid()), '[]'::jsonb),
    'parties_hosted', coalesce((select jsonb_agg(jsonb_build_object('game', x.game, 'code', x.code, 'public', x.pub, 'created_at', x.created_at, 'last_seen', x.last_seen, 'closed_at', x.closed_at) order by x.created_at) from private.parties x where x.host = auth.uid()), '[]'::jsonb),
    'brought_into_parties_by_staff', coalesce((select jsonb_agg(jsonb_build_object('by', (select p.username from public.profiles p where p.id = x.staff), 'game', x.game, 'code', x.code, 'at', x.created_at, 'taken_at', x.taken_at) order by x.id) from private.party_pulls x where x.target = auth.uid()), '[]'::jsonb),
    'players_you_brought_into_parties', coalesce((select jsonb_agg(jsonb_build_object('player', (select p.username from public.profiles p where p.id = x.target), 'game', x.game, 'code', x.code, 'at', x.created_at, 'taken_at', x.taken_at) order by x.id) from private.party_pulls x where x.staff = auth.uid()), '[]'::jsonb)
  ) || private.chatmsg_export(auth.uid()) || private.call_export(auth.uid()) || private.tg_export(auth.uid()) || private.home_export(auth.uid());
end;
$$;

create or replace function public.delete_my_account()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  perform private.rate_check('delete_account', 3, interval '1 hour');
  perform private.files_drop_user(v_uid);
  perform private.story_wipe(v_uid);
  delete from public.ideas where user_id = v_uid;
  delete from public.game_saves where user_id = v_uid;
  delete from public.game_stats where user_id = v_uid;
  delete from public.friends where user_id = v_uid or friend_id = v_uid;
  delete from public.friend_requests where from_id = v_uid or to_id = v_uid;
  delete from public.dms where from_id = v_uid or to_id = v_uid;
  delete from public.user_blocks where blocker = v_uid or blocked = v_uid;
  delete from public.dm_reactions where user_id = v_uid;
  delete from public.chat_members where user_id = v_uid;
  delete from public.chat_prefs where user_id = v_uid;
  delete from public.chat_group_blocks where user_id = v_uid;
  perform private.chatmsg_forget(v_uid);
  update public.chat_groups set pic = null where pic like v_uid::text || '/%';
  perform private.call_forget(v_uid);
  perform private.tg_forget(v_uid);
  perform private.home_forget(v_uid);
  delete from private.call_people where user_id = v_uid;
  delete from private.calls where started_by = v_uid;
  delete from private.call_prefs where user_id = v_uid;
  delete from private.party_seen where uid = v_uid;
  delete from private.party_pulls where target = v_uid or staff = v_uid;
  delete from private.parties where host = v_uid;
  delete from private.level_codes where owner = v_uid;
  delete from private.presence_now where user_id = v_uid;
  delete from private.presence_pref where user_id = v_uid;
  delete from private.presence_dev where user_id = v_uid;
  delete from private.ip_seen where user_id = v_uid;
  delete from private.device_seen where user_id = v_uid;
  delete from private.an_link where user_id = v_uid;
  delete from private.friend_declines where from_id = v_uid or to_id = v_uid;
  perform private.profile_wipe(v_uid);
  delete from private.sync_batches where user_id = v_uid;
  delete from private.sync_carry where user_id = v_uid;
  delete from private.file_opens where admin_id = v_uid;
  delete from public.chat_log where user_id = v_uid;
  delete from public.diag_events where user_id = v_uid;
  delete from public.favourites where user_id = v_uid;
  delete from public.long_shot_seen where uid = v_uid;
  delete from public.tickets where user_id = v_uid;
  delete from public.test_accounts where user_id = v_uid;
  update public.game_votes set user_id = null where user_id = v_uid;
  update public.chat_groups set created_by = null where created_by = v_uid;
  update public.chat_groups set deleted_by = null where deleted_by = v_uid;
  update public.chat_members set added_by = null where added_by = v_uid;
  update public.dms set deleted_by = null where deleted_by = v_uid;
  update public.ideas set reply_by = null where reply_by = v_uid;
  update public.ticket_messages set author_id = null where author_id = v_uid;
  update public.user_reports set reporter = null where reporter = v_uid;
  update public.user_reports set target = null where target = v_uid;
  update private.device_bans set user_id = null where user_id = v_uid;
  update private.device_bans set created_by = null where created_by = v_uid;
  update private.device_bans set lifted_by = null where lifted_by = v_uid;
  update private.ip_bans set created_by = null where created_by = v_uid;
  update private.ip_bans set lifted_by = null where lifted_by = v_uid;
  update public.analytics_events set user_id = null where user_id = v_uid;
  begin
    delete from auth.users where id = v_uid;
    return 'deleted';
  exception when insufficient_privilege then
    update public.profiles set username = null, display_name = null, avatar_url = null where id = v_uid;
    insert into public.account_deletion_requests (user_id) values (v_uid) on conflict (user_id) do nothing;
    return 'requested';
  end;
end;
$$;

revoke all on function public.username_available(text) from public;
revoke all on function public.search_profiles(text) from public;
revoke all on function public.login_email(text, text) from public;
revoke all on function public.sync_game_stats(uuid, jsonb) from public;
revoke all on function public.send_friend_request(text) from public;
revoke all on function public.respond_friend_request(bigint, boolean) from public;
revoke all on function public.remove_friend(uuid) from public;
revoke all on function public.my_friends() from public;
revoke all on function public.my_friend_requests() from public;
revoke all on function public.export_my_data() from public;
revoke all on function public.delete_my_account() from public;
revoke all on function public.username_available(text) from anon, authenticated;
revoke all on function public.search_profiles(text) from anon, authenticated;
revoke all on function public.login_email(text, text) from anon, authenticated;
revoke all on function public.sync_game_stats(uuid, jsonb) from anon, authenticated;
revoke all on function public.send_friend_request(text) from anon, authenticated;
revoke all on function public.respond_friend_request(bigint, boolean) from anon, authenticated;
revoke all on function public.remove_friend(uuid) from anon, authenticated;
revoke all on function public.my_friends() from anon, authenticated;
revoke all on function public.my_friend_requests() from anon, authenticated;
revoke all on function public.export_my_data() from anon, authenticated;
revoke all on function public.delete_my_account() from anon, authenticated;

grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.search_profiles(text) to authenticated;
grant execute on function public.login_email(text, text) to anon, authenticated;
grant execute on function public.sync_game_stats(uuid, jsonb) to authenticated;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(bigint, boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.my_friends() to authenticated;
grant execute on function public.my_friend_requests() to authenticated;
grant execute on function public.export_my_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;

revoke all on all functions in schema private from public, anon, authenticated;

drop view if exists admin.overview;
drop view if exists admin.daily_active_users;
drop view if exists admin.most_played_games;
drop view if exists admin.most_time_played;
drop view if exists admin.account_game_totals;
drop view if exists admin.retention;
drop view if exists admin.signups_daily;
drop view if exists admin.top_searches;
drop view if exists admin.recent_errors;
drop view if exists admin.devices;
drop view if exists admin.pending_account_deletions;
drop view if exists admin.events_who;

create view admin.events_who with (security_invoker = true) as
select e.*,
  coalesce(e.visitor_id, e.user_id::text, e.session_id) as who,
  (e.created_at at time zone 'Europe/Paris')::date as day
from public.analytics_events e;

create view admin.daily_active_users with (security_invoker = true) as
select day,
  count(distinct who) as active_players,
  count(distinct user_id) as signed_in_players,
  count(distinct session_id) as sessions,
  count(*) filter (where event = 'game_launch') as game_launches,
  round(coalesce(sum(case when event = 'game_time' and jsonb_typeof(props -> 'sec') = 'number' then (props ->> 'sec')::numeric end), 0) / 3600, 2) as hours_played,
  count(*) as events
from admin.events_who
group by day
order by day desc;

create view admin.most_played_games with (security_invoker = true) as
select game_id,
  count(*) filter (where event = 'game_launch') as launches,
  count(*) filter (where event = 'game_play') as plays,
  count(distinct who) filter (where event in ('game_launch', 'game_play')) as players,
  count(*) filter (where event = 'game_launch' and created_at > now() - interval '7 days') as launches_7d,
  count(*) filter (where event = 'game_launch' and created_at > now() - interval '30 days') as launches_30d,
  count(*) filter (where event = 'game_open') as page_opens,
  count(*) filter (where event = 'tile_click') as tile_clicks,
  max(created_at) as last_launch
from admin.events_who
where game_id is not null and event in ('game_launch', 'game_play', 'game_open', 'tile_click')
group by game_id
order by launches desc, plays desc;

create view admin.most_time_played with (security_invoker = true) as
select game_id,
  round(sum((props ->> 'sec')::numeric) / 3600, 2) as hours,
  round(coalesce(sum((props ->> 'sec')::numeric) filter (where created_at > now() - interval '7 days'), 0) / 3600, 2) as hours_7d,
  count(distinct who) as players,
  round(avg((props ->> 'sec')::numeric) / 60, 1) as avg_minutes_per_visit
from admin.events_who
where event = 'game_time' and game_id is not null and jsonb_typeof(props -> 'sec') = 'number'
group by game_id
order by hours desc;

create view admin.account_game_totals with (security_invoker = true) as
select game_id,
  count(*) as accounts,
  sum(plays) as plays,
  round((sum(seconds_played) / 3600)::numeric, 2) as hours,
  max(last_played) as last_played
from public.game_stats
group by game_id
order by plays desc;

create view admin.retention with (security_invoker = true) as
with active as (
  select coalesce(visitor_id, user_id::text) as who, day
  from admin.events_who
  where coalesce(visitor_id, user_id::text) is not null
  group by 1, 2
), firsts as (
  select who, min(day) as first_day from active group by who
)
select f.first_day as cohort_day,
  count(*) as new_players,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day = f.first_day + 1)) / count(*), 1) as day1_pct,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day = f.first_day + 7)) / count(*), 1) as day7_pct,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day = f.first_day + 30)) / count(*), 1) as day30_pct,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day > f.first_day and a.day <= f.first_day + 7)) / count(*), 1) as back_within_7d_pct
from firsts f
group by f.first_day
order by cohort_day desc;

create view admin.signups_daily with (security_invoker = true) as
select (u.created_at at time zone 'Europe/Paris')::date as day,
  count(*) as signups,
  count(*) filter (where u.raw_app_meta_data ->> 'provider' = 'google') as with_google,
  count(*) filter (where u.raw_app_meta_data ->> 'provider' = 'email') as with_email,
  count(*) filter (where u.email_confirmed_at is not null) as confirmed
from auth.users u
group by 1
order by 1 desc;

create view admin.top_searches with (security_invoker = true) as
select props ->> 'q' as query,
  count(*) as searches,
  count(*) filter (where jsonb_typeof(props -> 'n') = 'number' and (props ->> 'n')::numeric = 0) as with_no_results,
  max(created_at) as last_searched
from public.analytics_events
where event = 'search' and props ? 'q'
group by 1
order by searches desc;

create view admin.recent_errors with (security_invoker = true) as
select created_at, game_id, props ->> 'where' as place, props ->> 'msg' as message, device, session_id
from public.analytics_events
where event = 'error'
order by created_at desc
limit 500;

create view admin.devices with (security_invoker = true) as
select coalesce(device, 'unknown') as device,
  props ->> 'os' as os,
  props ->> 'browser' as browser,
  count(*) as sessions
from public.analytics_events
where event = 'session'
group by 1, 2, 3
order by sessions desc;

create view admin.pending_account_deletions with (security_invoker = true) as
select r.user_id, u.email, r.requested_at
from public.account_deletion_requests r
left join auth.users u on u.id = r.user_id
order by r.requested_at;

create view admin.overview with (security_invoker = true) as
select
  (select count(*) from auth.users) as accounts,
  (select count(*) from auth.users where created_at > now() - interval '7 days') as new_accounts_7d,
  (select count(*) from public.profiles where username is not null) as accounts_with_username,
  (select count(*) from public.analytics_events) as events,
  (select count(distinct who) from admin.events_who where day = (now() at time zone 'Europe/Paris')::date) as active_today,
  (select count(distinct who) from admin.events_who where created_at > now() - interval '7 days') as active_7d,
  (select count(distinct who) from admin.events_who where created_at > now() - interval '30 days') as active_30d,
  (select count(*) from public.analytics_events where event = 'game_launch' and created_at > now() - interval '7 days') as launches_7d,
  (select round(coalesce(sum((props ->> 'sec')::numeric), 0) / 3600, 1) from public.analytics_events where event = 'game_time' and jsonb_typeof(props -> 'sec') = 'number' and created_at > now() - interval '7 days') as hours_played_7d;

set check_function_bodies = off;
create or replace function admin.top_games(p_days integer default 7)
returns table (game_id text, launches bigint, players bigint, hours numeric)
language sql
stable
set search_path = ''
as $$
  select e.game_id,
    count(*) filter (where e.event = 'game_launch'),
    count(distinct e.who),
    round(coalesce(sum(case when e.event = 'game_time' and jsonb_typeof(e.props -> 'sec') = 'number' then (e.props ->> 'sec')::numeric end), 0) / 3600, 2)
  from private.an_ev e
  where e.game_id is not null and e.created_at > now() - make_interval(days => greatest(1, p_days))
  group by e.game_id
  order by 2 desc, 4 desc;
$$;
reset check_function_bodies;

revoke all on all tables in schema admin from public, anon, authenticated;
revoke all on all functions in schema admin from public, anon, authenticated;

create or replace function private.over(p_key text, p_window timestamptz, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  insert into private.analytics_rate as r (k, w, n) values (p_key, p_window, 1)
    on conflict (k, w) do update set n = r.n + 1
    returning r.n into v_n;
  return v_n > p_max;
end;
$$;

create or replace function private.need_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid and p.role in ('admin', 'owner') and not p.locked) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'owner') and not p.locked);
$$;

drop function if exists public.my_status();
create or replace function public.my_status()
returns table (role text, locked boolean, locked_reason text, locked_until timestamptz)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  perform private.lock_expire(auth.uid());
  return query select p.role, p.locked, p.locked_reason, p.locked_until from public.profiles p where p.id = auth.uid();
end;
$$;

drop function if exists public.touch_presence(text,text);
create or replace function public.touch_presence(p_lang text default null, p_game text default null)
returns table (role text, locked boolean, locked_reason text, locked_until timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_lang text := lower(btrim(coalesce(p_lang, '')));
  v_game text := lower(btrim(coalesce(p_game, '')));
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if private.session_gone() then
    raise exception 'Session ended' using errcode = '28000';
  end if;
  if v_lang !~ '^[a-z]{2}$' then
    v_lang := null;
  end if;
  if v_game !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    v_game := null;
  end if;
  perform private.lock_expire(v_uid);
  if not private.over('pr:' || v_uid::text, date_trunc('minute', now()), 30) then
    update public.profiles p set last_seen = now(), last_lang = coalesce(v_lang, p.last_lang), last_game = coalesce(v_game, p.last_game) where p.id = v_uid;
    insert into private.presence_ticks (at, user_id) values (to_timestamp(floor(extract(epoch from now()) / 300) * 300), v_uid) on conflict do nothing;
    if random() < 0.002 then
      delete from private.presence_ticks where at < now() - interval '400 days';
    end if;
  end if;
  return query select p.role, p.locked, p.locked_reason, p.locked_until from public.profiles p where p.id = v_uid;
end;
$$;

drop function if exists public.admin_list_users();
create or replace function public.admin_list_users()
returns table (id uuid, created_at timestamptz, last_sign_in_at timestamptz, last_seen timestamptz, providers text[], email_confirmed boolean, email_confirmed_at timestamptz, last_lang text, last_game text, role text, email text, username text, display_name text, friends integer, fav_game text, locked boolean, locked_reason text, has_password boolean, seconds_played bigint, plays bigint, locked_until timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return query
    select u.id, u.created_at::timestamptz, u.last_sign_in_at::timestamptz, p.last_seen,
      coalesce(
        (select array_agg(v.value order by v.value) from jsonb_array_elements_text(case when jsonb_typeof(u.raw_app_meta_data -> 'providers') = 'array' then u.raw_app_meta_data -> 'providers' else '[]'::jsonb end) v),
        case when u.raw_app_meta_data ->> 'provider' is not null then array[u.raw_app_meta_data ->> 'provider'] else array[]::text[] end
      ),
      u.email_confirmed_at is not null, u.email_confirmed_at::timestamptz,
      p.last_lang, p.last_game, coalesce(p.role, 'user'), u.email::text, p.username, p.display_name,
      (select count(*)::integer from public.friends f where f.user_id = u.id),
      (select s.game_id from public.game_stats s where s.user_id = u.id and (s.seconds_played > 0 or s.plays > 0) order by s.seconds_played desc, s.plays desc, s.last_played desc nulls last limit 1),
      coalesce(p.locked, false) and (p.locked_until is null or p.locked_until > now()),
      case when p.locked_until is null or p.locked_until > now() then p.locked_reason end,
      coalesce(u.encrypted_password, '') <> '',
      (select coalesce(sum(s.seconds_played), 0)::bigint from public.game_stats s where s.user_id = u.id),
      (select coalesce(sum(s.plays), 0)::bigint from public.game_stats s where s.user_id = u.id),
      case when coalesce(p.locked, false) and p.locked_until > now() then p.locked_until end
    from auth.users u
    left join public.profiles p on p.id = u.id
    where u.deleted_at is null
    order by u.created_at desc
    limit 10000;
end;
$$;

create or replace function public.admin_set_role(p_uid uuid, p_role text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_owner();
  v_old text;
begin
  if p_role is null or p_role not in ('user', 'admin', 'owner') then
    raise exception 'Role must be user, admin or owner' using errcode = '22023';
  end if;
  perform 1 from public.profiles p where p.role in ('admin', 'owner') for update;
  select p.role into v_old from public.profiles p where p.id = p_uid for update;
  if v_old is null then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  if v_old = p_role then
    return p_role;
  end if;
  if v_old = 'owner' and not exists (select 1 from public.profiles p where p.role = 'owner' and not p.locked and p.id <> p_uid) then
    raise exception 'There must be at least one owner' using errcode = '42501';
  end if;
  if v_old in ('admin', 'owner') and p_role = 'user' and not exists (select 1 from public.profiles p where p.role in ('admin', 'owner') and not p.locked and p.id <> p_uid) then
    raise exception 'There must be at least one admin' using errcode = '42501';
  end if;
  update public.profiles p set role = p_role where p.id = p_uid;
  perform private.admin_log('role', p_uid, jsonb_build_object('from', v_old, 'to', p_role));
  return p_role;
end;
$$;

create or replace function public.admin_set_password(p_uid uuid, p_password text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_out text := 'signed_out';
begin
  perform private.guard_rank(p_uid);
  if p_password is null or char_length(p_password) < 8 then
    raise exception 'Password must be at least 8 characters' using errcode = '22023';
  end if;
  if octet_length(p_password) > 72 then
    raise exception 'Password must be at most 72 characters' using errcode = '22023';
  end if;
  begin
    update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), updated_at = now() where id = p_uid and deleted_at is null;
  exception when insufficient_privilege then
    raise exception 'The database does not allow changing passwords from SQL' using errcode = '42501';
  end;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  update public.test_accounts t set password = p_password where t.user_id = p_uid;
  begin
    delete from auth.refresh_tokens where user_id = p_uid::text;
  exception when insufficient_privilege or undefined_table or undefined_column then
    v_out := 'sessions_kept';
  end;
  begin
    delete from auth.sessions where user_id = p_uid;
  exception when insufficient_privilege or undefined_table or undefined_column then
    v_out := 'sessions_kept';
  end;
  perform private.admin_log('password', p_uid, jsonb_build_object('sessions', v_out));
  return v_out;
end;
$$;

create or replace function public.admin_lock(p_uid uuid, p_locked boolean, p_reason text default null)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  if p_uid = v_me and coalesce(p_locked, false) then
    raise exception 'You cannot lock your own account' using errcode = '42501';
  end if;
  perform private.guard_rank(p_uid);
  update public.profiles p
    set locked = coalesce(p_locked, false),
      locked_reason = case when coalesce(p_locked, false) then private.clean_text(p_reason, 500) end,
      locked_until = null
    where p.id = p_uid;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  perform private.admin_log(case when coalesce(p_locked, false) then 'lock' else 'unlock' end, p_uid, case when coalesce(p_locked, false) then jsonb_build_object('reason', private.clean_text(p_reason, 500)) else '{}'::jsonb end);
  return coalesce(p_locked, false);
end;
$$;

create table if not exists public.tickets (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject text not null,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tickets drop constraint if exists tickets_subject_check;
alter table public.tickets add constraint tickets_subject_check check (char_length(subject) between 1 and 120 and subject !~ '[[:cntrl:]]');
alter table public.tickets drop constraint if exists tickets_status_check;
alter table public.tickets add constraint tickets_status_check check (status in ('open', 'closed'));
create index if not exists tickets_user_idx on public.tickets (user_id, updated_at desc);
create index if not exists tickets_status_idx on public.tickets (status, updated_at desc);

create table if not exists public.ticket_messages (
  id bigint generated always as identity primary key,
  ticket_id bigint not null references public.tickets (id) on delete cascade,
  author_id uuid default auth.uid() references auth.users (id) on delete set null,
  body text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.ticket_messages drop constraint if exists ticket_messages_body_check;
alter table public.ticket_messages add constraint ticket_messages_body_check check (char_length(body) between 1 and 2000);
create index if not exists ticket_messages_ticket_idx on public.ticket_messages (ticket_id, id);

create or replace function private.ticket_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  new.subject := private.clean_text(new.subject, 120);
  if new.subject is null then
    raise exception 'Write a subject' using errcode = '22023';
  end if;
  if v_uid is null then
    return new;
  end if;
  new.user_id := v_uid;
  new.status := 'open';
  new.created_at := now();
  new.updated_at := now();
  if private.over('tk:' || v_uid::text, date_trunc('hour', now()), 5) then
    raise exception 'Too many tickets' using errcode = '54000';
  end if;
  return new;
end;
$$;

create or replace function private.ticket_message_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_admin boolean;
begin
  new.body := nullif(btrim(regexp_replace(regexp_replace(replace(left(coalesce(new.body, ''), 4000), E'\r', ''), E'[\\x01-\\x09\\x0b-\\x1f\\x7f]', '', 'g'), E'\n{3,}', E'\n\n', 'g')), '');
  if new.body is null then
    raise exception 'Write a message' using errcode = '22023';
  end if;
  new.body := left(new.body, 2000);
  new.created_at := now();
  select t.user_id into v_owner from public.tickets t where t.id = new.ticket_id;
  if v_owner is null then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;
  v_admin := v_uid is not null and exists (select 1 from public.profiles p where p.id = v_uid and p.role in ('admin', 'owner') and not p.locked);
  if not v_admin and (select count(*) from public.ticket_messages m where m.ticket_id = new.ticket_id) >= 500 then
    raise exception 'Too many messages in this ticket' using errcode = '54000';
  end if;
  if v_uid is null then
    return new;
  end if;
  if v_owner <> v_uid and not v_admin then
    raise exception 'Not your ticket' using errcode = '42501';
  end if;
  new.author_id := v_uid;
  new.is_admin := v_admin and v_owner <> v_uid;
  if not v_admin and (private.over('tm:' || v_uid::text, date_trunc('minute', now()), 20) or private.over('th:' || v_uid::text, date_trunc('hour', now()), 300)) then
    raise exception 'Too many messages' using errcode = '54000';
  end if;
  update public.tickets t set updated_at = now(), status = case when new.is_admin then t.status else 'open' end where t.id = new.ticket_id;
  if new.is_admin then
    perform private.admin_log('ticket_reply', v_owner, jsonb_build_object('ticket', new.ticket_id));
  end if;
  return new;
end;
$$;

drop trigger if exists tickets_guard on public.tickets;
create trigger tickets_guard before insert on public.tickets
  for each row execute function private.ticket_guard();
drop trigger if exists tickets_cap on public.tickets;
create trigger tickets_cap before insert on public.tickets
  for each row execute function private.cap_rows('user_id', '100');
drop trigger if exists ticket_messages_guard on public.ticket_messages;
create trigger ticket_messages_guard before insert on public.ticket_messages
  for each row execute function private.ticket_message_guard();
drop trigger if exists ticket_messages_cap on public.ticket_messages;

alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;

drop policy if exists "tickets: read own or admin" on public.tickets;
create policy "tickets: read own or admin" on public.tickets for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "tickets: insert own" on public.tickets;
create policy "tickets: insert own" on public.tickets for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "tickets: update own or admin" on public.tickets;
create policy "tickets: update own or admin" on public.tickets for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "ticket_messages: read own or admin" on public.ticket_messages;
create policy "ticket_messages: read own or admin" on public.ticket_messages for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = ticket_messages.ticket_id and (t.user_id = (select auth.uid()) or (select public.is_admin()))));
drop policy if exists "ticket_messages: insert own or admin" on public.ticket_messages;
create policy "ticket_messages: insert own or admin" on public.ticket_messages for insert to authenticated
  with check (author_id = (select auth.uid()) and exists (select 1 from public.tickets t where t.id = ticket_messages.ticket_id and (t.user_id = (select auth.uid()) or (select public.is_admin()))));

revoke all on public.tickets, public.ticket_messages from anon, authenticated;
grant all on public.tickets, public.ticket_messages to service_role;
grant select on public.tickets, public.ticket_messages to authenticated;
grant insert (subject) on public.tickets to authenticated;
grant update (status) on public.tickets to authenticated;
grant insert (ticket_id, body) on public.ticket_messages to authenticated;

create or replace function public.ticket_create(p_subject text, p_body text)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_staff(v_uid) then
    perform private.rate_check('ticket_create', 3, interval '10 minutes');
    perform private.rate_check('ticket_create_d', 12, interval '1 day');
    if (select count(*) from public.tickets t where t.user_id = v_uid and t.status = 'open') >= 10 then
      raise exception 'Too many open tickets' using errcode = '54000';
    end if;
  end if;
  insert into public.tickets (user_id, subject) values (v_uid, p_subject) returning id into v_id;
  insert into public.ticket_messages (ticket_id, body) values (v_id, p_body);
  return v_id;
end;
$$;

create or replace function public.ticket_send(p_ticket bigint, p_body text)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_staff(auth.uid()) then
    perform private.rate_check('ticket_send', 10, interval '1 minute');
    perform private.rate_check('ticket_send_d', 200, interval '1 day');
  end if;
  insert into public.ticket_messages (ticket_id, body) values (p_ticket, p_body) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.ticket_set_status(p_ticket bigint, p_status text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_status is null or p_status not in ('open', 'closed') then
    raise exception 'Status must be open or closed' using errcode = '22023';
  end if;
  update public.tickets t set status = p_status, updated_at = now()
    where t.id = p_ticket and (t.user_id = v_uid or public.is_admin());
  if not found then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;
  perform private.admin_log('ticket_status', t.user_id, jsonb_build_object('ticket', t.id, 'status', p_status, 'subject', t.subject)) from public.tickets t where t.id = p_ticket and t.user_id <> v_uid and public.is_admin();
  return p_status;
end;
$$;

create or replace function public.my_tickets()
returns table (id bigint, subject text, status text, created_at timestamptz, updated_at timestamptz, messages integer, last_admin boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.subject, t.status, t.created_at, t.updated_at,
    (select count(*)::integer from public.ticket_messages m where m.ticket_id = t.id),
    coalesce((select m.is_admin from public.ticket_messages m where m.ticket_id = t.id order by m.id desc limit 1), false)
  from public.tickets t
  where t.user_id = auth.uid()
  order by t.status = 'open' desc, t.updated_at desc
  limit 200;
$$;

create or replace function public.admin_tickets()
returns table (id bigint, user_id uuid, username text, display_name text, email text, locked boolean, subject text, status text, created_at timestamptz, updated_at timestamptz, messages integer, last_admin boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return query
    select t.id, t.user_id, p.username, p.display_name, u.email::text, coalesce(p.locked, false), t.subject, t.status, t.created_at, t.updated_at,
      (select count(*)::integer from public.ticket_messages m where m.ticket_id = t.id),
      coalesce((select m.is_admin from public.ticket_messages m where m.ticket_id = t.id order by m.id desc limit 1), false)
    from public.tickets t
    left join public.profiles p on p.id = t.user_id
    left join auth.users u on u.id = t.user_id
    order by t.status = 'open' desc, t.updated_at desc
    limit 1000;
end;
$$;

drop function if exists public.ticket_thread(bigint);
create or replace function public.ticket_thread(p_ticket bigint)
returns table (id bigint, body text, is_admin boolean, mine boolean, author text, created_at timestamptz, attachments jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_admin boolean := public.is_admin();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from public.tickets t where t.id = p_ticket and (t.user_id = v_uid or v_admin)) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;
  return query
    select m.id, m.body, m.is_admin, m.author_id = v_uid,
      case when v_admin then coalesce(p.username, p.display_name) end,
      m.created_at, m.attachments
    from public.ticket_messages m
    left join public.profiles p on p.id = m.author_id
    where m.ticket_id = p_ticket
    order by m.id
    limit 500;
end;
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.my_status() from public, anon, authenticated;
revoke all on function public.touch_presence(text, text) from public, anon, authenticated;
revoke all on function public.admin_list_users() from public, anon, authenticated;
revoke all on function public.admin_set_role(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_set_password(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_lock(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.ticket_create(text, text) from public, anon, authenticated;
revoke all on function public.ticket_send(bigint, text) from public, anon, authenticated;
revoke all on function public.ticket_set_status(bigint, text) from public, anon, authenticated;
revoke all on function public.my_tickets() from public, anon, authenticated;
revoke all on function public.admin_tickets() from public, anon, authenticated;
revoke all on function public.ticket_thread(bigint) from public, anon, authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.my_status() to authenticated;
grant execute on function public.touch_presence(text, text) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_lock(uuid, boolean, text) to authenticated;
grant execute on function public.ticket_create(text, text) to authenticated;
grant execute on function public.ticket_send(bigint, text) to authenticated;
grant execute on function public.ticket_set_status(bigint, text) to authenticated;
grant execute on function public.my_tickets() to authenticated;
grant execute on function public.admin_tickets() to authenticated;
grant execute on function public.ticket_thread(bigint) to authenticated;

revoke all on all functions in schema private from public, anon, authenticated;


create or replace function public.admin_user_games(p_uid uuid)
returns table (game_id text, plays integer, seconds_played integer, best_score double precision, last_played timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return query select s.game_id, s.plays::integer, s.seconds_played::integer, s.best_score::double precision, s.last_played from public.game_stats s where s.user_id = p_uid order by s.seconds_played desc, s.plays desc;
end;
$$;

create or replace function public.admin_set_username(p_uid uuid, p_name text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_name text := regexp_replace(lower(btrim(coalesce(p_name, ''))), '^@', '');
  v_why text;
begin
  perform private.need_admin();
  perform private.guard_rank(p_uid);
  v_why := private.username_issue(v_name, true);
  if v_why is not null then
    raise exception 'Username not allowed' using errcode = '22023', hint = case when v_why = 'bad' then 'not_allowed' else v_why end;
  end if;
  if exists (select 1 from public.profiles p where lower(p.username) = v_name and p.id <> p_uid) then
    raise exception 'Username taken' using errcode = '23505';
  end if;
  perform private.admin_log('username', p_uid, jsonb_build_object('from', (select p.username from public.profiles p where p.id = p_uid), 'to', v_name));
  update public.profiles p set username = v_name where p.id = p_uid;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  return v_name;
end;
$$;

create table if not exists public.dms (
  id bigint generated always as identity primary key,
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'text' check (kind in ('text', 'image', 'invite', 'join')),
  body text check (body is null or char_length(body) <= 2000),
  meta jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 4096),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists dms_pair_idx on public.dms (least(from_id, to_id), greatest(from_id, to_id), id desc);
create index if not exists dms_unread_idx on public.dms (to_id) where read_at is null;
alter table public.dms enable row level security;
revoke all on public.dms from anon, authenticated;
grant all on public.dms to service_role;

-- ============================================================================
-- 2026-12-06 Group chats and message actions: tables (the functions are after "Read marks only by the recipient")
-- ============================================================================
create table if not exists public.chat_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  pic text check (pic is null or char_length(pic) <= 200),
  hue integer not null default 265 check (hue between 0 and 359),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null
);
create index if not exists chat_groups_deleted_idx on public.chat_groups (deleted_at) where deleted_at is not null;
alter table public.chat_groups enable row level security;
revoke all on public.chat_groups from anon, authenticated;
grant all on public.chat_groups to service_role;

create table if not exists public.chat_members (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  added_by uuid references auth.users (id) on delete set null,
  joined_at timestamptz not null default now(),
  since_id bigint not null default 0,
  last_read bigint not null default 0,
  primary key (group_id, user_id)
);
create index if not exists chat_members_user_idx on public.chat_members (user_id);
alter table public.chat_members enable row level security;
revoke all on public.chat_members from anon, authenticated;
grant all on public.chat_members to service_role;

create table if not exists public.chat_group_blocks (
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, group_id)
);
alter table public.chat_group_blocks enable row level security;
revoke all on public.chat_group_blocks from anon, authenticated;
grant all on public.chat_group_blocks to service_role;

create table if not exists public.chat_prefs (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('dm', 'group')),
  conv uuid not null,
  muted_until timestamptz,
  pinned_at timestamptz,
  unread_mark boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, conv)
);
alter table public.chat_prefs enable row level security;
revoke all on public.chat_prefs from anon, authenticated;
grant all on public.chat_prefs to service_role;

alter table public.dms add column if not exists group_id uuid references public.chat_groups (id) on delete cascade;
alter table public.dms alter column to_id drop not null;
alter table public.dms add column if not exists reply_to bigint;
alter table public.dms add column if not exists edited_at timestamptz;
alter table public.dms add column if not exists deleted_at timestamptz;
alter table public.dms add column if not exists deleted_by uuid references auth.users (id) on delete set null;
-- 2026-12-07 A deleted message keeps the role it was deleted in (author, group admin, staff)
alter table public.dms add column if not exists deleted_as text;
alter table public.dms add column if not exists changed_at timestamptz;
alter table public.dms drop constraint if exists dms_target_check;
alter table public.dms add constraint dms_target_check check ((to_id is null) <> (group_id is null));
create index if not exists dms_group_idx on public.dms (group_id, id desc) where group_id is not null;
create index if not exists dms_changed_idx on public.dms (changed_at) where changed_at is not null;

create table if not exists public.dm_edits (
  id bigint generated always as identity primary key,
  msg_id bigint not null references public.dms (id) on delete cascade,
  body text not null check (char_length(body) <= 2000),
  written_at timestamptz not null,
  replaced_at timestamptz not null default now()
);
create index if not exists dm_edits_msg_idx on public.dm_edits (msg_id, id);
alter table public.dm_edits enable row level security;
revoke all on public.dm_edits from anon, authenticated;
grant all on public.dm_edits to service_role;

create table if not exists public.dm_reactions (
  msg_id bigint not null references public.dms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  emoji text not null check (emoji in ('👍', '❤️', '😂', '😮', '😢', '🔥')),
  created_at timestamptz not null default now(),
  primary key (msg_id, user_id)
);
create index if not exists dm_reactions_user_idx on public.dm_reactions (user_id);
alter table public.dm_reactions enable row level security;
revoke all on public.dm_reactions from anon, authenticated;
grant all on public.dm_reactions to service_role;

-- 2026-12-07 chatmsg: tables and columns for forward, stars, delete for me, pinned messages, receipts, polls, more reactions (the functions are in the chatmsg section at the end)
create or replace function private.chat_emoji_ok(p_e text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_e, '') <> '' and char_length(p_e) <= 12
    and p_e ~ '^[\u00a9\u00ae\u203c\u2049\u2122\u2139\u2194-\u21aa\u231a-\u23ff\u24c2\u25aa-\u27bf\u2934\u2935\u2b05-\u2b55\u3030\u303d\u3297\u3299\ufe0f\u200d\u20e3#*0-9\U0001F000-\U0001FAFF\U000E0020-\U000E007F]+$'
    and p_e ~ '[\u00a9-\U0010FFFF]';
$$;
revoke all on function private.chat_emoji_ok(text) from public, anon, authenticated;
alter table public.dm_reactions drop constraint if exists dm_reactions_emoji_check;
alter table public.dm_reactions add constraint dm_reactions_emoji_check check (private.chat_emoji_ok(emoji));

alter table public.dms add column if not exists fwd smallint not null default 0;
alter table public.dms add column if not exists pin_at timestamptz;
alter table public.dms add column if not exists pin_by uuid references auth.users (id) on delete set null;
alter table public.dms add column if not exists got_at timestamptz;
create index if not exists dms_pin_idx on public.dms (pin_at) where pin_at is not null;
alter table public.chat_members add column if not exists got bigint not null default 0;
alter table public.dms add column if not exists exp_at timestamptz;
create index if not exists dms_exp_idx on public.dms (exp_at) where exp_at is not null;
alter table public.chat_groups add column if not exists timer integer not null default 0;
alter table public.chat_groups drop constraint if exists chat_groups_timer_check;
alter table public.chat_groups add constraint chat_groups_timer_check check (timer in (0, 86400, 604800, 7776000));

create table if not exists public.chat_dm_timers (
  a uuid not null references auth.users (id) on delete cascade,
  b uuid not null references auth.users (id) on delete cascade,
  secs integer not null default 0 check (secs in (0, 86400, 604800, 7776000)),
  by_id uuid references auth.users (id) on delete set null,
  at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists chat_dm_timers_b_idx on public.chat_dm_timers (b);
alter table public.chat_dm_timers enable row level security;
revoke all on public.chat_dm_timers from anon, authenticated;
grant all on public.chat_dm_timers to service_role;

create table if not exists public.chat_once (
  msg_id bigint not null references public.dms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (msg_id, user_id)
);
create index if not exists chat_once_user_idx on public.chat_once (user_id);
alter table public.chat_once enable row level security;
revoke all on public.chat_once from anon, authenticated;
grant all on public.chat_once to service_role;

create table if not exists public.chat_stars (
  user_id uuid not null references auth.users (id) on delete cascade,
  msg_id bigint not null references public.dms (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (user_id, msg_id)
);
create index if not exists chat_stars_at_idx on public.chat_stars (user_id, at desc);
create index if not exists chat_stars_msg_idx on public.chat_stars (msg_id);
alter table public.chat_stars enable row level security;
revoke all on public.chat_stars from anon, authenticated;
grant all on public.chat_stars to service_role;

create table if not exists public.chat_hidden (
  user_id uuid not null references auth.users (id) on delete cascade,
  msg_id bigint not null references public.dms (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (user_id, msg_id)
);
create index if not exists chat_hidden_msg_idx on public.chat_hidden (msg_id);
alter table public.chat_hidden enable row level security;
revoke all on public.chat_hidden from anon, authenticated;
grant all on public.chat_hidden to service_role;

create table if not exists public.chat_poll_votes (
  msg_id bigint not null references public.dms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  opt smallint not null check (opt between 0 and 11),
  at timestamptz not null default now(),
  primary key (msg_id, user_id, opt)
);
create index if not exists chat_poll_votes_user_idx on public.chat_poll_votes (user_id);
alter table public.chat_poll_votes enable row level security;
revoke all on public.chat_poll_votes from anon, authenticated;
grant all on public.chat_poll_votes to service_role;

create table if not exists private.chat_receipts (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('d', 'r')),
  upto bigint not null,
  at timestamptz not null default now()
);
create index if not exists chat_receipts_idx on private.chat_receipts (group_id, user_id, kind, upto);
create index if not exists chat_receipts_user_idx on private.chat_receipts (user_id);
create index if not exists chat_receipts_at_idx on private.chat_receipts (at);
alter table private.chat_receipts enable row level security;
revoke all on private.chat_receipts from public, anon, authenticated;

create or replace function private.chatmsg_rr(p_a uuid, p_b uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ok boolean;
begin
  if to_regprocedure('private.chat_rr(uuid)') is null then
    return true;
  end if;
  execute 'select private.chat_rr($1) and private.chat_rr($2)' into v_ok using p_a, p_b;
  return coalesce(v_ok, true);
end;
$$;
revoke all on function private.chatmsg_rr(uuid, uuid) from public, anon, authenticated;

-- ============================================================================
-- 2026-11-13 Base schema (continued)
-- ============================================================================
create or replace function public.admin_delete_user(p_uid uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  if p_uid = v_me then
    raise exception 'You cannot delete your own account here' using errcode = '42501';
  end if;
  perform private.guard_rank(p_uid);
  if exists (select 1 from public.profiles p where p.id = p_uid and p.role in ('admin', 'owner')) then
    raise exception 'Make this admin a regular user first' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_uid) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  perform private.admin_log('delete_user', p_uid, (select jsonb_build_object('username', p.username, 'display_name', p.display_name) from public.profiles p where p.id = p_uid));
  update public.analytics_events set user_id = null where user_id = p_uid;
  delete from public.dms where from_id = p_uid or to_id = p_uid;
  delete from public.friends where user_id = p_uid or friend_id = p_uid;
  delete from public.friend_requests where from_id = p_uid or to_id = p_uid;
  delete from auth.users where id = p_uid;
  return 'deleted';
end;
$$;

create or replace function public.dm_send(p_to uuid, p_kind text, p_body text default null, p_meta jsonb default '{}'::jsonb)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_kind text := coalesce(p_kind, 'text');
  v_body text;
  v_meta jsonb := '{}'::jsonb;
  v_file jsonb;
  v_id bigint;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles p where p.id = v_me and p.locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  if private.blocked_between(v_me, p_to) or not exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = p_to) then
    raise exception 'Not friends' using errcode = '42501';
  end if;
  if private.over('dm:' || v_me::text, date_trunc('minute', now()), 40) then
    raise exception 'Too many messages' using errcode = '54000';
  end if;
  if v_kind = 'text' then
    v_body := left(btrim(regexp_replace(coalesce(p_body, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), 2000);
    if v_body = '' then
      raise exception 'Write a message' using errcode = '22023';
    end if;
    perform private.rate_check('dm_text', 30, interval '1 minute');
    perform private.rate_check('dm_text_h', 600, interval '1 hour');
  elsif v_kind = 'image' then
    if coalesce(p_meta ->> 'path', '') !~ ('^' || v_me::text || '/' || p_to::text || '/[a-z0-9-]{8,64}\.(webp|jpg|png|gif)$') then
      raise exception 'Bad image' using errcode = '22023';
    end if;
    v_file := private.files_clean('dm', v_me::text || '/' || p_to::text, jsonb_build_array(jsonb_build_object('path', p_meta ->> 'path')), 1) -> 0;
    perform private.rate_check('dm_image', 10, interval '1 minute');
    perform private.rate_check('dm_image_d', 150, interval '1 day');
    v_meta := jsonb_build_object('path', p_meta ->> 'path', 'w', least(greatest(coalesce((p_meta ->> 'w')::int, 0), 0), 8000), 'h', least(greatest(coalesce((p_meta ->> 'h')::int, 0), 0), 8000)) || private.chatmsg_tag(p_meta);
    v_body := private.chatmsg_caption(p_body);
  elsif v_kind = 'voice' then
    v_meta := private.chatmsg_voice(v_me, p_to, p_meta);
  elsif v_kind = 'loc' then
    v_meta := private.chatmsg_loc(p_meta);
  elsif v_kind = 'file' then
    if coalesce(p_meta ->> 'path', '') !~ ('^' || v_me::text || '/' || p_to::text || '/[a-z0-9-]{8,64}\.(pdf|txt|md|csv|json|log|zip)$') then
      raise exception 'Bad file' using errcode = '22023';
    end if;
    v_file := private.files_clean('dm', v_me::text || '/' || p_to::text, jsonb_build_array(jsonb_build_object('path', p_meta ->> 'path', 'name', p_meta ->> 'name')), 1) -> 0;
    perform private.rate_check('dm_file', 5, interval '1 minute');
    perform private.rate_check('dm_file_d', 40, interval '1 day');
    v_meta := (v_file - 'kind') || private.chatmsg_tag(p_meta);
    v_body := v_file ->> 'name';
  elsif v_kind in ('invite', 'join') then
    if coalesce(p_meta ->> 'game', '') !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
      raise exception 'Bad game' using errcode = '22023';
    end if;
    if v_kind = 'invite' and coalesce(p_meta ->> 'code', '') !~ '^[A-Z0-9]{3,8}$' then
      raise exception 'Bad code' using errcode = '22023';
    end if;
    v_meta := jsonb_build_object('game', p_meta ->> 'game') || case when v_kind = 'invite' then jsonb_build_object('code', p_meta ->> 'code') else '{}'::jsonb end;
    if exists (select 1 from public.dms d where d.from_id = v_me and d.to_id = p_to and d.kind = v_kind and d.meta = v_meta and d.read_at is null and d.created_at > now() - interval '30 seconds') then
      select d.id into v_id from public.dms d where d.from_id = v_me and d.to_id = p_to and d.kind = v_kind and d.meta = v_meta and d.read_at is null order by d.id desc limit 1;
      return v_id;
    end if;
    perform private.rate_check('party', 1, interval '3 seconds');
    perform private.rate_check('party_h', 300, interval '1 hour');
    delete from public.dms d where d.from_id = v_me and d.to_id = p_to and d.kind = v_kind and d.read_at is null and d.meta ->> 'game' = v_meta ->> 'game';
  elsif v_kind = 'game' then
    select x.meta, x.body into v_meta, v_body from private.tg_card(v_me, 'dm', p_to, p_meta) x;
  else
    raise exception 'Bad kind' using errcode = '22023';
  end if;
  if v_kind in ('image', 'voice') and p_meta -> 'once' = 'true'::jsonb then
    v_meta := (v_meta - 'alb' - 'mn') || private.chatmsg_once();
    v_body := null;
  end if;
  insert into public.dms (from_id, to_id, kind, body, meta, exp_at) values (v_me, p_to, v_kind, v_body, v_meta, private.chatmsg_exp('dm', p_to, v_me)) returning id into v_id;
  if v_kind in ('image', 'file', 'voice') then
    perform private.files_sweep(v_me);
  end if;
  return v_id;
end;
$$;

create or replace function public.dm_thread(p_with uuid, p_after bigint default 0)
returns table (id bigint, mine boolean, kind text, body text, meta jsonb, created_at timestamptz, read_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select * from (
    select d.id, d.from_id = auth.uid(), d.kind, case when d.deleted_at is null then d.body end,
      case when d.deleted_at is not null then '{}'::jsonb when d.meta ->> 'once' = 'true' then d.meta - 'path' else d.meta end, d.created_at,
      case when d.to_id = auth.uid() or private.chatmsg_rr(d.from_id, d.to_id) then d.read_at end
    from public.dms d
    where auth.uid() is not null
      and ((d.from_id = auth.uid() and d.to_id = p_with) or (d.to_id = auth.uid() and d.from_id = p_with))
      and not exists (select 1 from public.chat_hidden h where h.user_id = auth.uid() and h.msg_id = d.id)
      and d.id > coalesce(p_after, 0)
      and d.kind <> 'system'
      and (d.exp_at is null or d.exp_at > now())
    order by d.id desc
    limit 200
  ) t order by t.id;
$$;

create or replace function public.dm_read(p_with uuid)
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  select 0;
$$;

drop function if exists public.dm_inbox();
set check_function_bodies = off;
create or replace function public.dm_inbox()
returns table (other_id uuid, last_id bigint, last_kind text, last_body text, last_mine boolean, last_at timestamptz, unread integer, last_meta jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select o.other_id, l.id, l.kind, case when l.deleted_at is null then l.body end, l.from_id = auth.uid(), l.created_at,
    (select count(*)::integer from public.dms x where x.to_id = auth.uid() and x.from_id = o.other_id and x.read_at is null and x.deleted_at is null and x.kind <> 'system' and (x.exp_at is null or x.exp_at > now())),
    case when l.deleted_at is not null then '{}'::jsonb when l.meta ->> 'once' = 'true' then l.meta - 'path' else l.meta end
  from (
    select distinct case when d.from_id = auth.uid() then d.to_id else d.from_id end as other_id
    from public.dms d where auth.uid() is not null and (d.from_id = auth.uid() or d.to_id = auth.uid()) and d.group_id is null
  ) o
  cross join lateral (
    select d.* from public.dms d
    where ((d.from_id = auth.uid() and d.to_id = o.other_id) or (d.to_id = auth.uid() and d.from_id = o.other_id)) and d.kind <> 'system' and (d.exp_at is null or d.exp_at > now())
    order by d.id desc limit 1
  ) l
  where not exists (select 1 from public.user_blocks b where b.blocker = auth.uid() and b.blocked = o.other_id)
  order by l.id desc;
$$;
reset check_function_bodies;

create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return jsonb_build_object(
    'overview', (select to_jsonb(o) from admin.overview o),
    'daily', coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from (select * from admin.daily_active_users order by day desc limit 30) d), '[]'::jsonb),
    'signups', coalesce((select jsonb_agg(to_jsonb(s) order by s.day) from (select * from admin.signups_daily order by day desc limit 30) s), '[]'::jsonb),
    'games', coalesce((select jsonb_agg(to_jsonb(g)) from (
      select coalesce(m.game_id, t.game_id, e.game_id, a.game_id) as game_id,
        coalesce(m.launches, 0) as launches, coalesce(m.plays, 0) as plays, coalesce(m.players, 0) as players,
        coalesce(m.launches_7d, 0) as launches_7d, coalesce(t.hours, 0) as hours, coalesce(t.hours_7d, 0) as hours_7d,
        coalesce(t.avg_minutes_per_visit, 0) as avg_min, coalesce(e.errors, 0) as errors, coalesce(e.errors_7d, 0) as errors_7d,
        e.last_error, e.last_error_at, coalesce(a.accounts, 0) as accounts, m.last_launch
      from admin.most_played_games m
      full join admin.most_time_played t on t.game_id = m.game_id
      full join (
        select x.game_id, count(*) as errors, count(*) filter (where x.created_at > now() - interval '7 days') as errors_7d,
          (array_agg(x.props ->> 'msg' order by x.created_at desc))[1] as last_error, max(x.created_at) as last_error_at
        from private.an_ev x where x.event = 'error' and x.game_id is not null group by x.game_id
      ) e on e.game_id = coalesce(m.game_id, t.game_id)
      full join admin.account_game_totals a on a.game_id = coalesce(m.game_id, t.game_id, e.game_id)
    ) g), '[]'::jsonb),
    'players', coalesce((select jsonb_agg(to_jsonb(p)) from (
      select s.user_id, pr.username, pr.display_name, s.game_id, s.plays, s.seconds_played, s.best_score, s.last_played
      from public.game_stats s left join public.profiles pr on pr.id = s.user_id
      where private.an_user_ok(s.user_id)
      order by s.seconds_played desc limit 300
    ) p), '[]'::jsonb),
    'errors', coalesce((select jsonb_agg(to_jsonb(r)) from (select * from admin.recent_errors limit 60) r), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(to_jsonb(d)) from (select * from admin.devices limit 20) d), '[]'::jsonb),
    'searches', coalesce((select jsonb_agg(to_jsonb(q)) from (select * from admin.top_searches limit 25) q), '[]'::jsonb),
    'retention', coalesce((select jsonb_agg(to_jsonb(r)) from (select * from admin.retention limit 14) r), '[]'::jsonb),
    'at', now()
  );
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dm', 'dm', false, 3145728, array['image/webp', 'image/jpeg', 'image/png', 'image/gif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "dm: upload to friend" on storage.objects;
create policy "dm: upload to friend" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dm'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.friends f where f.user_id = (select auth.uid()) and f.friend_id::text = (storage.foldername(name))[2])
    and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.locked)
  );
drop policy if exists "dm: read own conversations" on storage.objects;
create policy "dm: read own conversations" on storage.objects for select to authenticated
  using (bucket_id = 'dm' and (select auth.uid())::text in ((storage.foldername(name))[1], (storage.foldername(name))[2]));

revoke all on function public.admin_list_users() from public, anon, authenticated;
revoke all on function public.admin_user_games(uuid) from public, anon, authenticated;
revoke all on function public.admin_set_username(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_delete_user(uuid) from public, anon, authenticated;
revoke all on function public.admin_stats() from public, anon, authenticated;
revoke all on function public.dm_send(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.dm_thread(uuid, bigint) from public, anon, authenticated;
revoke all on function public.dm_read(uuid) from public, anon, authenticated;
revoke all on function public.dm_inbox() from public, anon, authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_user_games(uuid) to authenticated;
grant execute on function public.admin_set_username(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.dm_send(uuid, text, text, jsonb) to authenticated;
grant execute on function public.dm_thread(uuid, bigint) to authenticated;
grant execute on function public.dm_read(uuid) to authenticated;
grant execute on function public.dm_inbox() to authenticated;

create table if not exists public.presence_samples (
  at timestamptz primary key,
  online integer not null check (online between 0 and 1000000)
);
alter table public.presence_samples enable row level security;
revoke all on public.presence_samples from anon, authenticated;
grant all on public.presence_samples to service_role;

create or replace function public.admin_presence_sample(p_online integer)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_at timestamptz := to_timestamp(floor(extract(epoch from now()) / 300) * 300);
begin
  perform private.need_admin();
  insert into public.presence_samples as s (at, online) values (v_at, greatest(0, least(coalesce(p_online, 0), 1000000)))
    on conflict (at) do update set online = greatest(s.online, excluded.online);
  if random() < 0.01 then
    delete from public.presence_samples where at < now() - interval '2 years';
  end if;
  return true;
end;
$$;

create or replace function public.admin_stats_v2(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 366));
  v_to date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_to - (v_days - 1);
  v_since timestamptz := (v_from::timestamp at time zone 'Europe/Paris');
  v_today timestamptz := (v_to::timestamp at time zone 'Europe/Paris');
  v_wk timestamptz := ((v_to - 6)::timestamp at time zone 'Europe/Paris');
  v_m30 timestamptz := ((v_to - 29)::timestamp at time zone 'Europe/Paris');
  v_lo timestamptz;
  r jsonb;
begin
  perform private.need_admin();
  v_lo := least(v_since, v_wk);
  with p as materialized (
    select x.who, x.game_id, x.visit, x.at, x.sec, (x.at at time zone 'Europe/Paris')::date as day
    from private.play_rows(v_lo) x
  ), ev as materialized (
    select a.game_id, a.event, a.created_at, a.who
    from private.an_ev a
    where a.created_at >= v_lo and a.game_id is not null and a.event in ('game_launch', 'game_play')
  ), pg as (
    select p.game_id,
      coalesce(sum(p.sec) filter (where p.at >= v_since), 0) as sec,
      coalesce(sum(p.sec) filter (where p.at >= v_wk), 0) as sec_7d,
      count(distinct p.visit) filter (where p.at >= v_since) as visits
    from p
    group by p.game_id
  ), eg as (
    select e.game_id,
      count(*) filter (where e.event = 'game_launch' and e.created_at >= v_since) as launches,
      count(*) filter (where e.event = 'game_launch' and e.created_at >= v_wk) as launches_7d,
      count(*) filter (where e.event = 'game_play' and e.created_at >= v_since) as plays
    from ev e
    group by e.game_id
  ), pl as (
    select z.game_id, count(distinct z.who) as players
    from (
      select e.game_id, e.who from ev e where e.created_at >= v_since
      union
      select p.game_id, p.who from p where p.at >= v_since
    ) z
    group by z.game_id
  ), ag as (
    select a.game_id,
      count(*) filter (where a.event = 'game_launch') as launches_all,
      max(a.created_at) filter (where a.event = 'game_launch') as last_launch,
      count(*) filter (where a.event = 'error' and a.created_at >= v_since) as errors,
      count(*) filter (where a.event = 'error' and a.created_at > v_wk) as errors_7d,
      (array_agg(a.props ->> 'msg' order by a.created_at desc) filter (where a.event = 'error'))[1] as last_error,
      max(a.created_at) filter (where a.event = 'error') as last_error_at
    from private.an_ev a
    where a.game_id is not null and a.event in ('game_launch', 'error')
    group by a.game_id
  ), sg as (
    select s.game_id, count(*) as accounts, round((sum(s.seconds_played) / 3600)::numeric, 1) as acct_hours
    from public.game_stats s
    where private.an_user_ok(s.user_id)
    group by s.game_id
  ), k as (
    select pg.game_id from pg where pg.sec > 0
    union select eg.game_id from eg
    union select ag.game_id from ag
    union select sg.game_id from sg
  ), g as (
    select k.game_id,
      coalesce(eg.launches, 0) as launches, coalesce(eg.launches_7d, 0) as launches_7d, coalesce(ag.launches_all, 0) as launches_all,
      coalesce(eg.plays, 0) as plays, coalesce(pl.players, 0) as players,
      coalesce(pg.sec, 0) as sec, coalesce(pg.sec_7d, 0) as sec_7d,
      greatest(coalesce(eg.launches, 0), coalesce(pg.visits, 0)) as visits,
      coalesce(ag.errors, 0) as errors, coalesce(ag.errors_7d, 0) as errors_7d, ag.last_error, ag.last_error_at,
      coalesce(sg.accounts, 0) as accounts, coalesce(sg.acct_hours, 0) as acct_hours, ag.last_launch
    from k
    left join pg on pg.game_id = k.game_id
    left join eg on eg.game_id = k.game_id
    left join pl on pl.game_id = k.game_id
    left join ag on ag.game_id = k.game_id
    left join sg on sg.game_id = k.game_id
  )
  select jsonb_build_object(
    'days', v_days,
    'measure', 3,
    'today', v_to,
    'staff', true,
    'series', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', d.day,
        'active', coalesce(e.active, 0),
        'signed_in', coalesce(e.signed_in, 0),
        'sessions', coalesce(vs.sessions, 0),
        'launches', coalesce(e.launches, 0),
        'hours', round(coalesce(h.sec, 0) / 3600, 2),
        'signups', coalesce(s.signups, 0),
        'peak', coalesce(od.peak, pk.peak, tk.peak)
      ) order by d.day)
      from (select generate_series(v_from, v_to, interval '1 day')::date as day) d
      left join (
        select w.day,
          count(distinct w.who) as active,
          count(distinct w.user_id) as signed_in,
          count(*) filter (where w.event = 'game_launch') as launches
        from admin.events_who w
        where w.created_at >= v_since
        group by w.day
      ) e on e.day = d.day
      left join (
        select (v.t0 at time zone 'Europe/Paris')::date as day, count(*) as sessions
        from private.an_visits(v_since - interval '1 day') v
        where v.t0 >= v_since
        group by 1
      ) vs on vs.day = d.day
      left join (select o.day, o.n as peak from private.online_day o where o.day >= v_from) od on od.day = d.day
      left join (select p.day, sum(p.sec) as sec from p where p.at >= v_since group by p.day) h on h.day = d.day
      left join (
        select (u.created_at at time zone 'Europe/Paris')::date as day, count(*) as signups
        from auth.users u
        where u.created_at >= v_since and private.an_user_ok(u.id)
        group by 1
      ) s on s.day = d.day
      left join (
        select (x.at at time zone 'Europe/Paris')::date as day, max(x.online) as peak
        from public.presence_samples x
        where x.at >= v_since
        group by 1
      ) pk on pk.day = d.day
      left join (
        select (t.at at time zone 'Europe/Paris')::date as day, max(t.n) as peak
        from (select pt.at, count(*) as n from private.presence_ticks pt where pt.at >= v_since and private.an_user_ok(pt.user_id) group by pt.at) t
        group by 1
      ) tk on tk.day = d.day
    ), '[]'::jsonb),
    'game_days', coalesce((
      select jsonb_object_agg(gd.game_id, gd.days)
      from (
        select kk.game_id, jsonb_agg(coalesce(c.n, 0) order by d.day) as days
        from (select distinct e.game_id from ev e where e.event = 'game_launch' and e.created_at >= v_since) kk
        cross join (select generate_series(v_from, v_to, interval '1 day')::date as day) d
        left join (
          select e.game_id, (e.created_at at time zone 'Europe/Paris')::date as day, count(*) as n
          from ev e
          where e.event = 'game_launch' and e.created_at >= v_since
          group by 1, 2
        ) c on c.game_id = kk.game_id and c.day = d.day
        group by kk.game_id
      ) gd
    ), '{}'::jsonb),
    'game_hours', coalesce((select jsonb_object_agg(g.game_id, round(g.sec / 3600, 2)) from g where g.sec > 0), '{}'::jsonb),
    'games', coalesce((
      select jsonb_agg(jsonb_build_object(
        'game_id', g.game_id,
        'launches', g.launches, 'launches_7d', g.launches_7d, 'launches_all', g.launches_all,
        'plays', g.plays, 'players', g.players,
        'hours', round(g.sec / 3600, 2), 'hours_7d', round(g.sec_7d / 3600, 2), 'sec', round(g.sec),
        'visits', g.visits,
        'avg_min', case when g.visits > 0 then round(g.sec / 60 / g.visits, 1) else 0 end,
        'errors', g.errors, 'errors_7d', g.errors_7d, 'last_error', g.last_error, 'last_error_at', g.last_error_at,
        'accounts', g.accounts, 'acct_hours', g.acct_hours, 'last_launch', g.last_launch
      ) order by g.launches desc, g.sec desc, g.game_id)
      from g
    ), '[]'::jsonb),
    'play', (
      select jsonb_build_object(
        'hours', round(coalesce(sum(p.sec), 0) / 3600, 2),
        'legacy_hours', round(coalesce(sum(p.sec) filter (where p.visit is null), 0) / 3600, 2),
        'players', count(distinct p.who),
        'visits', (select count(*) from ev e where e.event = 'game_launch' and e.created_at >= v_since),
        'since', v_since
      )
      from p
      where p.at >= v_since
    ),
    'device_split', coalesce((
      select jsonb_agg(jsonb_build_object('device', z.device, 'sessions', z.n) order by z.n desc)
      from (
        select coalesce(a.device, 'unknown') as device, count(distinct a.session_id) as n
        from private.an_ev a
        where a.event = 'session' and a.created_at >= v_since
        group by 1
      ) z
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(to_jsonb(z) order by z.sessions desc)
      from (
        select coalesce(a.device, 'unknown') as device, a.props ->> 'os' as os, a.props ->> 'browser' as browser, count(distinct a.session_id) as sessions
        from private.an_ev a
        where a.event = 'session' and a.created_at >= v_since
        group by 1, 2, 3
        order by 4 desc
        limit 20
      ) z
    ), '[]'::jsonb),
    'overview', (
      select jsonb_build_object(
        'accounts', (select count(*) from auth.users u where u.deleted_at is null and private.an_user_ok(u.id)),
        'active_today', count(distinct w.who) filter (where w.created_at >= v_today),
        'signed_in_today', count(distinct w.user_id) filter (where w.created_at >= v_today),
        'active_yesterday', count(distinct w.who) filter (where w.day = v_to - 1),
        'active_7d', count(distinct w.who) filter (where w.created_at >= v_wk),
        'signed_in_7d', count(distinct w.user_id) filter (where w.created_at >= v_wk),
        'active_p7', count(distinct w.who) filter (where w.day between v_to - 13 and v_to - 7),
        'active_30d', count(distinct w.who) filter (where w.created_at >= v_m30),
        'signed_in_30d', count(distinct w.user_id) filter (where w.created_at >= v_m30),
        'active_p30', count(distinct w.who) filter (where w.created_at < v_m30)
      )
      from admin.events_who w
      where w.created_at >= ((v_to - 59)::timestamp at time zone 'Europe/Paris')
    ),
    'players', coalesce((
      select jsonb_agg(to_jsonb(t))
      from (
        select s.user_id, pr.username, pr.display_name, s.game_id, s.plays, s.seconds_played, s.best_score, s.last_played
        from public.game_stats s
        left join public.profiles pr on pr.id = s.user_id
        where private.an_user_ok(s.user_id)
        order by s.seconds_played desc
        limit 300
      ) t
    ), '[]'::jsonb),
    'errors', coalesce((
      select jsonb_agg(to_jsonb(t))
      from (
        select a.created_at, a.game_id, a.props ->> 'where' as place, a.props ->> 'msg' as message, a.device, a.session_id
        from private.an_ev a
        where a.event = 'error' and a.created_at >= v_since
        order by a.created_at desc
        limit 60
      ) t
    ), '[]'::jsonb),
    'searches', coalesce((
      select jsonb_agg(to_jsonb(t))
      from (
        select a.props ->> 'q' as query, count(distinct a.session_id) as searches,
          count(distinct a.session_id) filter (where private.jnum(a.props, 'n') = 0) as with_no_results,
          max(a.created_at) as last_searched
        from private.an_ev a
        where a.event = 'search' and a.created_at >= v_since and coalesce(a.props ->> 'q', '') <> ''
        group by 1
        order by 2 desc, 1
        limit 25
      ) t
    ), '[]'::jsonb),
    'retention', coalesce((select jsonb_agg(to_jsonb(t)) from (select * from admin.retention limit 14) t), '[]'::jsonb),
    'peak_samples', (select count(*) from public.presence_samples x where x.at >= v_since) + (select count(distinct pt.at) from private.presence_ticks pt where pt.at >= v_since),
    'at', now()
  ) into r;
  return r;
end;
$$;

create or replace function public.admin_delete_ticket(p_ticket bigint)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  perform private.admin_log('ticket_delete', t.user_id, jsonb_build_object('ticket', t.id, 'subject', t.subject)) from public.tickets t where t.id = p_ticket;
  delete from public.ticket_messages m where m.ticket_id = p_ticket;
  delete from public.tickets t where t.id = p_ticket;
  if not found then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;
  return true;
end;
$$;

revoke all on function public.admin_presence_sample(integer) from public, anon, authenticated;
revoke all on function public.admin_stats_v2(integer) from public, anon, authenticated;
revoke all on function public.admin_delete_ticket(bigint) from public, anon, authenticated;
grant execute on function public.admin_presence_sample(integer) to authenticated;
grant execute on function public.admin_stats_v2(integer) to authenticated;
grant execute on function public.admin_delete_ticket(bigint) to authenticated;

create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid,
  action text not null check (action ~ '^[a-z_]{2,32}$'),
  target_user uuid,
  detail jsonb not null default '{}'::jsonb check (pg_column_size(detail) <= 32768)
);
create index if not exists admin_log_target_idx on public.admin_log (target_user, id desc);
alter table public.admin_log enable row level security;
revoke all on public.admin_log from anon, authenticated;
grant all on public.admin_log to service_role;

create or replace function private.admin_log(p_action text, p_target uuid, p_detail jsonb default '{}'::jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  insert into public.admin_log (admin_id, action, target_user, detail)
  values (auth.uid(), p_action, p_target, coalesce(jsonb_strip_nulls(p_detail), '{}'::jsonb));
end;
$$;

alter table public.profiles add column if not exists locked_until timestamptz;
alter table public.profiles add column if not exists seen_version integer;
alter table public.profiles drop constraint if exists profiles_seen_version_check;
alter table public.profiles add constraint profiles_seen_version_check check (seen_version is null or seen_version between 0 and 1000000);
create index if not exists profiles_locked_until_idx on public.profiles (locked_until) where locked and locked_until is not null;
grant select (seen_version) on public.profiles to authenticated;
grant update (seen_version) on public.profiles to authenticated;

create or replace function private.lock_expire(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  with x as (
    update public.profiles p
      set locked = false, locked_reason = null, locked_until = null
      where p.locked and p.locked_until is not null and p.locked_until <= now() and (p_uid is null or p.id = p_uid)
      returning p.id
  )
  insert into public.admin_log (admin_id, action, target_user)
  select null, 'expire', x.id from x;
end;
$$;







create or replace function public.admin_lock_until(p_uid uuid, p_reason text default null, p_until timestamptz default null)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_reason text := private.clean_text(p_reason, 500);
begin
  if p_uid = v_me then
    raise exception 'You cannot lock your own account' using errcode = '42501';
  end if;
  perform private.guard_rank(p_uid);
  if p_until is not null and (p_until <= now() or p_until > now() + interval '10 years') then
    raise exception 'Pick an end time in the future' using errcode = '22023';
  end if;
  update public.profiles p
    set locked = true, locked_reason = v_reason, locked_until = p_until
    where p.id = p_uid;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  perform private.admin_log('lock', p_uid, jsonb_build_object('reason', v_reason, 'until', p_until));
  return true;
end;
$$;





create or replace function public.admin_log_reset(p_uid uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  perform private.guard_rank(p_uid);
  if not exists (select 1 from auth.users u where u.id = p_uid) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  perform private.admin_log('reset_email', p_uid, '{}'::jsonb);
  return true;
end;
$$;

create or replace function public.admin_log_list(p_limit integer default 50, p_before bigint default null, p_target uuid default null)
returns table (id bigint, at timestamptz, admin_id uuid, admin_username text, admin_display text, action text, target_user uuid, target_username text, target_display text, detail jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return query
    select l.id, l.at, l.admin_id, a.username, a.display_name, l.action, l.target_user, t.username, t.display_name, l.detail
    from public.admin_log l
    left join public.profiles a on a.id = l.admin_id
    left join public.profiles t on t.id = l.target_user
    where (p_before is null or l.id < p_before) and (p_target is null or l.target_user = p_target)
    order by l.id desc
    limit greatest(1, least(coalesce(p_limit, 50), 200));
end;
$$;

create table if not exists public.site_flags (
  id smallint primary key default 1 check (id = 1),
  maintenance boolean not null default false,
  maintenance_msg text check (maintenance_msg is null or char_length(maintenance_msg) <= 500),
  banner text check (banner is null or char_length(banner) <= 300),
  banner_level text not null default 'info' check (banner_level in ('info', 'warning')),
  banner_until timestamptz,
  disabled_games text[] not null default '{}'::text[] check (cardinality(disabled_games) <= 200),
  disabled_msg text check (disabled_msg is null or char_length(disabled_msg) <= 300),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.site_flags (id) values (1) on conflict (id) do nothing;
alter table public.site_flags add column if not exists features jsonb not null default '{}'::jsonb;
alter table public.site_flags enable row level security;
revoke all on public.site_flags from anon, authenticated;
grant all on public.site_flags to service_role;

create or replace function public.get_site_flags()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select jsonb_build_object(
      'maintenance', f.maintenance,
      'maintenance_msg', f.maintenance_msg,
      'banner', case when f.banner_until is null or f.banner_until > now() then f.banner end,
      'banner_level', f.banner_level,
      'banner_until', f.banner_until,
      'disabled_games', to_jsonb(f.disabled_games),
      'disabled_msg', f.disabled_msg,
      'features', coalesce((select jsonb_object_agg(k.key, jsonb_build_object('mode', k.value ->> 'mode', 'share', coalesce((k.value ->> 'share')::integer, 0))) from jsonb_each(f.features) k where jsonb_typeof(k.value) = 'object'), '{}'::jsonb),
      'updated_at', f.updated_at
    )
    from public.site_flags f where f.id = 1
  ), '{}'::jsonb);
$$;

create or replace function public.admin_set_site_flags(p_flags jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_old jsonb := public.get_site_flags();
  v_games text[];
  v_until timestamptz;
  v_level text := coalesce(p_flags ->> 'banner_level', 'info');
begin
  if p_flags is null or jsonb_typeof(p_flags) <> 'object' then
    raise exception 'Bad flags' using errcode = '22023';
  end if;
  if v_level not in ('info', 'warning') then
    v_level := 'info';
  end if;
  select coalesce(array_agg(distinct g.value order by g.value), '{}'::text[]) into v_games
    from jsonb_array_elements_text(case when jsonb_typeof(p_flags -> 'disabled_games') = 'array' then p_flags -> 'disabled_games' else '[]'::jsonb end) g
    where g.value ~ '^[a-z0-9][a-z0-9-]{0,39}$';
  if cardinality(v_games) > 200 then
    raise exception 'Too many games' using errcode = '22023';
  end if;
  begin
    v_until := nullif(p_flags ->> 'banner_until', '')::timestamptz;
  exception when others then
    raise exception 'Bad end time' using errcode = '22023';
  end;
  insert into public.site_flags (id) values (1) on conflict (id) do nothing;
  update public.site_flags f set
    maintenance = coalesce((p_flags ->> 'maintenance')::boolean, false),
    maintenance_msg = private.clean_text(p_flags ->> 'maintenance_msg', 500),
    banner = private.clean_text(p_flags ->> 'banner', 300),
    banner_level = v_level,
    banner_until = v_until,
    disabled_games = v_games,
    disabled_msg = private.clean_text(p_flags ->> 'disabled_msg', 300),
    updated_at = now(),
    updated_by = v_me
  where f.id = 1;
  perform private.admin_log('site', null, jsonb_build_object('before', v_old, 'after', public.get_site_flags()));
  return public.get_site_flags();
end;
$$;

create table if not exists public.favourites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game_id text not null check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);
alter table public.favourites enable row level security;
drop policy if exists "favourites: read own" on public.favourites;
create policy "favourites: read own" on public.favourites for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "favourites: insert own" on public.favourites;
create policy "favourites: insert own" on public.favourites for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "favourites: delete own" on public.favourites;
create policy "favourites: delete own" on public.favourites for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.favourites from anon, authenticated;
grant all on public.favourites to service_role;
grant select, delete on public.favourites to authenticated;
grant insert (user_id, game_id) on public.favourites to authenticated;
drop trigger if exists favourites_cap on public.favourites;
create trigger favourites_cap before insert on public.favourites
  for each row execute function private.cap_rows('user_id', '300', 'game_id');

revoke all on function public.my_status() from public, anon, authenticated;
revoke all on function public.touch_presence(text, text) from public, anon, authenticated;
revoke all on function public.admin_list_users() from public, anon, authenticated;
revoke all on function public.admin_set_role(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_set_password(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_lock(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.admin_lock_until(uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_set_username(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_delete_user(uuid) from public, anon, authenticated;
revoke all on function public.admin_delete_ticket(bigint) from public, anon, authenticated;
revoke all on function public.ticket_set_status(bigint, text) from public, anon, authenticated;
revoke all on function public.admin_log_reset(uuid) from public, anon, authenticated;
revoke all on function public.admin_log_list(integer, bigint, uuid) from public, anon, authenticated;
revoke all on function public.get_site_flags() from public, anon, authenticated;
revoke all on function public.admin_set_site_flags(jsonb) from public, anon, authenticated;
grant execute on function public.my_status() to authenticated;
grant execute on function public.touch_presence(text, text) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_lock(uuid, boolean, text) to authenticated;
grant execute on function public.admin_lock_until(uuid, text, timestamptz) to authenticated;
grant execute on function public.admin_set_username(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.admin_delete_ticket(bigint) to authenticated;
grant execute on function public.ticket_set_status(bigint, text) to authenticated;
grant execute on function public.admin_log_reset(uuid) to authenticated;
grant execute on function public.admin_log_list(integer, bigint, uuid) to authenticated;
grant execute on function public.get_site_flags() to anon, authenticated;
grant execute on function public.admin_set_site_flags(jsonb) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('user', 'admin', 'owner'));

create or replace function private.need_owner()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid and p.role = 'owner' and not p.locked) then
    raise exception 'Owners only' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

create or replace function private.guard_owner_target(p_uid uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles p where p.id = p_uid and p.role = 'owner')
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner' and not p.locked) then
    raise exception 'Only an owner can change an owner' using errcode = '42501';
  end if;
end;
$$;









create table if not exists public.site_gate (
  id smallint primary key default 1 check (id = 1),
  slot jsonb not null check (pg_column_size(slot) <= 2048),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.site_gate enable row level security;
revoke all on public.site_gate from anon, authenticated;
grant all on public.site_gate to service_role;

set check_function_bodies = off;
create or replace function public.get_gate_slot()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when g.open_key is null then g.slot else g.slot || jsonb_build_object('o', g.open_key) end
  from public.site_gate g
  where g.id = 1;
$$;
reset check_function_bodies;

create or replace function public.owner_set_gate(p_slot jsonb)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_owner();
  v_n integer;
begin
  if p_slot is null or jsonb_typeof(p_slot) <> 'object'
    or (select count(*) from jsonb_object_keys(p_slot)) <> 5
    or p_slot -> 'v' is distinct from '1'::jsonb
    or jsonb_typeof(p_slot -> 'n') is distinct from 'number'
    or jsonb_typeof(p_slot -> 's') is distinct from 'string'
    or jsonb_typeof(p_slot -> 'i') is distinct from 'string'
    or jsonb_typeof(p_slot -> 'c') is distinct from 'string'
    or (p_slot ->> 'n') !~ '^[0-9]{6,7}$'
    or (p_slot ->> 's') !~ '^[A-Za-z0-9+/]{22}==$'
    or (p_slot ->> 'i') !~ '^[A-Za-z0-9+/]{16}$'
    or (p_slot ->> 'c') !~ '^[A-Za-z0-9+/]{64}$' then
    raise exception 'Bad password slot' using errcode = '22023';
  end if;
  v_n := (p_slot ->> 'n')::integer;
  if v_n < 100000 or v_n > 5000000 then
    raise exception 'Bad password slot' using errcode = '22023';
  end if;
  insert into public.site_gate (id, slot, updated_at, updated_by)
    values (1, jsonb_build_object('v', 1, 's', p_slot ->> 's', 'n', v_n, 'i', p_slot ->> 'i', 'c', p_slot ->> 'c'), now(), v_me)
    on conflict (id) do update set slot = excluded.slot, updated_at = excluded.updated_at, updated_by = excluded.updated_by;
  perform private.admin_log('site_password', null, '{}'::jsonb);
  return now();
end;
$$;

update public.profiles p set role = 'owner'
  where p.id = (select u.id from auth.users u where u.email = 'gabriel06401@gmail.com')
    and p.role is distinct from 'owner';

revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.admin_set_role(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_set_password(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_lock(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.admin_lock_until(uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_set_username(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_delete_user(uuid) from public, anon, authenticated;
revoke all on function public.admin_log_reset(uuid) from public, anon, authenticated;
revoke all on function public.get_gate_slot() from public, anon, authenticated;
revoke all on function public.owner_set_gate(jsonb) from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_lock(uuid, boolean, text) to authenticated;
grant execute on function public.admin_lock_until(uuid, text, timestamptz) to authenticated;
grant execute on function public.admin_set_username(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.admin_log_reset(uuid) to authenticated;
grant execute on function public.get_gate_slot() to anon, authenticated;
grant execute on function public.owner_set_gate(jsonb) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

create index if not exists analytics_session_idx on public.analytics_events (session_id, event);

create table if not exists public.game_votes (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  game_id text not null,
  vote smallint not null,
  user_id uuid references auth.users (id) on delete set null
);
alter table public.game_votes drop constraint if exists game_votes_game_check;
alter table public.game_votes add constraint game_votes_game_check check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table public.game_votes drop constraint if exists game_votes_vote_check;
alter table public.game_votes add constraint game_votes_vote_check check (vote in (-1, 1));
create unique index if not exists game_votes_user_game on public.game_votes (user_id, game_id) where user_id is not null;
create index if not exists game_votes_game_idx on public.game_votes (game_id);
alter table public.game_votes enable row level security;
revoke all on public.game_votes from anon, authenticated;
grant all on public.game_votes to service_role;

create or replace function public.vote_game(p_game text, p_vote integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ip text := private.client_ip();
begin
  if p_game is null or p_game !~ '^[a-z0-9][a-z0-9-]{0,39}$' or p_vote is null or p_vote not in (-1, 1) then
    raise exception 'Bad vote' using errcode = '22023';
  end if;
  if private.over('v:' || coalesce(v_uid::text, md5(v_ip)), date_trunc('hour', now()), 60) then
    raise exception 'Too many votes' using errcode = '54000';
  end if;
  if v_uid is not null then
    insert into public.game_votes (game_id, vote, user_id) values (p_game, p_vote, v_uid)
      on conflict (user_id, game_id) where user_id is not null do update set vote = excluded.vote, created_at = now();
  else
    insert into public.game_votes (game_id, vote) values (p_game, p_vote);
  end if;
end;
$$;

create or replace function private.jnum(p jsonb, k text)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(p -> k) = 'number' then (p ->> k)::numeric end
$$;

create or replace function private.jbool(p jsonb, k text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(p -> k) = 'boolean' then (p ->> k)::boolean end
$$;

set check_function_bodies = off;
create or replace function private.ins_top(p_event text, p_key text, p_since timestamptz, p_n integer default 15)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb)
  from (
    select e.props ->> p_key as k, count(distinct e.session_id) as n
    from private.an_ev e
    where e.event = p_event and e.created_at >= p_since and coalesce(e.props ->> p_key, '') <> ''
    group by 1
    order by 2 desc, 1
    limit p_n
  ) t
$$;
reset check_function_bodies;

set check_function_bodies = off;
create or replace function private.ins_share(p_event text, p_key text, p_since timestamptz)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('n', count(*), 'yes', count(*) filter (where private.jbool(e.props, p_key)))
  from private.an_ev e
  where e.event = p_event and e.created_at >= p_since and private.jbool(e.props, p_key) is not null
$$;
reset check_function_bodies;

create or replace function public.admin_insights(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 366));
  v_since timestamptz := ((((now() at time zone 'Europe/Paris')::date - (v_days - 1))::timestamp at time zone 'Europe/Paris'));
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_today - (v_days - 1);
  r jsonb;
begin
  perform private.need_admin();

  r := jsonb_build_object('days', v_days, 'at', now());

  r := r || jsonb_build_object('coverage', jsonb_build_object(
    'sessions', (select count(distinct session_id) from private.an_ev where created_at >= v_since),
    'geo', (select count(distinct session_id) from private.an_ev where event = 'env_geo' and created_at >= v_since),
    'dev', (select count(distinct session_id) from private.an_ev where event = 'env_dev' and created_at >= v_since)
  ));

  r := r || jsonb_build_object('geo', jsonb_build_object(
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select coalesce(nullif(e.props ->> 'cc', ''), e.props ->> 'scc') as k, count(distinct e.session_id) as n
        from private.an_ev e
        where e.event = 'env_geo' and e.created_at >= v_since and coalesce(nullif(e.props ->> 'cc', ''), e.props ->> 'scc', '') <> ''
        group by 1 order by 2 desc, 1 limit 30
      ) t), '[]'::jsonb),
    'regions', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select concat_ws(', ', e.props ->> 'region', e.props ->> 'cc') as k, count(distinct e.session_id) as n
        from private.an_ev e
        where e.event = 'env_geo' and e.created_at >= v_since and coalesce(e.props ->> 'region', '') <> ''
        group by 1 order by 2 desc, 1 limit 20
      ) t), '[]'::jsonb),
    'cities', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select concat_ws(', ', e.props ->> 'city', e.props ->> 'cc') as k, count(distinct e.session_id) as n
        from private.an_ev e
        where e.event = 'env_geo' and e.created_at >= v_since and coalesce(e.props ->> 'city', '') <> ''
        group by 1 order by 2 desc, 1 limit 20
      ) t), '[]'::jsonb),
    'isps', private.ins_top('env_geo', 'isp', v_since, 20),
    'tz', private.ins_top('env_geo', 'tz', v_since, 12),
    'net', private.ins_top('env_geo', 'net', v_since, 6),
    'ctype', private.ins_top('env_geo', 'ctype', v_since, 8),
    'vpn', private.ins_share('env_geo', 'vpn', v_since),
    'dc', private.ins_share('env_geo', 'dc', v_since),
    'save', private.ins_share('env_geo', 'save', v_since),
    'speed', (
      select jsonb_build_object(
        'dl', round(percentile_cont(0.5) within group (order by private.jnum(e.props, 'dl'))::numeric, 1),
        'rtt', round(percentile_cont(0.5) within group (order by private.jnum(e.props, 'rtt'))::numeric))
      from private.an_ev e
      where e.event = 'env_geo' and e.created_at >= v_since and private.jnum(e.props, 'dl') is not null),
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('d', t.d, 'h', t.h, 'v', t.v))
      from (
        select extract(isodow from x.t)::int - 1 as d, extract(hour from x.t)::int as h, round(sum(x.sec) / 3600, 2) as v
        from (
          select case when private.jnum(g.props, 'off') between -900 and 900
              then (e.created_at at time zone 'UTC') + make_interval(mins => private.jnum(g.props, 'off')::int)
              else e.created_at at time zone 'Europe/Paris' end as t,
            private.jnum(e.props, 'sec') as sec
          from private.an_ev e
          left join lateral (
            select g0.props from private.an_ev g0
            where g0.session_id = e.session_id and g0.event = 'env_geo' limit 1
          ) g on true
          where e.event = 'game_time' and e.created_at >= v_since and private.jnum(e.props, 'sec') > 0
        ) x
        group by 1, 2
      ) t), '[]'::jsonb)
  ));

  r := r || jsonb_build_object('dev', jsonb_build_object(
    'os', private.ins_top('env_dev', 'osv', v_since, 15),
    'browsers', private.ins_top('env_dev', 'brv', v_since, 15),
    'models', private.ins_top('env_dev', 'model', v_since, 15),
    'gpus', private.ins_top('env_dev', 'gpu', v_since, 15),
    'cores', private.ins_top('env_dev', 'cores', v_since, 10),
    'mem', private.ins_top('env_dev', 'mem', v_since, 8),
    'hz', private.ins_top('env_dev', 'hz', v_since, 10),
    'kb', private.ins_top('env_dev', 'kb', v_since, 6),
    'arch', private.ins_top('env_dev', 'arch', v_since, 6),
    'gl2', private.ins_share('env_dev', 'gl2', v_since),
    'wgpu', private.ins_share('env_dev', 'wgpu', v_since),
    'langs', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select e.props -> 'langs' ->> 0 as k, count(distinct e.session_id) as n
        from private.an_ev e
        where e.event = 'env_dev' and e.created_at >= v_since and jsonb_typeof(e.props -> 'langs') = 'array' and coalesce(e.props -> 'langs' ->> 0, '') <> ''
        group by 1 order by 2 desc, 1 limit 10
      ) t), '[]'::jsonb),
    'pads', private.ins_top('pad', 'kind', v_since, 8),
    'pad_ids', private.ins_top('pad', 'id', v_since, 10)
  ));

  r := r || jsonb_build_object('vitals', coalesce((
    select jsonb_agg(jsonb_build_object('device', t.device, 'n', t.n, 'lcp', t.lcp, 'inp', t.inp, 'cls', t.cls, 'fcp', t.fcp, 'ttfb', t.ttfb) order by t.n desc)
    from (
      select coalesce(e.device, 'unknown') as device, count(*) as n,
        round(percentile_cont(0.75) within group (order by private.jnum(e.props, 'lcp'))::numeric) as lcp,
        round(percentile_cont(0.75) within group (order by private.jnum(e.props, 'inp'))::numeric) as inp,
        round(percentile_cont(0.75) within group (order by private.jnum(e.props, 'cls'))::numeric, 3) as cls,
        round(percentile_cont(0.75) within group (order by private.jnum(e.props, 'fcp'))::numeric) as fcp,
        round(percentile_cont(0.75) within group (order by private.jnum(e.props, 'ttfb'))::numeric) as ttfb
      from private.an_ev e
      where e.event = 'vitals' and e.created_at >= v_since
      group by 1
    ) t), '[]'::jsonb));

  r := r || jsonb_build_object('games', coalesce((
    select jsonb_agg(to_jsonb(t) order by t.n desc, t.id)
    from (
      select q.game_id as id,
        count(*) as n,
        count(*) filter (where private.jnum(q.props, 'sec') < 30) as early,
        round(avg(private.jnum(q.props, 'sec'))) as sec,
        round(avg(private.jnum(q.props, 'rounds')), 1) as rounds,
        round(avg(private.jnum(q.props, 'fps')), 1) as fps,
        round(percentile_cont(0.1) within group (order by private.jnum(q.props, 'fpsmin'))::numeric, 1) as fps_low,
        round(avg(private.jnum(q.props, 'fps5')), 1) as fps5,
        coalesce(sum(private.jnum(q.props, 'ik')), 0) as ik,
        coalesce(sum(private.jnum(q.props, 'im')), 0) as im,
        coalesce(sum(private.jnum(q.props, 'it')), 0) as it,
        coalesce(sum(private.jnum(q.props, 'ip')), 0) as ip,
        round(avg(private.jnum(q.props, 'lv')), 1) as lv_avg,
        max(private.jnum(q.props, 'lv')) as lv_max,
        count(*) filter (where private.jnum(q.props, 'lv') is not null) as lv_n,
        (select jsonb_agg(jsonb_build_object('lv', z.lv, 'n', z.n) order by z.n desc, z.lv)
          from (select private.jnum(q2.props, 'lv') as lv, count(*) as n from private.an_ev q2
            where q2.event = 'game_quit' and q2.game_id = q.game_id and q2.created_at >= v_since and private.jnum(q2.props, 'lv') is not null
            group by 1 order by 2 desc, 1 limit 5) z) as quit_lv,
        (select jsonb_build_object('n', count(*),
            'p10', percentile_cont(0.1) within group (order by s.v), 'p25', percentile_cont(0.25) within group (order by s.v),
            'p50', percentile_cont(0.5) within group (order by s.v), 'p75', percentile_cont(0.75) within group (order by s.v),
            'p90', percentile_cont(0.9) within group (order by s.v), 'max', max(s.v))
          from (select x.value::numeric as v from private.an_ev q3, jsonb_array_elements_text(q3.props -> 'sc') x
            where q3.event = 'game_quit' and q3.game_id = q.game_id and q3.created_at >= v_since and jsonb_typeof(q3.props -> 'sc') = 'array'
              and x.value ~ '^-?[0-9]+(\.[0-9]+)?$') s) as scores,
        (select jsonb_build_object('n', count(*),
            'p50', round(percentile_cont(0.5) within group (order by private.jnum(l.props, 'ms'))::numeric),
            'p90', round(percentile_cont(0.9) within group (order by private.jnum(l.props, 'ms'))::numeric))
          from private.an_ev l
          where l.event = 'game_launch' and l.game_id = q.game_id and l.created_at >= v_since and private.jbool(l.props, 'lazy') and private.jnum(l.props, 'ms') > 0) as load,
        (select jsonb_build_object('up', count(*) filter (where v.vote = 1), 'down', count(*) filter (where v.vote = -1))
          from public.game_votes v where v.game_id = q.game_id and (v.user_id is null or private.an_user_ok(v.user_id))) as votes
      from private.an_ev q
      where q.event = 'game_quit' and q.game_id is not null and q.created_at >= v_since
      group by q.game_id
    ) t), '[]'::jsonb));

  r := r || jsonb_build_object('votes', coalesce((
    select jsonb_agg(jsonb_build_object('id', t.game_id, 'up', t.up, 'down', t.down) order by t.up + t.down desc, t.game_id)
    from (select game_id, count(*) filter (where vote = 1) as up, count(*) filter (where vote = -1) as down from public.game_votes gv where gv.user_id is null or private.an_user_ok(gv.user_id) group by game_id) t), '[]'::jsonb));

  r := r || jsonb_build_object('behaviour', jsonb_build_object(
    'slots', coalesce((
      select jsonb_agg(jsonb_build_object('src', s.src, 'pos', s.pos, 'imp', s.imp, 'clk', coalesce(c.clk, 0)) order by s.src, s.pos)
      from (
        select split_part(x.value, '|', 2) as src, split_part(x.value, '|', 3)::int as pos, count(*) as imp
        from private.an_ev e, jsonb_array_elements_text(e.props -> 'l') x
        where e.event = 'impr' and e.created_at >= v_since and jsonb_typeof(e.props -> 'l') = 'array' and x.value ~ '^[a-z0-9-]+\|[a-z]+\|[0-9]{1,4}$'
          and split_part(x.value, '|', 3)::int < 24
        group by 1, 2
      ) s
      left join (
        select e.props ->> 'src' as src, private.jnum(e.props, 'pos')::int as pos, count(*) as clk
        from private.an_ev e
        where e.event = 'tile_click' and e.created_at >= v_since and private.jnum(e.props, 'pos') between 0 and 23
        group by 1, 2
      ) c on c.src = s.src and c.pos = s.pos), '[]'::jsonb),
    'ctr', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'imp', s.imp, 'clk', coalesce(c.clk, 0)) order by s.imp desc, s.id)
      from (
        select split_part(x.value, '|', 1) as id, count(*) as imp
        from private.an_ev e, jsonb_array_elements_text(e.props -> 'l') x
        where e.event = 'impr' and e.created_at >= v_since and jsonb_typeof(e.props -> 'l') = 'array' and x.value ~ '^[a-z0-9-]+\|[a-z]+\|[0-9]{1,4}$' and split_part(x.value, '|', 2) <> 'side'
        group by 1 order by 2 desc limit 40
      ) s
      left join (
        select e.game_id as id, count(*) as clk from private.an_ev e
        where e.event = 'tile_click' and e.created_at >= v_since and coalesce(e.props ->> 'src', '') <> 'side' and e.game_id is not null
        group by 1
      ) c on c.id = s.id), '[]'::jsonb),
    'scroll', (
      select jsonb_build_object('n', count(*), 'avg', round(avg(p)),
        'b25', count(*) filter (where p < 25), 'b50', count(*) filter (where p >= 25 and p < 50), 'b75', count(*) filter (where p >= 50 and p < 75),
        'b90', count(*) filter (where p >= 75 and p < 90), 'b100', count(*) filter (where p >= 90))
      from (select private.jnum(e.props, 'pct') as p from private.an_ev e where e.event = 'scroll' and e.created_at >= v_since and private.jnum(e.props, 'pct') is not null) s),
    'rage', private.ins_top('rage', 't', v_since, 15),
    'dead', private.ins_top('dead', 't', v_since, 15),
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('v', t.v, 'n', t.n, 'sec', t.sec, 'exits', t.exits) order by t.n desc)
      from (
        select e.props ->> 'v' as v, count(*) as n, round(avg(least(private.jnum(e.props, 'sec'), 7200))) as sec, count(*) filter (where private.jbool(e.props, 'exit')) as exits
        from private.an_ev e
        where e.event = 'page_time' and e.created_at >= v_since and coalesce(e.props ->> 'v', '') <> ''
        group by 1
      ) t), '[]'::jsonb)
  ));

  r := r || jsonb_build_object('rebinds', coalesce((
    select jsonb_agg(jsonb_build_object('game', t.g, 'dev', t.dev, 'act', t.act, 'to', t.to_, 'n', t.n) order by t.n desc)
    from (
      select e.game_id as g, e.props ->> 'dev' as dev, e.props ->> 'act' as act, coalesce(e.props ->> 'to', '') as to_, count(*) as n
      from private.an_ev e
      where e.event = 'rebind' and e.created_at >= v_since
      group by 1, 2, 3, 4 order by 5 desc limit 25
    ) t), '[]'::jsonb));

  r := r || jsonb_build_object('rl', jsonb_build_object(
    'all', (
      select jsonb_build_object('n', count(*), 'wins', count(*) filter (where private.jbool(e.props, 'win')),
        'goals', round(avg(private.jnum(e.props, 'goals')), 2), 'assists', round(avg(private.jnum(e.props, 'assists')), 2),
        'saves', round(avg(private.jnum(e.props, 'saves')), 2), 'shots', round(avg(private.jnum(e.props, 'shots')), 2),
        'demos', round(avg(private.jnum(e.props, 'demos')), 2), 'boost', round(avg(private.jnum(e.props, 'boost'))),
        'score', round(avg(private.jnum(e.props, 'score'))), 'ot', count(*) filter (where private.jbool(e.props, 'ot')),
        'mvp', count(*) filter (where private.jbool(e.props, 'mvp')))
      from private.an_ev e where e.event = 'rl_match' and e.created_at >= v_since),
    'by_diff', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.n desc)
      from (
        select coalesce(nullif(e.props ->> 'diff', ''), case when private.jbool(e.props, 'online') then 'online' else 'none' end) as diff,
          count(*) as n, count(*) filter (where private.jbool(e.props, 'win')) as wins,
          round(avg(private.jnum(e.props, 'us') - private.jnum(e.props, 'them')), 2) as margin,
          round(avg(private.jnum(e.props, 'goals')), 2) as goals
        from private.an_ev e where e.event = 'rl_match' and e.created_at >= v_since
        group by 1
      ) t), '[]'::jsonb),
    'by_size', private.ins_top('rl_match', 'size', v_since, 5)
  ));

  r := r || jsonb_build_object('ads', jsonb_build_object(
    'adblock', private.ins_share('env_dev', 'adb', v_since),
    'slots', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.imp desc)
      from (
        select coalesce(nullif(e.props ->> 'slot', ''), '?') as slot,
          count(*) filter (where e.event = 'ad_impression') as imp,
          count(*) filter (where e.event = 'ad_click') as clk,
          round(coalesce(sum(private.jnum(e.props, 'usd')) filter (where e.event = 'ad_revenue'), 0), 4) as usd
        from private.an_ev e
        where e.event in ('ad_impression', 'ad_click', 'ad_revenue') and e.created_at >= v_since
        group by 1
      ) t), '[]'::jsonb)
  ));

  r := r || jsonb_build_object('retention', (
    with w as (
      select who, day, max(user_id::text) as uid from admin.events_who where created_at >= now() - interval '400 days' and who is not null group by who, day
    ), f as (
      select who, min(day) as first, max(uid) as uid from w group by who
    ), st as (
      select who, day, day - (row_number() over (partition by who order by day))::int as grp from w where day >= v_today - 120
    ), runs as (
      select who, count(*) as len, max(day) as last from st group by who, grp
    ), best as (
      select who, max(len) as longest, max(len) filter (where last >= v_today - 1) as cur from runs group by who
    )
    select jsonb_build_object(
      'mau', (select count(distinct who) from w where day >= v_today - 29),
      'dau', (select round(avg(n), 1) from (select day, count(distinct who) as n from w where day between v_from and v_today group by day) d),
      'cohort', (
        select jsonb_agg(jsonb_build_object('d', k.d, 'eligible', k.eligible, 'back', k.back) order by k.d)
        from (
          select n.d,
            count(*) filter (where f.first <= v_today - n.d) as eligible,
            count(*) filter (where f.first <= v_today - n.d and exists (select 1 from w w2 where w2.who = f.who and w2.day = f.first + n.d)) as back
          from (values (1), (7), (30)) n(d)
          cross join f
          where f.first >= v_from - 30
          group by n.d
        ) k),
      'funnel', (
        select jsonb_build_object(
          'visited', count(*),
          'launched', count(*) filter (where exists (select 1 from admin.events_who e where e.who = f.who and e.event = 'game_launch' and e.created_at >= v_since)),
          'played', count(*) filter (where (select coalesce(sum(private.jnum(e.props, 'sec')), 0) from admin.events_who e where e.who = f.who and e.event = 'game_time' and e.created_at >= v_since) >= 60),
          'account', count(*) filter (where f.uid is not null and exists (select 1 from auth.users u where u.id::text = f.uid and u.created_at >= (f.first::timestamp at time zone 'Europe/Paris') - interval '1 day')),
          'returned', count(*) filter (where exists (select 1 from w w2 where w2.who = f.who and w2.day > f.first)))
        from f where f.first >= v_from),
      'streaks', (
        select jsonb_build_object(
          'b1', count(*) filter (where longest = 1), 'b3', count(*) filter (where longest between 2 and 3),
          'b7', count(*) filter (where longest between 4 and 7), 'b14', count(*) filter (where longest between 8 and 14),
          'b15', count(*) filter (where longest >= 15), 'active', count(*) filter (where cur >= 2), 'avg_cur', round(avg(cur) filter (where cur >= 2), 1))
        from best),
      'top_streaks', coalesce((
        select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'name', p.display_name, 'cur', b.cur, 'longest', b.longest) order by b.cur desc, b.longest desc)
        from (select b0.who, b0.cur, b0.longest, (select max(f0.uid) from f f0 where f0.who = b0.who) as uid from best b0 where b0.cur >= 2 order by b0.cur desc limit 200) b
        join public.profiles p on p.id::text = b.uid
        limit 10), '[]'::jsonb),
      'churn', coalesce((
        select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'name', p.display_name, 'days', c.days, 'last', c.last, 'hours', c.hours) order by c.days desc, c.last desc)
        from (
          select e.user_id, count(distinct (e.created_at at time zone 'Europe/Paris')::date) as days, max(e.created_at) as last,
            round(coalesce(sum(private.jnum(e.props, 'sec')) filter (where e.event = 'game_time'), 0) / 3600, 1) as hours
          from private.an_ev e
          where e.user_id is not null and e.created_at >= now() - interval '60 days'
          group by e.user_id
          having count(distinct (e.created_at at time zone 'Europe/Paris')::date) >= 3 and max(e.created_at) < now() - interval '14 days'
          order by 2 desc limit 50
        ) c join public.profiles p on p.id = c.user_id), '[]'::jsonb),
      'churn_all', (
        select count(*) from (
          select who from w where day >= v_today - 59 group by who
          having count(*) >= 3 and max(day) < v_today - 13
        ) z)
    )
  ));

  return r;
end;
$$;

revoke all on function public.admin_insights(integer) from public, anon, authenticated;
grant execute on function public.admin_insights(integer) to authenticated;
revoke all on function public.vote_game(text, integer) from public, anon, authenticated;
grant execute on function public.vote_game(text, integer) to anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
notify pgrst, 'reload schema';
create index if not exists analytics_user_created_idx on public.analytics_events (user_id, created_at desc) where user_id is not null;
create index if not exists analytics_session_idx on public.analytics_events (session_id, event);

set check_function_bodies = off;
create or replace function private.ins_pair(p_event text, p_a text, p_b text, p_sep text, p_since timestamptz, p_n integer default 15)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb)
  from (
    select (e.props ->> p_a) || p_sep || (e.props ->> p_b) as k, count(distinct e.session_id) as n
    from private.an_ev e
    where e.event = p_event and e.created_at >= p_since and coalesce(e.props ->> p_a, '') <> '' and coalesce(e.props ->> p_b, '') <> ''
    group by 1
    order by 2 desc, 1
    limit p_n
  ) t
$$;
reset check_function_bodies;

create or replace function public.admin_insights_more(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := ((((now() at time zone 'Europe/Paris')::date - (greatest(1, least(coalesce(p_days, 30), 365)) - 1))::timestamp at time zone 'Europe/Paris'));
  v_sess jsonb;
begin
  perform private.need_admin();
  with v as (
    select v.session_id, v.n, v.dur, v.launches, min(v.n) over (partition by v.session_id) as n0
    from private.an_visits(v_since - interval '1 day') v
    where v.t0 >= v_since
  ), s as (
    select e.session_id, count(distinct e.game_id) filter (where e.event = 'game_launch') as gs
    from private.an_ev e
    where e.created_at >= v_since
    group by e.session_id
  ), m as (
    select e.session_id,
      max(private.jnum(e.props, 'dur')) as dur, max(private.jnum(e.props, 'vis')) as vis,
      max(private.jnum(e.props, 'keys')) as keys, max(private.jnum(e.props, 'clicks')) as clicks, max(private.jnum(e.props, 'taps')) as taps,
      max(private.jnum(e.props, 'mdist')) as mdist, max(private.jnum(e.props, 'games')) as games, max(private.jnum(e.props, 'gset')) as gset,
      max(private.jnum(e.props, 'errs')) as errs, max(private.jnum(e.props, 'idle')) as idle, max(private.jnum(e.props, 'fs')) as fs,
      max(private.jnum(e.props, 'foc')) as foc, max(private.jnum(e.props, 'blur')) as blur, max(private.jnum(e.props, 'wheel')) as wheel,
      max(private.jnum(e.props, 'scr')) as scr, max(private.jnum(e.props, 'copy')) as copy, max(private.jnum(e.props, 'rsz')) as rsz,
      max(private.jnum(e.props, 'off')) as off
    from private.an_ev e
    where e.event = 'sess_sum' and e.created_at >= v_since
    group by e.session_id
  ), j as (
    select v.session_id, v.dur, v.launches as games,
      case when m.session_id is not null then greatest(coalesce(s.gs, 0), coalesce(m.gset, 0)) else least(v.launches, coalesce(s.gs, 0)) end as gset,
      m.session_id as ms, m.vis, m.keys, m.clicks, m.taps, m.mdist, m.errs, m.idle, m.fs,
      m.foc, m.blur, m.wheel, m.scr, m.copy, m.rsz, m.off
    from v left join s on s.session_id = v.session_id left join m on m.session_id = v.session_id and v.n = v.n0
  )
  select jsonb_build_object(
    'n', count(*),
    'nm', count(j.ms),
    'dur', percentile_cont(0.5) within group (order by j.dur),
    'dur90', percentile_cont(0.9) within group (order by j.dur),
    'vis', percentile_cont(0.5) within group (order by nullif(j.vis, 0)),
    'keys', round(avg(j.keys)),
    'clicks', round(avg(j.clicks)),
    'taps', round(avg(j.taps)),
    'mdist', round(avg(j.mdist)),
    'wheel', round(avg(j.wheel)),
    'scr', round(avg(j.scr)),
    'foc', round(avg(j.foc), 1),
    'blur', round(avg(j.blur), 1),
    'copy', round(avg(j.copy), 2),
    'rsz', round(avg(j.rsz), 1),
    'off', round(100.0 * count(*) filter (where j.off > 0) / greatest(count(j.ms), 1)),
    'games', round(avg(j.games), 1),
    'gset', round(avg(j.gset), 1),
    'played', round(100.0 * count(*) filter (where j.games > 0) / greatest(count(*), 1)),
    'errs', round(avg(j.errs), 2),
    'idle', percentile_cont(0.5) within group (order by j.idle),
    'fs', round(100.0 * count(*) filter (where j.fs > 0) / greatest(count(j.ms), 1)),
    'b', jsonb_build_array(
      jsonb_build_object('k', 'Under 1 min', 'n', count(*) filter (where j.dur < 60)),
      jsonb_build_object('k', '1–5 min', 'n', count(*) filter (where j.dur >= 60 and j.dur < 300)),
      jsonb_build_object('k', '5–15 min', 'n', count(*) filter (where j.dur >= 300 and j.dur < 900)),
      jsonb_build_object('k', '15–30 min', 'n', count(*) filter (where j.dur >= 900 and j.dur < 1800)),
      jsonb_build_object('k', '30–60 min', 'n', count(*) filter (where j.dur >= 1800 and j.dur < 3600)),
      jsonb_build_object('k', 'Over 1 hour', 'n', count(*) filter (where j.dur >= 3600))
    )
  ) into v_sess
  from j;
  return jsonb_build_object(
    'sessions', v_sess,
    'screens', private.ins_top('env_scr', 'res', v_since, 15),
    'viewports', private.ins_pair('env_scr', 'vw', 'vh', '×', v_since, 15),
    'dpr', private.ins_top('env_scr', 'dpr', v_since, 10),
    'pointer', private.ins_top('env_scr', 'ptr', v_since, 4),
    'touch', private.ins_top('env_scr', 'tp', v_since, 8),
    'orient', private.ins_top('env_scr', 'ori', v_since, 6),
    'gamut', private.ins_top('env_scr', 'gam', v_since, 4),
    'mode', private.ins_top('env_scr', 'dm', v_since, 5),
    'zoom', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select z.s::text as k, count(distinct z.session_id) as n
        from (
          select e.session_id, private.jnum(e.props, 'zoom') as v,
            (select a.x from unnest(array[0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5]::numeric[]) a(x) order by abs(a.x - private.jnum(e.props, 'zoom')) limit 1) as s
          from private.an_ev e
          where e.event = 'env_scr' and e.created_at >= v_since and e.props ->> 'ptr' = 'fine' and private.jnum(e.props, 'zoom') between 0.25 and 5
        ) z
        where abs(z.s - z.v) / z.s < 0.03
        group by 1 order by 2 desc, 1 limit 10
      ) t), '[]'::jsonb),
    'depth', private.ins_top('env_scr', 'cd', v_since, 5),
    'dark', private.ins_share('env_scr', 'dark', v_since),
    'rmo', private.ins_share('env_scr', 'rmo', v_since),
    'hdr', private.ins_share('env_scr', 'hdr', v_since),
    'hov', private.ins_share('env_scr', 'hov', v_since),
    'ext', private.ins_share('env_scr', 'ext', v_since),
    'bench', private.ins_top('env_caps', 'benchb', v_since, 6),
    'quota', private.ins_top('env_caps', 'qb', v_since, 6),
    'heap', private.ins_top('env_caps', 'heap', v_since, 8),
    'battery', private.ins_top('env_caps', 'batb', v_since, 5),
    'charging', private.ins_share('env_caps', 'chg', v_since),
    'gpuv', private.ins_top('env_caps', 'gpuv', v_since, 12),
    'mtex', private.ins_top('env_caps', 'mtex', v_since, 6),
    'locale', private.ins_top('env_caps', 'loc', v_since, 15),
    'hour', private.ins_top('env_caps', 'hc', v_since, 4)
  ) || jsonb_build_object(
    'refs', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select coalesce(nullif(e.props ->> 'ref', ''), 'direct') as k, count(distinct e.session_id) as n
        from private.an_ev e
        where e.event = 'env_caps' and e.created_at >= v_since
        group by 1 order by 2 desc, 1 limit 15
      ) t), '[]'::jsonb),
    'land', private.ins_top('env_caps', 'land', v_since, 15),
    'navt', private.ins_top('env_caps', 'navt', v_since, 5),
    'plat', private.ins_top('env_caps', 'plat', v_since, 10),
    'notif', private.ins_top('env_caps', 'notif', v_since, 4),
    'mic', private.ins_top('env_caps', 'mic', v_since, 5),
    'cam', private.ins_top('env_caps', 'cam', v_since, 5),
    'voices', private.ins_top('env_caps', 'voices', v_since, 8),
    'srate', private.ins_top('env_caps', 'sr', v_since, 5),
    'route', private.ins_top('sess_sum', 'route', v_since, 4),
    'acct', private.ins_top('sess_sum', 'acct', v_since, 4),
    'theme', private.ins_top('sess_sum', 'theme', v_since, 4),
    'slang', private.ins_top('sess_sum', 'lang', v_since, 8),
    'retries', private.ins_top('party_retry', 'why', v_since, 8),
    'ctype', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select coalesce(nullif(e.props ->> 'ctype', ''), 'unknown') as k, count(distinct e.session_id) as n
        from private.an_ev e
        where e.event = 'env_geo' and e.created_at >= v_since
        group by 1 order by 2 desc, 1 limit 8
      ) t), '[]'::jsonb),
    'models', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc, t.k)
      from (
        select coalesce(nullif(e.props ->> 'model', ''),
            case when e.props ->> 'osv' like 'iOS%' then 'iPhone' when e.props ->> 'osv' like 'iPadOS%' then 'iPad' else 'Unknown model' end) as k,
          count(distinct e.session_id) as n
        from private.an_ev e
        where e.event = 'env_dev' and e.created_at >= v_since and (e.device in ('phone', 'tablet') or coalesce(e.props ->> 'model', '') <> '')
        group by 1 order by 2 desc, 1 limit 15
      ) t), '[]'::jsonb),
    'scores', coalesce((
      select jsonb_object_agg(t.g, t.o)
      from (
        select x.g, jsonb_build_object('n', count(*), 'min', min(x.v), 'p25', percentile_cont(0.25) within group (order by x.v),
          'p50', percentile_cont(0.5) within group (order by x.v), 'p75', percentile_cont(0.75) within group (order by x.v), 'max', max(x.v)) as o
        from (
          select q.game_id as g, a.value::numeric as v
          from private.an_ev q
          cross join lateral jsonb_array_elements_text(case
            when jsonb_typeof(q.props -> 'sc') = 'array' and jsonb_array_length(q.props -> 'sc') > 0 then q.props -> 'sc'
            when jsonb_typeof(q.props -> 'last') = 'number' then jsonb_build_array(q.props -> 'last')
            else '[]'::jsonb end) a
          where q.event = 'game_quit' and q.game_id is not null and q.created_at >= v_since and a.value ~ '^-?[0-9]{1,15}(\.[0-9]+)?$'
        ) x
        group by x.g
      ) t), '{}'::jsonb),
    'rl_left', (
      select jsonb_build_object('n', count(*), 'played', round(avg(private.jnum(e.props, 'played'))),
        'goals', round(avg(private.jnum(e.props, 'goals')), 2), 'saves', round(avg(private.jnum(e.props, 'saves')), 2),
        'ahead', count(*) filter (where private.jnum(e.props, 'us') > private.jnum(e.props, 'them')),
        'behind', count(*) filter (where private.jnum(e.props, 'us') < private.jnum(e.props, 'them')))
      from private.an_ev e where e.event = 'rl_left' and e.created_at >= v_since),
    'flags', (
      select jsonb_object_agg(f.k, private.ins_share(f.ev, f.k, v_since))
      from (values ('env_caps', 'wasm'), ('env_caps', 'sab'), ('env_caps', 'swk'), ('env_caps', 'vib'), ('env_caps', 'bt'), ('env_caps', 'usb'),
        ('env_caps', 'ser'), ('env_caps', 'hid'), ('env_caps', 'midi'), ('env_caps', 'share'), ('env_caps', 'wl'), ('env_caps', 'pdf'),
        ('env_caps', 'h264'), ('env_caps', 'vp9'), ('env_caps', 'pers'), ('env_caps', 'ck'), ('env_caps', 'down'), ('env_scr', 'con'),
        ('env_scr', 'fcol'), ('env_scr', 'rtr'), ('env_geo', 'tzm')) f(ev, k)),
    'extra', (
      select jsonb_object_agg(f.k, private.ins_top(f.ev, f.k, v_since, 6))
      from (values ('env_caps', 'spk'), ('env_caps', 'ach'), ('env_caps', 'glx'), ('env_caps', 'cal'), ('env_caps', 'num'), ('env_caps', 'fdw'),
        ('env_caps', 'vend'), ('env_caps', 'hist')) f(ev, k)),
    'bot', private.ins_share('env_caps', 'bot', v_since),
    'dnt', private.ins_share('env_caps', 'dnt', v_since),
    'gpc', private.ins_share('env_caps', 'gpc', v_since),
    'av1', private.ins_share('env_caps', 'av1', v_since),
    'hevc', private.ins_share('env_caps', 'hevc', v_since),
    'coi', private.ins_share('env_caps', 'coi', v_since),
    'xr', private.ins_share('env_caps', 'xr', v_since),
    'at', now()
  );
end;
$$;

create or replace function public.admin_user_devices(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return coalesce((
    select jsonb_agg(x.o order by x.t desc)
    from (
      select s.session_id, max(s.created_at) as t,
        jsonb_build_object('s', s.session_id, 'first', min(s.created_at), 'last', max(s.created_at), 'device', max(s.device),
          'dev', (select e.props from public.analytics_events e where e.session_id = s.session_id and e.event = 'env_dev' limit 1),
          'geo', (select e.props - 'off' from public.analytics_events e where e.session_id = s.session_id and e.event = 'env_geo' limit 1),
          'scr', (select e.props from public.analytics_events e where e.session_id = s.session_id and e.event = 'env_scr' limit 1),
          'caps', (select e.props - 'ua' from public.analytics_events e where e.session_id = s.session_id and e.event = 'env_caps' limit 1),
          'ua', (select e.props ->> 'ua' from public.analytics_events e where e.session_id = s.session_id and e.event = 'env_caps' limit 1),
          'sum', (select e.props from public.analytics_events e where e.session_id = s.session_id and e.event = 'sess_sum' order by private.jnum(e.props, 'dur') desc nulls last limit 1),
          'events', count(*)) as o
      from public.analytics_events s
      where s.user_id = p_uid
      group by s.session_id
      order by max(s.created_at) desc
      limit 25
    ) x
  ), '[]'::jsonb);
end;
$$;

revoke all on function private.ins_pair(text, text, text, text, timestamptz, integer) from public, anon, authenticated;
revoke all on function public.admin_insights_more(integer) from public, anon, authenticated;
revoke all on function public.admin_user_devices(uuid) from public, anon, authenticated;
grant execute on function public.admin_insights_more(integer) to authenticated;
grant execute on function public.admin_user_devices(uuid) to authenticated;

revoke all on function public.admin_insights_more(integer) from public, anon, authenticated;
grant execute on function public.admin_insights_more(integer) to authenticated;
notify pgrst, 'reload schema';

create or replace function private.rank_of(p_uid uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select case p.role when 'owner' then 2 when 'admin' then 1 else 0 end from public.profiles p where p.id = p_uid), 0);
$$;

create or replace function private.guard_rank(p_uid uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me integer := coalesce((select case p.role when 'owner' then 2 when 'admin' then 1 else 0 end from public.profiles p where p.id = auth.uid() and not p.locked), 0);
begin
  if v_me = 2 then
    return;
  end if;
  if v_me <= private.rank_of(p_uid) then
    raise exception 'You can only manage accounts below your rank' using errcode = '42501';
  end if;
end;
$$;







drop function if exists private.guard_owner_target(uuid);

revoke all on function public.admin_set_role(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_set_password(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_lock(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.admin_lock_until(uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_set_username(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_delete_user(uuid) from public, anon, authenticated;
revoke all on function public.admin_log_reset(uuid) from public, anon, authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_lock(uuid, boolean, text) to authenticated;
grant execute on function public.admin_lock_until(uuid, text, timestamptz) to authenticated;
grant execute on function public.admin_set_username(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.admin_log_reset(uuid) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-12-07 Lock end time from a duration on the server: the admin's clock no longer decides when a lock ends
-- ============================================================================
drop function if exists public.admin_lock_until(uuid, text, timestamptz);
create or replace function public.admin_lock_until(p_uid uuid, p_reason text default null, p_until timestamptz default null, p_hours integer default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_reason text := private.clean_text(p_reason, 500);
  v_until timestamptz := case when coalesce(p_hours, 0) > 0 then now() + make_interval(hours => least(p_hours, 24 * 3650)) else p_until end;
begin
  if p_uid = v_me then
    raise exception 'You cannot lock your own account' using errcode = '42501';
  end if;
  perform private.guard_rank(p_uid);
  if v_until is not null and (v_until <= now() or v_until > now() + interval '10 years') then
    raise exception 'Pick an end time in the future' using errcode = '22023';
  end if;
  update public.profiles p
    set locked = true, locked_reason = v_reason, locked_until = v_until
    where p.id = p_uid;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  perform private.admin_log('lock', p_uid, jsonb_build_object('reason', v_reason, 'until', v_until));
  return jsonb_build_object('locked', true, 'until', v_until);
end;
$$;
revoke all on function public.admin_lock_until(uuid, text, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.admin_lock_until(uuid, text, timestamptz, integer) to authenticated;
notify pgrst, 'reload schema';

create table if not exists public.test_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  password text not null,
  note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.test_accounts enable row level security;
revoke all on table public.test_accounts from public, anon, authenticated;

create or replace function public.admin_create_test_account(p_username text, p_password text, p_email text default null, p_note text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_id uuid := gen_random_uuid();
  v_user text := regexp_replace(lower(trim(coalesce(p_username, ''))), '^@', '');
  v_mail text := lower(trim(coalesce(p_email, '')));
  v_note text := nullif(left(trim(coalesce(p_note, '')), 200), '');
  v_why text;
begin
  if v_user = '' then
    v_user := 'test' || lpad((floor(random() * 100000))::int::text, 5, '0');
  end if;
  v_why := private.username_issue(v_user, true);
  if v_why = 'bad' then
    raise exception 'Username not allowed' using errcode = '22023', hint = 'not_allowed';
  end if;
  if v_why is not null then
    raise exception 'Username: 4 to 20 lowercase letters, numbers, dots or underscores' using errcode = '22023', hint = v_why;
  end if;
  if exists (select 1 from public.profiles p where lower(p.username) = v_user) then
    raise exception 'That username is taken' using errcode = '23505';
  end if;
  if p_password is null or char_length(p_password) < 8 then
    raise exception 'Password must be at least 8 characters' using errcode = '22023';
  end if;
  if octet_length(p_password) > 72 then
    raise exception 'Password must be at most 72 characters' using errcode = '22023';
  end if;
  if v_mail = '' then
    v_mail := v_user || '.' || substr(md5(v_id::text), 1, 6) || '@test.example.com';
  end if;
  if v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_mail) > 254 then
    raise exception 'That email does not look valid' using errcode = '22023';
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_mail) then
    raise exception 'That email already has an account' using errcode = '23505';
  end if;
  begin
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_mail, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
      jsonb_build_object('username', v_user, 'display_name', v_user),
      now(), now(), '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_mail, 'email_verified', true, 'phone_verified', false), 'email', now(), now(), now());
  exception when insufficient_privilege then
    raise exception 'The database does not allow creating accounts from SQL' using errcode = '42501';
  end;
  update public.profiles p set username = v_user where p.id = v_id and p.username is null;
  insert into public.test_accounts (user_id, email, password, note, created_by) values (v_id, v_mail, p_password, v_note, v_me);
  perform private.admin_log('test_account', v_id, jsonb_build_object('email', v_mail));
  return jsonb_build_object('id', v_id, 'email', v_mail, 'username', v_user, 'password', p_password);
end;
$$;

create or replace function public.admin_test_accounts()
returns table (user_id uuid, email text, username text, password text, note text, created_at timestamptz, created_by text, last_sign_in_at timestamptz, locked boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return query
  select t.user_id, t.email, p.username, t.password, t.note, t.created_at, coalesce(c.username, c.display_name), u.last_sign_in_at, coalesce(p.locked, false)
  from public.test_accounts t
  join auth.users u on u.id = t.user_id
  left join public.profiles p on p.id = t.user_id
  left join public.profiles c on c.id = t.created_by
  order by t.created_at desc;
end;
$$;

revoke all on function public.admin_create_test_account(text, text, text, text) from public, anon, authenticated;
revoke all on function public.admin_test_accounts() from public, anon, authenticated;
revoke all on function public.admin_set_password(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_create_test_account(text, text, text, text) to authenticated;
grant execute on function public.admin_test_accounts() to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
notify pgrst, 'reload schema';

create or replace function private.session_gone()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sid text := auth.jwt() ->> 'session_id';
begin
  if v_sid is null or v_sid !~ '^[0-9a-f-]{36}$' then
    return false;
  end if;
  return not exists (select 1 from auth.sessions s where s.id = v_sid::uuid);
exception when others then
  return false;
end;
$$;

create or replace function public.admin_sign_out(p_uid uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_n integer := 0;
begin
  perform private.guard_rank(p_uid);
  if not exists (select 1 from auth.users u where u.id = p_uid) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  begin
    delete from auth.refresh_tokens where user_id = p_uid::text;
    delete from auth.sessions where user_id = p_uid;
    get diagnostics v_n = row_count;
  exception when insufficient_privilege or undefined_table or undefined_column then
    raise exception 'The database does not allow ending sessions from SQL' using errcode = '42501';
  end;
  perform private.admin_log('sign_out', p_uid, jsonb_build_object('sessions', v_n));
  return v_n;
end;
$$;

create or replace function public.admin_set_display_name(p_uid uuid, p_name text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_name text := private.clean_text(p_name, 32);
  v_old text;
begin
  perform private.guard_rank(p_uid);
  select p.display_name into v_old from public.profiles p where p.id = p_uid;
  update public.profiles p set display_name = v_name where p.id = p_uid;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  perform private.admin_log('display_name', p_uid, jsonb_build_object('from', v_old, 'to', v_name));
  return v_name;
end;
$$;

create or replace function public.admin_set_email(p_uid uuid, p_email text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_mail text := lower(btrim(coalesce(p_email, '')));
  v_old text;
begin
  perform private.guard_rank(p_uid);
  if v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_mail) > 254 then
    raise exception 'That email does not look valid' using errcode = '22023';
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_mail and u.id <> p_uid) then
    raise exception 'That email already has an account' using errcode = '23505';
  end if;
  select u.email into v_old from auth.users u where u.id = p_uid;
  if v_old is null and not exists (select 1 from auth.users u where u.id = p_uid) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  begin
    update auth.users set email = v_mail, email_confirmed_at = coalesce(email_confirmed_at, now()), email_change = '', email_change_token_new = '', updated_at = now() where id = p_uid;
    update auth.identities set identity_data = identity_data || jsonb_build_object('email', v_mail), updated_at = now() where user_id = p_uid and provider = 'email';
  exception when insufficient_privilege then
    raise exception 'The database does not allow changing emails from SQL' using errcode = '42501';
  end;
  update public.test_accounts t set email = v_mail where t.user_id = p_uid;
  perform private.admin_log('email', p_uid, jsonb_build_object('from', v_old, 'to', v_mail));
  return v_mail;
end;
$$;

create or replace function public.admin_create_user(p_email text, p_username text, p_display text, p_password text, p_role text default 'user', p_note text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_role text := coalesce(nullif(lower(btrim(coalesce(p_role, ''))), ''), 'user');
  v_out jsonb;
  v_id uuid;
  v_name text := private.clean_text(p_display, 32);
begin
  if v_role not in ('user', 'admin', 'owner') then
    raise exception 'Role must be user, admin or owner' using errcode = '22023';
  end if;
  if v_role <> 'user' then
    perform private.need_owner();
  end if;
  v_out := public.admin_create_test_account(p_username, p_password, p_email, p_note);
  v_id := (v_out ->> 'id')::uuid;
  update public.profiles p set display_name = coalesce(v_name, p.display_name), role = v_role where p.id = v_id;
  if v_role <> 'user' then
    delete from public.test_accounts t where t.user_id = v_id;
  end if;
  perform private.admin_log('create_user', v_id, jsonb_build_object('email', v_out ->> 'email', 'role', v_role));
  return v_out || jsonb_build_object('display_name', coalesce(v_name, v_out ->> 'username'), 'role', v_role);
end;
$$;

revoke all on function private.session_gone() from public, anon, authenticated;
revoke all on function public.touch_presence(text, text) from public, anon, authenticated;
revoke all on function public.admin_sign_out(uuid) from public, anon, authenticated;
revoke all on function public.admin_set_display_name(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_set_email(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_create_user(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.touch_presence(text, text) to authenticated;
grant execute on function public.admin_sign_out(uuid) to authenticated;
grant execute on function public.admin_set_display_name(uuid, text) to authenticated;
grant execute on function public.admin_set_email(uuid, text) to authenticated;
grant execute on function public.admin_create_user(text, text, text, text, text, text) to authenticated;
notify pgrst, 'reload schema';

create or replace function private.client_ip()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_h json := private.req_headers();
  v_cf text;
  v_xf text;
begin
  if v_h is null then
    return '';
  end if;
  v_cf := btrim(coalesce(v_h ->> 'cf-connecting-ip', ''));
  v_xf := btrim(split_part(coalesce(v_h ->> 'x-forwarded-for', ''), ',', 1));
  if private.relay_ok(v_h) then
    return left(coalesce(nullif(btrim(coalesce(v_h ->> 'x-gp-ip', '')), ''), nullif(v_xf, ''), v_cf), 64);
  end if;
  if v_cf like '2a06:98c0:3600:%' and not exists (select 1 from private.relay_key) then
    return left(coalesce(nullif(v_xf, ''), v_cf), 64);
  end if;
  if v_cf <> '' then
    return left(v_cf, 64);
  end if;
  return left(v_xf, 64);
end;
$$;

create table if not exists private.rate_hits (
  id bigint generated always as identity primary key,
  k text not null,
  action text not null,
  uid uuid,
  ip text,
  full_hit boolean not null default false,
  at timestamptz not null default now()
);
create index if not exists rate_hits_k_at_idx on private.rate_hits (k, at desc);
create index if not exists rate_hits_at_idx on private.rate_hits (at);
create index if not exists rate_hits_uid_idx on private.rate_hits (uid, at desc) where uid is not null;
alter table private.rate_hits enable row level security;
revoke all on private.rate_hits from public, anon, authenticated;

set check_function_bodies = off;
create or replace function private.rate_key(p_action text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p_action || ':' || coalesce(auth.uid()::text, 'ip:' || coalesce(private.ip_hash(private.client_ip()), ''));
$$;
reset check_function_bodies;

create or replace function private.rate_wait(p_key text, p_max integer, p_window interval)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(1, ceil(extract(epoch from (min(s.at) + p_window - now())))::integer)
  from (select h.at from private.rate_hits h where h.k = p_key and h.at > now() - p_window order by h.at desc limit greatest(p_max, 1)) s;
$$;

create or replace function private.rate_ok(p_action text, p_max integer, p_window interval, p_key text default null)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_k text := coalesce(p_key, private.rate_key(p_action));
  v_max integer := private.rate_scale(p_action, p_max);
  v_n integer;
  v_ip text := nullif(private.client_ip(), '');
begin
  if auth.uid() is not null and not private.rate_sensitive(p_action) and private.is_staff(auth.uid()) then
    return true;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_k, 0));
  select count(*) into v_n from private.rate_hits h where h.k = v_k and h.at > now() - p_window;
  if v_n >= v_max then
    return false;
  end if;
  insert into private.rate_hits (k, action, uid, ip, full_hit) values (v_k, p_action, auth.uid(), private.ip_hash(v_ip), v_max > 1 and v_n + 1 >= v_max);
  if random() < 0.005 then
    delete from private.rate_hits where at < now() - interval '8 days';
  end if;
  return true;
end;
$$;

create or replace function private.rate_check(p_action text, p_max integer, p_window interval, p_key text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_k text := coalesce(p_key, private.rate_key(p_action));
begin
  if not private.rate_ok(p_action, p_max, p_window, v_k) then
    raise exception 'rate_limited' using errcode = 'PT429', detail = p_action, hint = 'retry_after=' || coalesce(private.rate_wait(v_k, private.rate_scale(p_action, p_max), p_window), 60);
  end if;
end;
$$;

create or replace function private.is_staff(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = p_uid and p.role in ('admin', 'owner') and not p.locked);
$$;

create table if not exists public.user_blocks (
  blocker uuid not null references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
alter table public.user_blocks drop constraint if exists user_blocks_self_check;
alter table public.user_blocks add constraint user_blocks_self_check check (blocker <> blocked);
create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from anon, authenticated;
grant all on public.user_blocks to service_role;
drop trigger if exists user_blocks_cap on public.user_blocks;
create trigger user_blocks_cap before insert on public.user_blocks
  for each row execute function private.cap_rows('blocker', '500');

create or replace function private.blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.user_blocks b where (b.blocker = p_a and b.blocked = p_b) or (b.blocker = p_b and b.blocked = p_a));
$$;

create table if not exists private.friend_declines (
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (from_id, to_id)
);
alter table private.friend_declines enable row level security;
revoke all on private.friend_declines from public, anon, authenticated;

create table if not exists public.user_reports (
  id bigint generated always as identity primary key,
  reporter uuid references auth.users (id) on delete set null,
  target uuid references auth.users (id) on delete set null,
  target_username text,
  reason text not null,
  details text,
  context jsonb not null default '{}'::jsonb,
  status text not null default 'open',
  ticket_id bigint references public.tickets (id) on delete set null,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid
);
alter table public.user_reports drop constraint if exists user_reports_reason_check;
alter table public.user_reports add constraint user_reports_reason_check check (reason in ('spam', 'harassment', 'cheating', 'inappropriate', 'other'));
alter table public.user_reports drop constraint if exists user_reports_details_check;
alter table public.user_reports add constraint user_reports_details_check check (details is null or char_length(details) <= 1000);
alter table public.user_reports drop constraint if exists user_reports_context_check;
alter table public.user_reports add constraint user_reports_context_check check (pg_column_size(context) <= 32768);
alter table public.user_reports drop constraint if exists user_reports_status_check;
alter table public.user_reports add constraint user_reports_status_check check (status in ('open', 'closed'));
create index if not exists user_reports_status_idx on public.user_reports (status, id desc);
create index if not exists user_reports_target_idx on public.user_reports (target, id desc);
create index if not exists user_reports_reporter_idx on public.user_reports (reporter, created_at desc);
alter table public.user_reports enable row level security;
revoke all on public.user_reports from anon, authenticated;
grant all on public.user_reports to service_role;

create or replace function private.display_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if new.display_name is not null then
    new.display_name := nullif(btrim(regexp_replace(new.display_name, E'[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u00AD]', '', 'g')), '');
  end if;
  if new.display_name is not null and (tg_op = 'INSERT' or new.display_name is distinct from old.display_name)
    and to_regprocedure('private.name_hit(text,text)') is not null and to_regprocedure('private.name_staff()') is not null
    and (private.name_hit(new.display_name, 'bad') or (not private.name_staff() and private.name_hit(new.display_name, 'reserved'))) then
    if tg_op = 'INSERT' then
      new.display_name := null;
    else
      raise exception 'Display name not allowed' using errcode = '23514', hint = 'not_allowed';
    end if;
  end if;
  if tg_op = 'UPDATE' and v_uid is not null and v_uid = new.id
    and (new.username is distinct from old.username or new.display_name is distinct from old.display_name)
    and not (new.username is null and new.display_name is null)
    and not private.is_staff(v_uid) then
    if new.username is distinct from old.username then
      perform private.rate_check('username_change', 5, interval '1 day');
    end if;
    if new.display_name is distinct from old.display_name then
      perform private.rate_check('display_change', 20, interval '1 day');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_display_guard on public.profiles;
create trigger profiles_display_guard before insert or update on public.profiles
  for each row execute function private.display_guard();

create or replace function private.save_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not private.is_staff(auth.uid()) then
    perform private.rate_check('save_write', 300, interval '10 minutes');
  end if;
  return null;
end;
$$;

drop trigger if exists game_saves_rate on public.game_saves;
create trigger game_saves_rate before insert or update on public.game_saves
  for each statement execute function private.save_guard();



create or replace function public.list_people(p_q text default null, p_limit integer default 500)
returns table (id uuid, username text, display_name text, avatar_url text, created_at timestamptz, state text, request_id bigint)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_q text := lower(btrim(regexp_replace(left(coalesce(p_q, ''), 40), '^\s*@', '')));
  v_all boolean;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles pr where pr.id = v_uid and pr.locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  perform private.rate_check('people', 30, interval '1 minute');
  perform private.rate_check('people_h', 300, interval '1 hour');
  v_all := private.is_staff(v_uid) or exists (select 1 from public.test_accounts t where t.user_id = v_uid);
  if not private.is_staff(v_uid) then
    if v_q !~ '^[a-z0-9_.]{3,20}$' then
      return;
    end if;
    return query
      select p.id, p.username, p.display_name, p.avatar_url, p.created_at,
        case when f.friend_id is not null then 'friend' when ri.id is not null then 'incoming' when ro.id is not null then 'outgoing' else 'none' end,
        coalesce(ri.id, ro.id)
      from public.profiles p
      left join public.friends f on f.user_id = v_uid and f.friend_id = p.id
      left join public.friend_requests ri on ri.from_id = p.id and ri.to_id = v_uid and ri.status = 'pending'
      left join public.friend_requests ro on ro.from_id = v_uid and ro.to_id = p.id and ro.status = 'pending'
      where p.username is not null
        and lower(p.username) = v_q
        and p.id <> v_uid
        and not p.locked
        and not private.blocked_between(v_uid, p.id)
        and private.friend_reachable(v_uid, p.id)
        and (v_all or not exists (select 1 from public.test_accounts t where t.user_id = p.id))
      limit 1;
    return;
  end if;
  return query
    select p.id, p.username, p.display_name, p.avatar_url, p.created_at,
      case when f.friend_id is not null then 'friend' when ri.id is not null then 'incoming' when ro.id is not null then 'outgoing' else 'none' end,
      coalesce(ri.id, ro.id)
    from public.profiles p
    left join public.friends f on f.user_id = v_uid and f.friend_id = p.id
    left join public.friend_requests ri on ri.from_id = p.id and ri.to_id = v_uid and ri.status = 'pending'
    left join public.friend_requests ro on ro.from_id = v_uid and ro.to_id = p.id and ro.status = 'pending'
    where p.username is not null
      and p.id <> v_uid
      and not p.locked
      and not exists (select 1 from public.user_blocks b where (b.blocker = p.id and b.blocked = v_uid) or (b.blocker = v_uid and b.blocked = p.id))
      and (v_all or not exists (select 1 from public.test_accounts t where t.user_id = p.id))
      and (v_q = '' or strpos(lower(p.username), v_q) > 0 or strpos(lower(coalesce(p.display_name, '')), v_q) > 0)
    order by lower(coalesce(p.display_name, p.username)), p.username
    limit greatest(1, least(coalesce(p_limit, 500), 1000));
end;
$$;


create or replace function private.friend_ask(p_me uuid, p_to uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := p_me;
  v_to uuid := p_to;
  v_status text;
begin
  if v_to = v_uid then
    return 'self';
  end if;
  if exists (select 1 from public.friends where user_id = v_uid and friend_id = v_to) then
    return 'already_friends';
  end if;
  if exists (select 1 from public.friend_requests where from_id = v_to and to_id = v_uid and status = 'pending') then
    update public.friend_requests set status = 'accepted' where from_id = v_to and to_id = v_uid;
    insert into public.friends (user_id, friend_id) values (v_uid, v_to), (v_to, v_uid) on conflict do nothing;
    delete from private.friend_declines where (from_id = v_uid and to_id = v_to) or (from_id = v_to and to_id = v_uid);
    return 'accepted';
  end if;
  select status into v_status from public.friend_requests where from_id = v_uid and to_id = v_to;
  if v_status = 'pending' then
    return 'sent';
  end if;
  if exists (select 1 from private.friend_declines d where d.from_id = v_uid and d.to_id = v_to and d.at > now() - interval '3 days') then
    return 'cooldown';
  end if;
  if (select count(*) from public.friend_requests r where r.from_id = v_uid and r.status = 'pending') >= 25 then
    return 'too_many_pending';
  end if;
  perform private.rate_check('friend_pair', 3, interval '1 day', 'friend_pair:' || v_uid::text || '>' || v_to::text);
  perform private.rate_check('friend_request', 15, interval '1 hour');
  perform private.rate_check('friend_request_d', 40, interval '1 day');
  insert into public.friend_requests (from_id, to_id) values (v_uid, v_to)
    on conflict (from_id, to_id) do update set status = 'pending' where public.friend_requests.status = 'declined';
  return 'sent';
end;
$$;



create or replace function public.dm_upload_ok(p_to text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or p_to is null or p_to !~ '^[0-9a-f-]{36}$' then
    return false;
  end if;
  if private.blocked_between(v_me, p_to::uuid) then
    return false;
  end if;
  return private.rate_ok('dm_upload', 12, interval '1 minute') and private.rate_ok('dm_upload_d', 200, interval '1 day');
end;
$$;

drop policy if exists "dm: upload to friend" on storage.objects;
create policy "dm: upload to friend" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dm'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.friends f where f.user_id = (select auth.uid()) and f.friend_id::text = (storage.foldername(name))[2])
    and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.locked)
    and public.dm_upload_ok((storage.foldername(name))[2])
  );





create or replace function public.block_user(p_uid uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_uid is null or p_uid = v_me then
    return 'self';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_uid) then
    return 'not_found';
  end if;
  perform private.rate_check('block', 30, interval '1 hour');
  insert into public.user_blocks (blocker, blocked) values (v_me, p_uid) on conflict do nothing;
  delete from public.friends where (user_id = v_me and friend_id = p_uid) or (user_id = p_uid and friend_id = v_me);
  delete from public.friend_requests where (from_id = v_me and to_id = p_uid) or (from_id = p_uid and to_id = v_me);
  delete from public.dms where from_id = p_uid and to_id = v_me and kind in ('invite', 'join') and read_at is null;
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'bl'));
  return 'blocked';
end;
$$;

create or replace function public.unblock_user(p_uid uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  perform private.rate_check('unblock', 30, interval '1 hour');
  delete from public.user_blocks where blocker = v_me and blocked = p_uid;
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'bl'));
  return 'unblocked';
end;
$$;

create or replace function public.my_blocks()
returns table (blocked uuid, username text, display_name text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked, p.username, p.display_name, b.created_at
  from public.user_blocks b
  left join public.profiles p on p.id = b.blocked
  where b.blocker = auth.uid()
  order by b.created_at desc
  limit 500;
$$;

create or replace function public.report_user(p_uid uuid, p_reason text, p_details text default null, p_block boolean default false)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_reason text := lower(btrim(coalesce(p_reason, '')));
  v_details text := nullif(left(btrim(regexp_replace(coalesce(p_details, ''), '[\x01-\x09\x0B-\x1F\x7F]', '', 'g')), 1000), '');
  v_un text;
  v_dn text;
  v_id bigint;
  v_ticket bigint;
  v_ctx jsonb;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles p where p.id = v_me and p.locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  if p_uid is null or p_uid = v_me then
    raise exception 'Bad target' using errcode = '22023';
  end if;
  select p.username, p.display_name into v_un, v_dn from public.profiles p where p.id = p_uid;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  if v_reason not in ('spam', 'harassment', 'cheating', 'inappropriate', 'other') then
    v_reason := 'other';
  end if;
  select r.id into v_id from public.user_reports r where r.reporter = v_me and r.target = p_uid and r.status = 'open' and r.created_at > now() - interval '1 day' order by r.id desc limit 1;
  if v_id is not null then
    if v_details is not null then
      update public.user_reports r set details = left(case when coalesce(r.details, '') = '' then v_details else r.details || E'

' || v_details end, 1000)
        where r.id = v_id and (r.details is null or position(v_details in r.details) = 0);
    end if;
    if p_block then
      perform public.block_user(p_uid);
    end if;
    return v_id;
  end if;
  perform private.rate_check('report', 5, interval '1 hour');
  perform private.rate_check('report_d', 15, interval '1 day');
  v_ctx := jsonb_build_object('messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'from_reported', m.from_id = p_uid, 'kind', m.kind, 'body', left(coalesce(m.body, ''), 500), 'meta', m.meta, 'at', m.created_at) order by m.id) from (select d.* from public.dms d where (d.from_id = v_me and d.to_id = p_uid) or (d.from_id = p_uid and d.to_id = v_me) order by d.id desc limit 30) m), '[]'::jsonb));
  insert into public.user_reports (reporter, target, target_username, reason, details, context)
    values (v_me, p_uid, v_un, v_reason, v_details, v_ctx) returning id into v_id;
  begin
    insert into public.tickets (user_id, subject) values (v_me, left('Report: ' || coalesce('@' || v_un, v_dn, p_uid::text) || ' (' || v_reason || ')', 120)) returning id into v_ticket;
    insert into public.ticket_messages (ticket_id, body) values (v_ticket, left('Report #' || v_id || E'\nPlayer: ' || coalesce('@' || v_un, '-') || ' - ' || coalesce(v_dn, '-') || E'\nUser id: ' || p_uid::text || E'\nReason: ' || v_reason || coalesce(E'\n\n' || v_details, ''), 2000));
    update public.user_reports set ticket_id = v_ticket where id = v_id;
  exception when others then
    null;
  end;
  if p_block then
    perform public.block_user(p_uid);
  end if;
  return v_id;
end;
$$;

create or replace function public.admin_reports(p_status text default 'open', p_limit integer default 100)
returns table (id bigint, created_at timestamptz, status text, reason text, details text, reporter uuid, reporter_username text, target uuid, target_username text, target_display text, target_locked boolean, target_reports bigint, ticket_id bigint, context jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return query
    select r.id, r.created_at, r.status, r.reason, r.details, r.reporter, rp.username, r.target, coalesce(tp.username, r.target_username), tp.display_name, coalesce(tp.locked, false),
      (select count(*) from public.user_reports x where x.target = r.target),
      r.ticket_id, r.context
    from public.user_reports r
    left join public.profiles rp on rp.id = r.reporter
    left join public.profiles tp on tp.id = r.target
    where p_status is null or p_status = 'all' or r.status = p_status
    order by r.id desc
    limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.admin_report_set(p_id bigint, p_status text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  if p_status not in ('open', 'closed') then
    raise exception 'Status must be open or closed' using errcode = '22023';
  end if;
  update public.user_reports set status = p_status, closed_at = case when p_status = 'closed' then now() end, closed_by = case when p_status = 'closed' then v_me end where id = p_id;
  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;
  return p_status;
end;
$$;

create or replace function public.admin_abuse(p_hours integer default 24)
returns table (action text, uid uuid, username text, display_name text, ip text, hits bigint, at_limit bigint, last_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := now() - make_interval(hours => greatest(1, least(coalesce(p_hours, 24), 192)));
begin
  perform private.need_admin();
  return query
    select h.action, h.uid, p.username, p.display_name, left(case when h.uid is null then max(h.ip) end, 10), count(*), count(*) filter (where h.full_hit), max(h.at)
    from private.rate_hits h
    left join public.profiles p on p.id = h.uid
    where h.at > v_since
    group by h.action, h.uid, p.username, p.display_name, case when h.uid is null then h.ip end
    having count(*) filter (where h.full_hit) > 0 or count(*) >= 20
    order by count(*) filter (where h.full_hit) desc, count(*) desc
    limit 300;
end;
$$;

create or replace function public.admin_rate_reset(p_uid uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  perform private.need_admin();
  delete from private.rate_hits where uid = p_uid;
  get diagnostics v_n = row_count;
  perform private.admin_log('rate_reset', p_uid, jsonb_build_object('rows', v_n));
  return v_n;
end;
$$;

revoke all on function public.username_available(text) from public, anon, authenticated;
revoke all on function public.search_profiles(text) from public, anon, authenticated;
revoke all on function public.list_people(text, integer) from public, anon, authenticated;
revoke all on function public.login_email(text, text) from public, anon, authenticated;
revoke all on function public.send_friend_request(text) from public, anon, authenticated;
revoke all on function public.respond_friend_request(bigint, boolean) from public, anon, authenticated;
revoke all on function public.dm_send(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.dm_inbox() from public, anon, authenticated;
revoke all on function public.dm_upload_ok(text) from public, anon, authenticated;
revoke all on function public.ticket_create(text, text) from public, anon, authenticated;
revoke all on function public.ticket_send(bigint, text) from public, anon, authenticated;
revoke all on function public.sync_game_stats(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.export_my_data() from public, anon, authenticated;
revoke all on function public.delete_my_account() from public, anon, authenticated;
revoke all on function public.block_user(uuid) from public, anon, authenticated;
revoke all on function public.unblock_user(uuid) from public, anon, authenticated;
revoke all on function public.my_blocks() from public, anon, authenticated;
revoke all on function public.report_user(uuid, text, text, boolean) from public, anon, authenticated;
revoke all on function public.admin_reports(text, integer) from public, anon, authenticated;
revoke all on function public.admin_report_set(bigint, text) from public, anon, authenticated;
revoke all on function public.admin_abuse(integer) from public, anon, authenticated;
revoke all on function public.admin_rate_reset(uuid) from public, anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.search_profiles(text) to authenticated;
grant execute on function public.list_people(text, integer) to authenticated;
grant execute on function public.login_email(text, text) to anon, authenticated;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(bigint, boolean) to authenticated;
grant execute on function public.dm_send(uuid, text, text, jsonb) to authenticated;
grant execute on function public.dm_inbox() to authenticated;
grant execute on function public.dm_upload_ok(text) to authenticated;
grant execute on function public.ticket_create(text, text) to authenticated;
grant execute on function public.ticket_send(bigint, text) to authenticated;
grant execute on function public.sync_game_stats(uuid, jsonb) to authenticated;
grant execute on function public.export_my_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
grant execute on function public.my_blocks() to authenticated;
grant execute on function public.report_user(uuid, text, text, boolean) to authenticated;
grant execute on function public.admin_reports(text, integer) to authenticated;
grant execute on function public.admin_report_set(bigint, text) to authenticated;
grant execute on function public.admin_abuse(integer) to authenticated;
grant execute on function public.admin_rate_reset(uuid) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
notify pgrst, 'reload schema';

create table if not exists private.presence_ticks (
  at timestamptz not null,
  user_id uuid not null,
  primary key (at, user_id)
);
alter table private.presence_ticks enable row level security;
revoke all on private.presence_ticks from public, anon, authenticated;

set check_function_bodies = off;
create or replace function private.play_rows(p_since timestamptz)
returns table (session_id text, who text, user_id uuid, game_id text, visit text, at timestamptz, sec numeric)
language sql
stable
set search_path = ''
as $$
  with beats as (
    select e.session_id, e.who, e.user_id, e.game_id,
      left(e.props ->> 'v', 40) as visit, e.created_at,
      least(private.jnum(e.props, 'sec'), 43200) as cum
    from private.an_ev e
    where e.event = 'game_active' and e.game_id is not null and e.created_at >= p_since - interval '2 days'
      and private.jnum(e.props, 'sec') > 0 and coalesce(e.props ->> 'v', '') <> ''
  ), steps as (
    select b.session_id, b.who, b.user_id, b.game_id, b.visit, b.created_at,
      b.cum - coalesce(max(b.cum) over (partition by b.session_id, b.visit order by b.cum, b.created_at rows between unbounded preceding and 1 preceding), 0) as inc
    from beats b
  ), modern as (
    select distinct e.session_id
    from private.an_ev e
    where e.event = 'game_active' and e.created_at >= p_since - interval '2 days'
  )
  select s.session_id, s.who, s.user_id, s.game_id, s.visit, s.created_at, s.inc
  from steps s
  where s.created_at >= p_since and s.inc > 0
  union all
  select e.session_id, e.who, e.user_id, e.game_id, null::text, e.created_at, least(private.jnum(e.props, 'sec'), 43200)
  from private.an_ev e
  left join modern m on m.session_id = e.session_id
  where e.event = 'game_time' and e.game_id is not null and e.created_at >= p_since
    and private.jnum(e.props, 'sec') > 0 and m.session_id is null
$$;
reset check_function_bodies;

create or replace function public.admin_play_insights(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 366));
  v_since timestamptz := ((((now() at time zone 'Europe/Paris')::date - (v_days - 1))::timestamp at time zone 'Europe/Paris'));
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_today - (v_days - 1);
  r jsonb;
begin
  perform private.need_admin();
  with p as materialized (
    select x.session_id, x.who, x.user_id, x.game_id, x.visit, x.at, x.sec from private.play_rows(least(v_since, now() - interval '60 days')) x
  ), geo as (
    select distinct on (e.session_id) e.session_id, private.jnum(e.props, 'off') as off
    from private.an_ev e
    where e.event = 'env_geo' and e.created_at >= v_since - interval '1 day'
    order by e.session_id, e.created_at
  ), lg as (
    select a.game_id, count(*) as n
    from private.an_ev a
    where a.event = 'game_launch' and a.game_id is not null and a.created_at >= v_since
    group by a.game_id
  ), pg as (
    select p.game_id, sum(p.sec) as sec, count(distinct p.visit) as visits
    from p
    where p.at >= v_since
    group by p.game_id
  ), firsts as (
    select w.who from admin.events_who w where w.created_at >= now() - interval '400 days' and w.who is not null group by w.who having min(w.day) >= v_from
  )
  select jsonb_build_object(
    'days', v_days,
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('d', t.d, 'h', t.h, 'v', t.v))
      from (
        select extract(isodow from x.t)::int - 1 as d, extract(hour from x.t)::int as h, round(sum(x.sec) / 3600, 2) as v
        from (
          select case when g.off between -900 and 900
              then (p.at at time zone 'UTC') + make_interval(mins => g.off::int)
              else p.at at time zone 'Europe/Paris' end as t,
            p.sec
          from p
          left join geo g on g.session_id = p.session_id
          where p.at >= v_since
        ) x
        group by 1, 2
      ) t
    ), '[]'::jsonb),
    'games', coalesce((
      select jsonb_agg(jsonb_build_object('id', pg.game_id, 'sec', round(pg.sec / greatest(coalesce(lg.n, 0), pg.visits, 1)), 'visits', greatest(coalesce(lg.n, 0), pg.visits), 'hours', round(pg.sec / 3600, 2)))
      from pg
      left join lg on lg.game_id = pg.game_id
    ), '[]'::jsonb),
    'played', (
      select count(*) from (
        select f.who from firsts f join p on p.who = f.who and p.at >= v_since group by f.who having sum(p.sec) >= 60
      ) q
    ),
    'user_hours', coalesce((
      select jsonb_object_agg(u.user_id, u.hours)
      from (
        select p.user_id, round(sum(p.sec) / 3600, 1) as hours
        from p
        where p.user_id is not null and p.at >= now() - interval '60 days'
        group by p.user_id
      ) u
    ), '{}'::jsonb),
    'at', now()
  ) into r;
  return r;
end;
$$;

alter table public.site_gate add column if not exists open_key text;
alter table public.site_gate add column if not exists open_at timestamptz;
alter table public.site_gate add column if not exists open_by uuid;
alter table public.site_gate drop constraint if exists site_gate_open_key_check;
alter table public.site_gate add constraint site_gate_open_key_check check (open_key is null or open_key ~ '^[A-Za-z0-9+/]{43}=$');

create or replace function public.owner_gate_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_owner();
  return coalesce((
    select jsonb_build_object(
      'ready', true,
      'open', g.open_key is not null,
      'at', g.open_at,
      'by', g.open_by,
      'by_name', coalesce('@' || p.username, p.display_name),
      'kh', case when g.open_key is not null then left(encode(sha256(convert_to(g.open_key, 'UTF8')), 'hex'), 16) end,
      'pw_at', g.updated_at
    )
    from public.site_gate g
    left join public.profiles p on p.id = g.open_by
    where g.id = 1
  ), jsonb_build_object('ready', false, 'open', false));
end;
$$;

create or replace function public.owner_set_gate_open(p_open boolean, p_key text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_owner();
  v_key text := btrim(coalesce(p_key, ''));
begin
  if p_open is null then
    raise exception 'p_open is required' using errcode = '22023';
  end if;
  if p_open and v_key !~ '^[A-Za-z0-9+/]{43}=$' then
    raise exception 'Bad site key' using errcode = '22023';
  end if;
  update public.site_gate g
    set open_key = case when p_open then v_key end, open_at = now(), open_by = v_me
    where g.id = 1;
  if not found then
    raise exception 'No site password is set up yet' using errcode = 'P0002';
  end if;
  perform private.admin_log(case when p_open then 'gate_open' else 'gate_closed' end, null, '{}'::jsonb);
  return public.owner_gate_state();
end;
$$;

revoke all on function public.touch_presence(text, text) from public, anon, authenticated;
revoke all on function private.play_rows(timestamptz) from public, anon, authenticated;
revoke all on function public.admin_stats_v2(integer) from public, anon, authenticated;
revoke all on function public.admin_play_insights(integer) from public, anon, authenticated;
revoke all on function public.get_gate_slot() from public, anon, authenticated;
revoke all on function public.owner_gate_state() from public, anon, authenticated;
revoke all on function public.owner_set_gate_open(boolean, text) from public, anon, authenticated;
grant execute on function public.touch_presence(text, text) to authenticated;
grant execute on function public.admin_stats_v2(integer) to authenticated;
grant execute on function public.admin_play_insights(integer) to authenticated;
grant execute on function public.get_gate_slot() to anon, authenticated;
grant execute on function public.owner_gate_state() to authenticated;
grant execute on function public.owner_set_gate_open(boolean, text) to authenticated;
notify pgrst, 'reload schema';

create or replace function private.gate_slot_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slot is distinct from old.slot then
    new.open_key := null;
  end if;
  return new;
end;
$$;

drop trigger if exists site_gate_slot_guard on public.site_gate;
create trigger site_gate_slot_guard before update on public.site_gate
  for each row execute function private.gate_slot_guard();

create table if not exists public.chat_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('party', 'game')),
  game text check (game is null or char_length(game) <= 40),
  room text check (room is null or char_length(room) <= 16),
  body text not null check (char_length(body) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists chat_log_user_idx on public.chat_log (user_id, kind, id desc);
create index if not exists chat_log_room_idx on public.chat_log (room, created_at) where room is not null;
create index if not exists chat_log_time_idx on public.chat_log (created_at);
alter table public.chat_log enable row level security;
revoke all on public.chat_log from anon, authenticated;
grant all on public.chat_log to service_role;

create index if not exists dms_from_idx on public.dms (from_id, id desc);
create index if not exists dms_to_idx on public.dms (to_id, id desc);

create or replace function public.log_chat(p_kind text, p_game text, p_room text, p_body text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_body text;
begin
  if v_uid is null or p_kind is null or p_kind not in ('party', 'game') then
    return;
  end if;
  v_body := nullif(btrim(regexp_replace(left(coalesce(p_body, ''), 500), E'[\\x01-\\x1f\\x7f]', ' ', 'g')), '');
  if v_body is null then
    return;
  end if;
  if not private.rate_ok('log_chat', 60, interval '1 minute') or not private.rate_ok('log_chat_h', 900, interval '1 hour') then
    return;
  end if;
  insert into public.chat_log (user_id, kind, game, room, body)
  values (v_uid, p_kind, left(nullif(btrim(coalesce(p_game, '')), ''), 40), upper(left(nullif(regexp_replace(coalesce(p_room, ''), '[^A-Za-z0-9]', '', 'g'), ''), 16)), v_body);
  if random() < 0.01 then
    delete from public.chat_log where created_at < now() - interval '365 days';
  end if;
end;
$$;

drop function if exists public.admin_user_chat(uuid, text, bigint, integer);
create or replace function public.admin_user_chat(p_uid uuid, p_kind text default 'dm', p_before bigint default null, p_limit integer default 60)
returns table (id bigint, created_at timestamptz, kind text, game text, room text, body text, outgoing boolean, other uuid, other_username text, other_display text, grp uuid, grp_name text, edited_at timestamptz, deleted_at timestamptz, deleted_by text, versions jsonb)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_lim integer := greatest(1, least(coalesce(p_limit, 60), 200));
begin
  if p_kind is null or p_kind not in ('dm', 'party', 'game') then
    raise exception 'Unknown kind' using errcode = '22023';
  end if;
  if p_before is null and not exists (select 1 from public.admin_log l where l.admin_id = v_me and l.action = 'view_chat' and l.target_user = p_uid and l.detail ->> 'kind' = p_kind and l.at > now() - interval '30 minutes') then
    perform private.admin_log('view_chat', p_uid, jsonb_build_object('kind', p_kind));
  end if;
  if p_kind = 'dm' then
    return query
      select d.id, d.created_at, d.kind, d.meta ->> 'game', d.meta ->> 'code', d.body, d.from_id = p_uid,
        case when d.group_id is not null then null when d.from_id = p_uid then d.to_id else d.from_id end, op.username, op.display_name,
        d.group_id, g.name, d.edited_at, d.deleted_at, dp.username,
        (select jsonb_agg(jsonb_build_object('body', e.body, 'at', e.written_at) order by e.id) from public.dm_edits e where e.msg_id = d.id)
      from public.dms d
      left join public.profiles op on d.group_id is null and op.id = case when d.from_id = p_uid then d.to_id else d.from_id end
      left join public.chat_groups g on g.id = d.group_id
      left join public.profiles dp on dp.id = d.deleted_by
      where (d.from_id = p_uid or (d.group_id is null and d.to_id = p_uid)) and d.kind <> 'system' and (p_before is null or d.id < p_before)
      order by d.id desc
      limit v_lim;
  else
    return query
      select c.id, c.created_at, c.kind, c.game, c.room, c.body, true, null::uuid, null::text, null::text, null::uuid, null::text, null::timestamptz, null::timestamptz, null::text, null::jsonb
      from public.chat_log c
      where c.user_id = p_uid and c.kind = p_kind and (p_before is null or c.id < p_before)
      order by c.id desc
      limit v_lim;
  end if;
end;
$$;

create or replace function public.admin_room_chat(p_room text, p_at timestamptz)
returns table (id bigint, created_at timestamptz, kind text, game text, user_id uuid, username text, display_name text, body text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return query
    select c.id, c.created_at, c.kind, c.game, c.user_id, p.username, p.display_name, c.body
    from public.chat_log c
    left join public.profiles p on p.id = c.user_id
    where c.room = upper(p_room) and c.created_at between p_at - interval '3 hours' and p_at + interval '3 hours'
    order by c.created_at, c.id
    limit 400;
end;
$$;

drop function if exists public.admin_chat_search(text, integer);
create or replace function public.admin_chat_search(p_q text, p_limit integer default 100)
returns table (id bigint, created_at timestamptz, kind text, game text, room text, user_id uuid, username text, display_name text, other_username text, body text, grp uuid, grp_name text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_q text := btrim(coalesce(p_q, ''));
  v_lim integer := greatest(1, least(coalesce(p_limit, 100), 300));
begin
  if char_length(v_q) < 2 then
    return;
  end if;
  perform private.admin_log('search_chat', null, jsonb_build_object('q', left(v_q, 80)));
  return query
    select * from (
      select c.id, c.created_at, c.kind, c.game, c.room, c.user_id, p.username, p.display_name, null::text, c.body, null::uuid, null::text
      from public.chat_log c left join public.profiles p on p.id = c.user_id
      where c.body ilike '%' || replace(replace(v_q, '%', '\%'), '_', '\_') || '%'
      union all
      select d.id, d.created_at, 'dm'::text, d.meta ->> 'game', null::text, d.from_id, p.username, p.display_name, t.username, d.body, d.group_id, g.name
      from public.dms d left join public.profiles p on p.id = d.from_id left join public.profiles t on t.id = d.to_id left join public.chat_groups g on g.id = d.group_id
      where d.kind = 'text' and d.body ilike '%' || replace(replace(v_q, '%', '\%'), '_', '\_') || '%'
    ) x
    order by x.created_at desc
    limit v_lim;
end;
$$;

revoke all on function public.log_chat(text, text, text, text) from public, anon, authenticated;
revoke all on function public.admin_user_chat(uuid, text, bigint, integer) from public, anon, authenticated;
revoke all on function public.admin_room_chat(text, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_chat_search(text, integer) from public, anon, authenticated;
grant execute on function public.log_chat(text, text, text, text) to authenticated;
grant execute on function public.admin_user_chat(uuid, text, bigint, integer) to authenticated;
grant execute on function public.admin_room_chat(text, timestamptz) to authenticated;
grant execute on function public.admin_chat_search(text, integer) to authenticated;

set check_function_bodies = off;
create or replace function private.is_test(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_uid is not null and exists (
    select 1 from public.test_accounts t join public.profiles p on p.id = t.user_id
    where t.user_id = p_uid and t.diag and p.role = 'user'
  );
$$;
reset check_function_bodies;
revoke all on function private.is_test(uuid) from public, anon, authenticated;

create table if not exists public.diag_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  sid text not null,
  seq integer not null,
  at timestamptz not null,
  kind text not null,
  data jsonb,
  created_at timestamptz not null default now()
);
create unique index if not exists diag_events_sid_seq_idx on public.diag_events (user_id, sid, seq);
create index if not exists diag_events_created_idx on public.diag_events (created_at);
create index if not exists diag_events_kind_idx on public.diag_events (user_id, kind, at desc);
alter table public.diag_events enable row level security;
revoke all on table public.diag_events from public, anon, authenticated;

create or replace function public.diag_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_test(auth.uid());
$$;

create or replace function public.diag_push(p_sid text, p_events jsonb)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_n integer := 0;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_test(v_uid) then
    raise exception 'Not a test account' using errcode = '42501';
  end if;
  if p_sid is null or p_sid !~ '^[a-z0-9]{6,24}$' then
    raise exception 'Bad session id' using errcode = '22023';
  end if;
  if p_events is null or jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 500 or octet_length(p_events::text) > 2000000 then
    raise exception 'Bad batch' using errcode = '22023';
  end if;
  insert into public.diag_events (user_id, sid, seq, at, kind, data)
  select v_uid, p_sid, (e->>'q')::integer, to_timestamp(least(greatest((e->>'t')::double precision, 0), 4102444800000) / 1000.0), left(coalesce(e->>'k', '?'), 24), e->'d'
  from jsonb_array_elements(p_events) e
  where jsonb_typeof(e) = 'object' and (e->>'q') ~ '^[0-9]{1,9}$' and (e->>'t') ~ '^[0-9]{1,15}(\.[0-9]+)?$'
  on conflict (user_id, sid, seq) do nothing;
  get diagnostics v_n = row_count;
  if random() < 0.02 then
    delete from public.diag_events where created_at < now() - interval '30 days';
  end if;
  return v_n;
end;
$$;

create or replace function public.admin_diag_sessions(p_uid uuid default null, p_limit integer default 100)
returns table (user_id uuid, username text, sid text, first_at timestamptz, last_at timestamptz, events bigint, errors bigint, failed_requests bigint, games text[], page text, agent text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return query
  select d.user_id, p.username, d.sid, min(d.at), max(d.at), count(*),
    count(*) filter (where d.kind = 'err' or (d.kind = 'log' and d.data->>'l' = 'error')),
    count(*) filter (where d.kind = 'res' and (d.data ? 'e' or coalesce((d.data->>'s')::integer, 0) >= 400)),
    array_remove(array_agg(distinct case when d.kind = 'game' then d.data->>'id' end), null),
    max(case when d.kind = 'boot' then d.data->>'u' end),
    max(case when d.kind = 'boot' then d.data->>'ua' end)
  from public.diag_events d
  left join public.profiles p on p.id = d.user_id
  where p_uid is null or d.user_id = p_uid
  group by d.user_id, p.username, d.sid
  order by max(d.at) desc
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;

create or replace function public.admin_diag_events(p_sid text, p_after integer default 0, p_limit integer default 500, p_kinds text[] default null)
returns table (seq integer, at timestamptz, kind text, data jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return query
  select d.seq, d.at, d.kind, d.data
  from public.diag_events d
  where d.sid = p_sid and d.seq > coalesce(p_after, 0) and (p_kinds is null or d.kind = any (p_kinds))
  order by d.seq
  limit least(greatest(coalesce(p_limit, 500), 1), 2000);
end;
$$;

create or replace function public.admin_diag_clear(p_sid text default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_n integer;
begin
  delete from public.diag_events d where p_sid is null or d.sid = p_sid;
  get diagnostics v_n = row_count;
  perform private.admin_log('diag_clear', null, jsonb_build_object('sid', p_sid, 'rows', v_n));
  return v_n;
end;
$$;

revoke all on function public.diag_enabled() from public, anon, authenticated;
revoke all on function public.diag_push(text, jsonb) from public, anon, authenticated;
revoke all on function public.admin_diag_sessions(uuid, integer) from public, anon, authenticated;
revoke all on function public.admin_diag_events(text, integer, integer, text[]) from public, anon, authenticated;
revoke all on function public.admin_diag_clear(text) from public, anon, authenticated;
grant execute on function public.diag_enabled() to authenticated;
grant execute on function public.diag_push(text, jsonb) to authenticated;
grant execute on function public.admin_diag_sessions(uuid, integer) to authenticated;
grant execute on function public.admin_diag_events(text, integer, integer, text[]) to authenticated;
grant execute on function public.admin_diag_clear(text) to authenticated;
notify pgrst, 'reload schema';

create or replace function private.rate_sensitive(p_action text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_action in ('delete_account', 'export', 'username_change', 'username_check', 'username_check_h', 'friend_pair', 'report', 'report_d', 'login', 'login_ip', 'idea_create', 'idea_create_d', 'log_chat', 'log_chat_h', 'call', 'call_to');
$$;

create or replace function private.rate_scale(p_action text, p_max integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when private.rate_sensitive(p_action) then p_max else p_max * 3 end;
$$;

revoke all on function private.rate_sensitive(text) from public, anon, authenticated;
revoke all on function private.rate_scale(text, integer) from public, anon, authenticated;
revoke all on function private.rate_ok(text, integer, interval, text) from public, anon, authenticated;
revoke all on function private.rate_check(text, integer, interval, text) from public, anon, authenticated;

create or replace function public.my_limits()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('staff', private.is_staff(auth.uid()), 'scale', 3);
$$;
revoke all on function public.my_limits() from public, anon, authenticated;
grant execute on function public.my_limits() to authenticated;

create table if not exists private.presence_now (
  user_id uuid primary key references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  game text,
  hidden boolean not null default false,
  away boolean not null default false,
  party boolean not null default false
);
create index if not exists presence_now_at_idx on private.presence_now (at);
alter table private.presence_now enable row level security;
revoke all on table private.presence_now from public, anon, authenticated;

-- ============================================================================
-- 2026-12-07 Presence per device: closing the site on one device keeps the player online while another device is open
-- ============================================================================
create table if not exists private.presence_dev (
  user_id uuid not null references auth.users (id) on delete cascade,
  dev text not null,
  at timestamptz not null default now(),
  primary key (user_id, dev)
);
create index if not exists presence_dev_at_idx on private.presence_dev (at);
alter table private.presence_dev enable row level security;
revoke all on table private.presence_dev from public, anon, authenticated;

create table if not exists private.presence_pref (
  user_id uuid primary key references auth.users (id) on delete cascade,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table private.presence_pref enable row level security;
revoke all on table private.presence_pref from public, anon, authenticated;
insert into private.presence_pref (user_id, hidden) select n.user_id, n.hidden from private.presence_now n where n.hidden on conflict (user_id) do nothing;

create or replace function private.presence_hidden(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select x.hidden from private.presence_pref x where x.user_id = p_uid), false);
$$;
revoke all on function private.presence_hidden(uuid) from public, anon, authenticated;

drop function if exists public.presence_beat(text, boolean, boolean, boolean);
create or replace function public.presence_beat(p_game text default null, p_hidden boolean default false, p_away boolean default false, p_party boolean default false, p_quiet boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_game text := lower(btrim(coalesce(p_game, '')));
  v_staff boolean;
  v_on jsonb;
  v_games jsonb;
  v_n integer;
  v_dev text;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if private.over('pb:' || v_uid::text, date_trunc('minute', now()), 20) then
    return '{}'::jsonb;
  end if;
  if v_game !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    v_game := null;
  end if;
  if not exists (select 1 from private.presence_pref x where x.user_id = v_uid and x.hidden = coalesce(p_hidden, false)) then
    insert into private.presence_pref as x (user_id, hidden) values (v_uid, coalesce(p_hidden, false))
    on conflict (user_id) do update set hidden = excluded.hidden, updated_at = now();
  end if;
  if coalesce(p_quiet, false) and exists (select 1 from private.presence_now n where n.user_id = v_uid and n.at > now() - interval '70 seconds') then
    null;
  else
    insert into private.presence_now as n (user_id, at, game, hidden, away, party)
    values (v_uid, now(), v_game, coalesce(p_hidden, false), coalesce(p_away, false), coalesce(p_party, false))
    on conflict (user_id) do update set at = excluded.at, game = excluded.game, hidden = excluded.hidden, away = excluded.away, party = excluded.party;
    update public.profiles p set last_seen = now(), last_game = coalesce(v_game, p.last_game) where p.id = v_uid and (p.last_seen is null or p.last_seen < now() - interval '60 seconds');
  end if;
  v_dev := private.client_dk();
  if v_dev is not null then
    insert into private.presence_dev as d (user_id, dev, at) values (v_uid, v_dev, now())
      on conflict (user_id, dev) do update set at = excluded.at;
  end if;
  if random() < 0.02 then
    delete from private.presence_now where at < now() - interval '10 minutes';
    delete from private.presence_dev where at < now() - interval '10 minutes';
  end if;
  v_staff := private.is_staff(v_uid);
  select count(*) into v_n from private.presence_now n where n.at > now() - interval '100 seconds' and not n.hidden;
  select coalesce(jsonb_object_agg(x.game, x.c), '{}'::jsonb) into v_games
  from (select n.game, count(*) as c from private.presence_now n where n.at > now() - interval '100 seconds' and not n.hidden and n.game is not null group by n.game) x;
  select coalesce(jsonb_agg(jsonb_build_object('id', n.user_id, 'g', n.game, 'a', case when n.away then 1 else 0 end, 'p', case when n.party then 1 else 0 end, 'h', case when n.hidden then 1 else 0 end)), '[]'::jsonb) into v_on
  from private.presence_now n
  where n.at > now() - interval '100 seconds' and n.user_id <> v_uid
    and ((v_staff) or (not n.hidden and exists (select 1 from public.friends f where f.user_id = v_uid and f.friend_id = n.user_id)));
  return jsonb_build_object('n', v_n, 'on', v_on, 'games', v_games, 'staff', v_staff);
end;
$$;

create or replace function public.presence_bye()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_dev text := private.client_dk();
  v_at timestamptz;
begin
  if v_uid is null then
    return;
  end if;
  if v_dev is not null then
    delete from private.presence_dev where user_id = v_uid and dev = v_dev;
    select max(d.at) into v_at from private.presence_dev d where d.user_id = v_uid and d.at > now() - interval '100 seconds';
  end if;
  if v_at is null then
    delete from private.presence_now where user_id = v_uid;
  else
    update private.presence_now set at = v_at, game = null, party = false where user_id = v_uid;
  end if;
end;
$$;
revoke all on function public.presence_beat(text, boolean, boolean, boolean, boolean) from public, anon, authenticated;
revoke all on function public.presence_bye() from public, anon, authenticated;
grant execute on function public.presence_beat(text, boolean, boolean, boolean, boolean) to authenticated;
grant execute on function public.presence_bye() to authenticated;
notify pgrst, 'reload schema';

revoke all on function private.username_ok(text) from public, anon, authenticated;

alter table public.test_accounts add column if not exists diag boolean not null default false;

create or replace function public.admin_set_diag(p_uid uuid, p_on boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  if not exists (select 1 from public.test_accounts t join public.profiles p on p.id = t.user_id where t.user_id = p_uid and p.role = 'user') then
    raise exception 'Diagnostics can only be switched on for an ordinary account created in the dashboard' using errcode = '22023';
  end if;
  update public.test_accounts t set diag = coalesce(p_on, false) where t.user_id = p_uid;
  perform private.admin_log('diag', p_uid, jsonb_build_object('on', coalesce(p_on, false)));
  return coalesce(p_on, false);
end;
$$;

create or replace function public.admin_diag_accounts()
returns table (user_id uuid, username text, email text, diag boolean, note text, created_at timestamptz, last_event timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return query
  select t.user_id, p.username, t.email, t.diag, t.note, t.created_at, (select max(d.at) from public.diag_events d where d.user_id = t.user_id)
  from public.test_accounts t
  join public.profiles p on p.id = t.user_id
  where p.role = 'user'
  order by t.diag desc, t.created_at desc;
end;
$$;
revoke all on function public.admin_set_diag(uuid, boolean) from public, anon, authenticated;
revoke all on function public.admin_diag_accounts() from public, anon, authenticated;
grant execute on function public.admin_set_diag(uuid, boolean) to authenticated;
grant execute on function public.admin_diag_accounts() to authenticated;



notify pgrst, 'reload schema';

create or replace function private.file_class(p_ext text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_ext in ('png', 'jpg', 'webp', 'gif') then 'image'
    when p_ext in ('pdf', 'txt', 'md', 'csv', 'json', 'log', 'zip') then 'file'
    when p_ext in ('webm', 'ogg', 'm4a') then 'audio'
  end;
$$;

create or replace function private.file_mime(p_ext text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_ext
    when 'png' then 'image/png'
    when 'jpg' then 'image/jpeg'
    when 'webp' then 'image/webp'
    when 'gif' then 'image/gif'
    when 'pdf' then 'application/pdf'
    when 'txt' then 'text/plain'
    when 'log' then 'text/plain'
    when 'md' then 'text/markdown'
    when 'csv' then 'text/csv'
    when 'json' then 'application/json'
    when 'zip' then 'application/zip'
    when 'webm' then 'audio/webm'
    when 'ogg' then 'audio/ogg'
    when 'm4a' then 'audio/mp4'
  end;
$$;

create or replace function private.files_clean(p_bucket text, p_prefix text, p_files jsonb, p_max integer default 4)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_out jsonb := '[]'::jsonb;
  v_it jsonb;
  v_one jsonb;
  v_path text;
  v_ext text;
  v_class text;
  v_name text;
  v_owner text;
  v_meta jsonb;
  v_size bigint;
  v_max bigint;
  v_tail text;
  v_w integer;
  v_h integer;
begin
  if p_files is null or jsonb_typeof(p_files) = 'null' then
    return v_out;
  end if;
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if jsonb_typeof(p_files) <> 'array' then
    raise exception 'Bad attachment' using errcode = '22023';
  end if;
  if jsonb_array_length(p_files) > greatest(coalesce(p_max, 4), 0) then
    raise exception 'Too many attachments' using errcode = '22023';
  end if;
  for v_it in select e from jsonb_array_elements(p_files) e loop
    v_path := case when jsonb_typeof(v_it) = 'object' then v_it ->> 'path' end;
    if v_path is null or v_path !~ ('^' || p_prefix || '/[a-z0-9-]{8,64}\.(png|jpg|webp|gif|pdf|txt|md|csv|json|log|zip|webm|ogg|m4a)$') then
      raise exception 'Bad attachment' using errcode = '22023';
    end if;
    if v_out @> jsonb_build_array(jsonb_build_object('path', v_path)) then
      raise exception 'Bad attachment' using errcode = '22023';
    end if;
    v_ext := substring(v_path from '\.([a-z0-9]+)$');
    v_class := private.file_class(v_ext);
    v_owner := null;
    v_meta := null;
    select o.owner_id, o.metadata into v_owner, v_meta
      from storage.objects o
      where o.bucket_id = p_bucket and o.name = v_path
      order by o.created_at desc
      limit 1;
    if v_owner is null or v_owner <> v_me::text or v_meta is null then
      raise exception 'Attachment not found' using errcode = '22023';
    end if;
    v_size := case when (v_meta ->> 'size') ~ '^[0-9]{1,12}$' then (v_meta ->> 'size')::bigint else 0 end;
    v_max := case when v_class = 'image' then 5242880 else 8388608 end;
    if v_size <= 0 or v_size > v_max then
      raise exception 'Attachment too large' using errcode = '22023';
    end if;
    if lower(btrim(split_part(coalesce(v_meta ->> 'mimetype', ''), ';', 1))) <> private.file_mime(v_ext) then
      raise exception 'Bad attachment type' using errcode = '22023';
    end if;
    v_name := coalesce(private.clean_text(regexp_replace(coalesce(v_it ->> 'name', ''), '[\u202A-\u202E\u2066-\u2069\u200B-\u200F/\\]', '', 'g'), 120), 'file');
    v_tail := '\.' || replace(v_ext, 'jpg', '(jpg|jpeg)') || '$';
    if lower(v_name) !~ v_tail then
      v_name := left(v_name, 110) || '.' || v_ext;
    end if;
    v_one := jsonb_build_object('path', v_path, 'name', v_name, 'size', v_size, 'type', private.file_mime(v_ext), 'kind', v_class);
    if v_class = 'image' then
      v_w := case when (v_it ->> 'w') ~ '^[0-9]{1,5}$' then (v_it ->> 'w')::integer else 0 end;
      v_h := case when (v_it ->> 'h') ~ '^[0-9]{1,5}$' then (v_it ->> 'h')::integer else 0 end;
      if v_w between 1 and 20000 and v_h between 1 and 20000 then
        v_one := v_one || jsonb_build_object('w', v_w, 'h', v_h);
      end if;
    end if;
    v_out := v_out || jsonb_build_array(v_one);
  end loop;
  return v_out;
end;
$$;

create or replace function private.long_text(p_text text, p_max integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(left(btrim(regexp_replace(regexp_replace(replace(left(coalesce(p_text, ''), p_max * 2), E'\r', ''), E'[\\x01-\\x09\\x0b-\\x1f\\x7f]', '', 'g'), E'\n{3,}', E'\n\n', 'g')), p_max), '');
$$;

create or replace function private.need_user()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles p where p.id = v_uid and p.locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

create or replace function private.file_used(p_bucket text, p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_bucket = 'ideas' then
    return exists (select 1 from public.ideas i where i.attachments @> jsonb_build_array(jsonb_build_object('path', p_name)));
  elsif p_bucket = 'tickets' then
    return exists (select 1 from public.ticket_messages m where m.attachments @> jsonb_build_array(jsonb_build_object('path', p_name)));
  elsif p_bucket = 'dm' then
    return exists (select 1 from public.dms d where d.kind in ('image', 'file', 'voice') and d.meta ->> 'path' = p_name)
      or exists (select 1 from public.chat_groups g where g.pic = p_name and g.deleted_at is null)
      or exists (select 1 from public.user_reports r where r.status = 'open' and r.context -> 'groups' @> jsonb_build_array(jsonb_build_object('pic', p_name)));
  end if;
  return true;
end;
$$;

create or replace function private.files_rm(p_bucket text, p_paths text[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer := 0;
begin
  if p_bucket is null or p_bucket not in ('ideas', 'tickets', 'dm') or p_paths is null or cardinality(p_paths) = 0 then
    return 0;
  end if;
  perform set_config('storage.allow_delete_query', 'true', true);
  delete from storage.objects o where o.bucket_id = p_bucket and o.name = any (p_paths)
    and not (p_bucket = 'dm' and exists (select 1 from public.user_reports r where r.status = 'open' and r.context -> 'groups' @> jsonb_build_array(jsonb_build_object('pic', o.name))));
  get diagnostics v_n = row_count;
  perform set_config('storage.allow_delete_query', 'false', true);
  return v_n;
end;
$$;

create or replace function private.files_sweep(p_uid uuid default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer := 0;
begin
  perform set_config('storage.allow_delete_query', 'true', true);
  delete from storage.objects o
    where o.bucket_id in ('ideas', 'tickets', 'dm')
      and (p_uid is null or o.name like p_uid::text || '/%')
      and not private.file_used(o.bucket_id, o.name)
      and (o.created_at < now() - interval '1 hour' or not exists (select 1 from public.profiles p where p.id::text = split_part(o.name, '/', 1)));
  get diagnostics v_n = row_count;
  perform set_config('storage.allow_delete_query', 'false', true);
  return v_n;
end;
$$;

create or replace function private.files_drop_user(p_uid uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer := 0;
  v_paths text[];
begin
  if p_uid is null then
    return 0;
  end if;
  select array_agg(a ->> 'path') into v_paths
    from public.tickets t
    join public.ticket_messages m on m.ticket_id = t.id
    cross join lateral jsonb_array_elements(m.attachments) a
    where t.user_id = p_uid;
  perform set_config('storage.allow_delete_query', 'true', true);
  delete from storage.objects o
    where ((o.bucket_id in ('ideas', 'tickets', 'dm') and o.name like p_uid::text || '/%')
      or (o.bucket_id = 'dm' and o.name like '%/' || p_uid::text || '/%')
      or (o.bucket_id = 'tickets' and v_paths is not null and o.name = any (v_paths)))
      and not (o.bucket_id = 'dm' and exists (select 1 from public.user_reports r where r.status = 'open' and r.context -> 'groups' @> jsonb_build_array(jsonb_build_object('pic', o.name))));
  get diagnostics v_n = row_count;
  perform set_config('storage.allow_delete_query', 'false', true);
  return v_n;
end;
$$;

revoke all on function private.file_class(text) from public, anon, authenticated;
revoke all on function private.file_mime(text) from public, anon, authenticated;
revoke all on function private.files_clean(text, text, jsonb, integer) from public, anon, authenticated;
revoke all on function private.long_text(text, integer) from public, anon, authenticated;
revoke all on function private.need_user() from public, anon, authenticated;
revoke all on function private.file_used(text, text) from public, anon, authenticated;
revoke all on function private.files_rm(text, text[]) from public, anon, authenticated;
revoke all on function private.files_sweep(uuid) from public, anon, authenticated;
revoke all on function private.files_drop_user(uuid) from public, anon, authenticated;

create table if not exists public.ideas (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null,
  game text,
  ctx jsonb not null default '{}'::jsonb,
  attachments jsonb not null default '[]'::jsonb,
  status text not null default 'new',
  reply text,
  reply_at timestamptz,
  reply_by uuid references auth.users (id) on delete set null,
  fresh boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ideas drop constraint if exists ideas_kind_check;
alter table public.ideas add constraint ideas_kind_check check (kind in ('game', 'improvement', 'bug', 'patch', 'other'));
alter table public.ideas drop constraint if exists ideas_status_check;
alter table public.ideas add constraint ideas_status_check check (status in ('new', 'seen', 'planned', 'done', 'declined'));
alter table public.ideas drop constraint if exists ideas_title_check;
alter table public.ideas add constraint ideas_title_check check (char_length(title) between 3 and 100 and title !~ '[[:cntrl:]]');
alter table public.ideas drop constraint if exists ideas_body_check;
alter table public.ideas add constraint ideas_body_check check (char_length(body) between 10 and 4000);
alter table public.ideas drop constraint if exists ideas_game_check;
alter table public.ideas add constraint ideas_game_check check (game is null or game ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table public.ideas drop constraint if exists ideas_reply_check;
alter table public.ideas add constraint ideas_reply_check check (reply is null or char_length(reply) between 1 and 2000);
alter table public.ideas drop constraint if exists ideas_attachments_check;
alter table public.ideas add constraint ideas_attachments_check check (jsonb_typeof(attachments) = 'array' and pg_column_size(attachments) <= 8192);
alter table public.ideas drop constraint if exists ideas_ctx_check;
alter table public.ideas add constraint ideas_ctx_check check (jsonb_typeof(ctx) = 'object' and pg_column_size(ctx) <= 2048);
create index if not exists ideas_user_idx on public.ideas (user_id, id desc);
create index if not exists ideas_status_idx on public.ideas (status, id desc);
create index if not exists ideas_attachments_idx on public.ideas using gin (attachments jsonb_path_ops);
alter table public.ideas enable row level security;
revoke all on public.ideas from public, anon, authenticated;
grant all on public.ideas to service_role;

create or replace function public.idea_create(p_kind text, p_title text, p_body text, p_files jsonb default '[]'::jsonb, p_game text default null, p_ctx jsonb default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.need_user();
  v_kind text := lower(btrim(coalesce(p_kind, '')));
  v_title text := private.clean_text(p_title, 100);
  v_body text := private.long_text(p_body, 4000);
  v_game text := lower(btrim(coalesce(p_game, '')));
  v_ctx jsonb := '{}'::jsonb;
  v_files jsonb;
  v_id bigint;
begin
  if v_kind not in ('game', 'improvement', 'bug', 'patch', 'other') then
    raise exception 'Bad type' using errcode = '22023';
  end if;
  if v_title is null or char_length(v_title) < 3 then
    raise exception 'Write a title' using errcode = '22023';
  end if;
  if v_body is null or char_length(v_body) < 10 then
    raise exception 'Write a description' using errcode = '22023';
  end if;
  if v_game !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    v_game := null;
  end if;
  if v_kind = 'bug' and p_ctx is not null and jsonb_typeof(p_ctx) = 'object' then
    v_ctx := jsonb_strip_nulls(jsonb_build_object(
      'ua', private.clean_text(p_ctx ->> 'ua', 240),
      'w', case when (p_ctx ->> 'w') ~ '^[0-9]{1,5}$' then (p_ctx ->> 'w')::integer end,
      'h', case when (p_ctx ->> 'h') ~ '^[0-9]{1,5}$' then (p_ctx ->> 'h')::integer end,
      'lang', case when (p_ctx ->> 'lang') ~ '^[a-z]{2}$' then p_ctx ->> 'lang' end
    ));
  end if;
  select i.id into v_id from public.ideas i
    where i.user_id = v_uid and i.kind = v_kind and i.title = v_title and i.body = v_body and i.created_at > now() - interval '2 minutes'
    order by i.id desc limit 1;
  if v_id is not null then
    return v_id;
  end if;
  v_files := private.files_clean('ideas', v_uid::text, p_files, 4);
  if not private.is_staff(v_uid) then
    perform private.rate_check('idea_create', 5, interval '1 hour');
    perform private.rate_check('idea_create_d', 20, interval '1 day');
  end if;
  insert into public.ideas (user_id, kind, title, body, game, ctx, attachments)
    values (v_uid, v_kind, v_title, v_body, v_game, v_ctx, v_files)
    returning id into v_id;
  perform private.files_sweep(v_uid);
  return v_id;
end;
$$;

create or replace function public.my_ideas()
returns table (id bigint, kind text, title text, body text, game text, attachments jsonb, status text, reply text, reply_at timestamptz, created_at timestamptz, fresh boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.need_user();
begin
  return query
    select i.id, i.kind, i.title, i.body, i.game, i.attachments, i.status, i.reply, i.reply_at, i.created_at, i.fresh
    from public.ideas i
    where i.user_id = v_uid
    order by i.id desc
    limit 100;
  update public.ideas i set fresh = false where i.user_id = v_uid and i.fresh;
end;
$$;

create or replace function public.my_idea_news()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.ideas i where i.user_id = auth.uid() and i.fresh
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and p.locked);
$$;

create or replace function public.idea_delete(p_id bigint)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.need_user();
  v_att jsonb;
begin
  delete from public.ideas i where i.id = p_id and i.user_id = v_uid returning i.attachments into v_att;
  if not found then
    raise exception 'Idea not found' using errcode = 'P0002';
  end if;
  perform private.files_rm('ideas', array(select a ->> 'path' from jsonb_array_elements(v_att) a));
  return true;
end;
$$;

create or replace function public.my_file_delete(p_bucket text, p_path text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.need_user();
  v_one jsonb := jsonb_build_array(jsonb_build_object('path', p_path));
begin
  if p_bucket is null or p_bucket not in ('ideas', 'tickets', 'dm') or p_path is null or left(p_path, 37) <> v_uid::text || '/' then
    raise exception 'File not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = p_bucket and o.name = p_path and o.owner_id = v_uid::text) then
    raise exception 'File not found' using errcode = 'P0002';
  end if;
  if p_bucket = 'ideas' then
    update public.ideas i set attachments = coalesce((select jsonb_agg(a) from jsonb_array_elements(i.attachments) a where a ->> 'path' <> p_path), '[]'::jsonb)
      where i.user_id = v_uid and i.attachments @> v_one;
  elsif p_bucket = 'tickets' then
    update public.ticket_messages m set attachments = coalesce((select jsonb_agg(a) from jsonb_array_elements(m.attachments) a where a ->> 'path' <> p_path), '[]'::jsonb)
      where m.author_id = v_uid and m.attachments @> v_one;
  else
    delete from public.dms d where d.from_id = v_uid and d.kind in ('image', 'file') and d.meta ->> 'path' = p_path;
  end if;
  perform private.files_rm(p_bucket, array[p_path]);
  return true;
end;
$$;

create or replace function public.my_file_usage()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.need_user();
begin
  return (
    select jsonb_build_object('bytes', coalesce(sum(case when (o.metadata ->> 'size') ~ '^[0-9]{1,12}$' then (o.metadata ->> 'size')::bigint else 0 end), 0), 'files', count(*), 'cap', 209715200)
    from storage.objects o
    where o.bucket_id in ('ideas', 'tickets', 'dm') and o.name like v_uid::text || '/%'
  );
end;
$$;

create or replace function public.admin_ideas(p_kind text default null, p_status text default null, p_q text default null, p_before bigint default null, p_limit integer default 100)
returns table (id bigint, user_id uuid, username text, display_name text, kind text, title text, body text, game text, ctx jsonb, attachments jsonb, status text, reply text, reply_at timestamptz, reply_by text, created_at timestamptz, updated_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_q text := btrim(coalesce(p_q, ''));
  v_pat text := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  return query
    select i.id, i.user_id, p.username, p.display_name, i.kind, i.title, i.body, i.game, i.ctx, i.attachments, i.status, i.reply, i.reply_at,
      coalesce(r.username, r.display_name), i.created_at, i.updated_at
    from public.ideas i
    left join public.profiles p on p.id = i.user_id
    left join public.profiles r on r.id = i.reply_by
    where (p_kind is null or p_kind = '' or i.kind = p_kind)
      and (p_status is null or p_status = '' or i.status = p_status)
      and (p_before is null or i.id < p_before)
      and (char_length(v_q) < 2 or i.title ilike v_pat or i.body ilike v_pat or p.username ilike v_pat or p.display_name ilike v_pat)
    order by i.id desc
    limit least(greatest(coalesce(p_limit, 100), 1), 200);
end;
$$;

create or replace function public.admin_idea_count()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return (select jsonb_build_object('new', count(*) filter (where i.status = 'new'), 'total', count(*)) from public.ideas i);
end;
$$;

create or replace function public.admin_idea_update(p_id bigint, p_status text default null, p_reply text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_reply text := private.long_text(p_reply, 2000);
  v_old public.ideas%rowtype;
  v_new public.ideas%rowtype;
begin
  if p_status is not null and p_status not in ('new', 'seen', 'planned', 'done', 'declined') then
    raise exception 'Bad status' using errcode = '22023';
  end if;
  select * into v_old from public.ideas i where i.id = p_id for update;
  if not found then
    raise exception 'Idea not found' using errcode = 'P0002';
  end if;
  update public.ideas i set
      status = coalesce(p_status, i.status),
      reply = case when p_reply is null then i.reply else v_reply end,
      reply_at = case when p_reply is null or v_reply is not distinct from i.reply then i.reply_at when v_reply is null then null else now() end,
      reply_by = case when p_reply is null or v_reply is not distinct from i.reply then i.reply_by when v_reply is null then null else v_me end,
      fresh = i.fresh
        or (p_reply is not null and v_reply is not null and v_reply is distinct from i.reply)
        or (p_status is not null and p_status <> i.status and p_status in ('planned', 'done', 'declined')),
      updated_at = now()
    where i.id = p_id
    returning * into v_new;
  if not (p_reply is null and p_status = 'seen' and v_old.status = 'new') then
    perform private.admin_log('idea_update', v_new.user_id, jsonb_build_object('idea', v_new.id, 'title', left(v_new.title, 80), 'status', case when v_new.status <> v_old.status then v_new.status end, 'reply', case when v_new.reply is distinct from v_old.reply then true end));
  end if;
  return jsonb_build_object('id', v_new.id, 'status', v_new.status, 'reply', v_new.reply, 'reply_at', v_new.reply_at, 'updated_at', v_new.updated_at,
    'reply_by', (select coalesce(p.username, p.display_name) from public.profiles p where p.id = v_new.reply_by));
end;
$$;

create or replace function public.admin_idea_delete(p_id bigint)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_old public.ideas%rowtype;
begin
  delete from public.ideas i where i.id = p_id returning * into v_old;
  if not found then
    raise exception 'Idea not found' using errcode = 'P0002';
  end if;
  perform private.files_rm('ideas', array(select a ->> 'path' from jsonb_array_elements(v_old.attachments) a));
  perform private.admin_log('idea_delete', v_old.user_id, jsonb_build_object('idea', v_old.id, 'title', left(v_old.title, 80)));
  return true;
end;
$$;

revoke all on function public.idea_create(text, text, text, jsonb, text, jsonb) from public, anon, authenticated;
revoke all on function public.my_ideas() from public, anon, authenticated;
revoke all on function public.my_idea_news() from public, anon, authenticated;
revoke all on function public.admin_ideas(text, text, text, bigint, integer) from public, anon, authenticated;
revoke all on function public.admin_idea_count() from public, anon, authenticated;
revoke all on function public.admin_idea_update(bigint, text, text) from public, anon, authenticated;
revoke all on function public.admin_idea_delete(bigint) from public, anon, authenticated;
revoke all on function public.idea_delete(bigint) from public, anon, authenticated;
revoke all on function public.my_file_delete(text, text) from public, anon, authenticated;
revoke all on function public.my_file_usage() from public, anon, authenticated;
grant execute on function public.idea_create(text, text, text, jsonb, text, jsonb) to authenticated;
grant execute on function public.my_ideas() to authenticated;
grant execute on function public.my_idea_news() to authenticated;
grant execute on function public.admin_ideas(text, text, text, bigint, integer) to authenticated;
grant execute on function public.admin_idea_count() to authenticated;
grant execute on function public.admin_idea_update(bigint, text, text) to authenticated;
grant execute on function public.admin_idea_delete(bigint) to authenticated;
grant execute on function public.idea_delete(bigint) to authenticated;
grant execute on function public.my_file_delete(text, text) to authenticated;
grant execute on function public.my_file_usage() to authenticated;

alter table public.dms drop constraint if exists dms_kind_check;
alter table public.dms add constraint dms_kind_check check (kind in ('text', 'image', 'invite', 'join', 'file', 'system', 'voice', 'poll', 'loc', 'game'));
create index if not exists dms_path_idx on public.dms ((meta ->> 'path')) where kind in ('image', 'file');

revoke all on function public.dm_send(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.dm_send(uuid, text, text, jsonb) to authenticated;

alter table public.ticket_messages add column if not exists attachments jsonb not null default '[]'::jsonb;
alter table public.ticket_messages drop constraint if exists ticket_messages_attachments_check;
alter table public.ticket_messages add constraint ticket_messages_attachments_check check (jsonb_typeof(attachments) = 'array' and pg_column_size(attachments) <= 8192);
create index if not exists ticket_messages_attachments_idx on public.ticket_messages using gin (attachments jsonb_path_ops);

drop function if exists public.ticket_create(text, text);
create or replace function public.ticket_create(p_subject text, p_body text, p_files jsonb default '[]'::jsonb)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_files jsonb := '[]'::jsonb;
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_files is not null and jsonb_typeof(p_files) = 'array' and jsonb_array_length(p_files) > 0 then
    perform private.need_user();
    v_files := private.files_clean('tickets', v_uid::text, p_files, 4);
  end if;
  if not private.is_staff(v_uid) then
    perform private.rate_check('ticket_create', 3, interval '10 minutes');
    perform private.rate_check('ticket_create_d', 12, interval '1 day');
    if (select count(*) from public.tickets t where t.user_id = v_uid and t.status = 'open') >= 10 then
      raise exception 'Too many open tickets' using errcode = '54000';
    end if;
  end if;
  insert into public.tickets (user_id, subject) values (v_uid, p_subject) returning id into v_id;
  insert into public.ticket_messages (ticket_id, body, attachments) values (v_id, p_body, v_files);
  if v_files <> '[]'::jsonb then
    perform private.files_sweep(v_uid);
  end if;
  return v_id;
end;
$$;

drop function if exists public.ticket_send(bigint, text);
create or replace function public.ticket_send(p_ticket bigint, p_body text, p_files jsonb default '[]'::jsonb)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_files jsonb := '[]'::jsonb;
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_files is not null and jsonb_typeof(p_files) = 'array' and jsonb_array_length(p_files) > 0 then
    perform private.need_user();
    v_files := private.files_clean('tickets', v_uid::text, p_files, 4);
  end if;
  if not private.is_staff(v_uid) then
    perform private.rate_check('ticket_send', 10, interval '1 minute');
    perform private.rate_check('ticket_send_d', 200, interval '1 day');
  end if;
  insert into public.ticket_messages (ticket_id, body, attachments) values (p_ticket, p_body, v_files) returning id into v_id;
  if v_files <> '[]'::jsonb then
    perform private.files_sweep(v_uid);
  end if;
  return v_id;
end;
$$;


revoke all on function public.ticket_create(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.ticket_send(bigint, text, jsonb) from public, anon, authenticated;
revoke all on function public.ticket_thread(bigint) from public, anon, authenticated;
grant execute on function public.ticket_create(text, text, jsonb) to authenticated;
grant execute on function public.ticket_send(bigint, text, jsonb) to authenticated;
grant execute on function public.ticket_thread(bigint) to authenticated;

create or replace function public.file_upload_ok(p_bucket text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_recent bigint;
  v_day bigint;
  v_all bigint;
begin
  if v_me is null or p_bucket is null or p_bucket not in ('ideas', 'tickets', 'dm') then
    return false;
  end if;
  if exists (select 1 from public.profiles p where p.id = v_me and p.locked) then
    return false;
  end if;
  if private.is_staff(v_me) then
    return true;
  end if;
  select count(*) filter (where o.bucket_id = p_bucket and o.created_at > now() - interval '10 minutes'),
      count(*) filter (where o.bucket_id = p_bucket and o.created_at > now() - interval '1 day'),
      coalesce(sum(case when (o.metadata ->> 'size') ~ '^[0-9]{1,12}$' then (o.metadata ->> 'size')::bigint else 0 end), 0)
    into v_recent, v_day, v_all
    from storage.objects o
    where o.bucket_id in ('ideas', 'tickets', 'dm') and o.name like v_me::text || '/%';
  if v_all >= 209715200 then
    return false;
  end if;
  if p_bucket = 'dm' then
    return v_recent < 60 and v_day < 300;
  end if;
  return v_recent < 30 and v_day < 100;
end;
$$;

create or replace function public.file_mine(p_bucket text, p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_one jsonb := jsonb_build_array(jsonb_build_object('path', p_name));
begin
  if v_me is null or exists (select 1 from public.profiles p where p.id = v_me and p.locked) then
    return false;
  end if;
  if p_bucket = 'ideas' then
    return exists (select 1 from public.ideas i where i.user_id = v_me and i.attachments @> v_one);
  elsif p_bucket = 'tickets' then
    return exists (select 1 from public.ticket_messages m join public.tickets t on t.id = m.ticket_id where t.user_id = v_me and m.attachments @> v_one);
  elsif p_bucket = 'dm' then
    return coalesce(current_setting('storage.operation', true), '') in ('storage.object.get_authenticated', 'storage.object.get')
      and exists (select 1 from public.dms d where d.kind in ('image', 'file', 'voice') and d.meta ->> 'path' = p_name and v_me in (d.from_id, d.to_id) and d.deleted_at is null
      and not exists (select 1 from public.user_blocks b where b.blocker = d.from_id and b.blocked = v_me)
      and (d.exp_at is null or d.exp_at > now()) and (coalesce(d.meta ->> 'once', '') <> 'true' or private.chatmsg_once_ok(d.id, v_me)));
  end if;
  return false;
end;
$$;

create table if not exists private.file_opens (
  admin_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null,
  path text not null,
  at timestamptz not null default now(),
  primary key (admin_id, bucket, path)
);
create index if not exists file_opens_at_idx on private.file_opens (at);
alter table private.file_opens enable row level security;
revoke all on private.file_opens from public, anon, authenticated;

create or replace function public.admin_files_open(p_bucket text, p_paths text[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_path text;
  v_one jsonb;
  v_ref bigint;
  v_owner uuid;
  v_n integer := 0;
begin
  if p_bucket is null or p_bucket not in ('ideas', 'tickets') or p_paths is null or cardinality(p_paths) > 40 then
    raise exception 'Bad request' using errcode = '22023';
  end if;
  foreach v_path in array p_paths loop
    v_one := jsonb_build_array(jsonb_build_object('path', v_path));
    v_ref := null;
    v_owner := null;
    if p_bucket = 'ideas' then
      select i.id, i.user_id into v_ref, v_owner from public.ideas i where i.attachments @> v_one limit 1;
    else
      select t.id, t.user_id into v_ref, v_owner from public.ticket_messages m join public.tickets t on t.id = m.ticket_id where m.attachments @> v_one limit 1;
    end if;
    if v_ref is null then
      continue;
    end if;
    insert into private.file_opens as f (admin_id, bucket, path, at) values (v_me, p_bucket, v_path, now())
      on conflict (admin_id, bucket, path) do update set at = excluded.at;
    v_n := v_n + 1;
    if not exists (select 1 from public.admin_log l where l.admin_id = v_me and l.action = case when p_bucket = 'ideas' then 'idea_files' else 'ticket_files' end and (l.detail ->> 'ref')::bigint = v_ref and l.at > now() - interval '30 minutes') then
      perform private.admin_log(case when p_bucket = 'ideas' then 'idea_files' else 'ticket_files' end, v_owner, jsonb_build_object('ref', v_ref));
    end if;
  end loop;
  if random() < 0.05 then
    delete from private.file_opens where at < now() - interval '1 day';
  end if;
  return v_n;
end;
$$;

create or replace function public.file_staff_ok(p_bucket text, p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_staff(auth.uid())
    and exists (select 1 from private.file_opens f where f.admin_id = auth.uid() and f.bucket = p_bucket and f.path = p_name and f.at > now() - interval '1 hour');
$$;

create or replace function public.admin_files_cleanup()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_n integer;
begin
  v_n := private.files_sweep(null);
  if v_n > 0 then
    perform private.admin_log('files_cleanup', null, jsonb_build_object('files', v_n));
  end if;
  return v_n;
end;
$$;

revoke all on function public.file_upload_ok(text) from public, anon, authenticated;
revoke all on function public.file_mine(text, text) from public, anon, authenticated;
revoke all on function public.file_staff_ok(text, text) from public, anon, authenticated;
revoke all on function public.admin_files_open(text, text[]) from public, anon, authenticated;
revoke all on function public.admin_files_cleanup() from public, anon, authenticated;
grant execute on function public.file_upload_ok(text) to authenticated;
grant execute on function public.file_mine(text, text) to authenticated;
grant execute on function public.file_staff_ok(text, text) to authenticated;
grant execute on function public.admin_files_open(text, text[]) to authenticated;
grant execute on function public.admin_files_cleanup() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('ideas', 'ideas', false, 8388608, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'application/json', 'application/zip']),
  ('tickets', 'tickets', false, 8388608, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'application/json', 'application/zip']),
  ('dm', 'dm', false, 8388608, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'application/json', 'application/zip', 'audio/webm', 'audio/ogg', 'audio/mp4'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ideas: upload own" on storage.objects;
create policy "ideas: upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'ideas'
    and name ~ ('^' || (select auth.uid())::text || '/[a-z0-9-]{8,64}\.(png|jpg|webp|gif|pdf|txt|md|csv|json|log|zip)$')
    and public.file_upload_ok('ideas')
  );
drop policy if exists "ideas: read own or staff" on storage.objects;
create policy "ideas: read own or staff" on storage.objects for select to authenticated
  using (bucket_id = 'ideas' and (public.file_mine('ideas', name) or public.file_staff_ok('ideas', name)));

drop policy if exists "tickets: upload own" on storage.objects;
create policy "tickets: upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'tickets'
    and name ~ ('^' || (select auth.uid())::text || '/[a-z0-9-]{8,64}\.(png|jpg|webp|gif|pdf|txt|md|csv|json|log|zip)$')
    and public.file_upload_ok('tickets')
  );
drop policy if exists "tickets: read own ticket or staff" on storage.objects;
create policy "tickets: read own ticket or staff" on storage.objects for select to authenticated
  using (bucket_id = 'tickets' and (public.file_mine('tickets', name) or public.file_staff_ok('tickets', name)));

drop policy if exists "dm: upload to friend" on storage.objects;
create policy "dm: upload to friend" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dm'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}/[a-z0-9-]{8,64}\.(png|jpg|webp|gif|pdf|txt|md|csv|json|log|zip|webm|ogg|m4a)$')
    and exists (select 1 from public.friends f where f.user_id = (select auth.uid()) and f.friend_id::text = (storage.foldername(name))[2])
    and public.file_upload_ok('dm')
    and public.dm_upload_ok((storage.foldername(name))[2])
  );
drop policy if exists "dm: read own conversations" on storage.objects;
create policy "dm: read own conversations" on storage.objects for select to authenticated
  using (bucket_id = 'dm' and (select auth.uid())::text in ((storage.foldername(name))[1], (storage.foldername(name))[2]) and public.file_mine('dm', name));

revoke all on function public.export_my_data() from public, anon, authenticated;
revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.export_my_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;

create or replace function private.profile_files_gone()
returns trigger
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  begin
    perform private.files_drop_user(old.id);
  exception when others then
    null;
  end;
  return old;
end;
$$;
revoke all on function private.profile_files_gone() from public, anon, authenticated;
drop trigger if exists profiles_files_gone on public.profiles;
create trigger profiles_files_gone before delete on public.profiles
  for each row execute function private.profile_files_gone();

notify pgrst, 'reload schema';

alter table public.analytics_events add column if not exists skip smallint not null default 0;
alter table public.analytics_events add column if not exists pre boolean not null default false;
create index if not exists analytics_visitor_idx on public.analytics_events (visitor_id) where visitor_id is not null;

create table if not exists private.an_link (
  k text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists an_link_user_idx on private.an_link (user_id);
create index if not exists an_link_at_idx on private.an_link (at);
alter table private.an_link enable row level security;
revoke all on table private.an_link from public, anon, authenticated;

create table if not exists private.an_events (
  event text primary key check (event ~ '^[a-z0-9_]{1,40}$')
);
alter table private.an_events enable row level security;
revoke all on table private.an_events from public, anon, authenticated;
insert into private.an_events (event)
select unnest(array['session', 'session_end', 'sess_sum', 'view', 'page_time', 'scroll', 'impr', 'tile_click', 'search', 'search_go', 'filter', 'filter_clear', 'sort', 'ui', 'soon', 'setting', 'profile',
  'consent', 'auth', 'friend', 'dm', 'ticket', 'admin', 'favourite', 'idea', 'file', 'data_download', 'records_reset', 'update_ready', 'rage', 'dead', 'vitals', 'error', 'kb', 'pad', 'rebind',
  'env_dev', 'env_geo', 'env_scr', 'env_caps', 'game_open', 'game_launch', 'game_play', 'game_time', 'game_active', 'game_quit', 'restart', 'pause', 'fullscreen',
  'online_party', 'party_create', 'party_join', 'party_retry', 'party_play', 'rl_match', 'rl_left', 'subway_start', 'subway_over', 'ad_impression', 'ad_click', 'ad_revenue'])
on conflict (event) do nothing;

create or replace function private.an_level(p_uid uuid)
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select (case
    when p_uid is null then 0
    when exists (select 1 from public.test_accounts t where t.user_id = p_uid) then 2
    when exists (select 1 from public.profiles p where p.id = p_uid and p.role in ('admin', 'owner')) then 1
    else 0 end)::smallint;
$$;

create or replace function private.an_lvl()
returns smallint
language sql
stable
set search_path = ''
as $$
  select (case current_setting('gp.an_lvl', true) when '0' then 0 when '2' then 2 else 1 end)::smallint;
$$;

create or replace function private.an_user_ok(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.an_level(p_uid) <= private.an_lvl();
$$;

create or replace function private.analytics_ident()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sk text := 's:' || new.session_id;
  v_vk text := case when new.visitor_id is null then null else 'v:' || new.visitor_id end;
  v_uid uuid;
  v_lvl smallint := 0;
  v_l smallint;
  v_ip text;
begin
  if not exists (select 1 from private.an_events a where a.event = new.event) then
    return null;
  end if;
  if new.user_id is not null and auth.uid() is not null and new.user_id <> auth.uid() then
    return new;
  end if;
  if new.user_id is null then
    if octet_length(new.props::text) > 1500 then
      return null;
    end if;
    v_ip := private.client_ip();
    if v_ip <> '' and private.over('ai:' || md5(v_ip), date_trunc('hour', now()), 5000) then
      return null;
    end if;
  end if;
  if exists (select 1 from public.analytics_events x where x.session_id = new.session_id and x.event = new.event and x.client_at = new.client_at and x.props = new.props) then
    return null;
  end if;
  new.pre := false;
  if new.user_id is not null then
    v_lvl := private.an_level(new.user_id);
    if not exists (select 1 from private.an_link l where l.k = v_sk) then
      insert into private.an_link (k, user_id) values (v_sk, new.user_id) on conflict (k) do nothing;
      update public.analytics_events e set pre = true, skip = greatest(e.skip, v_lvl)
        where e.session_id = new.session_id and e.user_id is null and (not e.pre or e.skip < v_lvl);
    end if;
    if v_lvl > 0 and v_vk is not null and not exists (select 1 from private.an_link l where l.k = v_vk and private.an_level(l.user_id) >= v_lvl) then
      insert into private.an_link (k, user_id) values (v_vk, new.user_id)
        on conflict (k) do update set user_id = excluded.user_id, at = now();
      update public.analytics_events e set skip = v_lvl
        where e.visitor_id = new.visitor_id and e.user_id is null and e.skip < v_lvl;
    end if;
  else
    select l.user_id into v_uid from private.an_link l where l.k = v_sk;
    if v_uid is not null then
      new.pre := true;
      v_lvl := private.an_level(v_uid);
    end if;
    if v_lvl < 2 and v_vk is not null then
      select private.an_level(l.user_id) into v_l from private.an_link l where l.k = v_vk;
      v_lvl := greatest(v_lvl, coalesce(v_l, 0));
    end if;
  end if;
  new.skip := v_lvl;
  return new;
end;
$$;

drop trigger if exists analytics_ident on public.analytics_events;
create trigger analytics_ident before insert on public.analytics_events
  for each row execute function private.analytics_ident();

create or replace function private.an_reflag(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_lvl smallint := private.an_level(p_uid);
  v_vids text[];
  v_vid text;
  v_l smallint;
begin
  if p_uid is null then
    return;
  end if;
  update public.analytics_events e set skip = v_lvl where e.user_id = p_uid and e.skip <> v_lvl;
  update public.analytics_events e set skip = v_lvl
    from private.an_link l
    where l.user_id = p_uid and l.k like 's:%' and e.session_id = substr(l.k, 3) and e.user_id is null and e.skip <> v_lvl;
  select array_agg(distinct e.visitor_id) into v_vids from public.analytics_events e where e.user_id = p_uid and e.visitor_id is not null;
  if v_lvl > 0 then
    insert into private.an_link as l (k, user_id)
      select 'v:' || x.v, p_uid from unnest(coalesce(v_vids, array[]::text[])) x(v)
      on conflict (k) do update set user_id = excluded.user_id, at = now() where private.an_level(l.user_id) < v_lvl;
  else
    delete from private.an_link l where l.user_id = p_uid and l.k like 'v:%';
  end if;
  foreach v_vid in array coalesce(v_vids, array[]::text[]) loop
    select coalesce(max(private.an_level(l.user_id)), 0) into v_l from private.an_link l where l.k = 'v:' || v_vid;
    update public.analytics_events e set skip = v_l where e.visitor_id = v_vid and e.user_id is null and not e.pre and e.skip <> v_l;
  end loop;
end;
$$;

create or replace function private.an_role_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'profiles' then
    perform private.an_reflag(new.id);
  else
    perform private.an_reflag(new.user_id);
  end if;
  return null;
end;
$$;

drop trigger if exists profiles_an_role on public.profiles;
create trigger profiles_an_role after update of role on public.profiles
  for each row when (old.role is distinct from new.role) execute function private.an_role_sync();
drop trigger if exists test_accounts_an on public.test_accounts;
create trigger test_accounts_an after insert on public.test_accounts
  for each row execute function private.an_role_sync();

do $$
declare
  r record;
begin
  perform set_config('statement_timeout', '0', true);
  insert into private.an_link (k, user_id)
    select 's:' || x.session_id, x.user_id
    from (select distinct on (e.session_id) e.session_id, e.user_id from public.analytics_events e where e.user_id is not null order by e.session_id, e.id) x
    on conflict (k) do nothing;
  update public.analytics_events e set pre = true
    from private.an_link l
    where l.k = 's:' || e.session_id and e.user_id is null and not e.pre;
  for r in select t.user_id as id from public.test_accounts t union select p.id from public.profiles p where p.role in ('admin', 'owner') loop
    perform private.an_reflag(r.id);
  end loop;
end;
$$;

create or replace view private.an_ev as
select e.id, e.created_at, e.client_at, e.session_id, e.visitor_id, e.user_id, e.event, e.game_id, e.props, e.device, e.pre,
  case when e.user_id is not null then e.user_id::text when e.pre then null else coalesce(e.visitor_id, e.session_id) end as who
from public.analytics_events e
where e.skip <= (select private.an_lvl());
revoke all on table private.an_ev from public, anon, authenticated;

-- 2026-12-07 Statistics: admin.events_who reads private.an_ev so the staff and test-account rules reach every figure built on it
drop view if exists admin.overview;
drop view if exists admin.daily_active_users;
drop view if exists admin.retention;
drop view if exists admin.most_played_games;
drop view if exists admin.most_time_played;
drop view if exists admin.events_who;
create view admin.events_who with (security_invoker = true) as
select e.id, e.created_at, e.client_at, e.session_id, e.visitor_id, e.user_id, e.event, e.game_id, e.props, e.device,
  e.who,
  (e.created_at at time zone 'Europe/Paris')::date as day
from private.an_ev e;

create view admin.most_played_games with (security_invoker = true) as
select game_id,
  count(*) filter (where event = 'game_launch') as launches,
  count(*) filter (where event = 'game_play') as plays,
  count(distinct who) filter (where event in ('game_launch', 'game_play')) as players,
  count(*) filter (where event = 'game_launch' and created_at > now() - interval '7 days') as launches_7d,
  count(*) filter (where event = 'game_launch' and created_at > now() - interval '30 days') as launches_30d,
  count(*) filter (where event = 'game_open') as page_opens,
  count(*) filter (where event = 'tile_click') as tile_clicks,
  max(created_at) as last_launch
from admin.events_who
where game_id is not null and event in ('game_launch', 'game_play', 'game_open', 'tile_click')
group by game_id
order by launches desc, plays desc;

create view admin.most_time_played with (security_invoker = true) as
select game_id,
  round(sum((props ->> 'sec')::numeric) / 3600, 2) as hours,
  round(coalesce(sum((props ->> 'sec')::numeric) filter (where created_at > now() - interval '7 days'), 0) / 3600, 2) as hours_7d,
  count(distinct who) as players,
  round(avg((props ->> 'sec')::numeric) / 60, 1) as avg_minutes_per_visit
from admin.events_who
where event = 'game_time' and game_id is not null and jsonb_typeof(props -> 'sec') = 'number'
group by game_id
order by hours desc;

create or replace view admin.daily_active_users with (security_invoker = true) as
select day,
  count(distinct who) as active_players,
  count(distinct user_id) as signed_in_players,
  count(distinct session_id) as sessions,
  count(*) filter (where event = 'game_launch') as game_launches,
  round(coalesce(sum(case when event = 'game_time' and jsonb_typeof(props -> 'sec') = 'number' then (props ->> 'sec')::numeric end), 0) / 3600, 2) as hours_played,
  count(*) as events
from admin.events_who
group by day
order by day desc;

create or replace view admin.retention with (security_invoker = true) as
with active as (
  select who, day
  from admin.events_who
  where who is not null and created_at >= now() - interval '120 days'
  group by 1, 2
), firsts as (
  select who, min(day) as first_day from active group by who
)
select f.first_day as cohort_day,
  count(*) as new_players,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day = f.first_day + 1)) / count(*), 1) as day1_pct,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day = f.first_day + 7)) / count(*), 1) as day7_pct,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day = f.first_day + 30)) / count(*), 1) as day30_pct,
  round(100.0 * count(*) filter (where exists (select 1 from active a where a.who = f.who and a.day > f.first_day and a.day <= f.first_day + 7)) / count(*), 1) as back_within_7d_pct
from firsts f
group by f.first_day
order by cohort_day desc;

create or replace view admin.signups_daily with (security_invoker = true) as
select (u.created_at at time zone 'Europe/Paris')::date as day,
  count(*) as signups,
  count(*) filter (where u.raw_app_meta_data ->> 'provider' = 'google') as with_google,
  count(*) filter (where u.raw_app_meta_data ->> 'provider' = 'email') as with_email,
  count(*) filter (where u.email_confirmed_at is not null) as confirmed
from auth.users u
where private.an_user_ok(u.id)
group by 1
order by 1 desc;

create or replace view admin.account_game_totals with (security_invoker = true) as
select game_id,
  count(*) as accounts,
  sum(plays) as plays,
  round((sum(seconds_played) / 3600)::numeric, 2) as hours,
  max(last_played) as last_played
from public.game_stats
where private.an_user_ok(user_id)
group by game_id
order by plays desc;

create or replace view admin.top_searches with (security_invoker = true) as
select props ->> 'q' as query,
  count(*) as searches,
  count(*) filter (where jsonb_typeof(props -> 'n') = 'number' and (props ->> 'n')::numeric = 0) as with_no_results,
  max(created_at) as last_searched
from private.an_ev
where event = 'search' and props ? 'q'
group by 1
order by searches desc;

create or replace view admin.recent_errors with (security_invoker = true) as
select created_at, game_id, props ->> 'where' as place, props ->> 'msg' as message, device, session_id
from private.an_ev
where event = 'error'
order by created_at desc
limit 500;

create or replace view admin.devices with (security_invoker = true) as
select coalesce(device, 'unknown') as device,
  props ->> 'os' as os,
  props ->> 'browser' as browser,
  count(distinct session_id) as sessions
from private.an_ev
where event = 'session'
group by 1, 2, 3
order by sessions desc;

create or replace view admin.overview with (security_invoker = true) as
select
  (select count(*) from auth.users u where private.an_user_ok(u.id)) as accounts,
  (select count(*) from auth.users u where u.created_at > now() - interval '7 days' and private.an_user_ok(u.id)) as new_accounts_7d,
  (select count(*) from public.profiles p where p.username is not null and private.an_user_ok(p.id)) as accounts_with_username,
  (select count(*) from private.an_ev e where e.created_at > now() - interval '30 days') as events,
  (select count(distinct who) from admin.events_who where created_at >= ((now() at time zone 'Europe/Paris')::date::timestamp at time zone 'Europe/Paris')) as active_today,
  (select count(distinct who) from admin.events_who where created_at > now() - interval '7 days') as active_7d,
  (select count(distinct who) from admin.events_who where created_at > now() - interval '30 days') as active_30d,
  (select count(*) from private.an_ev where event = 'game_launch' and created_at > now() - interval '7 days') as launches_7d,
  (select round(coalesce(sum(x.sec), 0) / 3600, 1) from private.play_rows(now() - interval '7 days') x) as hours_played_7d;

revoke all on all tables in schema admin from public, anon, authenticated;
revoke all on all functions in schema admin from public, anon, authenticated;




-- 2026-12-07 Statistics: a session ends after 30 minutes without activity, counted on the Paris day it starts
create or replace function private.an_visits(p_since timestamptz)
returns table (session_id text, n integer, who text, user_id uuid, t0 timestamptz, t1 timestamptz, dur numeric, launches bigint, views bigint, errors bigint)
language sql
stable
set search_path = ''
as $$
  with e as (
    select a.session_id, a.who, a.user_id, a.event, coalesce(a.client_at, a.created_at) as t
    from private.an_ev a
    where a.created_at >= p_since
  ), b as (
    select e.*, case when e.t - lag(e.t) over (partition by e.session_id order by e.t) > interval '30 minutes' then 1 else 0 end as brk
    from e
  ), g as (
    select b.*, sum(b.brk) over (partition by b.session_id order by b.t rows unbounded preceding)::integer as n
    from b
  )
  select g.session_id, g.n, min(g.who), (array_agg(g.user_id) filter (where g.user_id is not null))[1], min(g.t), max(g.t),
    round(extract(epoch from max(g.t) - min(g.t))::numeric), count(*) filter (where g.event = 'game_launch'), count(*) filter (where g.event = 'view'), count(*) filter (where g.event = 'error')
  from g
  group by g.session_id, g.n
$$;
revoke all on function private.an_visits(timestamptz) from public, anon, authenticated;





create table if not exists private.live_marks (
  k text primary key,
  n bigint not null default 0,
  at timestamptz not null default now()
);
alter table private.live_marks enable row level security;
revoke all on table private.live_marks from public, anon, authenticated;
insert into private.live_marks (k) values ('users'), ('tickets'), ('log') on conflict (k) do nothing;

create or replace function private.live_mark()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update private.live_marks set n = n + 1, at = now() where k = tg_argv[0];
  return null;
end;
$$;

drop trigger if exists profiles_live_mark on public.profiles;
create trigger profiles_live_mark after insert or delete or update of role, locked, locked_until, locked_reason, username, display_name on public.profiles
  for each statement execute function private.live_mark('users');
drop trigger if exists tickets_live_mark on public.tickets;
create trigger tickets_live_mark after insert or update or delete on public.tickets
  for each statement execute function private.live_mark('tickets');
drop trigger if exists ticket_messages_live_mark on public.ticket_messages;
create trigger ticket_messages_live_mark after insert on public.ticket_messages
  for each statement execute function private.live_mark('tickets');
drop trigger if exists admin_log_live_mark on public.admin_log;
create trigger admin_log_live_mark after insert on public.admin_log
  for each statement execute function private.live_mark('log');
drop trigger if exists user_reports_live_mark on public.user_reports;
create trigger user_reports_live_mark after insert or update on public.user_reports
  for each statement execute function private.live_mark('log');

create table if not exists private.housekeep (
  id integer primary key check (id = 1),
  at timestamptz not null default 'epoch',
  took_ms integer,
  detail jsonb
);
alter table private.housekeep enable row level security;
revoke all on table private.housekeep from public, anon, authenticated;
insert into private.housekeep (id) values (1) on conflict (id) do nothing;
alter table private.housekeep add column if not exists retention boolean not null default false;

create or replace function private.retention_sweep()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_t0 timestamptz := clock_timestamp();
  v_n bigint;
  r jsonb := '{}'::jsonb;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('gameplay:retention', 0)) then
    return null;
  end if;
  update private.housekeep set at = now() where id = 1;
  r := r || jsonb_build_object('retention', coalesce((select h.retention from private.housekeep h where h.id = 1), false));
  if (r ->> 'retention')::boolean then
    delete from public.analytics_events where created_at < now() - interval '400 days';
    get diagnostics v_n = row_count; r := r || jsonb_build_object('analytics_events', v_n);
    delete from private.an_link where k like 's:%' and at < now() - interval '400 days';
    get diagnostics v_n = row_count; r := r || jsonb_build_object('an_link', v_n);
    delete from public.chat_log where created_at < now() - interval '365 days';
    get diagnostics v_n = row_count; r := r || jsonb_build_object('chat_log', v_n);
    delete from private.presence_ticks where at < now() - interval '400 days';
    get diagnostics v_n = row_count; r := r || jsonb_build_object('presence_ticks', v_n);
    delete from public.presence_samples where at < now() - interval '2 years';
    get diagnostics v_n = row_count; r := r || jsonb_build_object('presence_samples', v_n);
  end if;
  delete from private.presence_now where at < now() - interval '10 minutes';
  get diagnostics v_n = row_count; r := r || jsonb_build_object('presence_now', v_n);
  delete from private.presence_dev where at < now() - interval '10 minutes';
  delete from private.rate_hits where at < now() - interval '8 days';
  get diagnostics v_n = row_count; r := r || jsonb_build_object('rate_hits', v_n);
  delete from private.analytics_rate where w < now() - interval '3 hours';
  get diagnostics v_n = row_count; r := r || jsonb_build_object('analytics_rate', v_n);
  if (r ->> 'retention')::boolean then
    delete from public.diag_events where created_at < now() - interval '30 days';
    get diagnostics v_n = row_count; r := r || jsonb_build_object('diag_events', v_n);
  end if;
  delete from private.sync_batches where created_at < now() - interval '60 days';
  get diagnostics v_n = row_count; r := r || jsonb_build_object('sync_batches', v_n);
  delete from private.friend_declines where at < now() - interval '7 days';
  get diagnostics v_n = row_count; r := r || jsonb_build_object('friend_declines', v_n);
  if to_regprocedure('private.chat_purge()') is not null then
    perform private.chat_purge();
  end if;
  if to_regprocedure('private.story_purge()') is not null then
    perform private.story_purge();
  end if;
  update private.housekeep set took_ms = (extract(epoch from clock_timestamp() - v_t0) * 1000)::integer, detail = r where id = 1;
  return r;
end;
$$;
revoke all on function private.retention_sweep() from public, anon, authenticated;

create or replace function private.retention_tick()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select h.at from private.housekeep h where h.id = 1) < now() - interval '1 day' then
    perform private.retention_sweep();
  end if;
  return null;
end;
$$;

create or replace function private.analytics_ceiling()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_all integer;
  v_anon integer;
  v_n integer;
begin
  select count(*), count(*) filter (where n.user_id is null) into v_all, v_anon from new_rows n;
  if v_all = 0 then
    return null;
  end if;
  insert into private.analytics_rate as r (k, w, n) values ('all', date_trunc('hour', now()), v_all)
    on conflict (k, w) do update set n = r.n + excluded.n
    returning r.n into v_n;
  if v_n > 500000 then
    delete from public.analytics_events e using new_rows n where e.id = n.id;
    return null;
  end if;
  if v_anon > 0 then
    insert into private.analytics_rate as r (k, w, n) values ('all:anon', date_trunc('hour', now()), v_anon)
      on conflict (k, w) do update set n = r.n + excluded.n
      returning r.n into v_n;
    if v_n > 50000 then
      delete from public.analytics_events e using new_rows n where e.id = n.id and n.user_id is null;
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists analytics_ceiling on public.analytics_events;
create trigger analytics_ceiling after insert on public.analytics_events
  referencing new table as new_rows
  for each statement execute function private.analytics_ceiling();

drop trigger if exists analytics_retention on public.analytics_events;
create trigger analytics_retention after insert on public.analytics_events
  for each statement execute function private.retention_tick();
drop trigger if exists presence_ticks_retention on private.presence_ticks;
create trigger presence_ticks_retention after insert on private.presence_ticks
  for each statement execute function private.retention_tick();

create or replace function public.admin_housekeep(p_force boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_at timestamptz;
  r jsonb;
begin
  select h.at into v_at from private.housekeep h where h.id = 1;
  if coalesce(p_force, false) or v_at is null or v_at < now() - interval '1 day' then
    r := private.retention_sweep();
  end if;
  return (select jsonb_build_object('ran', r is not null, 'at', h.at, 'took_ms', h.took_ms, 'deleted', coalesce(r, h.detail),
    'cron', exists (select 1 from pg_catalog.pg_extension x where x.extname = 'pg_cron')) from private.housekeep h where h.id = 1);
end;
$$;
revoke all on function public.admin_housekeep(boolean) from public, anon, authenticated;
grant execute on function public.admin_housekeep(boolean) to authenticated;

do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'gameplay-retention';
    perform cron.schedule('gameplay-retention', '17 3 * * *', 'select private.retention_sweep()');
  end if;
exception when others then
  raise notice 'pg_cron job not created: %', sqlerrm;
end;
$$;

create or replace function public.admin_live(p_uid uuid default null, p_staff boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_now timestamptz := now();
  v_lvl smallint := 1;
  v_m5 timestamptz := v_now - interval '5 minutes';
  r jsonb;
begin
  select jsonb_build_object(
    't', round(extract(epoch from v_now) * 1000),
    'today', (v_now at time zone 'Europe/Paris')::date,
    'n', (
      select jsonb_build_object('all', count(*), 'shown', count(*) filter (where not n.hidden), 'play', count(*) filter (where n.game is not null), 'party', count(*) filter (where n.party), 'away', count(*) filter (where n.away))
      from private.presence_now n
      where n.at > v_now - interval '100 seconds'
    ),
    'on', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.user_id, 'g', x.game, 'a', x.away::int, 'p', x.party::int, 'h', x.hidden::int, 's', greatest(0, extract(epoch from v_now - x.at))::int, 'l', private.an_level(x.user_id)))
      from (
        select n.user_id, n.game, n.away, n.party, n.hidden, n.at
        from private.presence_now n
        where n.at > v_now - interval '100 seconds'
        order by (n.game is null), n.at desc
        limit 400
      ) x
    ), '[]'::jsonb),
    'ev', jsonb_build_object(
      'm1', (select count(*) from public.analytics_events e where e.created_at > v_now - interval '1 minute' and e.skip <= v_lvl),
      'ses', (select count(distinct e.session_id) from public.analytics_events e where e.created_at > v_now - interval '1 minute' and e.skip <= v_lvl),
      'lau', (select count(*) from public.analytics_events e where e.event = 'game_launch' and e.created_at > v_m5 and e.skip <= v_lvl),
      'err', (select count(*) from public.analytics_events e where e.event = 'error' and e.created_at > v_m5 and e.skip <= v_lvl),
      'rl', (select count(*) from private.rate_hits h where h.at > v_m5 and h.full_hit)
    ),
    'errs', coalesce((
      select jsonb_agg(to_jsonb(x))
      from (
        select e.id, e.created_at as at, e.game_id as g, e.props ->> 'where' as w, left(e.props ->> 'msg', 200) as m, e.device as d, e.user_id as u
        from public.analytics_events e
        where e.event = 'error' and e.created_at > v_now - interval '1 hour' and e.skip <= v_lvl
        order by e.created_at desc
        limit 8
      ) x
    ), '[]'::jsonb),
    'party', coalesce((
      select jsonb_agg(to_jsonb(x))
      from (
        select e.id, e.created_at as at, substr(e.event, 7) as k, e.game_id as g, e.props ->> 'via' as via, e.props ->> 'why' as why, e.user_id as u,
          private.jnum(e.props, 'ms') as ms, private.jnum(e.props, 'players') as pl
        from public.analytics_events e
        where e.event in ('party_create', 'party_join', 'party_retry', 'party_play') and e.created_at > v_now - interval '30 minutes' and e.skip <= v_lvl
        order by e.created_at desc
        limit 10
      ) x
    ), '[]'::jsonb),
    'marks', (select jsonb_object_agg(m.k, m.n) from private.live_marks m),
    'hk', (select h.at < v_now - interval '1 day' from private.housekeep h where h.id = 1),
    'sel', case when p_uid is null then null else (
      select jsonb_build_object('id', p.id, 'seen', p.last_seen, 'game', p.last_game, 'lang', p.last_lang, 'role', p.role,
        'locked', coalesce(p.locked, false) and (p.locked_until is null or p.locked_until > v_now))
      from public.profiles p
      where p.id = p_uid
    ) end
  ) into r;
  return r;
end;
$$;
revoke all on function public.admin_live(uuid, boolean) from public, anon, authenticated;
grant execute on function public.admin_live(uuid, boolean) to authenticated;

create or replace function private.m_activity(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_to date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_to - (p_days - 1);
  v_since timestamptz := (v_from::timestamp at time zone 'Europe/Paris');
  r jsonb;
begin
  with w as materialized (
    select e.who, e.day, bool_or(e.user_id is not null) as acct
    from admin.events_who e
    where e.created_at >= now() - interval '400 days' and e.who is not null
    group by e.who, e.day
  ), f as materialized (
    select w.who, min(w.day) as first from w group by w.who
  ), ss as materialized (
    select v.who, v.dur, v.launches, v.views
    from private.an_visits(v_since - interval '1 day') v
    where v.t0 >= v_since
  ), hh as materialized (
    select e.who, (e.created_at at time zone 'Europe/Paris')::date as day, extract(hour from e.created_at at time zone 'Europe/Paris')::int as h
    from private.an_ev e
    where e.created_at >= v_since and e.who is not null
    group by 1, 2, 3
  ), wk as (
    select w.who, date_trunc('week', w.day)::date as wk from w group by 1, 2
  ), fw as (
    select wk.who, min(wk.wk) as first from wk group by wk.who
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_to, 'at', now(),
    'now', jsonb_build_object(
      'today', (select jsonb_build_object('players', count(*), 'accounts', count(*) filter (where w.acct)) from w where w.day = v_to),
      'yesterday', (select jsonb_build_object('players', count(*), 'accounts', count(*) filter (where w.acct)) from w where w.day = v_to - 1),
      'd7', (select jsonb_build_object('players', count(distinct w.who), 'accounts', count(distinct w.who) filter (where w.acct)) from w where w.day > v_to - 7),
      'p7', (select jsonb_build_object('players', count(distinct w.who)) from w where w.day > v_to - 14 and w.day <= v_to - 7),
      'd30', (select jsonb_build_object('players', count(distinct w.who), 'accounts', count(distinct w.who) filter (where w.acct)) from w where w.day > v_to - 30),
      'p30', (select jsonb_build_object('players', count(distinct w.who)) from w where w.day > v_to - 60 and w.day <= v_to - 30)
    ),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'active', coalesce(a.n, 0), 'new', coalesce(n.n, 0), 'back', greatest(coalesce(a.n, 0) - coalesce(n.n, 0), 0)) order by d.day)
      from (select generate_series(v_from, v_to, interval '1 day')::date as day) d
      left join (select w.day, count(*) as n from w where w.day >= v_from group by w.day) a on a.day = d.day
      left join (select f.first as day, count(*) as n from f where f.first >= v_from group by f.first) n on n.day = d.day
    ), '[]'::jsonb),
    'split', (
      select jsonb_build_object('players', count(*), 'new', count(*) filter (where f.first >= v_from), 'back', count(*) filter (where f.first < v_from))
      from f
      where exists (select 1 from w where w.who = f.who and w.day >= v_from)
    ),
    'sess', (
      select jsonb_build_object(
        'n', count(*),
        'players', count(distinct ss.who),
        'med', round(percentile_cont(0.5) within group (order by ss.dur)::numeric),
        'p90', round(percentile_cont(0.9) within group (order by ss.dur)::numeric),
        'avg', round(avg(ss.dur)::numeric),
        'played', count(*) filter (where ss.launches > 0),
        'short', count(*) filter (where ss.dur < 10 and ss.launches = 0),
        'b', jsonb_build_array(
          jsonb_build_object('k', 'Under 1 min', 'n', count(*) filter (where ss.dur < 60)),
          jsonb_build_object('k', '1–5 min', 'n', count(*) filter (where ss.dur >= 60 and ss.dur < 300)),
          jsonb_build_object('k', '5–15 min', 'n', count(*) filter (where ss.dur >= 300 and ss.dur < 900)),
          jsonb_build_object('k', '15–30 min', 'n', count(*) filter (where ss.dur >= 900 and ss.dur < 1800)),
          jsonb_build_object('k', '30–60 min', 'n', count(*) filter (where ss.dur >= 1800 and ss.dur < 3600)),
          jsonb_build_object('k', 'Over 1 hour', 'n', count(*) filter (where ss.dur >= 3600))
        )
      )
      from ss
    ),
    'hod', coalesce((
      select jsonb_agg(round(coalesce(t.n, 0)::numeric / p_days, 2) order by g.h)
      from generate_series(0, 23) g(h)
      left join (select hh.h, count(*) as n from hh group by hh.h) t on t.h = g.h
    ), '[]'::jsonb),
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('d', t.d, 'h', t.h, 'v', t.v))
      from (
        select extract(isodow from hh.day)::int - 1 as d, hh.h, round(count(*)::numeric / greatest(count(distinct hh.day), 1), 2) as v
        from hh
        group by 1, 2
      ) t
    ), '[]'::jsonb),
    'cohorts', coalesce((
      select jsonb_agg(jsonb_build_object('wk', c.wk, 'n', c.n, 'r', c.r) order by c.wk desc)
      from (
        select fw.first as wk, count(*) as n,
          jsonb_build_array(
            case when fw.first + 7 <= v_to then count(*) filter (where exists (select 1 from wk x where x.who = fw.who and x.wk = fw.first + 7)) end,
            case when fw.first + 14 <= v_to then count(*) filter (where exists (select 1 from wk x where x.who = fw.who and x.wk = fw.first + 14)) end,
            case when fw.first + 21 <= v_to then count(*) filter (where exists (select 1 from wk x where x.who = fw.who and x.wk = fw.first + 21)) end,
            case when fw.first + 28 <= v_to then count(*) filter (where exists (select 1 from wk x where x.who = fw.who and x.wk = fw.first + 28)) end
          ) as r
        from fw
        where fw.first >= date_trunc('week', v_to)::date - 56
        group by fw.first
      ) c
    ), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

create or replace function private.m_usage(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_to date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_to - (p_days - 1);
  v_since timestamptz := (v_from::timestamp at time zone 'Europe/Paris');
  v_prev timestamptz := v_since - make_interval(days => p_days);
  r jsonb;
begin
  with ev as materialized (
    select e.game_id, e.event, e.who, e.session_id, e.props, e.created_at
    from private.an_ev e
    where e.created_at >= v_prev and e.game_id is not null
      and e.event in ('game_open', 'game_launch', 'game_play', 'game_quit', 'game_time', 'game_active', 'favourite', 'tile_click')
  ), c as (
    select ev.game_id,
      count(*) filter (where ev.event = 'tile_click' and ev.created_at >= v_since) as clicks,
      count(*) filter (where ev.event = 'game_open' and ev.created_at >= v_since) as opens,
      count(*) filter (where ev.event = 'game_launch' and ev.created_at >= v_since) as launches,
      count(*) filter (where ev.event = 'game_launch' and ev.created_at < v_since) as launches_prev,
      count(*) filter (where ev.event = 'game_play' and ev.created_at >= v_since) as plays,
      count(distinct ev.who) filter (where ev.event in ('game_launch', 'game_play') and ev.created_at >= v_since) as players,
      count(distinct ev.who) filter (where ev.event = 'game_play' and ev.created_at >= v_since) as real_players,
      coalesce(sum(private.jnum(ev.props, 'rn')) filter (where ev.event = 'game_time' and ev.created_at >= v_since), 0)
        + coalesce(sum(private.jnum(ev.props, 'rounds')) filter (where ev.event = 'game_quit' and ev.created_at >= v_since and not ev.props ? 'v'), 0) as rounds,
      coalesce(sum(private.jnum(ev.props, 'rec')) filter (where ev.event = 'game_time' and ev.created_at >= v_since), 0) as recs,
      count(*) filter (where ev.event = 'favourite' and ev.created_at >= v_since and private.jbool(ev.props, 'on')) as fav_add,
      count(*) filter (where ev.event = 'favourite' and ev.created_at >= v_since and private.jbool(ev.props, 'on') is false) as fav_del
    from ev
    group by ev.game_id
  ), t as (
    select x.game_id, sum(x.sec) as sec
    from private.play_rows(v_since) x
    group by x.game_id
  ), tp as (
    select x.game_id, sum(x.sec) as sec
    from private.play_rows(v_prev) x
    where x.at < v_since
    group by x.game_id
  ), la as (
    select ev.game_id, ev.session_id, ev.props ->> 'v' as v
    from ev
    where ev.event = 'game_launch' and ev.created_at >= v_since and ev.created_at < now() - interval '3 minutes' and coalesce(ev.props ->> 'v', '') <> ''
  ), av as (
    select ev.session_id, ev.props ->> 'v' as v, max(private.jnum(ev.props, 'sec')) as sec
    from ev
    where ev.event = 'game_active' and ev.created_at >= v_since
    group by 1, 2
  ), pv as (
    select distinct ev.session_id, ev.props ->> 'v' as v
    from ev
    where ev.event = 'game_play' and ev.created_at >= v_since and coalesce(ev.props ->> 'v', '') <> ''
  ), b as (
    select la.game_id, count(*) as n,
      count(*) filter (where coalesce(av.sec, 0) < 10 and pv.v is null) as bounced
    from la
    left join av on av.session_id = la.session_id and av.v = la.v
    left join pv on pv.session_id = la.session_id and pv.v = la.v
    group by la.game_id
  ), fv as (
    select f.game_id, count(*) as n
    from public.favourites f
    where private.an_user_ok(f.user_id)
    group by f.game_id
  ), dd as (
    select kk.game_id, jsonb_agg(coalesce(q.n, 0) order by d.day) as days
    from (select c.game_id from c where c.launches > 0) kk
    cross join (select generate_series(v_from, v_to, interval '1 day')::date as day) d
    left join (
      select ev.game_id, (ev.created_at at time zone 'Europe/Paris')::date as day, count(*) as n
      from ev
      where ev.event = 'game_launch' and ev.created_at >= v_since
      group by 1, 2
    ) q on q.game_id = kk.game_id and q.day = d.day
    group by kk.game_id
  ), k as (
    select c.game_id from c
    union select t.game_id from t
    union select fv.game_id from fv
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_to, 'at', now(),
    'games', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.game_id,
        'clicks', coalesce(c.clicks, 0), 'opens', coalesce(c.opens, 0),
        'launches', coalesce(c.launches, 0), 'prev', coalesce(c.launches_prev, 0),
        'plays', coalesce(c.plays, 0), 'players', coalesce(c.players, 0), 'real_players', coalesce(c.real_players, 0),
        'sec', round(coalesce(t.sec, 0)), 'sec_prev', round(coalesce(tp.sec, 0)),
        'bn', coalesce(b.n, 0), 'bounced', coalesce(b.bounced, 0),
        'rounds', coalesce(c.rounds, 0), 'recs', coalesce(c.recs, 0),
        'favs', coalesce(fv.n, 0), 'fav_add', coalesce(c.fav_add, 0), 'fav_del', coalesce(c.fav_del, 0),
        'days', dd.days
      ) order by coalesce(c.launches, 0) desc, coalesce(t.sec, 0) desc, k.game_id)
      from k
      left join c on c.game_id = k.game_id
      left join t on t.game_id = k.game_id
      left join tp on tp.game_id = k.game_id
      left join b on b.game_id = k.game_id
      left join fv on fv.game_id = k.game_id
      left join dd on dd.game_id = k.game_id
    ), '[]'::jsonb),
    'total', (
      select jsonb_build_object(
        'opens', coalesce(sum(c.opens), 0), 'launches', coalesce(sum(c.launches), 0), 'prev', coalesce(sum(c.launches_prev), 0),
        'plays', coalesce(sum(c.plays), 0), 'rounds', coalesce(sum(c.rounds), 0), 'recs', coalesce(sum(c.recs), 0),
        'games', count(*) filter (where c.launches > 0),
        'sec', (select round(coalesce(sum(t.sec), 0)) from t), 'sec_prev', (select round(coalesce(sum(tp.sec), 0)) from tp),
        'bn', (select coalesce(sum(b.n), 0) from b), 'bounced', (select coalesce(sum(b.bounced), 0) from b),
        'favs', (select coalesce(sum(fv.n), 0) from fv)
      )
      from c
    )
  ) into r;
  return r;
end;
$$;

create or replace function private.m_perf(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_to date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_to - (p_days - 1);
  v_since timestamptz := (v_from::timestamp at time zone 'Europe/Paris');
  r jsonb;
begin
  with vt as materialized (
    select coalesce(e.device, 'unknown') as device, (e.created_at at time zone 'Europe/Paris')::date as day,
      private.jnum(e.props, 'ttfb') as ttfb, private.jnum(e.props, 'fcp') as fcp, case when private.jnum(e.props, 'lcp') <= 60000 then private.jnum(e.props, 'lcp') end as lcp,
      case when private.jnum(e.props, 'load') <= 60000 then private.jnum(e.props, 'load') end as load, case when private.jnum(e.props, 'rdy') <= 60000 then private.jnum(e.props, 'rdy') end as rdy, private.jnum(e.props, 'inp') as inp, private.jnum(e.props, 'cls') as cls
    from private.an_ev e
    where e.event = 'vitals' and e.created_at >= v_since
  ), gs as materialized (
    select e.game_id, e.session_id, e.event,
      private.jnum(e.props, 'fps') as fps, private.jnum(e.props, 'fr') as fr, private.jnum(e.props, 'sl') as sl, private.jnum(e.props, 'lf') as lf,
      private.jnum(e.props, 'sec') as sec, e.props ? 'v' as modern
    from private.an_ev e
    where e.created_at >= v_since and e.game_id is not null and e.event in ('game_time', 'game_quit') and private.jnum(e.props, 'fps') > 0
  ), sm as materialized (
    select gs.game_id, gs.session_id,
      sum(gs.fr) as fr, sum(gs.sl) as sl, sum(gs.lf) as lf, sum(gs.fr / gs.fps) as secs
    from gs
    where gs.event = 'game_time' and gs.fr >= 120
    group by gs.game_id, gs.session_id
  ), sq as materialized (
    select gs.game_id, gs.session_id, avg(gs.fps) as fps
    from gs
    where gs.event = 'game_quit' and not gs.modern and gs.sec >= 3
    group by gs.game_id, gs.session_id
  ), su as materialized (
    select sm.game_id, sm.session_id, sm.fr / nullif(sm.secs, 0) as fps, sm.sl / nullif(sm.fr, 0) as slow, sm.fr, sm.sl, sm.lf, sm.secs, true as modern from sm
    union all
    select sq.game_id, sq.session_id, sq.fps, null::numeric, null::numeric, null::numeric, null::numeric, null::numeric, false from sq
  ), sx as materialized (
    select su.*, (su.fps < 30 or coalesce(su.slow, 0) >= 0.2) as bad,
      i.device, i.os, i.browser, dv.gpu
    from su
    left join lateral (
      select s.device, s.props ->> 'os' as os, s.props ->> 'browser' as browser
      from private.an_ev s
      where s.session_id = su.session_id and s.event = 'session'
      limit 1
    ) i on true
    left join lateral (
      select s.props ->> 'gpu' as gpu
      from private.an_ev s
      where s.session_id = su.session_id and s.event = 'env_dev'
      limit 1
    ) dv on true
  ), ld as (
    select e.game_id, count(*) as n,
      round(percentile_cont(0.5) within group (order by private.jnum(e.props, 'ms'))::numeric) as p50,
      round(percentile_cont(0.9) within group (order by private.jnum(e.props, 'ms'))::numeric) as p90
    from private.an_ev e
    where e.event = 'game_launch' and e.created_at >= v_since and e.game_id is not null and private.jbool(e.props, 'lazy') and private.jnum(e.props, 'ms') > 0
    group by e.game_id
  ), gp as (
    select sx.game_id, count(*) as n, count(*) filter (where sx.modern) as nm,
      round((sum(sx.fr) / nullif(sum(sx.secs), 0))::numeric, 1) as fps_m,
      round(avg(sx.fps)::numeric, 1) as fps_a,
      round((100 * sum(sx.sl) / nullif(sum(sx.fr), 0))::numeric, 1) as slow,
      case when sum(sx.secs) >= 300 then round((60 * sum(sx.lf) / nullif(sum(sx.secs), 0))::numeric, 2) end as freezes,
      round(percentile_cont(0.5) within group (order by sx.fps)::numeric, 1) as fps_p50,
      count(*) filter (where sx.bad) as bad,
      round(percentile_cont(0.1) within group (order by sx.fps)::numeric, 1) as fps_p10
    from sx
    group by sx.game_id
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_to, 'at', now(),
    'page', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.ord, t.n desc)
      from (
        select case when grouping(vt.device) = 1 then 'all' else vt.device end as device, grouping(vt.device) as ord, count(*) as n,
          round(percentile_cont(0.5) within group (order by vt.ttfb)::numeric) as ttfb50, round(percentile_cont(0.75) within group (order by vt.ttfb)::numeric) as ttfb75,
          round(percentile_cont(0.5) within group (order by vt.fcp)::numeric) as fcp50, round(percentile_cont(0.75) within group (order by vt.fcp)::numeric) as fcp75,
          round(percentile_cont(0.5) within group (order by vt.lcp)::numeric) as lcp50, round(percentile_cont(0.75) within group (order by vt.lcp)::numeric) as lcp75,
          round(percentile_cont(0.5) within group (order by vt.load)::numeric) as load50, round(percentile_cont(0.75) within group (order by vt.load)::numeric) as load75,
          round(percentile_cont(0.95) within group (order by vt.load)::numeric) as load95,
          round(percentile_cont(0.5) within group (order by vt.rdy)::numeric) as rdy50, round(percentile_cont(0.75) within group (order by vt.rdy)::numeric) as rdy75,
          round(percentile_cont(0.95) within group (order by vt.rdy)::numeric) as rdy95,
          round(percentile_cont(0.75) within group (order by vt.inp)::numeric) as inp75,
          round(percentile_cont(0.75) within group (order by vt.cls)::numeric, 3) as cls75
        from vt
        group by grouping sets ((vt.device), ())
      ) t
      where t.n > 0
    ), '[]'::jsonb),
    'page_days', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'n', coalesce(t.n, 0), 'load', t.load, 'lcp', t.lcp, 'rdy', t.rdy) order by d.day)
      from (select generate_series(v_from, v_to, interval '1 day')::date as day) d
      left join (
        select vt.day, count(*) as n,
          round(percentile_cont(0.75) within group (order by vt.load)::numeric) as load,
          round(percentile_cont(0.75) within group (order by vt.lcp)::numeric) as lcp,
          round(percentile_cont(0.75) within group (order by vt.rdy)::numeric) as rdy
        from vt
        group by vt.day
      ) t on t.day = d.day
    ), '[]'::jsonb),
    'games', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', coalesce(gp.game_id, ld.game_id),
        'n', coalesce(gp.n, 0), 'nm', coalesce(gp.nm, 0),
        'fps', coalesce(gp.fps_p50, gp.fps_m, gp.fps_a), 'fps_p10', gp.fps_p10, 'slow', gp.slow, 'freezes', gp.freezes, 'bad', coalesce(gp.bad, 0),
        'ln', coalesce(ld.n, 0), 'l50', ld.p50, 'l90', ld.p90
      ) order by coalesce(gp.n, 0) desc, coalesce(ld.n, 0) desc)
      from gp
      full join ld on ld.game_id = gp.game_id
    ), '[]'::jsonb),
    'total', (
      select jsonb_build_object('n', count(*), 'nm', count(*) filter (where sx.modern), 'bad', count(*) filter (where sx.bad),
        'fps', round((sum(sx.fr) / nullif(sum(sx.secs), 0))::numeric, 1),
        'fps_all', round(avg(sx.fps)::numeric, 1),
        'slow', round((100 * sum(sx.sl) / nullif(sum(sx.fr), 0))::numeric, 1))
      from sx
    ),
    'by_device', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n, 'bad', t.bad, 'fps', t.fps) order by t.n desc) from (select coalesce(sx.device, 'unknown') as k, count(*) as n, count(*) filter (where sx.bad) as bad, round(avg(sx.fps)::numeric, 1) as fps from sx group by 1) t), '[]'::jsonb),
    'by_os', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n, 'bad', t.bad, 'fps', t.fps) order by t.n desc) from (select coalesce(sx.os, 'unknown') as k, count(*) as n, count(*) filter (where sx.bad) as bad, round(avg(sx.fps)::numeric, 1) as fps from sx group by 1 order by 2 desc limit 10) t), '[]'::jsonb),
    'by_browser', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n, 'bad', t.bad, 'fps', t.fps) order by t.n desc) from (select coalesce(sx.browser, 'unknown') as k, count(*) as n, count(*) filter (where sx.bad) as bad, round(avg(sx.fps)::numeric, 1) as fps from sx group by 1 order by 2 desc limit 10) t), '[]'::jsonb),
    'by_gpu', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n, 'bad', t.bad, 'fps', t.fps) order by t.bad desc, t.n desc) from (select sx.gpu as k, count(*) as n, count(*) filter (where sx.bad) as bad, round(avg(sx.fps)::numeric, 1) as fps from sx where coalesce(sx.gpu, '') <> '' group by 1 order by 3 desc, 2 desc limit 10) t), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

create or replace function private.err_sig(p_game text, p_props jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select md5(coalesce(p_game, '') || '|' || coalesce(p_props ->> 'where', '') || '|' || regexp_replace(left(coalesce(p_props ->> 'msg', ''), 160), '[0-9]+', '#', 'g'));
$$;

create or replace function private.m_errors(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_to date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_to - (p_days - 1);
  v_since timestamptz := (v_from::timestamp at time zone 'Europe/Paris');
  r jsonb;
begin
  with e as materialized (
    select a.id, a.created_at, a.game_id, a.who, a.session_id, a.device, a.props, private.err_sig(a.game_id, a.props) as sig
    from private.an_ev a
    where a.event = 'error' and a.created_at >= v_since
  ), g as (
    select e.sig, max(e.game_id) as game, max(e.props ->> 'where') as place,
      (array_agg(e.props ->> 'msg' order by e.created_at desc))[1] as msg,
      (array_agg(e.props ->> 'src' order by e.created_at desc) filter (where coalesce(e.props ->> 'src', '') <> ''))[1] as src,
      (array_agg(private.jnum(e.props, 'line') order by e.created_at desc) filter (where private.jnum(e.props, 'line') > 0))[1] as line,
      count(*) as n, count(distinct e.who) as users, count(distinct e.session_id) as sessions,
      min(e.created_at) as first, max(e.created_at) as last,
      count(*) filter (where e.created_at > now() - interval '24 hours') as n24,
      count(*) filter (where e.device = 'desktop') as desktop, count(*) filter (where e.device = 'phone') as phone, count(*) filter (where e.device = 'tablet') as tablet
    from e
    group by e.sig
  ), vv as materialized (
    select v.errors from private.an_visits(v_since - interval '1 day') v where v.t0 >= v_since
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_to, 'at', now(),
    'n', (select count(*) from e),
    'kinds', (select count(*) from g),
    'users', (select count(distinct e.who) from e),
    'sessions', (select count(*) from vv where vv.errors > 0),
    'sess_all', (select count(*) from vv),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'n', coalesce(t.n, 0), 's', coalesce(t.s, 0)) order by d.day)
      from (select generate_series(v_from, v_to, interval '1 day')::date as day) d
      left join (select (e.created_at at time zone 'Europe/Paris')::date as day, count(*) as n, count(distinct e.session_id) as s from e group by 1) t on t.day = d.day
    ), '[]'::jsonb),
    'by_where', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(nullif(e.props ->> 'where', ''), 'other') as k, count(*) as n from e group by 1) t), '[]'::jsonb),
    'by_game', coalesce((select jsonb_agg(jsonb_build_object('id', t.k, 'n', t.n, 'users', t.u) order by t.n desc) from (select e.game_id as k, count(*) as n, count(distinct e.who) as u from e where e.game_id is not null group by 1 order by 2 desc limit 30) t), '[]'::jsonb),
    'groups', coalesce((
      select jsonb_agg(to_jsonb(t))
      from (select g.* from g order by g.last desc limit 200) t
    ), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

create or replace function private.m_error(p_days integer, p_sig text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := (((now() at time zone 'Europe/Paris')::date - (p_days - 1))::timestamp at time zone 'Europe/Paris');
  r jsonb;
begin
  with e as materialized (
    select a.id, a.created_at, a.client_at, a.game_id, a.who, a.user_id, a.session_id, a.device, a.props
    from private.an_ev a
    where a.event = 'error' and a.created_at >= v_since and private.err_sig(a.game_id, a.props) = p_sig
  ), x as materialized (
    select e.*, s.props ->> 'os' as os, s.props ->> 'browser' as browser, d.props ->> 'osv' as osv, d.props ->> 'brv' as brv, d.props ->> 'gpu' as gpu
    from (select * from e order by e.created_at desc limit 300) e
    left join lateral (select s.props from private.an_ev s where s.session_id = e.session_id and s.event = 'session' limit 1) s on true
    left join lateral (select d.props from private.an_ev d where d.session_id = e.session_id and d.event = 'env_dev' limit 1) d on true
  )
  select jsonb_build_object(
    'sig', p_sig,
    'n', (select count(*) from e),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'at', x.created_at, 'game', x.game_id, 'where', x.props ->> 'where', 'msg', x.props ->> 'msg',
        'src', x.props ->> 'src', 'line', private.jnum(x.props, 'line'), 'device', x.device, 'os', coalesce(x.osv, x.os), 'browser', coalesce(x.brv, x.browser), 'gpu', x.gpu,
        'session', x.session_id, 'user', x.user_id, 'username', p.username, 'name', p.display_name) order by x.created_at desc)
      from (select * from x order by x.created_at desc limit 40) x
      left join public.profiles p on p.id = x.user_id
    ), '[]'::jsonb),
    'browsers', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(x.brv, x.browser, 'unknown') as k, count(*) as n from x group by 1 order by 2 desc limit 8) t), '[]'::jsonb),
    'os', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(x.osv, x.os, 'unknown') as k, count(*) as n from x group by 1 order by 2 desc limit 8) t), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(x.device, 'unknown') as k, count(*) as n from x group by 1) t), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

create or replace function private.m_parties(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_to date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_to - (p_days - 1);
  v_since timestamptz := (v_from::timestamp at time zone 'Europe/Paris');
  r jsonb;
begin
  with e as materialized (
    select a.id, a.session_id, a.game_id, a.event, coalesce(a.client_at, a.created_at) as t, a.created_at, a.props, a.who,
      (a.created_at at time zone 'Europe/Paris')::date as day
    from private.an_ev a
    where a.created_at >= v_since and a.event in ('party_create', 'party_join', 'party_retry', 'party_play')
  ), x as (
    select e.*, lag(e.event) over w as pe, lag(e.t) over w as pt
    from e
    where e.event in ('party_join', 'party_retry')
    window w as (partition by e.session_id, e.game_id order by e.t, e.id)
  ), y as (
    select x.*, sum(case when x.pe is null or x.pe = 'party_join' or x.t - x.pt > interval '90 seconds' then 1 else 0 end) over (partition by x.session_id, x.game_id order by x.t, x.id) as grp
    from x
  ), a as materialized (
    select y.session_id, y.game_id, y.grp, min(y.day) as day, max(y.created_at) as last_at, min(y.who) as who,
      count(*) filter (where y.event = 'party_retry') as retries,
      bool_or(y.event = 'party_join') as ok,
      max(y.props ->> 'via') filter (where y.event = 'party_join') as via,
      max(private.jnum(y.props, 'ms')) filter (where y.event = 'party_join') as ms,
      extract(epoch from max(y.t) - min(y.t)) as waited,
      (array_agg(y.props ->> 'why' order by y.t desc) filter (where y.event = 'party_retry'))[1] as why
    from y
    group by y.session_id, y.game_id, y.grp
  ), d as materialized (
    select a.*, (not a.ok and a.last_at < now() - interval '2 minutes') as failed
    from a
    where a.ok or a.last_at < now() - interval '2 minutes'
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_to, 'at', now(),
    'creates', (select count(*) from e where e.event = 'party_create'),
    'hosts', (select count(distinct e.who) from e where e.event = 'party_create'),
    'plays', (select count(*) from e where e.event = 'party_play'),
    'play_players', (select round(avg(private.jnum(e.props, 'players')), 1) from e where e.event = 'party_play'),
    'retries', (select count(*) from e where e.event = 'party_retry'),
    'attempts', (select count(*) from d),
    'joined', (select count(*) from d where d.ok),
    'failed', (select count(*) from d where d.failed),
    'first_try', (select count(*) from d where d.ok and d.retries = 0),
    'guests', (select count(distinct d.who) from d where d.ok),
    'routes', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(nullif(d.via, ''), 'unknown') as k, count(*) as n from d where d.ok group by 1) t), '[]'::jsonb),
    'why', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(nullif(e.props ->> 'why', ''), 'unknown') as k, count(*) as n from e where e.event = 'party_retry' group by 1) t), '[]'::jsonb),
    'fail_why', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(nullif(d.why, ''), 'unknown') as k, count(*) as n from d where d.failed group by 1) t), '[]'::jsonb),
    'ms', (select jsonb_build_object('n', count(*), 'p50', round(percentile_cont(0.5) within group (order by d.ms)::numeric), 'p90', round(percentile_cont(0.9) within group (order by d.ms)::numeric)) from d where d.ok and d.ms > 0),
    'ms_route', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n, 'p50', t.p50) order by t.n desc) from (select coalesce(nullif(d.via, ''), 'unknown') as k, count(*) as n, round(percentile_cont(0.5) within group (order by d.ms)::numeric) as p50 from d where d.ok and d.ms > 0 group by 1) t), '[]'::jsonb),
    'waited', (select jsonb_build_object('n', count(*), 'p50', round(percentile_cont(0.5) within group (order by d.waited)::numeric, 1)) from d where d.ok and d.retries > 0),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', g.day, 'creates', coalesce(c.creates, 0), 'plays', coalesce(c.plays, 0), 'attempts', coalesce(j.attempts, 0), 'joined', coalesce(j.joined, 0), 'failed', coalesce(j.failed, 0), 'relay', coalesce(j.relay, 0),
        'rate', case when coalesce(j.attempts, 0) > 0 then round(100.0 * j.joined / j.attempts, 1) end) order by g.day)
      from (select generate_series(v_from, v_to, interval '1 day')::date as day) g
      left join (select e.day, count(*) filter (where e.event = 'party_create') as creates, count(*) filter (where e.event = 'party_play') as plays from e group by e.day) c on c.day = g.day
      left join (select d.day, count(*) as attempts, count(*) filter (where d.ok) as joined, count(*) filter (where d.failed) as failed, count(*) filter (where d.ok and d.via = 'rt-relay') as relay from d group by d.day) j on j.day = g.day
    ), '[]'::jsonb),
    'by_game', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.creates + t.attempts desc, t.id)
      from (
        select k.game_id as id, coalesce(c.creates, 0) as creates, coalesce(c.plays, 0) as plays, coalesce(j.attempts, 0) as attempts, coalesce(j.joined, 0) as joined,
          coalesce(j.failed, 0) as failed, coalesce(j.retried, 0) as retried, coalesce(j.relay, 0) as relay, coalesce(j.p2p, 0) as p2p, coalesce(j.peerjs, 0) as peerjs, j.ms50
        from (select distinct e.game_id from e where e.game_id is not null) k
        left join (select e.game_id, count(*) filter (where e.event = 'party_create') as creates, count(*) filter (where e.event = 'party_play') as plays from e group by e.game_id) c on c.game_id = k.game_id
        left join (
          select d.game_id, count(*) as attempts, count(*) filter (where d.ok) as joined, count(*) filter (where d.failed) as failed, count(*) filter (where d.ok and d.retries > 0) as retried,
            count(*) filter (where d.ok and d.via = 'rt-relay') as relay, count(*) filter (where d.ok and d.via = 'rt-p2p') as p2p, count(*) filter (where d.ok and d.via = 'peerjs') as peerjs,
            round((percentile_cont(0.5) within group (order by d.ms) filter (where d.ok and d.ms > 0))::numeric) as ms50
          from d
          group by d.game_id
        ) j on j.game_id = k.game_id
      ) t
    ), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

create or replace function private.m_health(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_to date := (now() at time zone 'Europe/Paris')::date;
  v_from date := v_to - (p_days - 1);
  v_since timestamptz := (v_from::timestamp at time zone 'Europe/Paris');
  r jsonb;
begin
  with s as materialized (
    select e.session_id, (min(e.created_at) at time zone 'Europe/Paris')::date as day,
      (array_agg(e.props ->> 'route' order by e.created_at desc) filter (where coalesce(e.props ->> 'route', '') <> ''))[1] as route,
      bool_or(e.props ->> 'route' = 'relay') as relayed,
      coalesce(sum(private.jnum(e.props, 'rq')), 0) as rq, coalesce(sum(private.jnum(e.props, 'rqf')), 0) as rqf,
      coalesce(sum(private.jnum(e.props, 'rq5')), 0) as rq5, coalesce(sum(private.jnum(e.props, 'rq4')), 0) as rq4,
      coalesce(sum(private.jnum(e.props, 'rql')), 0) as rql, coalesce(sum(private.jnum(e.props, 'rqt')), 0) as rqt,
      coalesce(max(private.jnum(e.props, 'off')), 0) as off,
      bool_or(e.props ? 'rq') as measured
    from private.an_ev e
    where e.event = 'sess_sum' and e.created_at >= v_since
    group by e.session_id
  ), h as materialized (
    select x.action, x.uid, x.ip, x.full_hit, (x.at at time zone 'Europe/Paris')::date as day
    from private.rate_hits x
    where x.at >= greatest(v_since, now() - interval '8 days')
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_to, 'at', now(),
    'routes', coalesce((select jsonb_agg(jsonb_build_object('k', t.k, 'n', t.n) order by t.n desc) from (select coalesce(s.route, 'unknown') as k, count(*) as n from s where s.route is not null group by 1) t), '[]'::jsonb),
    'req', (
      select jsonb_build_object('sessions', count(*) filter (where s.measured), 'n', sum(s.rq), 'failed', sum(s.rqf), 's5', sum(s.rq5), 's4', sum(s.rq4), 'limited', sum(s.rql),
        'ms', case when sum(s.rq) > 0 then round(sum(s.rqt) / sum(s.rq)) end,
        'hit', count(*) filter (where s.rqf + s.rq5 > 0),
        'offline', count(*) filter (where s.off > 0), 'all', count(*))
      from s
    ),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'direct', coalesce(t.direct, 0), 'relay', coalesce(t.relay, 0), 'none', coalesce(t.none, 0),
        'rq', coalesce(t.rq, 0), 'bad', coalesce(t.bad, 0), 'rate', case when coalesce(t.rq, 0) > 0 then round(100.0 * t.bad / t.rq, 2) end,
        'hits', coalesce(l.hits, 0), 'limited', coalesce(l.full_hits, 0), 'game_fail', coalesce(g.n, 0)) order by d.day)
      from (select generate_series(v_from, v_to, interval '1 day')::date as day) d
      left join (
        select s.day, count(*) filter (where s.route = 'direct') as direct, count(*) filter (where s.route = 'relay') as relay, count(*) filter (where s.route = 'none') as none,
          sum(s.rq) as rq, sum(s.rqf + s.rq5) as bad
        from s
        group by s.day
      ) t on t.day = d.day
      left join (select h.day, count(*) as hits, count(*) filter (where h.full_hit) as full_hits from h group by h.day) l on l.day = d.day
      left join (
        select (e.created_at at time zone 'Europe/Paris')::date as day, count(*) as n
        from private.an_ev e
        where e.event = 'error' and e.created_at >= v_since and e.props ->> 'where' = 'load'
        group by 1
      ) g on g.day = d.day
    ), '[]'::jsonb),
    'limits', coalesce((
      select jsonb_agg(jsonb_build_object('k', t.action, 'n', t.n, 'full', t.full_hits, 'who', t.who) order by t.full_hits desc, t.n desc)
      from (
        select h.action, count(*) as n, count(*) filter (where h.full_hit) as full_hits, count(distinct coalesce(h.uid::text, h.ip)) filter (where h.full_hit) as who
        from h
        group by h.action
        order by 3 desc, 2 desc
        limit 15
      ) t
    ), '[]'::jsonb),
    'limit_total', (select jsonb_build_object('n', count(*), 'full', count(*) filter (where h.full_hit), 'who', count(distinct coalesce(h.uid::text, h.ip)) filter (where h.full_hit), 'days', least(p_days, 8)) from h),
    'down', private.ins_share('env_caps', 'down', v_since),
    'game_fail', (select count(*) from private.an_ev e where e.event = 'error' and e.created_at >= v_since and e.props ->> 'where' = 'load'),
    'events', (select jsonb_build_object('n', count(*), 'sessions', count(distinct e.session_id)) from private.an_ev e where e.created_at >= v_since),
    'sweep', (select jsonb_build_object('at', k.at, 'took_ms', k.took_ms, 'deleted', k.detail, 'cron', exists (select 1 from pg_catalog.pg_extension x where x.extname = 'pg_cron')) from private.housekeep k where k.id = 1),
    'excluded', (select jsonb_build_object('test', count(*) filter (where a.skip = 2), 'staff', count(*) filter (where a.skip = 1), 'all', count(*)) from public.analytics_events a where a.created_at >= v_since)
  ) into r;
  return r;
end;
$$;

create or replace function public.admin_data(p_what text, p_days integer default 30, p_staff boolean default false, p_arg text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_days integer := greatest(1, least(coalesce(p_days, 30), 366));
begin
  perform set_config('gp.an_lvl', '1', true);
  return case p_what
    when 'stats' then public.admin_stats_v2(v_days)
    when 'insights' then jsonb_build_object('d', public.admin_insights(v_days), 'm', public.admin_insights_more(v_days), 'p', public.admin_play_insights(v_days))
    when 'activity' then private.m_activity(v_days)
    when 'usage' then private.m_usage(v_days)
    when 'perf' then private.m_perf(v_days)
    when 'errors' then private.m_errors(v_days)
    when 'error' then private.m_error(v_days, p_arg)
    when 'parties' then private.m_parties(v_days)
    when 'health' then private.m_health(v_days)
    when 'game_health' then private.ops_health(v_days)
    else null
  end;
end;
$$;

revoke all on function private.m_activity(integer) from public, anon, authenticated;
revoke all on function private.m_usage(integer) from public, anon, authenticated;
revoke all on function private.m_perf(integer) from public, anon, authenticated;
revoke all on function private.m_errors(integer) from public, anon, authenticated;
revoke all on function private.m_error(integer, text) from public, anon, authenticated;
revoke all on function private.m_parties(integer) from public, anon, authenticated;
revoke all on function private.m_health(integer) from public, anon, authenticated;
revoke all on function private.err_sig(text, jsonb) from public, anon, authenticated;
revoke all on function public.admin_data(text, integer, boolean, text) from public, anon, authenticated;
grant execute on function public.admin_data(text, integer, boolean, text) to authenticated;

create or replace function public.admin_diag_info(p_uid uuid, p_sid text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return (
    select jsonb_build_object(
      'n', coalesce(sum(t.n), 0), 'first', min(t.first), 'last', max(t.last), 'max_seq', max(t.mx),
      'kinds', coalesce(jsonb_object_agg(t.kind, t.n) filter (where t.kind is not null), '{}'::jsonb),
      'bad', (select count(*) from public.diag_events d where d.user_id = p_uid and d.sid = p_sid and private.diag_bad(d.kind, d.data)),
      'boot', (select d.data from public.diag_events d where d.user_id = p_uid and d.sid = p_sid and d.kind = 'boot' order by d.seq limit 1)
    )
    from (
      select d.kind, count(*) as n, min(d.at) as first, max(d.at) as last, max(d.seq) as mx
      from public.diag_events d
      where d.user_id = p_uid and d.sid = p_sid
      group by d.kind
    ) t
  );
end;
$$;

create or replace function private.diag_bad(p_kind text, p_data jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_kind
    when 'err' then true
    when 'log' then p_data ->> 'l' in ('error', 'warn')
    when 'res' then p_data ? 'e' or (case when (p_data ->> 's') ~ '^[0-9]{1,3}$' then (p_data ->> 's')::integer else 0 end) >= 400
    when 'ws' then p_data ->> 'a' = 'error' or (p_data ->> 'a' = 'close' and p_data ->> 'clean' = 'false')
    when 'pc' then p_data ->> 's' in ('failed', 'disconnected') or p_data ->> 'a' = 'canderr'
    when 'dc' then p_data ->> 'a' = 'error'
    when 'life' then p_data ->> 'a' = 'offline'
    when 'net' then p_data ->> 'a' ~ '(fail|lost|error|timeout)'
    else false
  end;
$$;

create or replace function public.admin_diag_page(p_uid uuid, p_sid text, p_after integer default 0, p_before integer default null, p_limit integer default 200, p_kinds text[] default null, p_q text default null, p_bad boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_n integer := least(greatest(coalesce(p_limit, 200), 1), 2000);
  v_q text := nullif(btrim(coalesce(p_q, '')), '');
  v_like text;
  r jsonb;
begin
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 80), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  with m as materialized (
    select d.seq, d.at, d.kind, d.data
    from public.diag_events d
    where d.user_id = p_uid and d.sid = p_sid
      and (p_kinds is null or d.kind = any (p_kinds))
      and (not coalesce(p_bad, false) or private.diag_bad(d.kind, d.data))
      and (v_like is null or d.kind ilike v_like or d.data::text ilike v_like)
  ), pg as (
    select * from (
      select m.* from m where p_before is not null and m.seq < p_before order by m.seq desc limit v_n
    ) a
    union all
    select * from (
      select m.* from m where p_before is null and m.seq > coalesce(p_after, 0) order by m.seq limit v_n
    ) b
  )
  select jsonb_build_object(
    'total', (select count(*) from m),
    'rows', coalesce((select jsonb_agg(jsonb_build_array(pg.seq, round(extract(epoch from pg.at) * 1000), pg.kind, pg.data) order by pg.seq) from pg), '[]'::jsonb),
    'lo', (select min(pg.seq) from pg),
    'hi', (select max(pg.seq) from pg),
    'before', (select count(*) from m where m.seq < (select min(pg.seq) from pg)),
    'after', (select count(*) from m where m.seq > (select max(pg.seq) from pg))
  ) into r;
  return r;
end;
$$;

revoke all on function private.diag_bad(text, jsonb) from public, anon, authenticated;
revoke all on function public.admin_diag_info(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_diag_page(uuid, text, integer, integer, integer, text[], text, boolean) from public, anon, authenticated;
grant execute on function public.admin_diag_info(uuid, text) to authenticated;
grant execute on function public.admin_diag_page(uuid, text, integer, integer, integer, text[], text, boolean) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-11-13 Relay secret and trusted client address (Part 10.2)
-- ============================================================================
create table if not exists private.relay_key (
  id integer primary key check (id = 1),
  key_hash text not null,
  at timestamptz not null default now()
);
alter table private.relay_key enable row level security;
revoke all on table private.relay_key from public, anon, authenticated;

create table if not exists private.ip_salt (
  id integer primary key check (id = 1),
  salt text not null
);
alter table private.ip_salt enable row level security;
revoke all on table private.ip_salt from public, anon, authenticated;
insert into private.ip_salt (id, salt) values (1, encode(extensions.gen_random_bytes(24), 'hex')) on conflict (id) do nothing;

create or replace function private.set_relay_key(p_key text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_key is null or length(p_key) < 32 then
    raise exception 'The relay key must have at least 32 characters' using errcode = '22023';
  end if;
  insert into private.relay_key (id, key_hash) values (1, encode(extensions.digest(p_key, 'sha256'), 'hex'))
    on conflict (id) do update set key_hash = excluded.key_hash, at = now();
end;
$$;
revoke all on function private.set_relay_key(text) from public, anon, authenticated;

create or replace function private.req_headers()
returns json
language plpgsql
stable
set search_path = ''
as $$
begin
  return nullif(current_setting('request.headers', true), '')::json;
exception when others then
  return null;
end;
$$;
revoke all on function private.req_headers() from public, anon, authenticated;

create or replace function private.relay_ok(p_h json)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(p_h ->> 'x-gp-relay', '') <> ''
    and exists (select 1 from private.relay_key k where k.id = 1 and k.key_hash = encode(extensions.digest(p_h ->> 'x-gp-relay', 'sha256'), 'hex'));
$$;
revoke all on function private.relay_ok(json) from public, anon, authenticated;

revoke all on function private.client_ip() from public, anon, authenticated;

create or replace function private.client_country()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_h json := private.req_headers();
  v_c text;
begin
  if v_h is null then
    return null;
  end if;
  v_c := upper(btrim(coalesce(case when private.relay_ok(v_h) then v_h ->> 'x-gp-country' end, v_h ->> 'cf-ipcountry', '')));
  return case when v_c ~ '^[A-Z]{2}$' and v_c not in ('XX', 'T1') then v_c end;
end;
$$;
revoke all on function private.client_country() from public, anon, authenticated;

create or replace function private.ip_hash(p_ip text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when coalesce(p_ip, '') = '' then null else encode(extensions.digest((select s.salt from private.ip_salt s where s.id = 1) || '|' || p_ip, 'sha256'), 'hex') end;
$$;
revoke all on function private.ip_hash(text) from public, anon, authenticated;

revoke all on function private.rate_key(text) from public, anon, authenticated;

revoke all on function private.rate_ok(text, integer, interval, text) from public, anon, authenticated;

-- ============================================================================
-- 2026-11-13 Party registry and private realtime channels (Part 10.1, 17.1.3)
-- ============================================================================
create table if not exists private.parties (
  game text not null,
  code text not null,
  host uuid not null references auth.users (id) on delete cascade,
  pub boolean not null default false,
  door_key text,
  size integer not null default 2,
  players integer not null default 1,
  is_full boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  closed_at timestamptz,
  primary key (game, code)
);
create index if not exists parties_seen_idx on private.parties (last_seen);
create index if not exists parties_host_idx on private.parties (host);
alter table private.parties add column if not exists closed_by uuid;
alter table private.parties enable row level security;
revoke all on table private.parties from public, anon, authenticated;

create or replace function private.party_ok(p_game text, p_code text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_game, '') ~ '^[a-z0-9][a-z0-9-]{0,39}$' and coalesce(p_code, '') ~ '^[A-Z0-9]{4,8}$';
$$;
revoke all on function private.party_ok(text, text) from public, anon, authenticated;

create or replace function public.party_open(p_game text, p_code text, p_pub boolean default false, p_key text default null, p_size integer default 2)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_row private.parties%rowtype;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.party_ok(p_game, p_code) or (p_key is not null and (length(p_key) > 200 or p_key !~ '^[A-Za-z0-9+/=_-]+$')) then
    raise exception 'Bad party' using errcode = '22023';
  end if;
  perform private.rate_check('party_open', 30, interval '10 minutes');
  select * into v_row from private.parties where game = p_game and code = p_code for update;
  if found and v_row.host <> v_me and v_row.closed_at is null and v_row.last_seen > now() - interval '90 seconds' then
    return false;
  end if;
  if found and v_row.closed_by is not null and v_row.closed_at > now() - interval '10 minutes' and not private.is_staff(v_me) then
    return false;
  end if;
  insert into private.parties as x (game, code, host, pub, door_key, size, players, is_full, created_at, last_seen, closed_at)
  values (p_game, p_code, v_me, coalesce(p_pub, false), p_key, greatest(2, least(coalesce(p_size, 2), 16)), 1, false, now(), now(), null)
  on conflict (game, code) do update set host = excluded.host, pub = excluded.pub, door_key = coalesce(excluded.door_key, case when x.host = excluded.host then x.door_key end),
    size = excluded.size, players = 1, is_full = false, created_at = case when x.host = excluded.host and x.closed_at is null then x.created_at else now() end, last_seen = now(), closed_at = null, closed_by = null;
  if random() < 0.01 then
    delete from private.parties where last_seen < now() - interval '7 days';
  end if;
  return true;
end;
$$;

create or replace function public.party_beat(p_game text, p_code text, p_players integer default null, p_full boolean default null, p_pub boolean default null, p_size integer default null, p_key text default null)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or not private.party_ok(p_game, p_code) then
    return false;
  end if;
  if not private.is_staff(v_me) and private.over('pbt:' || v_me::text, date_trunc('minute', now()), 30) then
    return false;
  end if;
  update private.parties set last_seen = now(), closed_at = case when closed_by is null then null else closed_at end,
    players = greatest(1, least(coalesce(p_players, players), 16)),
    is_full = coalesce(p_full, is_full), pub = coalesce(p_pub, pub),
    size = greatest(2, least(coalesce(p_size, size), 16)),
    door_key = case when p_key is not null and length(p_key) <= 200 and p_key ~ '^[A-Za-z0-9+/=_-]+$' then p_key else door_key end
  where game = p_game and code = p_code and host = v_me;
  return found;
end;
$$;

create or replace function public.party_close(p_game text, p_code text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.party_ok(p_game, p_code) then
    return false;
  end if;
  update private.parties set closed_at = now() where game = p_game and code = p_code and host = auth.uid() and closed_at is null;
  return found;
end;
$$;

create or replace function public.party_check(p_game text, p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_row private.parties%rowtype;
begin
  if auth.uid() is null or not private.party_ok(p_game, p_code) then
    return jsonb_build_object('state', 'unknown');
  end if;
  select * into v_row from private.parties where game = p_game and code = p_code;
  if not found then
    return jsonb_build_object('state', 'unknown');
  end if;
  return jsonb_build_object(
    'state', case when v_row.closed_at is not null or v_row.last_seen < now() - interval '90 seconds' then 'ended' when v_row.is_full then 'full' else 'open' end,
    'key', case when v_row.closed_at is null and v_row.last_seen > now() - interval '90 seconds' then v_row.door_key end,
    'pub', v_row.pub,
    'hn', case when v_row.closed_at is null and v_row.last_seen > now() - interval '90 seconds' then (select coalesce(p.username, p.display_name) from public.profiles p where p.id = v_row.host) end);
end;
$$;

create or replace function public.party_states(p_list jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or jsonb_typeof(p_list) is distinct from 'array' or jsonb_array_length(p_list) > 60 then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('g', i ->> 'g', 'c', i ->> 'c', 's',
      case when p.game is null then 'unknown'
           when p.closed_at is not null or p.last_seen < now() - interval '90 seconds' then 'ended'
           when p.is_full then 'full' else 'open' end))
    from jsonb_array_elements(p_list) i
    left join private.parties p on p.game = i ->> 'g' and p.code = i ->> 'c'
    where private.party_ok(i ->> 'g', i ->> 'c')), '[]'::jsonb);
end;
$$;

revoke all on function public.party_open(text, text, boolean, text, integer) from public, anon, authenticated;
revoke all on function public.party_beat(text, text, integer, boolean, boolean, integer, text) from public, anon, authenticated;
revoke all on function public.party_close(text, text) from public, anon, authenticated;
revoke all on function public.party_check(text, text) from public, anon, authenticated;
revoke all on function public.party_states(jsonb) from public, anon, authenticated;
grant execute on function public.party_open(text, text, boolean, text, integer) to authenticated;
grant execute on function public.party_beat(text, text, integer, boolean, boolean, integer, text) to authenticated;
grant execute on function public.party_close(text, text) to authenticated;
grant execute on function public.party_check(text, text) to authenticated;
grant execute on function public.party_states(jsonb) to authenticated;

-- ============================================================================
-- 2026-12-06 Party names from accounts, staff powers in parties, bring a player
-- ============================================================================
create table if not exists private.party_secret (
  id integer primary key check (id = 1),
  k text not null
);
alter table private.party_secret enable row level security;
revoke all on table private.party_secret from public, anon, authenticated;
insert into private.party_secret (id, k) values (1, encode(extensions.gen_random_bytes(32), 'hex')) on conflict (id) do nothing;

create table if not exists private.party_seen (
  game text not null,
  code text not null,
  uid uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (game, code, uid)
);
create index if not exists party_seen_at_idx on private.party_seen (at);
create index if not exists party_seen_uid_idx on private.party_seen (uid);
alter table private.party_seen enable row level security;
revoke all on table private.party_seen from public, anon, authenticated;

create table if not exists private.party_pulls (
  id bigint generated always as identity primary key,
  staff uuid not null references auth.users (id) on delete cascade,
  target uuid not null references auth.users (id) on delete cascade,
  game text not null,
  code text not null,
  created_at timestamptz not null default now(),
  taken_at timestamptz
);
create index if not exists party_pulls_target_idx on private.party_pulls (target, id desc);
create index if not exists party_pulls_staff_idx on private.party_pulls (staff);
alter table private.party_pulls enable row level security;
revoke all on table private.party_pulls from public, anon, authenticated;

create or replace function private.party_sig(p_body text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select encode(extensions.hmac(p_body, (select s.k from private.party_secret s where s.id = 1), 'sha256'), 'hex');
$$;
revoke all on function private.party_sig(text) from public, anon, authenticated;

create or replace function private.party_nudge(p_user uuid, p_payload jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  begin
    perform realtime.send(p_payload, 'pp', 'u:' || p_user::text, true);
  exception when others then
    null;
  end;
end;
$$;
revoke all on function private.party_nudge(uuid, jsonb) from public, anon, authenticated;

create or replace function public.party_ticket(p_game text, p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_staff boolean;
  v_prev timestamptz;
  v_row private.parties%rowtype;
  v_b text;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.party_ok(p_game, p_code) then
    raise exception 'Bad party' using errcode = '22023';
  end if;
  v_staff := private.is_staff(v_me);
  if not v_staff and private.over('ptk:' || v_me::text, date_trunc('minute', now()), 30) then
    return null;
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_me and not p.locked and coalesce(p.username, p.display_name, '') <> '') then
    return null;
  end if;
  select s.at into v_prev from private.party_seen s where s.game = p_game and s.code = p_code and s.uid = v_me;
  insert into private.party_seen (game, code, uid, at) values (p_game, p_code, v_me, now())
    on conflict (game, code, uid) do update set at = excluded.at;
  if v_staff and (v_prev is null or v_prev < now() - interval '6 hours') then
    select * into v_row from private.parties x where x.game = p_game and x.code = p_code and x.closed_at is null and x.last_seen > now() - interval '90 seconds';
    if found and v_row.host <> v_me and not v_row.pub then
      perform private.admin_log('party_enter', v_row.host, jsonb_build_object('game', p_game, 'code', p_code));
    end if;
  end if;
  if random() < 0.02 then
    delete from private.party_seen where at < now() - interval '2 days';
    delete from private.party_pulls where created_at < now() - interval '30 days';
  end if;
  v_b := translate(encode(convert_to(jsonb_build_object('u', v_me, 'g', p_game, 'c', p_code, 'e', floor(extract(epoch from now() + interval '12 hours'))::bigint)::text, 'UTF8'), 'base64'), E'\n', '');
  return v_b || '.' || private.party_sig(v_b);
end;
$$;

create or replace function public.party_ticket_check(p_game text, p_code text, p_ticket text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_b text;
  v_j jsonb;
  v_u uuid;
  v_name text;
begin
  if not private.party_ok(p_game, p_code) or p_ticket is null or length(p_ticket) > 1000 or position('.' in p_ticket) = 0 then
    return null;
  end if;
  if not (v_me is not null and private.is_staff(v_me)) and private.over('pvf:' || coalesce(v_me::text, 'ip:' || coalesce(private.ip_hash(private.client_ip()), '')), date_trunc('minute', now()), 120) then
    return null;
  end if;
  v_b := split_part(p_ticket, '.', 1);
  if split_part(p_ticket, '.', 2) <> private.party_sig(v_b) then
    return null;
  end if;
  begin
    v_j := convert_from(decode(v_b, 'base64'), 'UTF8')::jsonb;
    v_u := (v_j ->> 'u')::uuid;
  exception when others then
    return null;
  end;
  if v_j ->> 'g' is distinct from p_game or v_j ->> 'c' is distinct from p_code or coalesce((v_j ->> 'e')::bigint, 0) < extract(epoch from now()) then
    return null;
  end if;
  select coalesce(p.username, p.display_name) into v_name from public.profiles p where p.id = v_u and not p.locked;
  if v_name is null then
    return null;
  end if;
  return jsonb_build_object('u', v_u, 'n', v_name, 's', private.is_staff(v_u),
    'p', exists (select 1 from private.party_pulls x where x.target = v_u and x.game = p_game and x.code = p_code and x.created_at > now() - interval '10 minutes'));
end;
$$;

create or replace function public.party_host(p_game text, p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if not private.party_ok(p_game, p_code) then
    return null;
  end if;
  if not (v_me is not null and private.is_staff(v_me)) and private.over('phn:' || coalesce(v_me::text, 'ip:' || coalesce(private.ip_hash(private.client_ip()), '')), date_trunc('minute', now()), 30) then
    return null;
  end if;
  return (select coalesce(p.username, p.display_name) from private.parties x join public.profiles p on p.id = x.host
    where x.game = p_game and x.code = p_code and x.closed_at is null and x.last_seen > now() - interval '90 seconds');
end;
$$;

create or replace function public.party_list(p_game text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_staff boolean;
begin
  if v_me is null or coalesce(p_game, '') !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    return '[]'::jsonb;
  end if;
  v_staff := private.is_staff(v_me);
  if not v_staff and private.over('pls:' || v_me::text, date_trunc('minute', now()), 20) then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('c', x.code, 'h', x.h, 'n', x.players, 'm', x.size, 'pub', x.pub, 'f', x.is_full) order by x.pub desc, x.players desc, x.created_at)
    from (
      select p.code, p.players, p.size, p.pub, p.is_full, p.created_at, coalesce(pr.username, pr.display_name, '') as h
      from private.parties p
      left join public.profiles pr on pr.id = p.host
      where p.game = p_game and p.closed_at is null and p.last_seen > now() - interval '90 seconds' and p.host <> v_me
        and (v_staff or (p.pub and not p.is_full))
      order by p.pub desc, p.players desc, p.created_at
      limit 40
    ) x), '[]'::jsonb);
end;
$$;

create or replace function public.admin_party_people(p_q text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_q text := left(regexp_replace(lower(btrim(coalesce(p_q, ''))), '^@|[^a-z0-9_.]', '', 'g'), 20);
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_staff(v_me) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'n', x.nm, 'on', x.live, 'g', x.game, 'p', x.party) order by x.live desc, x.pre desc, x.nm)
    from (
      select y.* from (
        select p.id, coalesce(p.username, p.display_name, '') as nm, pn.user_id is not null as live, pn.game, coalesce(pn.party, false) as party,
          v_q <> '' and left(coalesce(p.username, ''), length(v_q)) = v_q as pre
        from public.profiles p
        left join private.presence_now pn on pn.user_id = p.id and pn.at > now() - interval '100 seconds'
        where p.id <> v_me and not p.locked and coalesce(p.username, p.display_name, '') <> ''
          and ((v_q = '' and pn.user_id is not null) or (v_q <> '' and position(v_q in coalesce(p.username, '')) > 0))
      ) y
      order by y.live desc, y.pre desc, y.nm
      limit 30
    ) x), '[]'::jsonb);
end;
$$;

create or replace function private.party_hosted(p_uid uuid)
returns private.parties
language sql
stable
security definer
set search_path = ''
as $$
  select x.* from private.parties x where x.host = p_uid and x.closed_at is null and x.last_seen > now() - interval '90 seconds' order by x.last_seen desc limit 1;
$$;
revoke all on function private.party_hosted(uuid) from public, anon, authenticated;

create or replace function public.admin_party_mine()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_row private.parties%rowtype;
begin
  if v_me is null or not private.is_staff(v_me) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  v_row := private.party_hosted(v_me);
  if v_row.game is null then
    return null;
  end if;
  return jsonb_build_object('game', v_row.game, 'code', v_row.code, 'n', v_row.players, 'm', v_row.size);
end;
$$;

create or replace function public.admin_party_pull(p_user uuid, p_game text default null, p_code text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_row private.parties%rowtype;
  v_name text;
  v_id bigint;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_staff(v_me) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_user is null or (p_game is not null and not private.party_ok(p_game, p_code)) then
    raise exception 'Bad request' using errcode = '22023';
  end if;
  if p_game is null then
    v_row := private.party_hosted(v_me);
  else
    select * into v_row from private.parties x where x.game = p_game and x.code = p_code and x.closed_at is null and x.last_seen > now() - interval '90 seconds';
  end if;
  if v_row.game is null or (v_row.host <> v_me and not exists (select 1 from private.party_seen s where s.game = v_row.game and s.code = v_row.code and s.uid = v_me and s.at > now() - interval '6 hours')) then
    return jsonb_build_object('ok', false, 'error', 'no_party');
  end if;
  select coalesce(p.username, p.display_name) into v_name from public.profiles p where p.id = p_user and not p.locked;
  if v_name is null then
    return jsonb_build_object('ok', false, 'error', 'no_user');
  end if;
  if p_user = v_me or p_user = v_row.host then
    return jsonb_build_object('ok', false, 'error', 'here', 'name', v_name);
  end if;
  if not exists (select 1 from private.presence_now n where n.user_id = p_user and n.at > now() - interval '100 seconds') then
    return jsonb_build_object('ok', false, 'error', 'offline', 'name', v_name);
  end if;
  insert into private.party_pulls (staff, target, game, code) values (v_me, p_user, v_row.game, v_row.code) returning id into v_id;
  perform private.admin_log('party_pull', p_user, jsonb_build_object('game', v_row.game, 'code', v_row.code));
  perform private.party_nudge(p_user, jsonb_build_object('t', 'pull', 'i', v_id));
  return jsonb_build_object('ok', true, 'id', v_id, 'name', v_name, 'game', v_row.game, 'code', v_row.code);
end;
$$;

create or replace function public.party_pull_next()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_x private.party_pulls%rowtype;
begin
  if v_me is null then
    return null;
  end if;
  if private.over('ppn:' || v_me::text, date_trunc('minute', now()), 30) then
    return null;
  end if;
  update private.party_pulls u set taken_at = now()
  where u.id = (select x.id from private.party_pulls x where x.target = v_me and x.taken_at is null and x.created_at > now() - interval '2 minutes' order by x.id desc limit 1)
  returning u.* into v_x;
  if v_x.id is null then
    return null;
  end if;
  update private.party_pulls u set taken_at = now() where u.target = v_me and u.taken_at is null and u.id < v_x.id;
  return jsonb_build_object('id', v_x.id, 'game', v_x.game, 'code', v_x.code,
    'by', (select coalesce(p.username, p.display_name, '') from public.profiles p where p.id = v_x.staff));
end;
$$;

create or replace function public.party_pull_state(p_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_x private.party_pulls%rowtype;
begin
  if v_me is null or not private.is_staff(v_me) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  select * into v_x from private.party_pulls x where x.id = p_id and x.staff = v_me;
  if not found then
    return null;
  end if;
  return jsonb_build_object('taken', v_x.taken_at is not null, 'online', exists (select 1 from private.presence_now n where n.user_id = v_x.target and n.at > now() - interval '100 seconds'));
end;
$$;

create or replace function public.admin_party_close(p_game text, p_code text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_host uuid;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_staff(v_me) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if not private.party_ok(p_game, p_code) then
    return false;
  end if;
  update private.parties set closed_at = now(), closed_by = v_me where game = p_game and code = p_code
    and (closed_at is null or (closed_by is null and closed_at > now() - interval '2 minutes')) returning host into v_host;
  if v_host is null then
    return false;
  end if;
  perform private.admin_log('party_close', v_host, jsonb_build_object('game', p_game, 'code', p_code));
  return true;
end;
$$;

revoke all on function public.party_ticket(text, text) from public, anon, authenticated;
revoke all on function public.party_ticket_check(text, text, text) from public, anon, authenticated;
revoke all on function public.party_host(text, text) from public, anon, authenticated;
revoke all on function public.party_list(text) from public, anon, authenticated;
revoke all on function public.admin_party_people(text) from public, anon, authenticated;
revoke all on function public.admin_party_pull(uuid, text, text) from public, anon, authenticated;
revoke all on function public.admin_party_mine() from public, anon, authenticated;
revoke all on function public.party_pull_next() from public, anon, authenticated;
revoke all on function public.party_pull_state(bigint) from public, anon, authenticated;
revoke all on function public.admin_party_close(text, text) from public, anon, authenticated;
grant execute on function public.party_ticket(text, text) to authenticated;
grant execute on function public.party_ticket_check(text, text, text) to anon, authenticated;
grant execute on function public.party_host(text, text) to anon, authenticated;
grant execute on function public.party_list(text) to authenticated;
grant execute on function public.admin_party_people(text) to authenticated;
grant execute on function public.admin_party_pull(uuid, text, text) to authenticated;
grant execute on function public.admin_party_mine() to authenticated;
grant execute on function public.party_pull_next() to authenticated;
grant execute on function public.party_pull_state(bigint) to authenticated;
grant execute on function public.admin_party_close(text, text) to authenticated;

-- 2026-12-07 Parties: the staff badge is checked with the server by every player, staff removals go in the admin log
create or replace function public.party_staff(p_game text, p_code text)
returns text[]
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_row private.parties%rowtype;
begin
  if v_me is null or not private.party_ok(p_game, p_code) then
    return null;
  end if;
  if not private.is_staff(v_me) and private.over('pst:' || v_me::text, date_trunc('minute', now()), 30) then
    return null;
  end if;
  select * into v_row from private.parties x where x.game = p_game and x.code = p_code and x.closed_at is null and x.last_seen > now() - interval '90 seconds';
  if not found then
    return array[]::text[];
  end if;
  if v_row.host <> v_me and not exists (select 1 from private.party_seen s where s.game = p_game and s.code = p_code and s.uid = v_me and s.at > now() - interval '6 hours') then
    return array[]::text[];
  end if;
  return coalesce((select array_agg(distinct coalesce(p.username, p.display_name))
    from (select v_row.host as uid union select s.uid from private.party_seen s where s.game = p_game and s.code = p_code and s.at > now() - interval '6 hours') c
    join public.profiles p on p.id = c.uid
    where not p.locked and p.role in ('admin', 'owner') and coalesce(p.username, p.display_name, '') <> ''), array[]::text[]);
end;
$$;

create or replace function public.admin_party_remove(p_game text, p_code text, p_name text default null, p_user uuid default null)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_row private.parties%rowtype;
  v_t uuid := p_user;
  v_n text := left(btrim(coalesce(p_name, '')), 40);
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_staff(v_me) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if not private.party_ok(p_game, p_code) then
    return false;
  end if;
  select * into v_row from private.parties x where x.game = p_game and x.code = p_code and x.last_seen > now() - interval '10 minutes';
  if not found or (v_row.host <> v_me and not exists (select 1 from private.party_seen s where s.game = p_game and s.code = p_code and s.uid = v_me and s.at > now() - interval '6 hours')) then
    return false;
  end if;
  if v_t is not null and not exists (select 1 from public.profiles p where p.id = v_t) then
    v_t := null;
  end if;
  if v_t is null and v_n <> '' then
    select p.id into v_t from public.profiles p where lower(p.username) = lower(v_n);
  end if;
  if v_t = v_me then
    return false;
  end if;
  perform private.admin_log('party_remove', v_t, jsonb_build_object('game', p_game, 'code', p_code, 'display_name', nullif(v_n, ''), 'host', v_row.host));
  return true;
end;
$$;

revoke all on function public.party_staff(text, text) from public, anon, authenticated;
revoke all on function public.admin_party_remove(text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.party_staff(text, text) to authenticated;
grant execute on function public.admin_party_remove(text, text, text, uuid) to authenticated;

create or replace function public.rt_topic_ok(p_topic text, p_send boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_to uuid;
begin
  if v_me is null or p_topic is null then
    return false;
  end if;
  if p_topic like 'u:%' then
    begin
      v_to := substr(p_topic, 3)::uuid;
    exception when others then
      return false;
    end;
    if v_to = v_me then
      return true;
    end if;
    return p_send and (private.is_staff(v_me) or exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = v_to)
      or exists (select 1 from public.friend_requests r where r.status = 'pending' and ((r.from_id = v_me and r.to_id = v_to) or (r.from_id = v_to and r.to_id = v_me))));
  end if;
  if p_topic = 'probe' then
    return not p_send;
  end if;
  if p_topic like 'call:%' then
    return private.call_topic_ok(v_me, p_topic);
  end if;
  if p_topic = 'parties' then
    return true;
  end if;
  if p_topic = 'site' then
    return not p_send or private.is_staff(v_me);
  end if;
  if p_topic ~ '^gp:[a-z0-9][a-z0-9-]{0,39}:[A-Z0-9]{4,8}(:[a-z0-9]{8,64})?$' then
    return true;
  end if;
  return false;
end;
$$;
revoke all on function public.rt_topic_ok(text, boolean) from public, anon, authenticated;
grant execute on function public.rt_topic_ok(text, boolean) to authenticated;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'realtime' and table_name = 'messages') then
    execute 'drop policy if exists "gameplay: join allowed channels" on realtime.messages';
    execute 'create policy "gameplay: join allowed channels" on realtime.messages for select to authenticated using (public.rt_topic_ok(realtime.topic(), false))';
    execute 'drop policy if exists "gameplay: send to allowed channels" on realtime.messages';
    execute 'create policy "gameplay: send to allowed channels" on realtime.messages for insert to authenticated with check (public.rt_topic_ok(realtime.topic(), true))';
  end if;
exception when others then
  raise notice 'could not set the realtime channel policies: %', sqlerrm;
end;
$$;

-- ============================================================================
-- 2026-12-06 Calls: voice and video calls and screen sharing in private and group chats
-- ============================================================================
create table if not exists private.calls (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  group_id uuid,
  started_by uuid not null references auth.users (id) on delete cascade,
  video boolean not null default false,
  secret text not null default encode(extensions.gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  line_at timestamptz
);
alter table private.calls drop constraint if exists calls_kind_check;
alter table private.calls add constraint calls_kind_check check (kind in ('dm', 'group') and (kind = 'dm') = (group_id is null));
create index if not exists calls_group_live_idx on private.calls (group_id) where ended_at is null;
create index if not exists calls_ended_idx on private.calls (ended_at);
alter table private.calls enable row level security;
revoke all on table private.calls from public, anon, authenticated;
alter table private.calls add column if not exists mute_at timestamptz;
alter table private.calls add column if not exists mute_by uuid;

create table if not exists private.call_people (
  call_id uuid not null references private.calls (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  state text not null,
  sid text,
  rang_at timestamptz,
  joined_at timestamptz,
  left_at timestamptz,
  seen_at timestamptz,
  primary key (call_id, user_id)
);
alter table private.call_people drop constraint if exists call_people_state_check;
alter table private.call_people add constraint call_people_state_check check (state in ('ringing', 'in', 'left', 'declined', 'missed', 'busy', 'skip', 'offline', 'removed'));
alter table private.call_people add column if not exists in_at timestamptz;
alter table private.call_people add column if not exists hand_at timestamptz;
alter table private.call_people add column if not exists muted_at timestamptz;
alter table private.call_people add column if not exists muted_by uuid;
alter table private.call_people add column if not exists stop_at timestamptz;
alter table private.call_people add column if not exists stop_by uuid;
alter table private.call_people add column if not exists out_at timestamptz;
alter table private.call_people add column if not exists out_by uuid;
create index if not exists call_people_user_idx on private.call_people (user_id, state);
alter table private.call_people enable row level security;
revoke all on table private.call_people from public, anon, authenticated;

create table if not exists private.call_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  who text not null default 'friends',
  updated_at timestamptz not null default now()
);
alter table private.call_prefs drop constraint if exists call_prefs_who_check;
alter table private.call_prefs add constraint call_prefs_who_check check (who in ('friends', 'nobody'));
alter table private.call_prefs enable row level security;
revoke all on table private.call_prefs from public, anon, authenticated;

create or replace function private.call_locked(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.locked from public.profiles p where p.id = p_uid), true);
$$;

create or replace function private.call_online(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.presence_now n where n.user_id = p_uid and n.at > now() - interval '100 seconds');
$$;

create or replace function private.call_busy(p_uid uuid, p_not uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.call_people p join private.calls c on c.id = p.call_id
    where p.user_id = p_uid and c.ended_at is null and c.id is distinct from p_not
      and ((p.state = 'in' and p.seen_at > now() - interval '50 seconds') or (p.state = 'ringing' and p.rang_at > now() - interval '40 seconds')));
$$;

create or replace function private.call_tell(p_to uuid, p_payload jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_to is null or to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then
    return false;
  end if;
  perform private.chat_nudge(array[p_to], p_payload);
  return true;
exception when others then
  return false;
end;
$$;

create or replace function private.call_ping(p_call uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_topic text;
begin
  select 'call:' || c.id::text || ':' || c.secret into v_topic from private.calls c where c.id = p_call;
  if v_topic is not null then
    perform realtime.send(jsonb_build_object('e', 'sync', 'c', p_call), 'sv', v_topic, true);
  end if;
exception when others then
  null;
end;
$$;

create or replace function private.call_rekey(p_call uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.call_ping(p_call);
  update private.calls x set secret = encode(extensions.gen_random_bytes(16), 'hex') where x.id = p_call and x.ended_at is null;
end;
$$;

create or replace function private.call_topic_ok(p_me uuid, p_topic text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_me is null or coalesce(p_topic, '') !~ '^call:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9a-f]{32}$' then
    return false;
  end if;
  return exists (select 1 from private.calls c join private.call_people p on p.call_id = c.id and p.user_id = p_me
    where c.id = substr(p_topic, 6, 36)::uuid and c.secret = substr(p_topic, 43) and c.ended_at is null and p.state = 'in');
end;
$$;

create or replace function private.call_line(p_call uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c private.calls%rowtype;
  v_other uuid;
  v_st text;
  v_n integer;
  v_data jsonb;
begin
  update private.calls x set line_at = now() where x.id = p_call and x.line_at is null and x.ended_at is not null returning x.* into c;
  if not found then
    return;
  end if;
  v_data := jsonb_build_object('media', case when c.video then 'video' else 'voice' end, 'by', c.started_by, 'call', c.id,
    'secs', case when c.answered_at is null then 0 else greatest(1, round(extract(epoch from (c.ended_at - c.answered_at)))::integer) end);
  begin
    if c.kind = 'dm' then
      select p.user_id, p.state into v_other, v_st from private.call_people p where p.call_id = c.id and p.user_id <> c.started_by limit 1;
      if v_other is null then
        return;
      end if;
      v_data := v_data || jsonb_build_object('event', case when c.answered_at is not null then 'ended' when v_st = 'declined' then 'declined' when v_st = 'busy' and not private.presence_hidden(v_other) then 'busy' else 'missed' end);
      perform private.chat_system_line('dm', v_other, c.started_by, 'call', v_data);
    else
      select count(*) into v_n from private.call_people p where p.call_id = c.id and p.joined_at is not null;
      v_data := v_data || jsonb_build_object('event', case when c.answered_at is not null then 'ended' else 'missed' end, 'n', v_n);
      perform private.chat_system_line('group', c.group_id, c.started_by, 'call', v_data);
    end if;
  exception when others then
    raise warning 'call line not written for %: %', p_call, sqlerrm;
  end;
end;
$$;

create or replace function private.call_end(p_call uuid, p_at timestamptz default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
begin
  update private.calls c set ended_at = greatest(c.created_at, least(now(), coalesce(p_at, now()))) where c.id = p_call and c.ended_at is null;
  if not found then
    return;
  end if;
  update private.call_people p set state = case when p.state = 'ringing' then 'missed' else 'left' end,
    left_at = case when p.state = 'in' then coalesce(p.left_at, now()) else p.left_at end
  where p.call_id = p_call and p.state in ('ringing', 'in');
  for r in select p.user_id from private.call_people p where p.call_id = p_call loop
    perform private.call_tell(r.user_id, jsonb_build_object('t', 'call', 'e', 'end', 'c', p_call));
  end loop;
  perform private.call_ping(p_call);
  perform private.call_line(p_call);
end;
$$;

create or replace function private.call_tidy(p_call uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c private.calls%rowtype;
  v_other uuid;
  v_in integer;
  v_ring integer;
  v_last timestamptz;
begin
  select * into c from private.calls x where x.id = p_call for update;
  if not found or c.ended_at is not null then
    return;
  end if;
  update private.call_people p set state = 'missed' where p.call_id = p_call and p.state = 'ringing' and p.rang_at < now() - interval '40 seconds';
  update private.call_people p set state = 'offline' where p.call_id = p_call and p.state = 'ringing' and p.seen_at is null and p.rang_at < now() - interval '8 seconds' and not private.call_online(p.user_id) and not private.presence_hidden(p.user_id);
  update private.call_people p set state = 'left', left_at = p.seen_at where p.call_id = p_call and p.state = 'in' and p.seen_at < now() - interval '50 seconds';
  if c.kind = 'group' then
    update private.call_people p set state = case when p.state = 'in' then 'left' else 'missed' end, left_at = case when p.state = 'in' then now() else p.left_at end
    where p.call_id = p_call and p.state in ('in', 'ringing') and not private.is_staff(p.user_id)
      and not exists (select 1 from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = c.group_id and m.user_id = p.user_id);
    if found then
      perform private.call_ping(p_call);
    end if;
  end if;
  select count(*) filter (where p.state = 'in'), count(*) filter (where p.state = 'ringing'), max(coalesce(p.left_at, p.seen_at)) into v_in, v_ring, v_last
  from private.call_people p where p.call_id = p_call;
  if c.kind = 'dm' then
    select p.user_id into v_other from private.call_people p where p.call_id = p_call and p.user_id <> c.started_by limit 1;
    if v_in < 1 or (c.answered_at is not null and v_in < 2) or (c.answered_at is null and v_ring = 0)
      or v_other is null or private.blocked_between(c.started_by, v_other)
      or not (private.is_staff(c.started_by) or exists (select 1 from public.friends f where f.user_id = c.started_by and f.friend_id = v_other)) then
      perform private.call_end(p_call, case when v_in < 1 then v_last end);
    end if;
  elsif v_in < 1 or (c.answered_at is null and v_ring = 0) then
    perform private.call_end(p_call, case when v_in < 1 then v_last end);
  end if;
end;
$$;

create or replace function private.call_drop(p_uid uuid, p_keep uuid default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
begin
  for r in select p.call_id from private.call_people p join private.calls c on c.id = p.call_id
    where p.user_id = p_uid and p.state in ('in', 'ringing') and c.ended_at is null and c.id is distinct from p_keep loop
    update private.call_people p set state = case when p.state = 'in' then 'left' else 'declined' end, left_at = case when p.state = 'in' then now() else p.left_at end
    where p.call_id = r.call_id and p.user_id = p_uid;
    perform private.call_tidy(r.call_id);
    perform private.call_ping(r.call_id);
  end loop;
end;
$$;

create or replace function private.call_leads(p_call uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select case when c.kind <> 'group' then '{}'::uuid[] else coalesce((
    select array_agg(p.user_id order by p.user_id) from private.call_people p
    where p.call_id = c.id and p.state = 'in' and (
      p.user_id = c.started_by or private.is_staff(p.user_id)
      or exists (select 1 from public.chat_members m where m.group_id = c.group_id and m.user_id = p.user_id and m.role = 'admin')
      or (not exists (select 1 from private.call_people s where s.call_id = c.id and s.state = 'in' and not private.is_staff(s.user_id)
            and (s.user_id = c.started_by or exists (select 1 from public.chat_members m where m.group_id = c.group_id and m.user_id = s.user_id and m.role = 'admin')))
          and p.user_id = (select q.user_id from private.call_people q where q.call_id = c.id and q.state = 'in' and not private.is_staff(q.user_id)
            order by coalesce(q.in_at, q.joined_at), q.user_id limit 1)))), '{}'::uuid[]) end
  from private.calls c where c.id = p_call;
$$;

create or replace function private.call_view(p_call uuid, p_me uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'kind', c.kind, 'group', c.group_id, 'video', c.video, 'by', c.started_by,
    'at', c.created_at, 'answered', c.answered_at, 'ended', c.ended_at, 'now', now(),
    'me', m.state, 'rang', m.rang_at, 'cap', 8, 'sid', m.sid, 'lead', private.call_leads(c.id), 'mute_at', c.mute_at, 'mute_by', c.mute_by,
    'my', jsonb_build_object('in_at', m.in_at, 'muted_at', m.muted_at, 'muted_by', m.muted_by, 'stop_at', m.stop_at, 'stop_by', m.stop_by, 'out_at', m.out_at, 'out_by', m.out_by),
    'key', case when c.ended_at is null and m.state = 'in' then c.secret end,
    'with', case when c.kind = 'dm' then (select p.user_id from private.call_people p where p.call_id = c.id and p.user_id <> p_me limit 1) end,
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', p.user_id, 'state', p.state, 'ack', p.state = 'ringing' and p.seen_at is not null and not private.presence_hidden(p.user_id), 'hand', case when p.state = 'in' then p.hand_at end, 'staff', private.is_staff(p.user_id), 'username', pr.username, 'name', coalesce(nullif(btrim(pr.display_name), ''), pr.username)) order by p.joined_at nulls last, p.user_id)
      from private.call_people p left join public.profiles pr on pr.id = p.user_id where p.call_id = c.id and p.state <> 'skip'), '[]'::jsonb))
  from private.calls c join private.call_people m on m.call_id = c.id and m.user_id = p_me
  where c.id = p_call;
$$;

create or replace function private.call_staff_log(p_call uuid, p_group uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_g public.chat_groups%rowtype;
begin
  if v_me is null or p_call is null or p_group is null or not private.is_staff(v_me) or private.chat_in('group', p_group, v_me) then
    return;
  end if;
  if exists (select 1 from public.admin_log l where l.admin_id = v_me and l.action = 'join_group_call' and l.detail ->> 'call' = p_call::text) then
    return;
  end if;
  select * into v_g from public.chat_groups g where g.id = p_group;
  perform private.admin_log('join_group_call', v_g.created_by, jsonb_build_object('group', p_group, 'name', v_g.name, 'call', p_call));
end;
$$;

revoke all on function private.call_staff_log(uuid, uuid) from public, anon, authenticated;

create or replace function public.call_start(p_kind text, p_id uuid, p_video boolean default false, p_sid text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_call uuid;
  v_key text;
  v_live uuid;
  v_ids uuid[];
  v_t uuid;
  v_n integer := 0;
  v_sent boolean;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if private.call_locked(v_me) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  if coalesce(p_kind, '') not in ('dm', 'group') or p_id is null or p_id = v_me or coalesce(p_sid, 'x00000') !~ '^[a-z0-9]{6,40}$' then
    raise exception 'Bad call' using errcode = '22023';
  end if;
  perform private.rate_check('call_h', 80, interval '1 hour');
  if random() < 0.02 then
    delete from private.calls x where x.ended_at < now() - interval '30 days';
  end if;
  if p_kind = 'dm' then
    perform public.chat_call_targets('dm', p_id);
    if private.call_locked(p_id) or exists (select 1 from private.call_prefs x where x.user_id = p_id and x.who = 'nobody') then
      raise exception 'calls_off' using errcode = '42501';
    end if;
    perform private.rate_check('call', 6, interval '1 minute');
    perform private.rate_check('call_to', 3, interval '1 minute', 'call_to:' || v_me::text || ':' || p_id::text);
    perform private.call_drop(v_me);
    if private.is_staff(v_me) and not exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = p_id) then
      perform private.admin_log('call_dm', p_id, jsonb_build_object('video', coalesce(p_video, false)));
    end if;
    insert into private.calls (kind, started_by, video) values ('dm', v_me, coalesce(p_video, false)) returning id, secret into v_call, v_key;
    insert into private.call_people (call_id, user_id, state, sid, joined_at, seen_at) values (v_call, v_me, 'in', p_sid, now(), now());
    if private.call_busy(p_id, v_call) and not private.presence_hidden(p_id) then
      insert into private.call_people (call_id, user_id, state, rang_at) values (v_call, p_id, 'busy', now());
      perform private.call_end(v_call);
      return jsonb_build_object('id', v_call, 'state', 'busy');
    end if;
    insert into private.call_people (call_id, user_id, state, rang_at) values (v_call, p_id, 'ringing', now());
    v_sent := private.call_tell(p_id, jsonb_build_object('t', 'call', 'e', 'ring', 'c', v_call));
    return jsonb_build_object('id', v_call, 'key', v_key, 'state', 'ringing', 'sent', v_sent, 'n', 1, 'off', not private.call_online(p_id) and not private.presence_hidden(p_id));
  end if;
  select coalesce(array_agg(x), '{}'::uuid[]) into v_ids from public.chat_call_targets('group', p_id) as x;
  select c.id into v_live from private.calls c where c.kind = 'group' and c.group_id = p_id and c.ended_at is null order by c.created_at desc limit 1;
  if v_live is not null then
    perform private.call_tidy(v_live);
    if exists (select 1 from private.calls c where c.id = v_live and c.ended_at is null) then
      return jsonb_build_object('id', v_live, 'state', 'join');
    end if;
  end if;
  perform private.rate_check('call', 6, interval '1 minute');
  perform private.rate_check('call_to', 3, interval '1 minute', 'call_to:' || v_me::text || ':' || p_id::text);
  perform private.call_drop(v_me);
  insert into private.calls (kind, group_id, started_by, video) values ('group', p_id, v_me, coalesce(p_video, false)) returning id, secret into v_call, v_key;
  insert into private.call_people (call_id, user_id, state, sid, joined_at, seen_at) values (v_call, v_me, 'in', p_sid, now(), now());
  perform private.call_staff_log(v_call, p_id);
  foreach v_t in array v_ids loop
    continue when v_t is null or v_t = v_me or private.blocked_between(v_me, v_t);
    if private.call_locked(v_t) or exists (select 1 from private.call_prefs x where x.user_id = v_t and x.who = 'nobody') then
      insert into private.call_people (call_id, user_id, state) values (v_call, v_t, 'skip') on conflict do nothing;
      perform private.call_tell(v_t, jsonb_build_object('t', 'call', 'e', 'live', 'c', v_call, 'g', p_id));
    elsif private.call_busy(v_t, v_call) and not private.presence_hidden(v_t) then
      insert into private.call_people (call_id, user_id, state, rang_at) values (v_call, v_t, 'busy', now()) on conflict do nothing;
      perform private.call_tell(v_t, jsonb_build_object('t', 'call', 'e', 'live', 'c', v_call, 'g', p_id));
    else
      insert into private.call_people (call_id, user_id, state, rang_at) values (v_call, v_t, 'ringing', now()) on conflict do nothing;
      perform private.call_tell(v_t, jsonb_build_object('t', 'call', 'e', 'ring', 'c', v_call, 'g', p_id));
      v_n := v_n + 1;
    end if;
  end loop;
  if v_n = 0 then
    perform private.call_end(v_call);
    return jsonb_build_object('id', v_call, 'state', 'nobody');
  end if;
  return jsonb_build_object('id', v_call, 'key', v_key, 'state', 'ringing', 'n', v_n);
end;
$$;

create or replace function public.call_get(p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_n integer;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_id is null or not exists (select 1 from private.call_people p where p.call_id = p_id and p.user_id = v_me) then
    raise exception 'no_call' using errcode = '42501';
  end if;
  update private.call_people p set seen_at = now() where p.call_id = p_id and p.user_id = v_me and p.state = 'ringing' and p.seen_at is null;
  get diagnostics v_n = row_count;
  perform private.call_tidy(p_id);
  if v_n > 0 and not private.presence_hidden(v_me) then
    perform private.call_ping(p_id);
  end if;
  return private.call_view(p_id, v_me);
end;
$$;

create or replace function public.call_answer(p_id uuid, p_sid text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  c private.calls%rowtype;
  v_st text;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if private.call_locked(v_me) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  if p_id is null or coalesce(p_sid, 'x00000') !~ '^[a-z0-9]{6,40}$' then
    raise exception 'Bad call' using errcode = '22023';
  end if;
  perform private.call_tidy(p_id);
  select * into c from private.calls x where x.id = p_id for update;
  if not found then
    raise exception 'no_call' using errcode = '42501';
  end if;
  select p.state into v_st from private.call_people p where p.call_id = p_id and p.user_id = v_me;
  if c.kind = 'dm' then
    if v_st is null or v_st not in ('ringing', 'in') then
      raise exception 'no_call' using errcode = '42501';
    end if;
  else
    perform public.chat_call_targets('group', c.group_id);
  end if;
  if c.ended_at is not null then
    raise exception 'call_ended' using errcode = '55000';
  end if;
  if v_st = 'removed' and exists (select 1 from private.call_people p where p.call_id = p_id and p.user_id = v_me and p.out_at > now() - interval '5 minutes') then
    raise exception 'call_removed' using errcode = '42501';
  end if;
  if not private.is_staff(v_me) and (select count(*) from private.call_people p where p.call_id = p_id and p.state = 'in' and p.user_id <> v_me and p.seen_at > now() - interval '50 seconds') >= 8 then
    raise exception 'call_full' using errcode = '53400';
  end if;
  if c.kind = 'group' and not private.is_staff(v_me) and exists (select 1 from private.call_people p where p.call_id = p_id and p.state = 'in' and p.user_id <> v_me and private.blocked_between(v_me, p.user_id)) then
    raise exception 'call_blocked' using errcode = '42501';
  end if;
  perform private.call_drop(v_me, p_id);
  insert into private.call_people as p (call_id, user_id, state, sid, joined_at, seen_at, in_at) values (p_id, v_me, 'in', p_sid, now(), now(), now())
    on conflict (call_id, user_id) do update set state = 'in', sid = excluded.sid, joined_at = coalesce(p.joined_at, now()), seen_at = now(), left_at = null,
      in_at = case when p.state = 'in' then coalesce(p.in_at, now()) else now() end, hand_at = case when p.state = 'in' then p.hand_at end;
  if v_me <> c.started_by then
    update private.calls x set answered_at = coalesce(x.answered_at, now()) where x.id = p_id;
  end if;
  if c.kind = 'group' then
    perform private.call_staff_log(p_id, c.group_id);
  end if;
  perform private.call_tell(v_me, jsonb_build_object('t', 'call', 'e', 'here', 'c', p_id, 'sid', p_sid));
  perform private.call_ping(p_id);
  return private.call_view(p_id, v_me);
end;
$$;

create or replace function public.call_decline(p_id uuid, p_timeout boolean default false)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  c private.calls%rowtype;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if coalesce(p_timeout, false) and private.presence_hidden(v_me) then
    if exists (select 1 from private.call_people p where p.call_id = p_id and p.user_id = v_me and p.state = 'ringing') then
      perform private.call_tell(v_me, jsonb_build_object('t', 'call', 'e', 'stop', 'c', p_id));
      return true;
    end if;
    return false;
  end if;
  update private.call_people p set state = case when coalesce(p_timeout, false) then 'missed' else 'declined' end
  where p.call_id = p_id and p.user_id = v_me and p.state = 'ringing';
  if not found then
    return false;
  end if;
  select * into c from private.calls x where x.id = p_id;
  perform private.call_tell(v_me, jsonb_build_object('t', 'call', 'e', 'stop', 'c', p_id));
  if c.kind = 'dm' then
    perform private.call_tell(c.started_by, jsonb_build_object('t', 'call', 'e', case when coalesce(p_timeout, false) then 'noanswer' else 'declined' end, 'c', p_id));
  end if;
  perform private.call_tidy(p_id);
  perform private.call_ping(p_id);
  return true;
end;
$$;

create or replace function public.call_leave(p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  c private.calls%rowtype;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  update private.call_people p set state = 'left', left_at = now(), hand_at = null where p.call_id = p_id and p.user_id = v_me and p.state = 'in';
  if found then
    perform private.call_tidy(p_id);
    perform private.call_ping(p_id);
  end if;
  select * into c from private.calls x where x.id = p_id;
  if not found or not exists (select 1 from private.call_people p where p.call_id = p_id and p.user_id = v_me) then
    return jsonb_build_object('ended', true);
  end if;
  return jsonb_build_object('ended', c.ended_at is not null, 'secs', case when c.answered_at is null then 0 else round(extract(epoch from (coalesce(c.ended_at, now()) - c.answered_at)))::integer end);
end;
$$;

create or replace function public.call_beat(p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from private.call_people p where p.call_id = p_id and p.user_id = v_me) then
    return jsonb_build_object('ended', true);
  end if;
  if private.over('cb:' || v_me::text, date_trunc('minute', now()), 20) then
    return jsonb_build_object('busy', true);
  end if;
  update private.call_people p set seen_at = now() where p.call_id = p_id and p.user_id = v_me and p.state = 'in';
  if private.call_locked(v_me) then
    update private.call_people p set state = 'left', left_at = now() where p.call_id = p_id and p.user_id = v_me and p.state = 'in';
  end if;
  perform private.call_tidy(p_id);
  return private.call_view(p_id, v_me) - 'key';
end;
$$;

create or replace function public.call_active(p_kind text, p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_call uuid;
begin
  if v_me is null or p_id is null then
    return null;
  end if;
  if p_kind = 'group' then
    perform public.chat_call_targets('group', p_id);
    select c.id into v_call from private.calls c where c.kind = 'group' and c.group_id = p_id and c.ended_at is null order by c.created_at desc limit 1;
  elsif p_kind = 'dm' then
    select c.id into v_call from private.calls c
    join private.call_people a on a.call_id = c.id and a.user_id = v_me
    join private.call_people b on b.call_id = c.id and b.user_id = p_id
    where c.kind = 'dm' and c.ended_at is null order by c.created_at desc limit 1;
  else
    return null;
  end if;
  if v_call is null then
    return null;
  end if;
  perform private.call_tidy(v_call);
  if not exists (select 1 from private.calls c where c.id = v_call and c.ended_at is null) then
    return null;
  end if;
  return (select jsonb_build_object('id', c.id, 'video', c.video, 'by', c.started_by, 'at', c.created_at, 'answered', c.answered_at,
    'in', coalesce((select jsonb_agg(p.user_id order by p.joined_at) from private.call_people p where p.call_id = c.id and p.state = 'in'), '[]'::jsonb),
    'me', (select p.state from private.call_people p where p.call_id = c.id and p.user_id = v_me))
    from private.calls c where c.id = v_call);
end;
$$;

create or replace function public.call_hello()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    return null;
  end if;
  return jsonb_build_object(
    'who', coalesce((select x.who from private.call_prefs x where x.user_id = v_me), 'friends'),
    'ring', coalesce((select jsonb_agg(p.call_id) from private.call_people p join private.calls c on c.id = p.call_id
      where p.user_id = v_me and p.state = 'ringing' and p.rang_at > now() - interval '35 seconds' and c.ended_at is null), '[]'::jsonb));
end;
$$;

create or replace function public.call_pref_set(p_who text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_who text := lower(btrim(coalesce(p_who, '')));
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if v_who not in ('friends', 'nobody') then
    raise exception 'Bad setting' using errcode = '22023';
  end if;
  perform private.rate_check('call_pref', 30, interval '1 hour');
  insert into private.call_prefs as x (user_id, who, updated_at) values (v_me, v_who, now())
    on conflict (user_id) do update set who = excluded.who, updated_at = now();
  return v_who;
end;
$$;

revoke all on function private.call_locked(uuid) from public, anon, authenticated;
revoke all on function private.call_online(uuid) from public, anon, authenticated;
revoke all on function private.call_busy(uuid, uuid) from public, anon, authenticated;
revoke all on function private.call_tell(uuid, jsonb) from public, anon, authenticated;
revoke all on function private.call_ping(uuid) from public, anon, authenticated;
revoke all on function private.call_rekey(uuid) from public, anon, authenticated;
revoke all on function private.call_topic_ok(uuid, text) from public, anon, authenticated;
revoke all on function private.call_line(uuid) from public, anon, authenticated;
revoke all on function private.call_end(uuid, timestamptz) from public, anon, authenticated;
revoke all on function private.call_tidy(uuid) from public, anon, authenticated;
revoke all on function private.call_drop(uuid, uuid) from public, anon, authenticated;
revoke all on function private.call_view(uuid, uuid) from public, anon, authenticated;
revoke all on function private.call_leads(uuid) from public, anon, authenticated;
revoke all on function public.call_start(text, uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.call_get(uuid) from public, anon, authenticated;
revoke all on function public.call_answer(uuid, text) from public, anon, authenticated;
revoke all on function public.call_decline(uuid, boolean) from public, anon, authenticated;
revoke all on function public.call_leave(uuid) from public, anon, authenticated;
revoke all on function public.call_beat(uuid) from public, anon, authenticated;
revoke all on function public.call_active(text, uuid) from public, anon, authenticated;
revoke all on function public.call_hello() from public, anon, authenticated;
revoke all on function public.call_pref_set(text) from public, anon, authenticated;
grant execute on function public.call_start(text, uuid, boolean, text) to authenticated;
grant execute on function public.call_get(uuid) to authenticated;
grant execute on function public.call_answer(uuid, text) to authenticated;
grant execute on function public.call_decline(uuid, boolean) to authenticated;
grant execute on function public.call_leave(uuid) to authenticated;
grant execute on function public.call_beat(uuid) to authenticated;
grant execute on function public.call_active(text, uuid) to authenticated;
grant execute on function public.call_hello() to authenticated;
grant execute on function public.call_pref_set(text) to authenticated;
notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-11-13 Sign-in and account security (Part 10.3 to 10.7)
-- ============================================================================
create or replace function public.login_gate(p_login text, p_ip text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_key text := lower(btrim(coalesce(p_login, '')));
  v_ip inet := private.to_inet(p_ip);
  v_h text := private.ip_hash(nullif(btrim(coalesce(p_ip, '')), ''));
  v_n integer;
  v_email text;
begin
  if coalesce(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'role', '') <> 'service_role' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if v_key !~ '^[a-z0-9_.]{3,20}$' then
    return null;
  end if;
  if v_ip is not null and exists (select 1 from private.ip_bans b where b.lifted_at is null and (b.until is null or b.until > now()) and v_ip <<= b.net) then
    raise exception 'Access blocked' using errcode = '42501', detail = jsonb_build_object('kind', 'ip')::text;
  end if;
  insert into private.analytics_rate as r (k, w, n) values ('lg:' || v_key, date_trunc('hour', now()) + floor(extract(minute from now()) / 15) * interval '15 minutes', 1)
    on conflict (k, w) do update set n = r.n + 1
    returning r.n into v_n;
  if v_n > 6 then
    raise exception 'Too many attempts' using errcode = '54000';
  end if;
  if v_h is not null then
    insert into private.analytics_rate as r (k, w, n) values ('lgi:' || v_h, date_trunc('hour', now()), 1)
      on conflict (k, w) do update set n = r.n + 1
      returning r.n into v_n;
    if v_n > 30 then
      raise exception 'Too many attempts' using errcode = '54000';
    end if;
  end if;
  select u.email into v_email
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.username) = v_key and u.deleted_at is null and coalesce(u.encrypted_password, '') <> '';
  return v_email;
end;
$$;
revoke all on function public.login_gate(text, text) from public, anon, authenticated;
grant execute on function public.login_gate(text, text) to service_role;

revoke all on function public.login_email(text, text) from public, anon, authenticated;
grant execute on function public.login_email(text, text) to anon, authenticated;

create or replace function private.test_account_nopw()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.password := '';
  return new;
end;
$$;
revoke all on function private.test_account_nopw() from public, anon, authenticated;
drop trigger if exists test_account_nopw on public.test_accounts;
create trigger test_account_nopw before insert or update of password on public.test_accounts
  for each row when (new.password is distinct from '') execute function private.test_account_nopw();

-- ============================================================================
-- 2026-12-06 Username rules and name filter (4 to 20 characters, reserved staff names, bad words in six languages)
-- The word lists are the private.name_seed lines at the end of this section: add a word to the right line and run
-- this file again. bad = never allowed; reserved = imitates staff or the site (staff may still use it); allow = innocent
-- words that contain a listed word. any = anywhere in a name; edge = a whole word or the start or end of a word;
-- word = a whole word only; full = the whole name only. Plain letters are enough: capitals, accents, look-alike
-- letters, leetspeak, repeated letters and separators are handled by the filter.
-- 2026-12-07: digits at the end of a name or between separators are a number. They are read as letters only for a
-- word that starts at the start of the name or of a part after a separator (sh_17 and a55 are refused, josh_17 and
-- lisa55 are not). Digits between letters (sh1t) are always read as letters.
-- ============================================================================
create table if not exists private.name_words (
  kind text not null,
  word text not null,
  mode text not null,
  lang text,
  primary key (kind, word)
);
alter table private.name_words drop constraint if exists name_words_kind_check;
alter table private.name_words add constraint name_words_kind_check check (kind in ('bad', 'reserved', 'allow'));
alter table private.name_words drop constraint if exists name_words_word_check;
alter table private.name_words add constraint name_words_word_check check (word ~ '^[a-z]{2,40}$');
alter table private.name_words drop constraint if exists name_words_mode_check;
alter table private.name_words add constraint name_words_mode_check check (mode in ('any', 'edge', 'word', 'full'));
alter table private.name_words enable row level security;
revoke all on table private.name_words from public, anon, authenticated;

create table if not exists private.name_rules_cache (
  id integer primary key default 1,
  v text not null,
  rules jsonb not null,
  at timestamptz not null default now()
);
alter table private.name_rules_cache drop constraint if exists name_rules_cache_id_check;
alter table private.name_rules_cache add constraint name_rules_cache_id_check check (id = 1);
alter table private.name_rules_cache enable row level security;
revoke all on table private.name_rules_cache from public, anon, authenticated;

create or replace function private.name_maps()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'look', jsonb_build_array(
      'авгдеёкмнопрстухшщъьіїјѕԁӏүһԝАВГЕЁКМНОПРСТУХШЩЪЬІЇЈЅҮҺӀαβγδεζηθικμνοπρστυχωςΑΒΕΖΗΙΚΜΝΟΡΣΤΥΧøØđĐłŁıħĦŧŦŋŊɑɩʀƒðÐĸȷɡɢʜɪʟɴʏᴀʙᴄᴅᴇᴊᴋᴍᴏᴘᴛᴜᴠᴡᴢꜰꜱ',
      'abrdeekmhonpctyxwwbbiijsdlyhwabreekmhonpctyxwwbbiijsyhlabydeznoikuvonpotuxwoabezhikmnopotyxooddllihhttnnairfddkjgghilnyabcdejkmoptuvwzfs'),
    'leet', jsonb_build_array('013456789@$!|+€¡', 'oieasgtbgasiitei', 'oleasgtbgaslltel'));
$$;

create or replace function private.name_skel(p_text text, p_v integer)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  m jsonb := private.name_maps();
  v_lf text := m -> 'leet' ->> 0;
  v_li text := m -> 'leet' ->> 1;
  v_ll text := m -> 'leet' ->> 2;
  v_in boolean;
  v_num boolean;
  t text := left(coalesce(p_text, ''), 200);
  r text := '';
  n integer;
  i integer := 1;
  j integer;
  c text;
begin
  t := lower(regexp_replace(normalize(normalize(t, NFKC), NFD), '[\u0300-\u036f]', '', 'g'));
  t := replace(replace(replace(replace(replace(replace(replace(replace(t, 'ß', 'ss'), 'ẞ', 'ss'), 'æ', 'ae'), 'Æ', 'ae'), 'œ', 'oe'), 'Œ', 'oe'), 'þ', 'th'), 'Þ', 'th');
  t := translate(t, m -> 'look' ->> 0, m -> 'look' ->> 1);
  n := char_length(t);
  if p_v = 3 then
    r := t;
  else
    while i <= n loop
      c := substr(t, i, 1);
      if strpos(v_lf, c) > 0 then
        j := i;
        while j < n and strpos(v_lf, substr(t, j + 1, 1)) > 0 loop
          j := j + 1;
        end loop;
        v_in := i > 1 and j < n and substr(t, i - 1, 1) ~ '[a-z]' and substr(t, j + 1, 1) ~ '[a-z]';
        v_num := p_v in (1, 2) and substr(t, i, j - i + 1) ~ '^[0-9]+$' and (j = n or substr(t, j + 1, 1) !~ '[a-z]');
        if (v_in or j - i < 2) and not v_num then
          r := r || translate(substr(t, i, j - i + 1), v_lf, case when p_v in (2, 5) and v_in then v_ll else v_li end);
        else
          r := r || '_';
        end if;
        i := j + 1;
      else
        r := r || c;
        i := i + 1;
      end if;
    end loop;
  end if;
  return btrim(regexp_replace(r, '[^a-z]+', '_', 'g'), '_');
end;
$$;

create or replace function private.name_pat(p_word text)
returns text
language sql
immutable
set search_path = ''
as $$
  select string_agg(case when i < char_length(p_word) then c || '[_' || c || ']*' else c || '+' end, '' order by i)
  from (select i, substr(p_word, i, 1) as c from generate_series(1, char_length(p_word)) as i) x;
$$;

create or replace function private.name_build()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_rules jsonb := private.name_maps() || jsonb_build_object('min', 4, 'max', 20);
  v_kind text;
  v_mode text;
  v_alt text;
  v_parts text[];
  v_start text[];
begin
  foreach v_kind in array array['bad', 'reserved'] loop
    v_parts := '{}';
    v_start := '{}';
    foreach v_mode in array array['any', 'edge', 'word', 'full'] loop
      select string_agg(private.name_pat(w.word), '|' order by char_length(w.word) desc, w.word) into v_alt
      from private.name_words w where w.kind = v_kind and w.mode = v_mode;
      if v_alt is not null then
        v_parts := v_parts || case v_mode
          when 'any' then '(' || v_alt || ')'
          when 'edge' then '(^|_)(' || v_alt || ')|(' || v_alt || ')(_|$)'
          when 'word' then '(^|_)(' || v_alt || ')(_|$)'
          else '^(' || v_alt || ')$' end;
        v_start := v_start || case v_mode
          when 'word' then '(^|_)(' || v_alt || ')(_|$)'
          when 'full' then '^(' || v_alt || ')$'
          else '(^|_)(' || v_alt || ')' end;
      end if;
    end loop;
    v_rules := v_rules || jsonb_build_object(v_kind, coalesce(array_to_string(v_parts, '|'), ''), v_kind || '_s', coalesce(array_to_string(v_start, '|'), ''));
  end loop;
  select string_agg(private.name_pat(w.word), '|' order by char_length(w.word) desc, w.word) into v_alt
  from private.name_words w where w.kind = 'allow';
  v_rules := v_rules || jsonb_build_object('allow', coalesce(v_alt, ''));
  insert into private.name_rules_cache (id, v, rules, at) values (1, left(md5(v_rules::text), 12), v_rules, now())
    on conflict (id) do update set v = excluded.v, rules = excluded.rules, at = excluded.at;
end;
$$;

create or replace function private.name_words_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.name_build();
  return null;
end;
$$;
drop trigger if exists name_words_changed on private.name_words;
create trigger name_words_changed after insert or update or delete or truncate on private.name_words
  for each statement execute function private.name_words_changed();

create or replace function private.name_seed(p_lines text[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_bad text;
  v_n integer;
begin
  create temp table if not exists name_seed_rows (kind text, mode text, lang text, word text, src text) on commit drop;
  truncate name_seed_rows;
  insert into name_seed_rows (kind, mode, lang, word, src)
  select h.kind, case when h.kind = 'allow' then 'any' else h.mode end, h.lang, private.name_skel(t, 3), t
  from (
    select split_part(hd, ' ', 1) as kind,
      case when split_part(hd, ' ', 1) = 'allow' then 'any' else split_part(hd, ' ', 2) end as mode,
      case when split_part(hd, ' ', 1) = 'allow' then split_part(hd, ' ', 2) else split_part(hd, ' ', 3) end as lang,
      body
    from (select regexp_replace(btrim(split_part(x, ':', 1)), '\s+', ' ', 'g') as hd, split_part(x, ':', 2) as body from unnest(p_lines) as x) l
  ) h
  cross join lateral regexp_split_to_table(btrim(h.body), '\s+') as t
  where t <> '';
  select string_agg(r.src, ', ') into v_bad from name_seed_rows r
  where r.kind not in ('bad', 'reserved', 'allow') or r.mode not in ('any', 'edge', 'word', 'full') or r.word !~ '^[a-z]{2,40}$';
  if v_bad is not null then
    raise exception 'Name word list: cannot read %', v_bad using errcode = '22023';
  end if;
  delete from private.name_words w where not exists (select 1 from name_seed_rows r where r.kind = w.kind and r.word = w.word);
  insert into private.name_words (kind, word, mode, lang)
  select distinct on (r.kind, r.word) r.kind, r.word, r.mode, r.lang from name_seed_rows r order by r.kind, r.word, r.mode
  on conflict (kind, word) do update set mode = excluded.mode, lang = excluded.lang
    where private.name_words.mode is distinct from excluded.mode or private.name_words.lang is distinct from excluded.lang;
  select count(*) into v_n from private.name_words;
  perform private.name_build();
  return v_n;
end;
$$;

create or replace function private.name_hit(p_text text, p_kind text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r jsonb := (select c.rules from private.name_rules_cache c where c.id = 1);
  v_rx text := r ->> p_kind;
  v_rs text := coalesce(r ->> (p_kind || '_s'), '');
  v_al text := coalesce(r ->> 'allow', '');
  s text;
  v integer;
begin
  if coalesce(v_rx, '') = '' or coalesce(p_text, '') = '' then
    return false;
  end if;
  for v in 1..5 loop
    if v > 3 and (v_rs = '' or normalize(left(p_text, 200), NFKC) !~ '[0-9]') then
      exit;
    end if;
    s := private.name_skel(p_text, v);
    if v_al <> '' then
      s := regexp_replace(s, v_al, case when v > 3 then '-' else '_' end, 'g');
    end if;
    if s ~ (case when v > 3 then v_rs else v_rx end) then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

create or replace function public.name_clean(p_text text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not private.name_hit(p_text, 'bad');
$$;

create or replace function public.name_rules()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select c.rules || jsonb_build_object('v', c.v) from private.name_rules_cache c where c.id = 1;
$$;

create or replace function private.name_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_staff(auth.uid())
    or coalesce(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'role', '') = 'service_role'
    or (auth.uid() is null and session_user in ('postgres', 'supabase_admin'));
$$;

create or replace function private.username_issue(p_name text, p_staff boolean default false)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_name is null or char_length(p_name) < 4 then
    return 'short';
  end if;
  if char_length(p_name) > 20 then
    return 'long';
  end if;
  if p_name !~ '^[a-z0-9_.]+$' or p_name ~ '^\.|\.$|\.\.' then
    return 'chars';
  end if;
  if private.name_hit(p_name, 'bad') then
    return 'bad';
  end if;
  if not coalesce(p_staff, false) and private.name_hit(p_name, 'reserved') then
    return 'reserved';
  end if;
  return null;
end;
$$;

create or replace function private.username_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_why text;
begin
  if new.username is null or (tg_op = 'UPDATE' and new.username is not distinct from old.username) then
    return new;
  end if;
  v_why := private.username_issue(new.username, private.name_staff());
  if v_why is not null then
    raise exception 'Username not allowed' using errcode = '23514', hint = case when v_why in ('bad', 'reserved') then 'not_allowed' else v_why end;
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_username_guard on public.profiles;
create trigger profiles_username_guard before insert or update of username on public.profiles
  for each row execute function private.username_guard();

create or replace function private.username_ideas(p_name text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_b text := left(btrim(regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9_]+', '_', 'g'), '_'), 14);
  v_out text[] := '{}';
  v_c text;
begin
  if char_length(v_b) < 2 then
    v_b := 'player';
  end if;
  foreach v_c in array array[
    v_b || (10 + floor(random() * 90))::int, v_b || '_' || (10 + floor(random() * 90))::int, v_b || (100 + floor(random() * 900))::int,
    v_b || '.' || (1 + floor(random() * 9))::int, left(v_b, 13) || '_gg', 'the_' || left(v_b, 12), 'its_' || left(v_b, 12), v_b || '_x',
    v_b || (1000 + floor(random() * 9000))::int, 'real_' || left(v_b, 11)] loop
    if char_length(v_c) between 4 and 20 and v_c <> all (v_out) and private.username_issue(v_c, false) is null
      and not exists (select 1 from public.profiles p where lower(p.username) = v_c) then
      v_out := v_out || v_c;
    end if;
    exit when cardinality(v_out) >= 4;
  end loop;
  return to_jsonb(v_out);
end;
$$;

create or replace function public.username_check(p_name text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := left(regexp_replace(lower(btrim(coalesce(p_name, ''))), '^@', ''), 40);
  v_why text;
begin
  perform private.rate_check('username_check', case when v_uid is null then 240 else 60 end, interval '1 minute');
  perform private.rate_check('username_check_h', case when v_uid is null then 2400 else 600 end, interval '1 hour');
  v_why := private.username_issue(v_name, private.is_staff(v_uid));
  if v_why is null and v_uid is not null and exists (select 1 from public.profiles p where p.id = v_uid and p.username = v_name) then
    v_why := 'same';
  end if;
  if v_why is null and exists (select 1 from public.profiles p where lower(p.username) = v_name and p.id is distinct from v_uid) then
    v_why := 'taken';
  end if;
  return jsonb_build_object('name', v_name,
    'state', case when v_why is null then 'ok' when v_why in ('bad', 'reserved') then 'not_allowed' else v_why end,
    'suggest', case when v_why = 'taken' then private.username_ideas(v_name) else '[]'::jsonb end);
end;
$$;

create or replace function public.admin_username_problems()
returns table (id uuid, username text, role text, created_at timestamptz, last_seen timestamptz, reason text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  return query
    select p.id, p.username, coalesce(p.role, 'user'), p.created_at, p.last_seen, x.why
    from public.profiles p
    join auth.users u on u.id = p.id
    cross join lateral (select case
      when private.name_hit(p.username, 'bad') then 'bad'
      when coalesce(p.role, 'user') = 'user' and private.name_hit(p.username, 'reserved') then 'reserved'
      when char_length(p.username) < 4 then 'short'
      when p.username !~ '^[a-z0-9_.]+$' or p.username ~ '^\.|\.$|\.\.' then 'chars'
    end as why) x
    where p.username is not null and u.deleted_at is null and x.why is not null
    order by case x.why when 'bad' then 0 when 'reserved' then 1 else 2 end, p.created_at desc
    limit 500;
end;
$$;

revoke all on function private.name_maps() from public, anon, authenticated;
revoke all on function private.name_skel(text, integer) from public, anon, authenticated;
revoke all on function private.name_pat(text) from public, anon, authenticated;
revoke all on function private.name_build() from public, anon, authenticated;
revoke all on function private.name_words_changed() from public, anon, authenticated;
revoke all on function private.name_seed(text[]) from public, anon, authenticated;
revoke all on function private.name_hit(text, text) from public, anon, authenticated;
revoke all on function private.name_staff() from public, anon, authenticated;
revoke all on function private.username_issue(text, boolean) from public, anon, authenticated;
revoke all on function private.username_guard() from public, anon, authenticated;
revoke all on function private.username_ideas(text) from public, anon, authenticated;
revoke all on function public.name_clean(text) from public, anon, authenticated;
revoke all on function public.name_rules() from public, anon, authenticated;
revoke all on function public.username_check(text) from public, anon, authenticated;
revoke all on function public.admin_username_problems() from public, anon, authenticated;
grant execute on function public.name_clean(text) to anon, authenticated;
grant execute on function public.name_rules() to anon, authenticated;
grant execute on function public.username_check(text) to anon, authenticated;
grant execute on function public.admin_username_problems() to authenticated;

do $$
begin
  perform private.name_seed(array[
    'bad any en: fuck fuk fck fvck phuck shit cunt nigg nlgg faggot whore slut bitch biatch bastard cock pussy penis vagina dildo porn jizz jism blowjob handjob rimjob orgasm milf hentai asshole arsehole bollock wank skank tranny rapist pedophil pedofil paedo wetback raghead towelhead hitler siegheil whitepower killyourself titty titties boobies erection onlyfans',
    'bad edge en: ass arse cum anal sex rape dick boob tits clit nude horny boner orgy prick crap piss douche pedo moron idiot stupid scum fuq niga fag nazi retard spaz gook chink dyke beaner spunk sperm twat',
    'bad word en: tit thot hoe hoes anus kkk coon spic kike paki kys nig semen',
    'bad any fr: putain merde salop salaud connard connass conass encul niquer niquez niquetamere tarlouz tarlouse gouine bougnoul bamboula batard enfoire branleu branlette foutre trouduc couill nichon youpin petasse',
    'bad edge fr: pute pede tapette negre abruti debile cretin chatte teub',
    'bad word fr: nique ntm fdp pd cul',
    'bad any es: mierda cabron pendej joder jodete jodid maricon culero chinga gilipolla malparid sudaca negrata follar pelotud',
    'bad edge es: puta puto verga polla marica zorra perra subnormal tetas boludo estupid imbecil',
    'bad word es: cono culo teta chocho pene',
    'bad any de: scheis arschloch fotze ficken wichser hurensohn schlampe nutte schwuchtel kanake neger missgeburt titten muschi bumsen wixer',
    'bad edge de: arsch fick hure spast pimmel wichs',
    'bad any it: cazz minchia stronz fanculo merda puttan zoccola froci ricchion coglion porcodio dioporco porcamadonna mignott pompino incul bocchinar culattone',
    'bad edge it: figa sesso',
    'bad word it: fica troia',
    'bad any pt: caralh foda foder fodid buceta viado paneleir sapatao arrombad piroc piroqu xoxot punhet cabrao cuzao',
    'bad edge pt: porra otario babaca corno',
    'bad word pt: pica',
    'reserved any: admin adrnin admln moderator moderador moderateur moderatore gameplay official',
    'reserved edge: owner staff support system officiel oficial ufficiale offiziell founder',
    'reserved word: mod mods',
    'reserved full: root help null undefined guest anonymous everyone nobody',
    'allow en: scunthorpe class glass grass brass bass pass mass lass sass crass amass compass harass embarrass embarass morass carcass cutlass bypass trespass surpass encompass canvass strass cass hass',
    'allow en: assassin assist assess asset assum assault assembl assign assoc assort assur assert assam assad assay assim assez assiet assail assent assimil asson assuag assize assis assen assunt assyri assange',
    'allow en: shitake shiitake shiite shitzu ashita ishita oshita ushita eshita snigg niggl niigata nigam zuniga pussycat pussywillow penistone therap fuku fuqua milford swank mood cull booby bonner rapper rapped gyorgy cummerbund ygook egook assin assasin aishite choochoo speedo oxymoron moroni nudel cocker cumquat deusex',
    'allow en: cockpit cocktail cockatoo cockatiel cockroach cockerel cockney cockle cocky cocked cocking cockeyed cockfight cockamamie cockerham cockrell cockcroft cockburn peacock hancock woodcock shuttlecock hitchcock babcock alcock adcock aycock laycock leacock glasscock hathcock heacock moorcock pitcock pocock wilcock haycock poppycock weathercock gamecock stopcock',
    'allow en: cumul cumbia cumber cumin cumbr cument circum cucum acum vacuum talcum locum modicum capsicum practicum tecum mecum cumple cumpl cumpr analy analis analog analg canal banal kanal artisanal annal arsen parse sparse coarse hoarse hearse rehears',
    'allow en: essex sussex wessex middlesex sexta sexto sextant sextet sexton sextus unisex intersex grape drape scrape crape rapeseed dickson dickens dicken dickinson dickey dicker dickman burdick reddick roddick riddick booboo clitheroe thorny georgy porgy prickl prickett scrap crapaud crappie pissarro',
    'allow en: torpedo pedomet faggio fagott fagan fagund ashkenaz nazion nazir nazim retardant retardo spazio vandyke gobbled badminton padmini downer browner homeowner landowner shipowner towner stafford flagstaff distaff staffan erstaff grindstaff wagstaff supporter supportiv ecosystem filesystem subsystem systemat systemic unofficial',
    'allow fr: disput depute reput ampute imput comput putter putout putativ caputo maputo centipede millipede impede stampede pedest peder chatter chatted salopette merdeka emmerdale enculturat chure negret putois pornic',
    'allow es: diput vergara pollack pollak pollard pollai pollastr maricarmen perrault porras',
    'allow de: marsch barsch fickle nutter schwarzenegger negeri muschio',
    'allow it: penne cazzuol inculc incult fodera fodder viadott figaro possess sessoe unicorno cornou puttanesca scazzott stronzio'
  ]);
end;
$$;

-- ============================================================================
-- 2026-11-13 Online players per second and all-time peaks (Part 17.1.4)
-- ============================================================================
create table if not exists private.online_sec (
  at timestamptz primary key,
  n integer not null default 0,
  g jsonb not null default '{}'::jsonb
);
create table if not exists private.online_min (
  at timestamptz primary key,
  n integer not null default 0,
  g jsonb not null default '{}'::jsonb
);
create table if not exists private.online_day (
  day date primary key,
  n integer not null default 0,
  at timestamptz not null,
  g jsonb not null default '{}'::jsonb
);
create table if not exists private.online_peak (
  scope text primary key,
  n integer not null,
  at timestamptz not null
);
alter table private.online_sec enable row level security;
alter table private.online_min enable row level security;
alter table private.online_day enable row level security;
alter table private.online_peak enable row level security;
revoke all on table private.online_sec, private.online_min, private.online_day, private.online_peak from public, anon, authenticated;

create or replace function private.online_gmax(p_a jsonb, p_b jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(k, greatest(coalesce((p_a ->> k)::integer, 0), coalesce((p_b ->> k)::integer, 0))), '{}'::jsonb)
  from (select jsonb_object_keys(coalesce(p_a, '{}'::jsonb)) as k union select jsonb_object_keys(coalesce(p_b, '{}'::jsonb))) x;
$$;

create or replace function private.online_dmax(p_old jsonb, p_g jsonb, p_at timestamptz)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(k, case
      when coalesce((p_g ->> k)::integer, 0) > coalesce((p_old -> k ->> 'n')::integer, 0) then jsonb_build_object('n', (p_g ->> k)::integer, 'at', p_at)
      else p_old -> k end), '{}'::jsonb)
  from (select jsonb_object_keys(coalesce(p_old, '{}'::jsonb)) as k union select jsonb_object_keys(coalesce(p_g, '{}'::jsonb))) x;
$$;

create or replace function private.online_tick()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_s timestamptz := date_trunc('second', now());
  v_day date := (now() at time zone 'Europe/Paris')::date;
  v_n integer;
  v_g jsonb;
  v_k text;
  v_v integer;
begin
  insert into private.online_sec (at) values (v_s) on conflict (at) do nothing;
  if not found then
    return;
  end if;
  select count(*) into v_n from private.presence_now x where x.at > now() - interval '100 seconds';
  select coalesce(jsonb_object_agg(y.game, y.c), '{}'::jsonb) into v_g
  from (select x.game, count(*)::integer as c from private.presence_now x where x.at > now() - interval '100 seconds' and x.game is not null group by x.game) y;
  update private.online_sec set n = v_n, g = v_g where at = v_s;
  insert into private.online_min as m (at, n, g) values (date_trunc('minute', v_s), v_n, v_g)
    on conflict (at) do update set n = greatest(m.n, excluded.n), g = private.online_gmax(m.g, excluded.g);
  insert into private.online_day as d (day, n, at, g) values (v_day, v_n, v_s, private.online_dmax('{}'::jsonb, v_g, v_s))
    on conflict (day) do update set
      at = case when excluded.n > d.n then excluded.at else d.at end,
      n = greatest(d.n, excluded.n),
      g = private.online_dmax(d.g, v_g, v_s);
  insert into private.online_peak as p (scope, n, at) values ('site', v_n, v_s)
    on conflict (scope) do update set n = excluded.n, at = excluded.at where excluded.n > p.n;
  for v_k, v_v in select key, value::integer from jsonb_each_text(v_g) loop
    insert into private.online_peak as p (scope, n, at) values ('g:' || v_k, v_v, v_s)
      on conflict (scope) do update set n = excluded.n, at = excluded.at where excluded.n > p.n;
  end loop;
  insert into public.presence_samples as ps (at, online) values (to_timestamp(floor(extract(epoch from v_s) / 300) * 300), v_n)
    on conflict (at) do update set online = greatest(ps.online, excluded.online);
  if extract(second from v_s) < 1 and extract(minute from v_s)::integer % 10 = 0 then
    delete from private.online_sec where at < now() - interval '48 hours';
    delete from private.online_min where at < now() - interval '90 days';
  end if;
end;
$$;
revoke all on function private.online_tick() from public, anon, authenticated;
revoke all on function private.online_gmax(jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.online_dmax(jsonb, jsonb, timestamptz) from public, anon, authenticated;

create or replace function private.online_beat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.online_tick();
  return null;
end;
$$;
revoke all on function private.online_beat() from public, anon, authenticated;
drop trigger if exists online_beat on private.presence_now;
create trigger online_beat after insert or update on private.presence_now
  for each statement execute function private.online_beat();

do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron is not available here (%); online players are recorded on each heartbeat only', sqlerrm;
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('gp_online_tick', '1 seconds', 'select private.online_tick()');
    perform cron.schedule('gp_cron_log_cleanup', '17 3 * * *', 'delete from cron.job_run_details where end_time < now() - interval ''1 day''');
  end if;
exception when others then
  raise notice 'could not schedule the online players job: %', sqlerrm;
end;
$$;

create or replace function public.admin_online(p_scope text default null, p_range text default '1h')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_g text := nullif(lower(btrim(coalesce(p_scope, ''))), '');
  v_now timestamptz := now();
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_series jsonb;
  v_at timestamptz;
  v_n integer;
begin
  if v_g is not null and v_g !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    raise exception 'Unknown game' using errcode = '22023';
  end if;
  select s.at, case when v_g is null then s.n else coalesce((s.g ->> v_g)::integer, 0) end into v_at, v_n
  from private.online_sec s where s.at > v_now - interval '10 seconds' order by s.at desc limit 1;
  if p_range in ('1m', '1h') then
    select coalesce(jsonb_agg(jsonb_build_array(extract(epoch from x.at)::bigint, x.n) order by x.at), '[]'::jsonb) into v_series
    from (select s.at, case when v_g is null then s.n else coalesce((s.g ->> v_g)::integer, 0) end as n from private.online_sec s
          where s.at > v_now - case when p_range = '1m' then interval '1 minute' else interval '1 hour' end) x;
  elsif p_range = '48h' then
    select coalesce(jsonb_agg(jsonb_build_array(extract(epoch from x.at)::bigint, x.n) order by x.at), '[]'::jsonb) into v_series
    from (select m.at, case when v_g is null then m.n else coalesce((m.g ->> v_g)::integer, 0) end as n from private.online_min m where m.at > v_now - interval '48 hours') x;
  elsif p_range = '90d' then
    select coalesce(jsonb_agg(jsonb_build_array(extract(epoch from x.h)::bigint, x.n) order by x.h), '[]'::jsonb) into v_series
    from (select date_trunc('hour', m.at) as h, max(case when v_g is null then m.n else coalesce((m.g ->> v_g)::integer, 0) end) as n
          from private.online_min m where m.at > v_now - interval '90 days' group by 1) x;
  elsif p_range = 'all' then
    select coalesce(jsonb_agg(jsonb_build_array(d.day, case when v_g is null then d.n else coalesce((d.g -> v_g ->> 'n')::integer, 0) end) order by d.day), '[]'::jsonb) into v_series
    from private.online_day d;
  else
    raise exception 'Unknown range' using errcode = '22023';
  end if;
  return jsonb_build_object(
    'now', coalesce(v_n, 0),
    'at', v_at,
    'peak', (select jsonb_build_object('n', p.n, 'at', p.at) from private.online_peak p where p.scope = coalesce('g:' || v_g, 'site')),
    'today', (select case when v_g is null then jsonb_build_object('n', d.n, 'at', d.at) else d.g -> v_g end from private.online_day d where d.day = v_today),
    'series', v_series,
    'games', coalesce((select s.g from private.online_sec s where s.at > v_now - interval '10 seconds' order by s.at desc limit 1), '{}'::jsonb),
    'cron', exists (select 1 from pg_extension where extname = 'pg_cron')
  );
end;
$$;
revoke all on function public.admin_online(text, text) from public, anon, authenticated;
grant execute on function public.admin_online(text, text) to authenticated;

-- ============================================================================
-- 2026-11-13 IP bans (Part 17.2)
-- ============================================================================
create table if not exists private.ip_seen (
  ip inet not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (ip, user_id)
);
create index if not exists ip_seen_user_idx on private.ip_seen (user_id, last_at desc);
create index if not exists ip_seen_last_idx on private.ip_seen (last_at);
create table if not exists private.device_seen (
  dk text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (dk, user_id)
);
create index if not exists device_seen_user_idx on private.device_seen (user_id, last_at desc);
create index if not exists device_seen_last_idx on private.device_seen (last_at);
create table if not exists private.ip_bans (
  id bigint generated always as identity primary key,
  net cidr not null,
  until timestamptz,
  reason text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  lifted_at timestamptz,
  lifted_by uuid references auth.users (id) on delete set null
);
create index if not exists ip_bans_net_idx on private.ip_bans using gist (net inet_ops);
create table if not exists private.device_bans (
  id bigint generated always as identity primary key,
  dk text not null,
  user_id uuid references auth.users (id) on delete set null,
  until timestamptz,
  reason text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  lifted_at timestamptz,
  lifted_by uuid references auth.users (id) on delete set null
);
create index if not exists device_bans_dk_idx on private.device_bans (dk) where lifted_at is null;
alter table private.ip_seen enable row level security;
alter table private.device_seen enable row level security;
alter table private.ip_bans enable row level security;
alter table private.device_bans enable row level security;
revoke all on table private.ip_seen, private.device_seen, private.ip_bans, private.device_bans from public, anon, authenticated;

create or replace function private.to_inet(p text)
returns inet
language plpgsql
immutable
set search_path = ''
as $$
begin
  if coalesce(p, '') = '' then
    return null;
  end if;
  return p::inet;
exception when others then
  return null;
end;
$$;

create or replace function private.to_net(p text)
returns cidr
language plpgsql
immutable
set search_path = ''
as $$
declare
  v cidr;
begin
  v := btrim(coalesce(p, ''))::cidr;
  if (family(v) = 4 and masklen(v) < 16) or (family(v) = 6 and masklen(v) < 32) then
    return null;
  end if;
  return v;
exception when others then
  return null;
end;
$$;

create or replace function private.client_dk()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_k text := btrim(coalesce(private.req_headers() ->> 'x-gp-device', ''));
begin
  if v_k !~ '^[A-Za-z0-9_-]{16,64}$' then
    return null;
  end if;
  return encode(extensions.digest('gp-device|' || v_k, 'sha256'), 'hex');
end;
$$;
revoke all on function private.client_dk() from public, anon, authenticated;
revoke all on function private.to_inet(text) from public, anon, authenticated;
revoke all on function private.to_net(text) from public, anon, authenticated;

create or replace function private.seen_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ip inet := private.to_inet(private.client_ip());
  v_dk text := private.client_dk();
begin
  if v_ip is not null then
    insert into private.ip_seen as s (ip, user_id) values (v_ip, new.user_id)
      on conflict (ip, user_id) do update set last_at = now() where s.last_at < now() - interval '5 minutes';
  end if;
  if v_dk is not null then
    insert into private.device_seen as s (dk, user_id) values (v_dk, new.user_id)
      on conflict (dk, user_id) do update set last_at = now() where s.last_at < now() - interval '5 minutes';
  end if;
  if random() < 0.001 then
    delete from private.ip_seen where last_at < now() - interval '30 days';
    delete from private.device_seen where last_at < now() - interval '30 days';
  end if;
  return null;
end;
$$;
revoke all on function private.seen_record() from public, anon, authenticated;
drop trigger if exists seen_record on private.presence_now;
create trigger seen_record after insert or update on private.presence_now
  for each row execute function private.seen_record();

create or replace function private.access_block()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ip inet;
  v_dk text;
  v_b record;
begin
  if not exists (select 1 from private.ip_bans b where b.lifted_at is null and (b.until is null or b.until > now()))
    and not exists (select 1 from private.device_bans d where d.lifted_at is null and (d.until is null or d.until > now())) then
    return null;
  end if;
  v_ip := private.to_inet(private.client_ip());
  if v_ip is not null then
    select b.id, b.until into v_b from private.ip_bans b
    where b.lifted_at is null and (b.until is null or b.until > now()) and v_ip <<= b.net
    order by b.until desc nulls first limit 1;
    if found then
      if auth.uid() is not null and private.is_staff(auth.uid()) then
        return null;
      end if;
      return jsonb_build_object('kind', 'ip', 'until', v_b.until);
    end if;
  end if;
  v_dk := private.client_dk();
  if v_dk is not null then
    select d.id, d.until into v_b from private.device_bans d
    where d.dk = v_dk and d.lifted_at is null and (d.until is null or d.until > now())
    order by d.until desc nulls first limit 1;
    if found then
      if auth.uid() is not null and private.is_staff(auth.uid()) then
        return null;
      end if;
      return jsonb_build_object('kind', 'device', 'until', v_b.until);
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.access_block() from public, anon, authenticated;

create or replace function public.gp_pre_request()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_b jsonb;
begin
  if coalesce(current_setting('request.path', true), '') in ('/rpc/access_status', '/rpc/gp_pre_request', '/rpc/get_gate_slot') then
    return;
  end if;
  v_b := private.access_block();
  if v_b is not null then
    raise sqlstate 'PT403' using message = 'Access blocked', detail = v_b::text, hint = 'access_blocked';
  end if;
end;
$$;
revoke all on function public.gp_pre_request() from public;
grant execute on function public.gp_pre_request() to anon, authenticated, service_role;

create or replace function public.access_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_b jsonb := private.access_block();
begin
  return jsonb_build_object('blocked', v_b is not null, 'kind', v_b ->> 'kind', 'until', v_b -> 'until');
end;
$$;
revoke all on function public.access_status() from public;
grant execute on function public.access_status() to anon, authenticated, service_role;

do $$
begin
  execute 'alter role authenticator set pgrst.db_pre_request to ''public.gp_pre_request''';
exception when others then
  raise notice 'could not set the request check: %', sqlerrm;
end;
$$;
notify pgrst, 'reload config';

create or replace function public.admin_ip_preview(p_net text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_net cidr := private.to_net(p_net);
  v_mine inet := private.to_inet(private.client_ip());
begin
  if v_net is null then
    raise exception 'Enter one address or a range such as 203.0.113.0/24 (at most /16 for IPv4, /32 for IPv6)' using errcode = '22023';
  end if;
  return jsonb_build_object(
    'net', v_net::text,
    'size', case when family(v_net) = 4 then power(2, 32 - masklen(v_net))::bigint else null end,
    'mine', v_mine is not null and v_mine <<= v_net,
    'accounts', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.user_id, 'username', p.username, 'display', p.display_name, 'role', p.role, 'last', a.last_at, 'ips', a.ips) order by a.last_at desc)
      from (select s.user_id, max(s.last_at) as last_at, count(*) as ips from private.ip_seen s where s.ip <<= v_net and s.last_at > now() - interval '30 days' group by s.user_id) a
      left join public.profiles p on p.id = a.user_id), '[]'::jsonb),
    'staff', (select count(distinct s.user_id) from private.ip_seen s join public.profiles p on p.id = s.user_id where s.ip <<= v_net and s.last_at > now() - interval '30 days' and p.role in ('admin', 'owner'))
  );
end;
$$;

create or replace function public.admin_ip_ban(p_net text, p_hours integer, p_reason text)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_net cidr := private.to_net(p_net);
  v_mine inet := private.to_inet(private.client_ip());
  v_id bigint;
  v_until timestamptz := case when coalesce(p_hours, 0) > 0 then now() + make_interval(hours => least(p_hours, 24 * 3650)) end;
  v_reason text := nullif(left(regexp_replace(btrim(coalesce(p_reason, '')), '\s+', ' ', 'g'), 500), '');
begin
  if v_net is null then
    raise exception 'Enter one address or a range such as 203.0.113.0/24 (at most /16 for IPv4, /32 for IPv6)' using errcode = '22023';
  end if;
  if v_mine is not null and v_mine <<= v_net then
    raise exception 'This range includes your own address' using errcode = '42501';
  end if;
  if v_reason is null then
    raise exception 'Give a reason' using errcode = '22023';
  end if;
  insert into private.ip_bans (net, until, reason, created_by) values (v_net, v_until, v_reason, v_me) returning id into v_id;
  perform private.admin_log('ip_ban', null, jsonb_build_object('id', v_id, 'net', v_net::text, 'until', v_until, 'reason', v_reason));
  return v_id;
end;
$$;

create or replace function public.admin_ip_unban(p_id bigint)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_net cidr;
begin
  update private.ip_bans set lifted_at = now(), lifted_by = v_me where id = p_id and lifted_at is null returning net into v_net;
  if not found then
    return false;
  end if;
  perform private.admin_log('ip_unban', null, jsonb_build_object('id', p_id, 'net', v_net::text));
  return true;
end;
$$;

create or replace function public.admin_bans(p_all boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return jsonb_build_object(
    'ip', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'net', b.net::text, 'until', b.until, 'reason', b.reason, 'at', b.created_at, 'by', pb.username, 'lifted', b.lifted_at, 'lifted_by', pl.username,
        'active', b.lifted_at is null and (b.until is null or b.until > now())) order by b.created_at desc)
      from private.ip_bans b left join public.profiles pb on pb.id = b.created_by left join public.profiles pl on pl.id = b.lifted_by
      where coalesce(p_all, false) or (b.lifted_at is null and (b.until is null or b.until > now()))), '[]'::jsonb),
    'device', coalesce((select jsonb_agg(jsonb_build_object('user', x.user_id, 'username', p.username, 'n', x.n, 'until', x.until, 'reason', x.reason, 'at', x.at) order by x.at desc)
      from (select d.user_id, count(*) as n, max(d.until) as until, max(d.reason) as reason, max(d.created_at) as at from private.device_bans d
            where coalesce(p_all, false) or (d.lifted_at is null and (d.until is null or d.until > now())) group by d.user_id) x
      left join public.profiles p on p.id = x.user_id), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_user_addresses(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return jsonb_build_object(
    'ips', coalesce((select jsonb_agg(jsonb_build_object('ip', host(s.ip), 'first', s.first_at, 'last', s.last_at,
        'others', (select count(distinct o.user_id) from private.ip_seen o where o.ip = s.ip and o.user_id <> p_uid and o.last_at > now() - interval '30 days'),
        'ban', (select jsonb_build_object('id', b.id, 'net', b.net::text, 'until', b.until) from private.ip_bans b where b.lifted_at is null and (b.until is null or b.until > now()) and s.ip <<= b.net order by b.id desc limit 1)) order by s.last_at desc)
      from private.ip_seen s where s.user_id = p_uid and s.last_at > now() - interval '30 days'), '[]'::jsonb),
    'devices', (select count(*) from private.device_seen d where d.user_id = p_uid and d.last_at > now() - interval '30 days'),
    'devices_banned', (select count(*) from private.device_bans b where b.user_id = p_uid and b.lifted_at is null and (b.until is null or b.until > now()))
  );
end;
$$;

create or replace function public.admin_ban_devices(p_uid uuid, p_hours integer, p_reason text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_until timestamptz := case when coalesce(p_hours, 0) > 0 then now() + make_interval(hours => least(p_hours, 24 * 3650)) end;
  v_reason text := nullif(left(regexp_replace(btrim(coalesce(p_reason, '')), '\s+', ' ', 'g'), 500), '');
  v_n integer;
begin
  if private.is_staff(p_uid) then
    raise exception 'Make this admin a regular user first' using errcode = '42501';
  end if;
  if p_uid = v_me then
    raise exception 'You cannot ban your own account' using errcode = '42501';
  end if;
  insert into private.device_bans (dk, user_id, until, reason, created_by)
  select d.dk, p_uid, v_until, v_reason, v_me from private.device_seen d
  where d.user_id = p_uid and d.last_at > now() - interval '30 days'
    and not exists (select 1 from private.device_seen o join public.profiles p on p.id = o.user_id where o.dk = d.dk and p.role in ('admin', 'owner'));
  get diagnostics v_n = row_count;
  perform private.admin_log('device_ban', p_uid, jsonb_build_object('devices', v_n, 'until', v_until, 'reason', v_reason));
  return v_n;
end;
$$;

create or replace function public.admin_unban_devices(p_uid uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_n integer;
begin
  update private.device_bans set lifted_at = now(), lifted_by = v_me where user_id = p_uid and lifted_at is null;
  get diagnostics v_n = row_count;
  if v_n > 0 then
    perform private.admin_log('device_unban', p_uid, jsonb_build_object('devices', v_n));
  end if;
  return v_n;
end;
$$;

revoke all on function public.admin_ip_preview(text) from public, anon, authenticated;
revoke all on function public.admin_ip_ban(text, integer, text) from public, anon, authenticated;
revoke all on function public.admin_ip_unban(bigint) from public, anon, authenticated;
revoke all on function public.admin_bans(boolean) from public, anon, authenticated;
revoke all on function public.admin_user_addresses(uuid) from public, anon, authenticated;
revoke all on function public.admin_ban_devices(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.admin_unban_devices(uuid) from public, anon, authenticated;
grant execute on function public.admin_ip_preview(text) to authenticated;
grant execute on function public.admin_ip_ban(text, integer, text) to authenticated;
grant execute on function public.admin_ip_unban(bigint) to authenticated;
grant execute on function public.admin_bans(boolean) to authenticated;
grant execute on function public.admin_user_addresses(uuid) to authenticated;
grant execute on function public.admin_ban_devices(uuid, integer, text) to authenticated;
grant execute on function public.admin_unban_devices(uuid) to authenticated;

-- ============================================================================
-- 2026-11-13 Read marks only by the recipient (Part 17.1.2)
-- ============================================================================

drop function if exists public.dm_read(uuid, bigint);
create or replace function public.dm_read(p_with uuid, p_ids bigint[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_n integer;
begin
  if v_me is null then
    return 0;
  end if;
  update public.dms d set read_at = now(), got_at = coalesce(d.got_at, now())
    where d.to_id = v_me and d.from_id = p_with and d.read_at is null and d.id = any (coalesce(p_ids[1:200], '{}'::bigint[]));
  get diagnostics v_n = row_count;
  if v_n > 0 and to_regprocedure('private.chat_nudge(uuid[],jsonb)') is not null then
    perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', 'dm', 'i', p_with, 'f', v_me));
  end if;
  return v_n;
end;
$$;
revoke all on function public.dm_read(uuid) from public, anon, authenticated;
revoke all on function public.dm_read(uuid, bigint[]) from public, anon, authenticated;
grant execute on function public.dm_read(uuid) to authenticated;
grant execute on function public.dm_read(uuid, bigint[]) to authenticated;

-- ============================================================================
-- 2026-12-06 Group chats and message actions (edit with history, delete, reply, reactions, mute, pin, read marks)
-- 2026-12-07 Group names refuse staff-looking words for players, like display names (private.chat_name)
-- ============================================================================
create or replace function private.chat_nudge(p_uids uuid[], p_payload jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  if p_uids is null or p_payload is null or to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then
    return;
  end if;
  foreach v_uid in array p_uids loop
    continue when v_uid is null;
    begin
      perform realtime.send(p_payload, 'n', 'u:' || v_uid::text, true);
    exception when others then
      null;
    end;
  end loop;
end;
$$;

create or replace function private.chat_in(p_kind text, p_id uuid, p_uid uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_uid is null or p_id is null then
    return false;
  end if;
  if p_kind = 'dm' then
    return p_uid <> p_id
      and exists (select 1 from public.friends f where f.user_id = p_uid and f.friend_id = p_id)
      and not private.blocked_between(p_uid, p_id);
  elsif p_kind = 'group' then
    return exists (select 1 from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_id and m.user_id = p_uid);
  end if;
  return false;
end;
$$;

create or replace function private.chat_touch(p_kind text, p_id uuid, p_me uuid, p_t text default 'cv')
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_kind = 'dm' then
    perform private.chat_nudge(array[p_id], jsonb_build_object('t', p_t, 'k', 'dm', 'i', p_me, 'f', p_me));
    perform private.chat_nudge(array[p_me], jsonb_build_object('t', p_t, 'k', 'dm', 'i', p_id, 'f', p_me));
  elsif p_kind = 'group' then
    perform private.chat_nudge(array(select m.user_id from public.chat_members m where m.group_id = p_id), jsonb_build_object('t', p_t, 'k', 'group', 'i', p_id, 'f', p_me));
  end if;
end;
$$;

create or replace function private.chat_system_line(p_kind text, p_id uuid, p_actor uuid, p_type text, p_data jsonb default '{}'::jsonb)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := case when jsonb_typeof(p_data) = 'object' then p_data else '{}'::jsonb end || jsonb_build_object('type', left(coalesce(p_type, ''), 20));
  v_id bigint;
begin
  if p_actor is null or p_id is null or coalesce(p_type, '') !~ '^[a-z_]{1,20}$' then
    raise exception 'Bad system line' using errcode = '22023';
  end if;
  if pg_column_size(v_meta) > 4096 then
    raise exception 'System line too large' using errcode = '22023';
  end if;
  if p_kind = 'dm' then
    insert into public.dms (from_id, to_id, kind, meta, read_at) values (p_actor, p_id, 'system', v_meta, now()) returning id into v_id;
  elsif p_kind = 'group' then
    insert into public.dms (from_id, group_id, kind, meta) values (p_actor, p_id, 'system', v_meta) returning id into v_id;
  else
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  perform private.chat_touch(p_kind, p_id, p_actor);
  return v_id;
end;
$$;

create or replace function private.chat_name(p_name text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_name text := private.clean_text(regexp_replace(coalesce(p_name, ''), '[\u202A-\u202E\u2066-\u2069\u200B-\u200F]', '', 'g'), 40);
begin
  if v_name is null then
    raise exception 'Write a group name' using errcode = '22023';
  end if;
  if to_regprocedure('private.name_hit(text,text)') is not null and to_regprocedure('private.name_staff()') is not null
    and (private.name_hit(v_name, 'bad') or (not private.name_staff() and private.name_hit(v_name, 'reserved'))) then
    raise exception 'bad_name' using errcode = '22023';
  end if;
  return v_name;
end;
$$;

create or replace function private.chat_uname(p_uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(nullif(p.display_name, ''), p.username, 'Player') from public.profiles p where p.id = p_uid;
$$;

create or replace function private.chat_json(p_ids bigint[], p_group boolean)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', d.id, 'from', d.from_id, 'kind', d.kind,
      'body', case when d.deleted_at is null then d.body end,
      'meta', case when d.deleted_at is not null then '{}'::jsonb when d.meta ->> 'once' = 'true' then d.meta - 'path' else d.meta end,
      'at', d.created_at, 'edited_at', d.edited_at, 'exp_at', d.exp_at,
      'once', case when d.meta ->> 'once' = 'true' then jsonb_build_object('mine', (select o.at from public.chat_once o where o.msg_id = d.id and o.user_id = auth.uid()),
        'n', (select count(*) from public.chat_once o where o.msg_id = d.id), 'last', (select max(o.at) from public.chat_once o where o.msg_id = d.id), 'exp', d.created_at + interval '14 days') end,
      'read_at', case when d.group_id is null and d.read_at is not null and d.from_id = auth.uid() and not private.chatmsg_rr(d.to_id, auth.uid()) then null else d.read_at end,
      'got_at', case when d.group_id is null then d.got_at end,
      'fwd', d.fwd, 'pin_at', case when d.deleted_at is null then d.pin_at end,
      'star', exists (select 1 from public.chat_stars s where s.user_id = auth.uid() and s.msg_id = d.id),
      'poll', case when d.kind = 'poll' and d.deleted_at is null then (select jsonb_agg(jsonb_build_object('o', v.opt, 'u', v.us) order by v.opt) from (select pv.opt, jsonb_agg(pv.user_id order by pv.at) as us from public.chat_poll_votes pv where pv.msg_id = d.id group by pv.opt) v) end,
      'deleted_at', d.deleted_at, 'deleted_by', d.deleted_by, 'deleted_as', d.deleted_as, 'changed_at', d.changed_at,
      'deleted_name', case when d.deleted_as = 'group_admin' then (select coalesce(nullif(x.display_name, ''), x.username) from public.profiles x where x.id = d.deleted_by) end,
      'versions', (select count(*) from public.dm_edits e where e.msg_id = d.id),
      'reply', (select jsonb_build_object('id', r.id, 'from', r.from_id, 'kind', r.kind, 'body', case when r.deleted_at is null then left(r.body, 160) end, 'name', case when r.deleted_at is null and r.kind = 'file' then left(r.meta ->> 'name', 80) end, 'deleted', r.deleted_at is not null, 'by', private.chat_uname(r.from_id)) from public.dms r where r.id = d.reply_to and (r.exp_at is null or r.exp_at > now())
        and (d.group_id is null or r.id > coalesce((select m.since_id from public.chat_members m where m.group_id = d.group_id and m.user_id = auth.uid()), 0))),
      'reacts', (select jsonb_agg(jsonb_build_object('e', x.emoji, 'u', x.us) order by x.t) from (select a.emoji, jsonb_agg(a.user_id order by a.created_at) as us, min(a.created_at) as t from public.dm_reactions a where a.msg_id = d.id group by a.emoji) x),
      'name', case when p_group then coalesce(nullif(p.display_name, ''), p.username) end,
      'username', case when p_group then p.username end
    ) order by d.id), '[]'::jsonb)
  from public.dms d
  left join public.profiles p on p_group and p.id = d.from_id
  where d.id = any (p_ids);
$$;

create or replace function private.chat_purge()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_paths text[];
begin
  perform private.chatmsg_purge();
  delete from public.dm_edits e using public.dms d where e.msg_id = d.id and d.deleted_at < now() - interval '30 days' and not private.chatmsg_held(d.id);
  update public.dms d set body = null, meta = '{}'::jsonb where d.deleted_at < now() - interval '30 days' and (d.body is not null or d.meta <> '{}'::jsonb) and not private.chatmsg_held(d.id);
  select array_agg(d.meta ->> 'path') into v_paths
    from public.dms d
    join public.chat_groups g on g.id = d.group_id
    where g.deleted_at < now() - interval '30 days' and d.kind in ('image', 'file') and d.meta ->> 'path' is not null;
  if v_paths is not null then
    perform private.files_rm('dm', v_paths);
  end if;
  delete from public.chat_groups where deleted_at < now() - interval '30 days';
end;
$$;

create or replace function public.chat_call_targets(p_kind text, p_id uuid)
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_staff boolean := private.is_staff(v_me);
begin
  if p_kind = 'dm' then
    if p_id is null or p_id = v_me or private.blocked_between(v_me, p_id)
      or not (v_staff or exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = p_id)) then
      raise exception 'not_friends' using errcode = '42501';
    end if;
    return next p_id;
    return;
  elsif p_kind = 'group' then
    if not (private.chat_in('group', p_id, v_me) or (v_staff and exists (select 1 from public.chat_groups g where g.id = p_id and g.deleted_at is null))) then
      raise exception 'not_member' using errcode = '42501';
    end if;
    return query select m.user_id from public.chat_members m where m.group_id = p_id and m.user_id <> v_me and not private.blocked_between(v_me, m.user_id) order by m.joined_at;
    return;
  end if;
  raise exception 'Bad conversation' using errcode = '22023';
end;
$$;

drop function if exists public.chat_inbox();
create or replace function public.chat_inbox()
returns table (k text, id uuid, name text, username text, pic text, hue integer, members integer, role text, creator boolean,
  last_id bigint, last_kind text, last_body text, last_meta jsonb, last_from uuid, last_name text, last_at timestamptz, last_del boolean,
  unread integer, my_read bigint, muted_until timestamptz, pinned_at timestamptz, marked boolean,
  archived_at timestamptz, seen timestamptz, mentions integer, timer integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    return;
  end if;
  return query
    select 'dm'::text, o.other_id, coalesce(nullif(op.display_name, ''), op.username), op.username, null::text, null::integer, 2, null::text, false,
      l.id, l.kind, case when l.deleted_at is null then left(l.body, 300) end, case when l.deleted_at is null then private.chatmsg_pv(l.id, l.from_id, l.meta, v_me) else '{}'::jsonb end, l.from_id, null::text, coalesce(l.created_at, cp.updated_at), coalesce(l.deleted_at is not null, false),
      (select count(*)::integer from public.dms x where x.to_id = v_me and x.from_id = o.other_id and x.read_at is null and x.deleted_at is null and x.kind <> 'system' and x.id > coalesce(cp.cleared_upto, 0) and (x.exp_at is null or x.exp_at > now())),
      null::bigint,
      case when cp.muted_until > now() then cp.muted_until end, cp.pinned_at, coalesce(cp.unread_mark, false),
      cp.archived_at, case when private.chat_seen_ok(v_me, o.other_id) then op.last_seen end, 0, coalesce(private.chat_timer('dm', o.other_id), 0)
    from (
      select distinct case when d.from_id = v_me then d.to_id else d.from_id end as other_id
      from public.dms d where (d.from_id = v_me or d.to_id = v_me) and d.group_id is null
    ) o
    left join public.chat_prefs cp on cp.user_id = v_me and cp.kind = 'dm' and cp.conv = o.other_id
    left join lateral (
      select d.* from public.dms d
      where ((d.from_id = v_me and d.to_id = o.other_id) or (d.to_id = v_me and d.from_id = o.other_id)) and d.id > coalesce(cp.cleared_upto, 0)
        and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
      order by d.id desc limit 1
    ) l on true
    left join public.profiles op on op.id = o.other_id
    where not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = o.other_id)
    union all
    select 'group'::text, g.id, g.name, null::text, g.pic, g.hue, (select count(*)::integer from public.chat_members x where x.group_id = g.id), m.role, g.created_by = v_me,
      l.id, l.kind, case when l.deleted_at is null then left(l.body, 300) end, case when l.deleted_at is null then private.chatmsg_pv(l.id, l.from_id, l.meta, v_me) else '{}'::jsonb end, l.from_id, private.chat_uname(l.from_id), coalesce(l.created_at, m.joined_at), coalesce(l.deleted_at is not null, false),
      (select count(*)::integer from public.dms x where x.group_id = g.id and x.id > greatest(m.last_read, m.since_id) and x.from_id <> v_me and x.deleted_at is null and x.kind <> 'system' and (x.exp_at is null or x.exp_at > now())
        and not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = x.from_id)),
      greatest(m.last_read, m.since_id),
      case when cp.muted_until > now() then cp.muted_until end, cp.pinned_at, coalesce(cp.unread_mark, false),
      cp.archived_at, null::timestamptz,
      (select count(*)::integer from public.dms x where x.group_id = g.id and x.id > greatest(m.last_read, m.since_id) and x.from_id <> v_me and x.deleted_at is null and x.kind <> 'system'
        and jsonb_typeof(x.meta -> 'mn') = 'array' and (x.meta -> 'mn') ? v_me::text and (x.exp_at is null or x.exp_at > now())
        and not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = x.from_id)),
      coalesce(private.chat_timer('group', g.id), 0)
    from public.chat_members m
    join public.chat_groups g on g.id = m.group_id and g.deleted_at is null
    left join public.chat_prefs cp on cp.user_id = v_me and cp.kind = 'group' and cp.conv = g.id
    left join lateral (
      select d.* from public.dms d where d.group_id = g.id and d.id > greatest(m.since_id, coalesce(cp.cleared_upto, 0)) and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now()) order by d.id desc limit 1
    ) l on true
    where m.user_id = v_me;
end;
$$;

create or replace function public.chat_thread(p_kind text, p_id uuid, p_after bigint default 0, p_since timestamptz default null, p_before bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_since bigint := 0;
  v_after bigint := greatest(coalesce(p_after, 0), 0);
  v_ids bigint[];
  v_chg bigint[];
  v_seen jsonb;
  v_n integer;
  v_cap integer := case when p_before is null then 200 else 60 end;
  v_clear bigint := 0;
  v_msgs jsonb;
  v_pins jsonb;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  v_clear := coalesce((select cp.cleared_upto from public.chat_prefs cp where cp.user_id = v_me and cp.kind = p_kind and cp.conv = p_id), 0);
  if p_kind = 'group' then
    select m.since_id into v_since from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_id and m.user_id = v_me;
    if not found then
      raise exception 'not_member' using errcode = '42501';
    end if;
    select array_agg(x.id) into v_ids from (
      select d.id from public.dms d where d.group_id = p_id and d.id > greatest(v_since, v_clear, case when p_before is null then v_after else 0 end) and (p_before is null or d.id < p_before)
        and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
      order by d.id desc limit v_cap + 1) x;
    if p_since is not null and v_after > 0 and p_before is null then
      select array_agg(x.id) into v_chg from (
        select d.id from public.dms d where d.changed_at > p_since and d.group_id = p_id and d.id > greatest(v_since, v_clear) and d.id <= v_after
          and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
        order by d.changed_at desc limit 200) x;
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('u', m.user_id, 'r', case when private.chat_rr(v_me) and private.chat_rr(m.user_id) then greatest(m.last_read, m.since_id) else m.since_id end, 'g', greatest(m.got, m.last_read, m.since_id))), '[]'::jsonb) into v_seen
      from public.chat_members m where m.group_id = p_id and m.user_id <> v_me;
    select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'from', d.from_id, 'kind', d.kind, 'body', left(d.body, 160), 'name', case when d.kind = 'file' then left(d.meta ->> 'name', 80) end, 'meta', case when d.kind in ('game', 'voice') then d.meta - 'path' - 'wave' end, 'pin_at', d.pin_at, 'by', d.pin_by) order by d.pin_at desc), '[]'::jsonb) into v_pins
      from public.dms d where d.group_id = p_id and d.id > greatest(v_since, v_clear) and d.pin_at is not null and d.deleted_at is null and (d.exp_at is null or d.exp_at > now())
        and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id);
  elsif p_kind = 'dm' then
    if p_id is null or p_id = v_me then
      raise exception 'Bad conversation' using errcode = '22023';
    end if;
    select array_agg(x.id) into v_ids from (
      select d.id from public.dms d where ((d.from_id = v_me and d.to_id = p_id) or (d.from_id = p_id and d.to_id = v_me))
        and d.id > greatest(v_clear, case when p_before is null then v_after else 0 end) and (p_before is null or d.id < p_before)
        and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
      order by d.id desc limit v_cap + 1) x;
    if p_since is not null and v_after > 0 and p_before is null then
      select array_agg(x.id) into v_chg from (
        select d.id from public.dms d where d.changed_at > p_since and ((d.from_id = v_me and d.to_id = p_id) or (d.from_id = p_id and d.to_id = v_me)) and d.id > v_clear and d.id <= v_after
          and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
        order by d.changed_at desc limit 200) x;
    end if;
    v_seen := jsonb_build_array(jsonb_build_object('u', p_id,
      'r', case when private.chatmsg_rr(p_id, v_me) then coalesce((select d.id from public.dms d where d.from_id = v_me and d.to_id = p_id and d.read_at is not null order by d.id desc limit 1), 0) else 0 end,
      'g', coalesce((select d.id from public.dms d where d.from_id = v_me and d.to_id = p_id and (d.got_at is not null or d.read_at is not null) order by d.id desc limit 1), 0)));
    select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'from', d.from_id, 'kind', d.kind, 'body', left(d.body, 160), 'name', case when d.kind = 'file' then left(d.meta ->> 'name', 80) end, 'meta', case when d.kind in ('game', 'voice') then d.meta - 'path' - 'wave' end, 'pin_at', d.pin_at, 'by', d.pin_by) order by d.pin_at desc), '[]'::jsonb) into v_pins
      from public.dms d where ((d.from_id = v_me and d.to_id = p_id) or (d.from_id = p_id and d.to_id = v_me)) and d.id > v_clear and d.pin_at is not null and d.deleted_at is null and (d.exp_at is null or d.exp_at > now())
        and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id);
  else
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  v_n := coalesce(cardinality(v_ids), 0);
  if v_n > v_cap then
    v_ids := v_ids[1:v_cap];
  end if;
  v_msgs := private.chat_json(coalesce(v_ids, '{}'::bigint[]) || coalesce(v_chg, '{}'::bigint[]), p_kind = 'group');
  if p_kind = 'dm' and not (private.chat_rr(v_me) and private.chat_rr(p_id)) then
    select coalesce(jsonb_agg(case when x.e ->> 'from' = v_me::text then x.e || jsonb_build_object('read_at', null) else x.e end order by x.o), '[]'::jsonb) into v_msgs
      from jsonb_array_elements(v_msgs) with ordinality x(e, o);
  end if;
  return jsonb_build_object('at', now(), 'more', v_n > v_cap, 'seen', v_seen, 'pins', v_pins, 'timer', private.chatmsg_timer_of(p_kind, p_id, v_me), 'msgs', v_msgs);
end;
$$;

create or replace function public.chat_send(p_kind text, p_id uuid, p_type text, p_body text default null, p_meta jsonb default '{}'::jsonb, p_reply bigint default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_type text := coalesce(p_type, 'text');
  v_body text;
  v_meta jsonb := '{}'::jsonb;
  v_file jsonb;
  v_id bigint;
  v_since bigint;
begin
  if p_kind = 'dm' then
    v_id := public.dm_send(p_id, v_type, p_body, coalesce(p_meta, '{}'::jsonb));
  elsif p_kind = 'group' then
    select m.since_id into v_since from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_id and m.user_id = v_me;
    if not found then
      raise exception 'not_member' using errcode = '42501';
    end if;
    if not private.chat_can_send(p_id, v_me) then
      raise exception 'admins_only' using errcode = '42501';
    end if;
    if private.over('dm:' || v_me::text, date_trunc('minute', now()), 40) and not private.is_staff(v_me) then
      raise exception 'Too many messages' using errcode = '54000';
    end if;
    if v_type = 'text' then
      v_body := left(btrim(regexp_replace(coalesce(p_body, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), 2000);
      if v_body = '' then
        raise exception 'Write a message' using errcode = '22023';
      end if;
      perform private.rate_check('dm_text', 30, interval '1 minute');
      perform private.rate_check('dm_text_h', 600, interval '1 hour');
      v_meta := private.chatmsg_mentions(p_id, v_me, p_meta);
    elsif v_type = 'image' then
      if coalesce(p_meta ->> 'path', '') !~ ('^' || v_me::text || '/' || p_id::text || '/[a-z0-9-]{8,64}\.(webp|jpg|png|gif)$') then
        raise exception 'Bad image' using errcode = '22023';
      end if;
      v_file := private.files_clean('dm', v_me::text || '/' || p_id::text, jsonb_build_array(jsonb_build_object('path', p_meta ->> 'path')), 1) -> 0;
      perform private.rate_check('dm_image', 10, interval '1 minute');
      perform private.rate_check('dm_image_d', 150, interval '1 day');
      v_meta := jsonb_build_object('path', p_meta ->> 'path', 'w', least(greatest(coalesce((p_meta ->> 'w')::int, 0), 0), 8000), 'h', least(greatest(coalesce((p_meta ->> 'h')::int, 0), 0), 8000)) || private.chatmsg_tag(p_meta);
      v_body := private.chatmsg_caption(p_body);
      if v_body is not null then
        v_meta := v_meta || private.chatmsg_mentions(p_id, v_me, p_meta);
      end if;
    elsif v_type = 'voice' then
      v_meta := private.chatmsg_voice(v_me, p_id, p_meta);
    elsif v_type = 'poll' then
      v_file := private.chatmsg_poll(p_meta);
      v_body := v_file ->> 'body';
      v_meta := v_file -> 'meta';
    elsif v_type = 'loc' then
      v_meta := private.chatmsg_loc(p_meta);
    elsif v_type = 'file' then
      if coalesce(p_meta ->> 'path', '') !~ ('^' || v_me::text || '/' || p_id::text || '/[a-z0-9-]{8,64}\.(pdf|txt|md|csv|json|log|zip)$') then
        raise exception 'Bad file' using errcode = '22023';
      end if;
      v_file := private.files_clean('dm', v_me::text || '/' || p_id::text, jsonb_build_array(jsonb_build_object('path', p_meta ->> 'path', 'name', p_meta ->> 'name')), 1) -> 0;
      perform private.rate_check('dm_file', 5, interval '1 minute');
      perform private.rate_check('dm_file_d', 40, interval '1 day');
      v_meta := (v_file - 'kind') || private.chatmsg_tag(p_meta);
      v_body := v_file ->> 'name';
    elsif v_type = 'invite' then
      if coalesce(p_meta ->> 'game', '') !~ '^[a-z0-9][a-z0-9-]{0,39}$' or coalesce(p_meta ->> 'code', '') !~ '^[A-Z0-9]{3,8}$' then
        raise exception 'Bad invite' using errcode = '22023';
      end if;
      perform private.rate_check('party', 1, interval '3 seconds');
      perform private.rate_check('party_h', 300, interval '1 hour');
      v_meta := jsonb_build_object('game', p_meta ->> 'game', 'code', p_meta ->> 'code');
    elsif v_type = 'game' then
      select x.meta, x.body into v_meta, v_body from private.tg_card(v_me, 'group', p_id, p_meta) x;
    else
      raise exception 'Bad kind' using errcode = '22023';
    end if;
    if v_type in ('image', 'voice') and p_meta -> 'once' = 'true'::jsonb then
      v_meta := (v_meta - 'alb' - 'mn') || private.chatmsg_once();
      v_body := null;
    end if;
    insert into public.dms (from_id, group_id, kind, body, meta, exp_at) values (v_me, p_id, v_type, v_body, v_meta, private.chatmsg_exp('group', p_id, v_me)) returning id into v_id;
    update public.chat_members set last_read = greatest(last_read, v_id), got = greatest(got, v_id) where group_id = p_id and user_id = v_me;
    if v_type in ('image', 'file', 'voice') then
      perform private.files_sweep(v_me);
    end if;
  else
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  if p_reply is not null and v_type in ('text', 'image', 'file', 'voice', 'poll', 'loc') then
    update public.dms d set reply_to = p_reply
      where d.id = v_id and exists (
        select 1 from public.dms r where r.id = p_reply and r.id < v_id and r.kind <> 'system' and coalesce(r.meta ->> 'once', '') <> 'true' and (r.exp_at is null or r.exp_at > now())
          and ((p_kind = 'group' and r.group_id = p_id and r.id > v_since)
            or (p_kind = 'dm' and ((r.from_id = v_me and r.to_id = p_id) or (r.from_id = p_id and r.to_id = v_me)))));
  end if;
  update public.chat_prefs set unread_mark = false where user_id = v_me and kind = p_kind and conv = p_id and unread_mark;
  perform private.chat_touch(p_kind, p_id, v_me);
  return v_id;
end;
$$;

create or replace function private.chat_msg_conv(p_msg public.dms, p_me uuid, out kind text, out conv uuid, out ok boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  ok := false;
  if p_msg.group_id is not null then
    kind := 'group';
    conv := p_msg.group_id;
    ok := exists (select 1 from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_msg.group_id and m.user_id = p_me and m.since_id < p_msg.id);
  else
    kind := 'dm';
    conv := case when p_msg.from_id = p_me then p_msg.to_id else p_msg.from_id end;
    ok := p_me in (p_msg.from_id, p_msg.to_id);
  end if;
  if p_msg.exp_at is not null and p_msg.exp_at <= now() then
    ok := false;
  end if;
end;
$$;

create or replace function public.chat_edit(p_msg bigint, p_body text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
  v_body text := left(btrim(regexp_replace(coalesce(p_body, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), 2000);
begin
  select * into v_d from public.dms d where d.id = p_msg for update;
  if not found or v_d.from_id <> v_me then
    raise exception 'not_yours' using errcode = '42501';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or (v_c.kind = 'dm' and private.blocked_between(v_me, v_c.conv)) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if v_d.kind <> 'text' or v_d.deleted_at is not null then
    raise exception 'cannot_edit' using errcode = '22023';
  end if;
  if v_body = '' then
    raise exception 'Write a message' using errcode = '22023';
  end if;
  if v_d.created_at < now() - interval '24 hours' and not private.is_staff(v_me) then
    raise exception 'edit_window' using errcode = '42501';
  end if;
  if v_body = v_d.body then
    return;
  end if;
  if (select count(*) from public.dm_edits e where e.msg_id = p_msg) >= 50 and not private.is_staff(v_me) then
    raise exception 'too_many_edits' using errcode = '54000';
  end if;
  perform private.rate_check('chat_edit', 30, interval '1 minute');
  insert into public.dm_edits (msg_id, body, written_at) values (p_msg, v_d.body, coalesce(v_d.edited_at, v_d.created_at));
  update public.dms set body = v_body, edited_at = now(), changed_at = now() where id = p_msg;
  perform private.chat_touch(v_c.kind, v_c.conv, v_me);
end;
$$;

create or replace function public.chat_delete(p_msg bigint)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_staff boolean := private.is_staff(v_me);
  v_d public.dms%rowtype;
  v_c record;
  v_path text;
  v_as text;
begin
  select * into v_d from public.dms d where d.id = p_msg for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if v_d.deleted_at is not null then
    return;
  end if;
  if not (v_staff
    or (v_d.from_id = v_me and v_d.kind <> 'system')
    or (v_d.group_id is not null and v_d.kind <> 'system' and v_c.ok and exists (select 1 from public.chat_members m where m.group_id = v_d.group_id and m.user_id = v_me and m.role = 'admin'))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform private.rate_check('chat_delete', 60, interval '1 minute');
  v_as := case when v_d.from_id = v_me and v_d.kind <> 'system' then 'author'
    when v_d.group_id is not null and v_d.kind <> 'system' and v_c.ok and exists (select 1 from public.chat_members m where m.group_id = v_d.group_id and m.user_id = v_me and m.role = 'admin') then 'group_admin'
    else 'staff' end;
  v_path := case when v_d.kind in ('image', 'file') and coalesce(v_d.meta ->> 'once', '') <> 'true' then v_d.meta ->> 'path' end;
  update public.dms set deleted_at = now(), deleted_by = v_me, deleted_as = v_as, changed_at = now(), pin_at = null, pin_by = null,
    read_at = case when group_id is null then coalesce(read_at, now()) else read_at end,
    meta = case when kind in ('image', 'file') and coalesce(meta ->> 'once', '') <> 'true' then jsonb_strip_nulls(jsonb_build_object('name', meta ->> 'name', 'size', meta -> 'size')) else meta end
  where id = p_msg;
  delete from public.dm_reactions where msg_id = p_msg;
  delete from public.chat_stars where msg_id = p_msg;
  if v_as = 'staff' then
    perform private.admin_log(case when v_d.group_id is null then 'chat_delete_dm' else 'chat_delete_group' end, v_d.from_id,
      jsonb_build_object('kind', case when v_d.group_id is null then 'dm' else 'group' end, 'msg', v_d.id));
  end if;
  if v_path is not null then
    perform private.files_rm('dm', array[v_path]);
  end if;
  if v_d.group_id is not null then
    perform private.chat_touch('group', v_d.group_id, v_me);
  else
    perform private.chat_touch('dm', v_d.to_id, v_d.from_id);
  end if;
  if random() < 0.02 then
    perform private.chat_purge();
  end if;
end;
$$;

create or replace function public.chat_react(p_msg bigint, p_emoji text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
  v_old text;
  v_new text := nullif(btrim(coalesce(p_emoji, '')), '');
begin
  select * into v_d from public.dms d where d.id = p_msg;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or (v_c.kind = 'dm' and private.blocked_between(v_me, v_c.conv)) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if v_d.deleted_at is not null or v_d.kind = 'system' then
    raise exception 'cannot_react' using errcode = '22023';
  end if;
  if v_new is not null and not private.chat_emoji_ok(v_new) then
    raise exception 'bad_emoji' using errcode = '22023';
  end if;
  perform private.rate_check('chat_react', 60, interval '1 minute');
  select a.emoji into v_old from public.dm_reactions a where a.msg_id = p_msg and a.user_id = v_me;
  if v_new is null or v_old = v_new then
    delete from public.dm_reactions where msg_id = p_msg and user_id = v_me;
    v_new := null;
  else
    insert into public.dm_reactions (msg_id, user_id, emoji) values (p_msg, v_me, v_new)
      on conflict (msg_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
  update public.dms set changed_at = now() where id = p_msg;
  perform private.chat_touch(v_c.kind, v_c.conv, v_me);
  return v_new;
end;
$$;

create or replace function public.chat_versions(p_msg bigint)
returns table (body text, written_at timestamptz, is_current boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_d public.dms%rowtype;
  v_c record;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select * into v_d from public.dms d where d.id = p_msg;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not (v_c.ok or private.is_staff(v_me)) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if v_d.deleted_at is not null and not private.is_staff(v_me) then
    return;
  end if;
  return query
    select e.body, e.written_at, false from public.dm_edits e where e.msg_id = p_msg
    union all
    select v_d.body, coalesce(v_d.edited_at, v_d.created_at), true
    order by 2;
end;
$$;

create or replace function public.chat_read(p_kind text, p_id uuid, p_upto bigint default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_old bigint;
  v_new bigint;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  update public.chat_prefs set unread_mark = false where user_id = v_me and kind = p_kind and conv = p_id and unread_mark;
  if p_kind <> 'group' then
    return null;
  end if;
  select m.last_read into v_old from public.chat_members m where m.group_id = p_id and m.user_id = v_me for update;
  if not found then
    raise exception 'not_member' using errcode = '42501';
  end if;
  select least(coalesce(p_upto, max(d.id)), max(d.id)) into v_new from public.dms d where d.group_id = p_id;
  if v_new is null or v_new <= v_old then
    return v_old;
  end if;
  update public.chat_members set last_read = v_new, got = greatest(got, v_new) where group_id = p_id and user_id = v_me;
  insert into private.chat_receipts (group_id, user_id, kind, upto) values (p_id, v_me, 'r', v_new);
  if private.chat_rr(v_me) and private.rate_ok('chat_seen', 30, interval '1 minute') then
    perform private.chat_touch('group', p_id, v_me, 'rd');
  end if;
  return v_new;
end;
$$;

create or replace function public.chat_mark(p_kind text, p_id uuid, p_read boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if p_kind not in ('dm', 'group') or p_id is null then
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  if p_kind = 'group' and not private.chat_in('group', p_id, v_me) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform private.rate_check('chat_prefs', 120, interval '1 minute');
  if p_read then
    update public.chat_prefs set unread_mark = false where user_id = v_me and kind = p_kind and conv = p_id;
    if p_kind = 'dm' then
      update public.dms set read_at = now(), got_at = coalesce(got_at, now()) where to_id = v_me and from_id = p_id and read_at is null;
      if found and private.chat_rr(v_me) then
        perform private.chat_touch('dm', p_id, v_me, 'rd');
      end if;
    else
      update public.chat_members m set last_read = greatest(m.last_read, coalesce((select max(d.id) from public.dms d where d.group_id = p_id), 0)) where m.group_id = p_id and m.user_id = v_me;
      if private.chat_rr(v_me) then
        perform private.chat_touch('group', p_id, v_me, 'rd');
      end if;
    end if;
  else
    insert into public.chat_prefs (user_id, kind, conv, unread_mark) values (v_me, p_kind, p_id, true)
      on conflict (user_id, kind, conv) do update set unread_mark = true, updated_at = now();
  end if;
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', p_kind, 'i', p_id, 'f', v_me));
end;
$$;

create or replace function public.chat_mark_all()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_n integer := 0;
  v_k integer;
  v_who uuid;
begin
  perform private.rate_check('chat_prefs', 120, interval '1 minute');
  update public.chat_prefs set unread_mark = false where user_id = v_me and unread_mark;
  get diagnostics v_n = row_count;
  for v_who in select distinct d.from_id from public.dms d where d.to_id = v_me and d.read_at is null loop
    update public.dms set read_at = now(), got_at = coalesce(got_at, now()) where to_id = v_me and from_id = v_who and read_at is null;
    get diagnostics v_k = row_count;
    v_n := v_n + v_k;
    perform private.chat_touch('dm', v_who, v_me, 'rd');
  end loop;
  update public.chat_members m set last_read = coalesce((select max(d.id) from public.dms d where d.group_id = m.group_id), m.last_read)
    where m.user_id = v_me and m.last_read < coalesce((select max(d.id) from public.dms d where d.group_id = m.group_id), 0);
  get diagnostics v_k = row_count;
  v_n := v_n + v_k;
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', 'all', 'f', v_me));
  return v_n;
end;
$$;

create or replace function public.chat_mute(p_kind text, p_id uuid, p_minutes integer)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_until timestamptz := case when p_minutes is null or p_minutes = 0 then null when p_minutes < 0 then 'infinity'::timestamptz else now() + make_interval(mins => least(p_minutes, 525600)) end;
begin
  if p_kind not in ('dm', 'group') or p_id is null or p_id = v_me then
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  if p_kind = 'group' and not private.chat_in('group', p_id, v_me) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if p_kind = 'dm' and not exists (select 1 from public.profiles p where p.id = p_id) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.rate_check('chat_prefs', 120, interval '1 minute');
  insert into public.chat_prefs (user_id, kind, conv, muted_until) values (v_me, p_kind, p_id, v_until)
    on conflict (user_id, kind, conv) do update set muted_until = excluded.muted_until, updated_at = now();
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', p_kind, 'i', p_id, 'f', v_me));
  return v_until;
end;
$$;

create or replace function public.chat_pin(p_kind text, p_id uuid, p_on boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if p_kind not in ('dm', 'group') or p_id is null or p_id = v_me then
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  if p_kind = 'group' and not private.chat_in('group', p_id, v_me) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if p_kind = 'dm' and not exists (select 1 from public.profiles p where p.id = p_id) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.rate_check('chat_prefs', 120, interval '1 minute');
  if p_on and not private.is_staff(v_me) and (select count(*) from public.chat_prefs c where c.user_id = v_me and c.pinned_at is not null and not (c.kind = p_kind and c.conv = p_id)) >= 10 then
    raise exception 'too_many_pins' using errcode = '54000';
  end if;
  insert into public.chat_prefs as c (user_id, kind, conv, pinned_at) values (v_me, p_kind, p_id, case when p_on then now() end)
    on conflict (user_id, kind, conv) do update set pinned_at = case when p_on then coalesce(c.pinned_at, now()) end, updated_at = now();
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', p_kind, 'i', p_id, 'f', v_me));
  return p_on;
end;
$$;

create or replace function public.chat_typing(p_kind text, p_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if p_kind <> 'group' then
    return;
  end if;
  if not private.chat_in('group', p_id, v_me) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if not private.rate_ok('chat_typing', 30, interval '1 minute') then
    return;
  end if;
  perform private.chat_nudge(array(select m.user_id from public.chat_members m where m.group_id = p_id and m.user_id <> v_me), jsonb_build_object('t', 'ty', 'k', 'group', 'i', p_id, 'f', v_me));
end;
$$;

-- 2026-12-07 Chat search ignores accents (eleves finds élèves)
create or replace function private.chat_fold(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select translate(lower(regexp_replace(coalesce(p_text, ''), '[\u0300-\u036f]', '', 'g')), 'àáâãäåāăąçćĉċčďđèéêëēĕėęěĝğġģĥħìíîïĩīĭįıĵķĺļľŀłñńņňòóôõöøōŏőŕŗřśŝşšţťŧùúûüũūŭůűųŵýÿŷźżž', 'aaaaaaaaacccccddeeeeeeeeegggghhiiiiiiiiijklllllnnnnooooooooorrrsssstttuuuuuuuuuuwyyyzzz');
$$;
revoke all on function private.chat_fold(text) from public, anon, authenticated;

create or replace function public.chat_search(p_kind text, p_id uuid, p_q text)
returns table (id bigint, from_id uuid, body text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_q text := btrim(coalesce(p_q, ''));
  v_since bigint := 0;
  v_clear bigint := 0;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if char_length(v_q) < 2 then
    return;
  end if;
  v_clear := coalesce((select cp.cleared_upto from public.chat_prefs cp where cp.user_id = v_me and cp.kind = p_kind and cp.conv = p_id), 0);
  v_q := '%' || replace(replace(replace(private.chat_fold(left(v_q, 80)), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  if p_kind = 'group' then
    select m.since_id into v_since from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_id and m.user_id = v_me;
    if not found then
      raise exception 'not_member' using errcode = '42501';
    end if;
    return query select d.id, d.from_id, left(d.body, 300), d.created_at from public.dms d
      where d.group_id = p_id and d.id > greatest(v_since, v_clear) and d.deleted_at is null and d.kind in ('text', 'file', 'image', 'poll') and private.chat_fold(d.body) like v_q and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
      order by d.id desc limit 50;
  elsif p_kind = 'dm' then
    return query select d.id, d.from_id, left(d.body, 300), d.created_at from public.dms d
      where ((d.from_id = v_me and d.to_id = p_id) or (d.from_id = p_id and d.to_id = v_me)) and d.id > v_clear and d.deleted_at is null and d.kind in ('text', 'file', 'image', 'poll') and private.chat_fold(d.body) like v_q and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
      order by d.id desc limit 50;
  end if;
end;
$$;

create or replace function public.chat_report(p_msg bigint, p_reason text, p_details text default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
  v_id bigint;
  v_ctx jsonb;
  v_since bigint := 0;
begin
  select * into v_d from public.dms d where d.id = p_msg;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or v_d.from_id = v_me or v_d.kind = 'system' then
    raise exception 'Bad target' using errcode = '22023';
  end if;
  perform private.rate_check('msg_report', 20, interval '1 hour');
  v_id := public.report_user(v_d.from_id, p_reason, coalesce(nullif(btrim(coalesce(p_details, '')), ''), 'Reported message #' || p_msg), false);
  if v_d.group_id is not null then
    select m.since_id into v_since from public.chat_members m where m.group_id = v_d.group_id and m.user_id = v_me;
    v_ctx := jsonb_build_object('msg', p_msg,
      'group', (select jsonb_build_object('id', g.id, 'name', g.name) from public.chat_groups g where g.id = v_d.group_id),
      'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'from_reported', m.from_id = v_d.from_id, 'name', p.username, 'kind', m.kind, 'body', left(coalesce(m.body, ''), 500), 'meta', m.meta, 'at', m.created_at, 'deleted', m.deleted_at is not null, 'edited', m.edited_at is not null) order by m.id)
        from ((select x.* from public.dms x where x.group_id = v_d.group_id and x.id > coalesce(v_since, 0) and x.id <= p_msg order by x.id desc limit 25) union all (select x.* from public.dms x where x.group_id = v_d.group_id and x.id > p_msg order by x.id limit 5)) m
        left join public.profiles p on p.id = m.from_id), '[]'::jsonb));
  else
    v_ctx := jsonb_build_object('msg', p_msg);
  end if;
  v_ctx := v_ctx || private.chatmsg_report_ctx(v_d);
  update public.user_reports r set context = (coalesce(r.context, '{}'::jsonb) - 'kind' - 'once' - 'file' - 'opened_at' - 'exp_at') || v_ctx
      || jsonb_build_object('reported', (select coalesce(jsonb_agg(x.v order by x.v), '[]'::jsonb) from (select distinct (e #>> '{}')::bigint v from jsonb_array_elements(coalesce(r.context -> 'reported', case when r.context ? 'msg' then jsonb_build_array(r.context -> 'msg') else '[]'::jsonb end) || jsonb_build_array(p_msg)) e) x)),
    status = 'open', closed_at = null, closed_by = null
    where r.id = v_id;
  return v_id;
end;
$$;

create or replace function public.chat_group_info(p_group uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_g public.chat_groups%rowtype;
  v_role text;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select * into v_g from public.chat_groups g where g.id = p_group and g.deleted_at is null;
  if not found then
    raise exception 'not_member' using errcode = '42501';
  end if;
  select m.role into v_role from public.chat_members m where m.group_id = p_group and m.user_id = v_me;
  if v_role is null and not private.is_staff(v_me) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  return private.cg_group_more(p_group, v_me, v_role) || jsonb_build_object('id', v_g.id, 'name', v_g.name, 'pic', v_g.pic, 'hue', v_g.hue, 'created_by', v_g.created_by, 'created_at', v_g.created_at, 'role', v_role,
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'username', p.username, 'name', coalesce(nullif(p.display_name, ''), p.username), 'role', m.role, 'joined_at', m.joined_at, 'friend', exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = m.user_id)) order by m.role = 'admin' desc, m.joined_at)
      from public.chat_members m left join public.profiles p on p.id = m.user_id where m.group_id = p_group), '[]'::jsonb));
end;
$$;

create or replace function private.chat_admin_of(p_group uuid, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_staff(p_uid) or exists (select 1 from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_group and m.user_id = p_uid and m.role = 'admin');
$$;

create or replace function private.chat_add(p_group uuid, p_me uuid, p_users uuid[], p_quiet boolean default false)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_staff boolean := private.is_staff(p_me);
  v_u uuid;
  v_add uuid[] := '{}';
  v_names jsonb := '[]'::jsonb;
  v_more jsonb;
  v_since bigint;
  v_count integer;
begin
  if p_users is null or cardinality(p_users) = 0 then
    return 0;
  end if;
  if cardinality(p_users) > 60 then
    raise exception 'Too many people' using errcode = '22023';
  end if;
  perform 1 from public.chat_groups g where g.id = p_group for update;
  for v_u in select distinct x.u from unnest(p_users) x(u) where x.u is not null order by 1 loop
    perform pg_advisory_xact_lock(hashtextextended('chat_groups_of:' || v_u::text, 0));
  end loop;
  foreach v_u in array p_users loop
    continue when v_u is null or v_u = p_me or v_u = any (v_add);
    continue when exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = v_u);
    if not exists (select 1 from public.profiles p where p.id = v_u) then
      raise exception 'not_found' using errcode = 'P0002';
    end if;
    if not v_staff and not exists (select 1 from public.friends f where f.user_id = p_me and f.friend_id = v_u) then
      raise exception 'not_friends' using errcode = '42501';
    end if;
    if private.blocked_between(p_me, v_u) then
      raise exception 'not_friends' using errcode = '42501';
    end if;
    if exists (select 1 from public.chat_group_blocks b where b.user_id = v_u and b.group_id = p_group) then
      raise exception 'group_blocked' using errcode = '42501', detail = v_u::text;
    end if;
    if not v_staff and not private.is_staff(v_u) and (select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.user_id = v_u) >= 50 then
      raise exception 'too_many_groups' using errcode = '54000', detail = v_u::text;
    end if;
    if private.cg_ask_first(p_group, p_me, v_u) then
      continue;
    end if;
    v_add := v_add || v_u;
  end loop;
  if cardinality(v_add) = 0 then
    return 0;
  end if;
  select count(*) into v_count from public.chat_members m where m.group_id = p_group;
  if not v_staff and v_count + cardinality(v_add) > 30 then
    raise exception 'group_full' using errcode = '54000';
  end if;
  v_since := coalesce((select max(d.id) from public.dms d), 0);
  insert into public.chat_members (group_id, user_id, role, added_by, since_id, last_read)
    select p_group, u, 'member', p_me, v_since, v_since from unnest(v_add) u
    on conflict (group_id, user_id) do nothing;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.u, 'n', private.chat_uname(x.u)) order by x.o) filter (where x.o <= 12), '[]'::jsonb),
         jsonb_agg(to_jsonb(x.u) order by x.o) filter (where x.o > 12)
    into v_names, v_more from unnest(v_add) with ordinality x(u, o);
  if not p_quiet then
    perform private.chat_system_line('group', p_group, p_me, 'added', jsonb_build_object('who', v_names) || case when v_more is null then '{}'::jsonb else jsonb_build_object('more', v_more) end);
  end if;
  if v_staff then
    perform private.admin_log('group_add', x.u, jsonb_build_object('group', p_group, 'name', (select g.name from public.chat_groups g where g.id = p_group)))
      from unnest(v_add) x(u)
      where not exists (select 1 from public.friends f where f.user_id = p_me and f.friend_id = x.u)
        or not exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = p_me);
  end if;
  return cardinality(v_add);
end;
$$;

create or replace function public.chat_group_create(p_name text, p_members uuid[], p_hue integer default null)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_name text := private.chat_name(p_name);
  v_id uuid;
  v_since bigint;
  v_u uuid;
begin
  if coalesce(cardinality(p_members), 0) = 0 then
    raise exception 'Pick at least one friend' using errcode = '22023';
  end if;
  if cardinality(p_members) <= 60 then
    for v_u in select distinct x.u from unnest(p_members || v_me) x(u) where x.u is not null order by 1 loop
      perform pg_advisory_xact_lock(hashtextextended('chat_groups_of:' || v_u::text, 0));
    end loop;
  end if;
  if not private.is_staff(v_me) and (select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.user_id = v_me) >= 50 then
    raise exception 'too_many_groups' using errcode = '54000';
  end if;
  perform private.rate_check('group_create', 10, interval '1 hour');
  perform private.rate_check('group_create_d', 30, interval '1 day');
  insert into public.chat_groups (name, hue, created_by) values (v_name, case when p_hue between 0 and 359 then p_hue else floor(random() * 360)::integer end, v_me) returning id into v_id;
  v_since := coalesce((select max(d.id) from public.dms d), 0);
  insert into public.chat_members (group_id, user_id, role, added_by, since_id, last_read) values (v_id, v_me, 'admin', v_me, v_since, v_since);
  perform private.chat_add(v_id, v_me, p_members, true);
  perform private.chat_system_line('group', v_id, v_me, 'created', jsonb_build_object('name', v_name,
    'who', coalesce((select jsonb_agg(jsonb_build_object('id', t.user_id, 'n', private.chat_uname(t.user_id))) from (select m.user_id from public.chat_members m where m.group_id = v_id and m.user_id <> v_me order by m.joined_at limit 12) t), '[]'::jsonb),
    'c', (select count(*) from public.chat_members m where m.group_id = v_id and m.user_id <> v_me)));
  update public.chat_members set last_read = (select max(d.id) from public.dms d where d.group_id = v_id) where group_id = v_id and user_id = v_me;
  return v_id;
end;
$$;

create or replace function public.chat_group_add(p_group uuid, p_users uuid[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if not (private.chat_in('group', p_group, v_me) or (private.is_staff(v_me) and exists (select 1 from public.chat_groups g where g.id = p_group and g.deleted_at is null))) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform private.rate_check('group_add', 60, interval '1 hour');
  if private.cg_add_request(p_group, v_me, p_users) then
    return 0;
  end if;
  return private.chat_add(p_group, v_me, p_users, false);
end;
$$;

create or replace function private.chat_keep_admin(p_group uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_next uuid;
begin
  if not exists (select 1 from public.chat_members m where m.group_id = p_group) then
    update public.chat_groups set deleted_at = now(), updated_at = now() where id = p_group and deleted_at is null;
    return;
  end if;
  if not exists (select 1 from public.chat_members m where m.group_id = p_group and m.role = 'admin') then
    select m.user_id into v_next from public.chat_members m where m.group_id = p_group order by m.joined_at limit 1;
    update public.chat_members set role = 'admin' where group_id = p_group and user_id = v_next;
  end if;
  if not exists (select 1 from public.chat_members m join public.chat_groups g on g.id = m.group_id where m.group_id = p_group and m.user_id = g.created_by) then
    update public.chat_groups g set created_by = (select m.user_id from public.chat_members m where m.group_id = p_group order by m.role = 'admin' desc, m.joined_at limit 1), updated_at = now() where g.id = p_group;
  end if;
end;
$$;

create or replace function private.chat_member_gone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.chat_groups g where g.id = old.group_id and g.deleted_at is null) then
    perform private.chat_keep_admin(old.group_id);
  end if;
  return null;
end;
$$;
revoke all on function private.chat_member_gone() from public, anon, authenticated;
drop trigger if exists chat_members_gone on public.chat_members;
create trigger chat_members_gone after delete on public.chat_members
  for each row execute function private.chat_member_gone();

create or replace function public.chat_group_remove(p_group uuid, p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_staff boolean := private.is_staff(v_me);
begin
  if p_user is null or p_user = v_me then
    raise exception 'Bad target' using errcode = '22023';
  end if;
  if not private.chat_admin_of(p_group, v_me) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not v_staff and exists (select 1 from public.chat_groups g where g.id = p_group and g.created_by = p_user) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = p_user) then
    return;
  end if;
  perform private.rate_check('group_remove', 60, interval '1 hour');
  delete from public.chat_members where group_id = p_group and user_id = p_user;
  delete from public.chat_prefs where user_id = p_user and kind = 'group' and conv = p_group;
  perform private.chat_system_line('group', p_group, v_me, 'removed', jsonb_build_object('who', p_user, 'n', private.chat_uname(p_user)));
  perform private.chat_nudge(array[p_user], jsonb_build_object('t', 'cv', 'k', 'group', 'i', p_group, 'f', v_me));
  perform private.chat_keep_admin(p_group);
  perform private.call_tidy(x.id) from private.calls x where x.kind = 'group' and x.group_id = p_group and x.ended_at is null;
  perform private.call_rekey(x.id) from private.calls x where x.kind = 'group' and x.group_id = p_group and x.ended_at is null
    and exists (select 1 from private.call_people p where p.call_id = x.id and p.user_id = p_user and p.joined_at is not null);
end;
$$;

create or replace function public.chat_group_leave(p_group uuid, p_block boolean default false)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from public.chat_groups g where g.id = p_group) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = v_me) then
    delete from public.chat_members where group_id = p_group and user_id = v_me;
    delete from public.chat_prefs where user_id = v_me and kind = 'group' and conv = p_group;
    if exists (select 1 from public.chat_members m where m.group_id = p_group) then
      perform private.chat_system_line('group', p_group, v_me, 'left', '{}'::jsonb);
    end if;
    perform private.chat_keep_admin(p_group);
    perform private.call_tidy(x.id) from private.calls x where x.kind = 'group' and x.group_id = p_group and x.ended_at is null;
    perform private.call_rekey(x.id) from private.calls x where x.kind = 'group' and x.group_id = p_group and x.ended_at is null
      and exists (select 1 from private.call_people p where p.call_id = x.id and p.user_id = v_me and p.joined_at is not null);
  end if;
  if p_block then
    insert into public.chat_group_blocks (user_id, group_id) values (v_me, p_group) on conflict do nothing;
  end if;
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', 'group', 'i', p_group, 'f', v_me));
end;
$$;

create or replace function public.chat_group_rename(p_group uuid, p_name text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_name text := private.chat_name(p_name);
  v_old text;
begin
  if not (private.chat_in('group', p_group, v_me) or private.chat_admin_of(p_group, v_me)) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if not private.chat_can_edit(p_group, v_me) then
    raise exception 'admins_only' using errcode = '42501';
  end if;
  select g.name into v_old from public.chat_groups g where g.id = p_group;
  if v_old = v_name then
    return v_name;
  end if;
  perform private.rate_check('group_edit', 20, interval '1 hour');
  update public.chat_groups set name = v_name, updated_at = now() where id = p_group;
  perform private.chat_system_line('group', p_group, v_me, 'renamed', jsonb_build_object('name', v_name, 'old', v_old));
  return v_name;
end;
$$;

create or replace function public.chat_group_pic(p_group uuid, p_path text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_old text;
  v_file jsonb;
begin
  if not (private.chat_in('group', p_group, v_me) or private.chat_admin_of(p_group, v_me)) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if not private.chat_can_edit(p_group, v_me) then
    raise exception 'admins_only' using errcode = '42501';
  end if;
  if p_path is not null then
    if p_path !~ ('^' || v_me::text || '/' || p_group::text || '/[a-z0-9-]{8,64}\.(webp|jpg|png)$') then
      raise exception 'Bad image' using errcode = '22023';
    end if;
    v_file := private.files_clean('dm', v_me::text || '/' || p_group::text, jsonb_build_array(jsonb_build_object('path', p_path)), 1) -> 0;
  end if;
  perform private.rate_check('group_edit', 20, interval '1 hour');
  select g.pic into v_old from public.chat_groups g where g.id = p_group for update;
  update public.chat_groups set pic = p_path, updated_at = now() where id = p_group;
  if v_old is not null and v_old is distinct from p_path then
    perform private.files_rm('dm', array[v_old]);
  end if;
  perform private.chat_system_line('group', p_group, v_me, case when p_path is null then 'pic_removed' else 'pic' end, '{}'::jsonb);
  return p_path;
end;
$$;

create or replace function public.chat_group_admin(p_group uuid, p_user uuid, p_on boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_role text;
begin
  if not private.chat_admin_of(p_group, v_me) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select m.role into v_role from public.chat_members m where m.group_id = p_group and m.user_id = p_user;
  if v_role is null then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if not p_on and not private.is_staff(v_me) and exists (select 1 from public.chat_groups g where g.id = p_group and g.created_by = p_user) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if (v_role = 'admin') = coalesce(p_on, false) then
    return;
  end if;
  perform private.rate_check('group_edit', 20, interval '1 hour');
  update public.chat_members set role = case when p_on then 'admin' else 'member' end where group_id = p_group and user_id = p_user;
  perform private.chat_system_line('group', p_group, v_me, 'admin', jsonb_build_object('who', p_user, 'n', private.chat_uname(p_user), 'on', coalesce(p_on, false)));
  perform private.chat_keep_admin(p_group);
end;
$$;

create or replace function public.chat_group_delete(p_group uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_g public.chat_groups%rowtype;
  v_uids uuid[];
begin
  select * into v_g from public.chat_groups g where g.id = p_group and g.deleted_at is null for update;
  if not found then
    return;
  end if;
  if not (v_g.created_by = v_me or private.is_staff(v_me)) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select array_agg(m.user_id) into v_uids from public.chat_members m where m.group_id = p_group;
  update public.chat_groups set deleted_at = now(), deleted_by = v_me, updated_at = now() where id = p_group;
  if v_g.pic is not null then
    perform private.files_rm('dm', array[v_g.pic]);
    update public.chat_groups set pic = null where id = p_group;
  end if;
  if private.is_staff(v_me) and v_g.created_by is distinct from v_me then
    perform private.admin_log('group_delete', v_g.created_by, jsonb_build_object('group', p_group, 'name', v_g.name));
  end if;
  perform private.call_tidy(x.id) from private.calls x where x.kind = 'group' and x.group_id = p_group and x.ended_at is null;
  perform private.chat_nudge(v_uids, jsonb_build_object('t', 'cv', 'k', 'group', 'i', p_group, 'f', v_me));
end;
$$;

create or replace function public.chat_group_blocks()
returns table (group_id uuid, name text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.group_id, g.name, b.created_at from public.chat_group_blocks b join public.chat_groups g on g.id = b.group_id
  where b.user_id = auth.uid() order by b.created_at desc limit 200;
$$;

create or replace function public.chat_group_unblock(p_group uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  delete from public.chat_group_blocks where user_id = auth.uid() and group_id = p_group;
end;
$$;

create or replace function public.chat_upload_ok(p_group text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or p_group is null or p_group !~ '^[0-9a-f-]{36}$' then
    return false;
  end if;
  if not private.chat_in('group', p_group::uuid, v_me) or exists (select 1 from public.profiles p where p.id = v_me and p.locked) then
    return false;
  end if;
  return private.rate_ok('dm_upload', 12, interval '1 minute') and private.rate_ok('dm_upload_d', 200, interval '1 day');
end;
$$;

create or replace function public.chat_file_ok(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_g text := split_part(coalesce(p_name, ''), '/', 2);
  v_since bigint;
begin
  if v_me is null or v_g !~ '^[0-9a-f-]{36}$' then
    return false;
  end if;
  select m.since_id into v_since from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null
    where m.group_id = v_g::uuid and m.user_id = v_me;
  if not found then
    return false;
  end if;
  return coalesce(current_setting('storage.operation', true), '') in ('storage.object.get_authenticated', 'storage.object.get') and (exists (select 1 from public.chat_groups g where g.id = v_g::uuid and g.pic = p_name)
    or exists (select 1 from public.dms d where d.group_id = v_g::uuid and d.kind in ('image', 'file', 'voice') and d.meta ->> 'path' = p_name and d.deleted_at is null and d.id > v_since
      and (d.exp_at is null or d.exp_at > now()) and (coalesce(d.meta ->> 'once', '') <> 'true' or private.chatmsg_once_ok(d.id, v_me))));
end;
$$;

drop policy if exists "dm: upload to group" on storage.objects;
create policy "dm: upload to group" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dm'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}/[a-z0-9-]{8,64}\.(png|jpg|webp|gif|pdf|txt|md|csv|json|log|zip|webm|ogg|m4a)$')
    and public.chat_upload_ok((storage.foldername(name))[2])
    and public.file_upload_ok('dm')
  );
drop policy if exists "dm: read group files" on storage.objects;
create policy "dm: read group files" on storage.objects for select to authenticated
  using (bucket_id = 'dm' and public.chat_file_ok(name));

create or replace function public.admin_group_chat(p_group uuid, p_before bigint default null, p_limit integer default 100)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_lim integer := greatest(1, least(coalesce(p_limit, 100), 300));
  v_g public.chat_groups%rowtype;
begin
  select * into v_g from public.chat_groups g where g.id = p_group;
  if not found then
    raise exception 'Group not found' using errcode = 'P0002';
  end if;
  if p_before is null and not exists (select 1 from public.admin_log l where l.admin_id = v_me and l.action = 'view_group_chat' and l.detail ->> 'group' = p_group::text and l.at > now() - interval '30 minutes') then
    perform private.admin_log('view_group_chat', v_g.created_by, jsonb_build_object('group', p_group, 'name', v_g.name));
  end if;
  return jsonb_build_object(
    'group', private.cg_staff_more(v_g.id) || jsonb_build_object('id', v_g.id, 'name', v_g.name, 'created_at', v_g.created_at, 'deleted_at', v_g.deleted_at, 'created_by', v_g.created_by,
      'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'username', p.username, 'name', coalesce(nullif(p.display_name, ''), p.username), 'role', m.role) order by m.joined_at)
        from public.chat_members m left join public.profiles p on p.id = m.user_id where m.group_id = p_group), '[]'::jsonb)),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'from', d.from_id, 'username', p.username, 'name', coalesce(nullif(p.display_name, ''), p.username), 'kind', d.kind,
        'body', d.body, 'meta', d.meta, 'at', d.created_at, 'edited_at', d.edited_at, 'deleted_at', d.deleted_at, 'deleted_by', dp.username,
        'versions', (select jsonb_agg(jsonb_build_object('body', e.body, 'at', e.written_at) order by e.id) from public.dm_edits e where e.msg_id = d.id)) order by d.id desc)
      from (select x.* from public.dms x where x.group_id = p_group and (p_before is null or x.id < p_before) order by x.id desc limit v_lim) d
      left join public.profiles p on p.id = d.from_id left join public.profiles dp on dp.id = d.deleted_by), '[]'::jsonb));
end;
$$;

revoke all on function private.chat_nudge(uuid[], jsonb) from public, anon, authenticated;
revoke all on function private.chat_in(text, uuid, uuid) from public, anon, authenticated;
revoke all on function private.chat_touch(text, uuid, uuid, text) from public, anon, authenticated;
revoke all on function private.chat_system_line(text, uuid, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function private.chat_name(text) from public, anon, authenticated;
revoke all on function private.chat_uname(uuid) from public, anon, authenticated;
revoke all on function private.chat_json(bigint[], boolean) from public, anon, authenticated;
revoke all on function private.chat_purge() from public, anon, authenticated;
revoke all on function private.chat_msg_conv(public.dms, uuid) from public, anon, authenticated;
revoke all on function private.chat_admin_of(uuid, uuid) from public, anon, authenticated;
revoke all on function private.chat_add(uuid, uuid, uuid[], boolean) from public, anon, authenticated;
revoke all on function private.chat_keep_admin(uuid) from public, anon, authenticated;
revoke all on function public.chat_call_targets(text, uuid) from public, anon, authenticated;
revoke all on function public.chat_inbox() from public, anon, authenticated;
revoke all on function public.chat_thread(text, uuid, bigint, timestamptz, bigint) from public, anon, authenticated;
revoke all on function public.chat_send(text, uuid, text, text, jsonb, bigint) from public, anon, authenticated;
revoke all on function public.chat_edit(bigint, text) from public, anon, authenticated;
revoke all on function public.chat_delete(bigint) from public, anon, authenticated;
revoke all on function public.chat_react(bigint, text) from public, anon, authenticated;
revoke all on function public.chat_versions(bigint) from public, anon, authenticated;
revoke all on function public.chat_read(text, uuid, bigint) from public, anon, authenticated;
revoke all on function public.chat_mark(text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.chat_mark_all() from public, anon, authenticated;
revoke all on function public.chat_mute(text, uuid, integer) from public, anon, authenticated;
revoke all on function public.chat_pin(text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.chat_typing(text, uuid) from public, anon, authenticated;
revoke all on function public.chat_search(text, uuid, text) from public, anon, authenticated;
revoke all on function public.chat_report(bigint, text, text) from public, anon, authenticated;
revoke all on function public.chat_group_info(uuid) from public, anon, authenticated;
revoke all on function public.chat_group_create(text, uuid[], integer) from public, anon, authenticated;
revoke all on function public.chat_group_add(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.chat_group_remove(uuid, uuid) from public, anon, authenticated;
revoke all on function public.chat_group_leave(uuid, boolean) from public, anon, authenticated;
revoke all on function public.chat_group_rename(uuid, text) from public, anon, authenticated;
revoke all on function public.chat_group_pic(uuid, text) from public, anon, authenticated;
revoke all on function public.chat_group_admin(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.chat_group_delete(uuid) from public, anon, authenticated;
revoke all on function public.chat_group_blocks() from public, anon, authenticated;
revoke all on function public.chat_group_unblock(uuid) from public, anon, authenticated;
revoke all on function public.chat_upload_ok(text) from public, anon, authenticated;
revoke all on function public.chat_file_ok(text) from public, anon, authenticated;
revoke all on function public.admin_group_chat(uuid, bigint, integer) from public, anon, authenticated;
grant execute on function public.chat_call_targets(text, uuid) to authenticated;
grant execute on function public.chat_inbox() to authenticated;
grant execute on function public.chat_thread(text, uuid, bigint, timestamptz, bigint) to authenticated;
grant execute on function public.chat_send(text, uuid, text, text, jsonb, bigint) to authenticated;
grant execute on function public.chat_edit(bigint, text) to authenticated;
grant execute on function public.chat_delete(bigint) to authenticated;
grant execute on function public.chat_react(bigint, text) to authenticated;
grant execute on function public.chat_versions(bigint) to authenticated;
grant execute on function public.chat_read(text, uuid, bigint) to authenticated;
grant execute on function public.chat_mark(text, uuid, boolean) to authenticated;
grant execute on function public.chat_mark_all() to authenticated;
grant execute on function public.chat_mute(text, uuid, integer) to authenticated;
grant execute on function public.chat_pin(text, uuid, boolean) to authenticated;
grant execute on function public.chat_typing(text, uuid) to authenticated;
grant execute on function public.chat_search(text, uuid, text) to authenticated;
grant execute on function public.chat_report(bigint, text, text) to authenticated;
grant execute on function public.chat_group_info(uuid) to authenticated;
grant execute on function public.chat_group_create(text, uuid[], integer) to authenticated;
grant execute on function public.chat_group_add(uuid, uuid[]) to authenticated;
grant execute on function public.chat_group_remove(uuid, uuid) to authenticated;
grant execute on function public.chat_group_leave(uuid, boolean) to authenticated;
grant execute on function public.chat_group_rename(uuid, text) to authenticated;
grant execute on function public.chat_group_pic(uuid, text) to authenticated;
grant execute on function public.chat_group_admin(uuid, uuid, boolean) to authenticated;
grant execute on function public.chat_group_delete(uuid) to authenticated;
grant execute on function public.chat_group_blocks() to authenticated;
grant execute on function public.chat_group_unblock(uuid) to authenticated;
grant execute on function public.chat_upload_ok(text) to authenticated;
grant execute on function public.chat_file_ok(text) to authenticated;
grant execute on function public.admin_group_chat(uuid, bigint, integer) to authenticated;
notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-11-13 Data collection: 50 measures (Part 17.5)
-- ============================================================================

insert into private.an_events (event)
select unnest(array['record', 'milestone', 'party_fail', 'party_end', 'mem10', 'su_step'])
on conflict (event) do nothing;

create table if not exists private.sd_salt (
  id integer primary key check (id = 1),
  salt text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  at timestamptz not null default now()
);
alter table private.sd_salt enable row level security;
revoke all on table private.sd_salt from public, anon, authenticated;
insert into private.sd_salt (id) values (1) on conflict (id) do nothing;

create or replace function private.sd_hash(p text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when coalesce(p, '') = '' then null
    else left(encode(extensions.hmac(p, (select s.salt from private.sd_salt s where s.id = 1), 'sha256'), 'hex'), 32) end;
$$;
revoke all on function private.sd_hash(text) from public, anon, authenticated;

create or replace function private.sd_geo()
returns text[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_h json := private.req_headers();
  v_cc text := coalesce(private.client_country(), '');
  v_rg text := '';
begin
  if v_h is null or v_cc = '' then
    return array[v_cc, ''];
  end if;
  v_rg := btrim(coalesce(case when private.relay_ok(v_h) then v_h ->> 'x-gp-region' end, v_h ->> 'cf-region-code', v_h ->> 'cf-region', ''));
  return array[v_cc, left(regexp_replace(v_rg, '[^A-Za-z0-9 .''-]', '', 'g'), 40)];
end;
$$;
revoke all on function private.sd_geo() from public, anon, authenticated;

create or replace function private.sd_acct(p_uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case private.an_level(p_uid) when 2 then 'test' when 1 then 'staff' else case when p_uid is null then 'anon' else 'user' end end;
$$;
revoke all on function private.sd_acct(uuid) from public, anon, authenticated;

create or replace function private.sd_bk(p numeric, p_edges numeric[])
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p is null then null
    else coalesce((select '<' || e::text from unnest(p_edges) e where p < e order by e limit 1), '>=' || p_edges[array_length(p_edges, 1)]::text) end;
$$;
revoke all on function private.sd_bk(numeric, numeric[]) from public, anon, authenticated;

create or replace function private.sd_gpu(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(btrim(p), '') = '' then 'Unknown|unknown'
    when p ~* 'swiftshader|llvmpipe|softpipe|software|basic render' then 'Software|software'
    when p ~* 'nvidia|geforce|quadro|tesla|rtx|gtx' then 'NVIDIA|discrete'
    when p ~* 'radeon|amd|ati ' then 'AMD|' || case when p ~* '\m(rx|r9|r7|hd [0-9]{4}|pro w|firepro|vii)\M' then 'discrete' else 'integrated' end
    when p ~* 'intel' then 'Intel|' || case when p ~* '\marc\M' then 'discrete' else 'integrated' end
    when p ~* 'apple|\mm[1-9]\M' then 'Apple|integrated'
    when p ~* 'adreno|qualcomm' then 'Qualcomm|mobile'
    when p ~* 'mali|\marm\M' then 'ARM|mobile'
    when p ~* 'powervr|imagination' then 'Imagination|mobile'
    when p ~* 'xclipse|samsung' then 'Samsung|mobile'
    when p ~* 'videocore|broadcom|v3d' then 'Broadcom|mobile'
    else 'Other|unknown' end;
$$;
revoke all on function private.sd_gpu(text) from public, anon, authenticated;

create or replace function private.sd_sig(p jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(regexp_replace(coalesce(nullif(p ->> 'where', ''), '?') || ': ' || left(btrim(coalesce(p ->> 'msg', '')), 100), '[0-9]+', '#', 'g'), 110);
$$;
revoke all on function private.sd_sig(jsonb) from public, anon, authenticated;

create or replace function private.sd_ban_kind(p_action text, p_detail jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_action ~ '^(ip_ban|ban_ip|ipban|ip_block)$' then 'ip'
    when p_action ~ '^(device_ban|ban_device|ban_devices|device_block)$' then 'device'
    when p_action in ('lock', 'ban', 'ban_account') then case when coalesce(p_detail ->> 'devices', '') ~ '^[1-9]' then 'device' else 'account' end
    when p_action ~ '^(ip_unban|unban_ip|ip_unblock)$' then 'un:ip'
    when p_action ~ '^(device_unban|unban_device|device_unblock)$' then 'un:device'
    when p_action in ('unlock', 'unban', 'unban_account') then 'un:account'
    else null end;
$$;
revoke all on function private.sd_ban_kind(text, jsonb) from public, anon, authenticated;

create table if not exists private.sd_sess (
  session_id text primary key,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  cc text not null default '',
  region text not null default ''
);
create index if not exists sd_sess_first_idx on private.sd_sess (first_at);
alter table private.sd_sess enable row level security;
revoke all on table private.sd_sess from public, anon, authenticated;

create or replace function private.sd_sess_note()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_g text[];
begin
  v_g := private.sd_geo();
  insert into private.sd_sess as s (session_id, cc, region)
    select distinct n.session_id, v_g[1], v_g[2] from new_rows n
    on conflict (session_id) do update set last_at = now(),
      cc = case when s.cc = '' then excluded.cc else s.cc end,
      region = case when s.region = '' then excluded.region else s.region end;
  return null;
exception when others then
  return null;
end;
$$;
revoke all on function private.sd_sess_note() from public, anon, authenticated;
drop trigger if exists analytics_sd_sess on public.analytics_events;
create trigger analytics_sd_sess after insert on public.analytics_events
  referencing new table as new_rows
  for each statement execute function private.sd_sess_note();

create table if not exists private.sd_sec (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null,
  method text not null default '',
  ok boolean not null,
  code text not null default '',
  uid uuid,
  ip_h text,
  cc text not null default ''
);
create index if not exists sd_sec_at_idx on private.sd_sec (at);
alter table private.sd_sec enable row level security;
revoke all on table private.sd_sec from public, anon, authenticated;

create or replace function public.sec_note(p_kind text, p_method text, p_ok boolean, p_code text default null)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ip text := nullif(private.client_ip(), '');
  v_k text := lower(coalesce(p_kind, ''));
  v_m text := lower(coalesce(p_method, ''));
  v_g text[];
begin
  if p_ok is null
    or not ((v_k in ('login', 'signup', 'verify') and v_m in ('email', 'username', 'google', 'google_relay', '', 'recovery'))
      or (v_k = 'recover' and v_m = 'email')
      or (v_k = 'password' and v_m in ('recovery', 'settings'))
      or (v_k = 'name' and v_m in ('signup', 'choose', 'rename'))
      or (v_k = 'word' and v_m in ('username', 'display', 'group', 'descr', 'poll', 'story', 'other'))) then
    return false;
  end if;
  if private.over('sec:' || coalesce(md5(v_ip), auth.uid()::text, 'none'), date_trunc('hour', now()), 120) then
    return false;
  end if;
  v_g := private.sd_geo();
  if v_k in ('name', 'word') then
    insert into private.sd_sec (kind, method, ok, code, uid, ip_h, cc, acct)
    values (v_k, v_m, p_ok, left(regexp_replace(lower(coalesce(p_code, '')), '[^a-z0-9_]', '', 'g'), 40), null, null, v_g[1], private.sd_acct(auth.uid()));
  else
    insert into private.sd_sec (kind, method, ok, code, uid, ip_h, cc)
    values (v_k, v_m, p_ok, left(regexp_replace(lower(coalesce(p_code, '')), '[^a-z0-9_]', '', 'g'), 40), auth.uid(), private.ip_hash(v_ip), v_g[1]);
  end if;
  return true;
end;
$$;
revoke all on function public.sec_note(text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.sec_note(text, text, boolean, text) to anon, authenticated;

create table if not exists private.sd_gone (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null,
  reason text not null default '',
  age_days integer,
  acct text not null default 'user'
);
create index if not exists sd_gone_at_idx on private.sd_gone (at);
alter table private.sd_gone enable row level security;
revoke all on table private.sd_gone from public, anon, authenticated;

create or replace function private.sd_gone_note()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.sd_gone (kind, reason, age_days, acct)
  values (case when auth.uid() is null then 'system' when auth.uid() = old.id then 'self' else 'staff' end,
    coalesce(nullif(current_setting('gp.del_reason', true), ''), ''),
    greatest(0, (now() at time zone 'Europe/Paris')::date - (old.created_at at time zone 'Europe/Paris')::date),
    case when exists (select 1 from public.test_accounts t where t.user_id = old.id) then 'test' when old.role in ('admin', 'owner') then 'staff' else 'user' end);
  delete from private.sd_act a where a.who = private.sd_hash(old.id::text);
  return old;
exception when others then
  return old;
end;
$$;
revoke all on function private.sd_gone_note() from public, anon, authenticated;
drop trigger if exists profiles_sd_gone on public.profiles;
create trigger profiles_sd_gone before delete on public.profiles
  for each row execute function private.sd_gone_note();

create or replace function public.delete_my_account_why(p_reason text default null)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_r text := lower(btrim(coalesce(p_reason, '')));
  v_out text;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if v_r not in ('', 'not_playing', 'privacy', 'new_account', 'too_many_messages', 'problems', 'other') then
    v_r := 'other';
  end if;
  perform set_config('gp.del_reason', v_r, true);
  v_out := public.delete_my_account();
  if v_out = 'requested' then
    insert into private.sd_gone (kind, reason, age_days, acct)
    select 'request', v_r, greatest(0, (now() at time zone 'Europe/Paris')::date - (p.created_at at time zone 'Europe/Paris')::date), private.sd_acct(v_uid)
    from public.profiles p where p.id = v_uid;
  end if;
  return v_out;
end;
$$;
revoke all on function public.delete_my_account_why(text) from public, anon, authenticated;
grant execute on function public.delete_my_account_why(text) to authenticated;

create table if not exists private.sd_ticket (
  ticket_id bigint primary key,
  opened_at timestamptz not null,
  first_staff_at timestamptz,
  closed_at timestamptz,
  acct text not null default 'user'
);
create index if not exists sd_ticket_opened_idx on private.sd_ticket (opened_at);
alter table private.sd_ticket enable row level security;
revoke all on table private.sd_ticket from public, anon, authenticated;

create or replace function private.sd_ticket_note()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'tickets' then
    if tg_op = 'INSERT' then
      insert into private.sd_ticket (ticket_id, opened_at, acct, topic) values (new.id, new.created_at, private.sd_acct(new.user_id), case when new.subject like 'Report: %' then 'report' end) on conflict (ticket_id) do nothing;
    elsif new.status is distinct from old.status then
      insert into private.sd_ticket as t (ticket_id, opened_at, acct, closed_at)
      values (new.id, new.created_at, private.sd_acct(new.user_id), case when new.status = 'closed' then now() end)
      on conflict (ticket_id) do update set closed_at = case when new.status = 'closed' then coalesce(t.closed_at, now()) else null end;
      if new.status = 'open' and old.status = 'closed' then
        insert into private.sd_ticket_ev (ticket_id, by_staff) values (new.id, auth.uid() is distinct from new.user_id);
      end if;
    end if;
  elsif new.is_admin then
    update private.sd_ticket t set first_staff_at = new.created_at
    where t.ticket_id = new.ticket_id and t.first_staff_at is null
      and not exists (select 1 from public.tickets k where k.id = new.ticket_id and k.user_id = new.author_id);
  end if;
  return null;
exception when others then
  return null;
end;
$$;
revoke all on function private.sd_ticket_note() from public, anon, authenticated;
drop trigger if exists tickets_sd_note on public.tickets;
create trigger tickets_sd_note after insert or update of status on public.tickets
  for each row execute function private.sd_ticket_note();
drop trigger if exists ticket_messages_sd_note on public.ticket_messages;
create trigger ticket_messages_sd_note after insert on public.ticket_messages
  for each row execute function private.sd_ticket_note();

insert into private.sd_ticket (ticket_id, opened_at, first_staff_at, closed_at, acct)
select k.id, k.created_at,
  (select min(m.created_at) from public.ticket_messages m where m.ticket_id = k.id and m.is_admin and m.author_id is distinct from k.user_id),
  case when k.status = 'closed' then k.updated_at end,
  private.sd_acct(k.user_id)
from public.tickets k
on conflict (ticket_id) do nothing;

create table if not exists private.sd_roll (
  day date not null,
  k text not null,
  game text not null default '',
  cc text not null default '',
  dev text not null default '',
  acct text not null default '',
  n bigint not null default 0,
  s double precision not null default 0,
  primary key (day, k, game, cc, dev, acct)
);
create index if not exists sd_roll_k_idx on private.sd_roll (k, day);
alter table private.sd_roll enable row level security;
revoke all on table private.sd_roll from public, anon, authenticated;

create table if not exists private.sd_act (
  day date not null,
  who text not null,
  game text not null default '',
  acct text not null default '',
  cc text not null default '',
  dev text not null default '',
  born date,
  hrs integer not null default 0,
  primary key (day, who, game)
);
create index if not exists sd_act_who_idx on private.sd_act (who, day);
create index if not exists sd_act_born_idx on private.sd_act (born) where game = '';
alter table private.sd_act enable row level security;
revoke all on table private.sd_act from public, anon, authenticated;

create table if not exists private.sd_mark (
  day date primary key,
  at timestamptz not null default now(),
  ms integer,
  final boolean not null default false
);
alter table private.sd_mark enable row level security;
revoke all on table private.sd_mark from public, anon, authenticated;

create or replace function private.sd_roll_day(p_day date)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_t0 timestamptz := (p_day::timestamp at time zone 'Europe/Paris');
  v_t1 timestamptz := ((p_day + 1)::timestamp at time zone 'Europe/Paris');
  v_c0 timestamptz := clock_timestamp();
  v_n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('gameplay:sd_roll', 0));
  delete from private.sd_roll where day = p_day;
  delete from private.sd_act where day = p_day;
  if to_regclass('pg_temp.sd_x') is not null then drop table pg_temp.sd_x; end if;
  if to_regclass('pg_temp.sd_s') is not null then drop table pg_temp.sd_s; end if;
  if to_regclass('pg_temp.sd_e') is not null then drop table pg_temp.sd_e; end if;
  if to_regclass('pg_temp.sd_q') is not null then drop table pg_temp.sd_q; end if;
  create temporary table sd_x on commit drop as
  select e.id, e.created_at, coalesce(e.client_at, e.created_at) as at, e.session_id, e.event,
    case when e.game_id is not null then e.game_id when e.props ->> 'game' ~ '^[a-z0-9][a-z0-9-]{0,39}$' then e.props ->> 'game' else '' end as game,
    e.props as p, e.device, coalesce(e.user_id, l.user_id) as uid, e.visitor_id, e.skip,
    extract(epoch from coalesce(e.client_at, e.created_at) - lag(coalesce(e.client_at, e.created_at)) over (partition by e.session_id order by coalesce(e.client_at, e.created_at), e.id)) as gap
  from public.analytics_events e
  left join private.an_link l on e.user_id is null and l.k = 's:' || e.session_id
  where e.created_at >= v_t0 and e.created_at < v_t1;
  create temporary table sd_s on commit drop as
  select x.session_id,
    coalesce(nullif(max(s.cc), ''), max(upper(coalesce(nullif(x.p ->> 'scc', ''), x.p ->> 'cc'))) filter (where x.event = 'env_geo' and coalesce(nullif(x.p ->> 'scc', ''), x.p ->> 'cc', '') ~ '^[A-Za-z][A-Za-z0-9]$'), '') as cc,
    coalesce(nullif(max(s.region), ''), left(max(x.p ->> 'region') filter (where x.event = 'env_geo'), 40), '') as region,
    coalesce(max(x.device), '') as dev,
    case max(x.skip) when 2 then 'test' when 1 then 'staff' else case when bool_or(x.uid is not null) then 'user' else 'anon' end end as acct,
    private.sd_hash(coalesce(max(x.uid::text), 'v:' || max(x.visitor_id), 's:' || x.session_id)) as who,
    max(x.uid::text)::uuid as uid,
    min(x.at) as t0, max(x.at) as t1,
    case when bool_or(x.gap > 1800) then coalesce(sum(x.gap) filter (where x.gap <= 1800), 0)
      else greatest(extract(epoch from max(x.at) - min(x.at)), coalesce(max(private.jnum(x.p, 'dur')) filter (where x.event = 'sess_sum'), 0)) end as dur,
    1 + count(*) filter (where x.gap > 1800) as np,
    min(x.at) filter (where x.event = 'game_launch') as fl,
    count(*) filter (where x.event = 'view') as views,
    (array_agg(x.p ->> 'v' order by x.at, x.id) filter (where x.event = 'view'))[1] as ent,
    coalesce((array_agg(x.p ->> 'v' order by x.at desc, x.id desc) filter (where x.event = 'page_time' and private.jbool(x.p, 'exit'))) [1],
      (array_agg(x.p ->> 'v' order by x.at desc, x.id desc) filter (where x.event = 'view'))[1]) as ext,
    coalesce((array_agg(x.p ->> 'ref' order by x.at, x.id) filter (where x.event = 'env_caps'))[1], (array_agg(coalesce(nullif(x.p ->> 'ref', ''), 'direct') order by x.at, x.id) filter (where x.event = 'session'))[1]) as ref,
    (array_agg(x.p order by x.at, x.id) filter (where x.event = 'env_dev'))[1] as dv,
    (array_agg(x.p order by x.at, x.id) filter (where x.event = 'env_scr'))[1] as sc,
    (array_agg(x.p order by x.at, x.id) filter (where x.event = 'env_geo'))[1] as geo,
    (array_agg(x.p order by x.at desc, x.id desc) filter (where x.event = 'sess_sum'))[1] as sm
  from pg_temp.sd_x x
  left join private.sd_sess s on s.session_id = x.session_id
  group by x.session_id;
  create temporary table sd_q on commit drop as
  select q.session_id, min(q.at) as t0, max(q.at) as t1, extract(epoch from max(q.at) - min(q.at)) as dur
  from (select x.session_id, x.at, count(*) filter (where x.gap > 1800) over (partition by x.session_id order by x.at, x.id) as pc from pg_temp.sd_x x) q
  group by q.session_id, q.pc;
  create temporary table sd_e on commit drop as
  select x.*, s.cc, s.dev as sdev, s.acct, s.who
  from pg_temp.sd_x x join pg_temp.sd_s s on s.session_id = x.session_id;

  insert into private.sd_roll (day, k, game, cc, dev, acct, n, s)
  select p_day, u.k, u.game, u.cc, u.dev, u.acct, sum(u.n), sum(u.s)
  from (
    select 'm3.n' as k, '' as game, s.cc, s.dev, s.acct, s.np::bigint as n, s.dur::float8 as s from pg_temp.sd_s s
    union all select 'm3.b:' || private.sd_bk((case when s.np = 1 then s.dur else q.dur end)::numeric, array[60, 300, 900, 1800, 3600]), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s join pg_temp.sd_q q on q.session_id = s.session_id
    union all select 'm3.h0:' || extract(hour from q.t0 at time zone 'Europe/Paris')::int, '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s join pg_temp.sd_q q on q.session_id = s.session_id
    union all select 'm3.h1:' || extract(hour from q.t1 at time zone 'Europe/Paris')::int, '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s join pg_temp.sd_q q on q.session_id = s.session_id
    union all select 'm4.scr', '', s.cc, s.dev, s.acct, 1, s.views from pg_temp.sd_s s
    union all select 'm4.ent:' || left(coalesce(s.ent, '?'), 24), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s
    union all select 'm4.ext:' || left(coalesce(s.ext, '?'), 24), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s
    union all select 'm7:' || left(coalesce(nullif(s.ref, ''), 'direct'), 60), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.ref is not null
    union all select 'm8.t', '', s.cc, s.dev, s.acct, 1, greatest(0, extract(epoch from s.fl - s.t0)) from pg_temp.sd_s s where s.fl is not null
    union all select 'm8.b:' || private.sd_bk(greatest(0, extract(epoch from s.fl - s.t0))::numeric, array[5, 15, 30, 60, 120, 300]), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.fl is not null
    union all select 'm8.none', '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.fl is null
    union all select 'm23:' || left(coalesce(nullif(s.dv ->> 'brv', ''), 'Unknown'), 30), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.dv is not null
    union all select 'm24:' || left(coalesce(nullif(s.dv ->> 'osv', ''), 'Unknown'), 30), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.dv is not null
    union all select 'm25.t:' || coalesce(nullif(s.dev, ''), 'unknown'), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s
    union all select 'm25.res:' || left(s.sc ->> 'res', 12), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.sc ->> 'res' ~ '^[0-9]{2,5}x[0-9]{2,5}$'
    union all select 'm25.dpr:' || round(private.jnum(s.sc, 'dpr'), 2)::text, '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where private.jnum(s.sc, 'dpr') between 0.25 and 8
    union all select 'm26:' || private.sd_gpu(s.dv ->> 'gpu'), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.dv is not null
    union all select 'm27.c:' || coalesce(private.sd_bk(private.jnum(s.dv, 'cores'), array[3, 5, 9, 17]), '?'), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.dv is not null
    union all select 'm27.m:' || coalesce(private.jnum(s.dv, 'mem')::text, '?'), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.dv is not null
    union all select 'm31.net:' || left(coalesce(nullif(s.geo ->> 'net', ''), '?'), 12), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.geo is not null
    union all select 'm31.ct:' || left(coalesce(nullif(s.geo ->> 'ctype', ''), '?'), 12), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.geo is not null
    union all select 'm31.dl:' || coalesce(private.sd_bk(private.jnum(s.geo, 'dl'), array[0.5, 1, 2, 5, 10, 25, 50, 100]), '?'), '', s.cc, s.dev, s.acct, 1, coalesce(private.jnum(s.geo, 'dl'), 0) from pg_temp.sd_s s where s.geo is not null
    union all select 'm31.rtt:' || coalesce(private.sd_bk(private.jnum(s.geo, 'rtt'), array[50, 100, 200, 400, 800]), '?'), '', s.cc, s.dev, s.acct, 1, coalesce(private.jnum(s.geo, 'rtt'), 0) from pg_temp.sd_s s where s.geo is not null
    union all select 'm48:' || coalesce(nullif(upper(s.cc), ''), '??'), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s
    union all select 'm48.r:' || upper(s.cc) || '/' || s.region, '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.cc <> '' and s.region <> ''
    union all select 'm49.lang:' || left(s.sm ->> 'lang', 8), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where coalesce(s.sm ->> 'lang', '') <> ''
    union all select 'm49.theme:' || left(s.sm ->> 'theme', 12), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where coalesce(s.sm ->> 'theme', '') <> ''

    union all select 'm9.open', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_open'
    union all select 'm9.launch', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_launch'
    union all select 'm9.play', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_play'
    union all select 'm9.fail', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'error' and e.p ->> 'where' in ('load', 'mount')
    union all select 'm10.t', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'lt'), private.jnum(e.p, 'ms')) from pg_temp.sd_e e where e.event = 'game_launch' and coalesce(private.jnum(e.p, 'lt'), private.jnum(e.p, 'ms')) between 0 and 600000
    union all select 'm10.b:' || private.sd_bk(coalesce(private.jnum(e.p, 'lt'), private.jnum(e.p, 'ms')), array[250, 500, 1000, 2000, 4000, 8000]), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_launch' and coalesce(private.jnum(e.p, 'lt'), private.jnum(e.p, 'ms')) between 0 and 600000
    union all select 'm11.t', g.game, g.cc, g.sdev, g.acct, 1, g.sec from (select e.session_id, coalesce(nullif(e.game, ''), '-') as game, e.cc, e.sdev, e.acct, sum(coalesce(private.jnum(e.p, 'sec'), 0)) as sec from pg_temp.sd_e e where e.event = 'game_time' group by 1, 2, 3, 4, 5) g
    union all select 'm11.b:' || private.sd_bk(g.sec, array[60, 300, 900, 1800, 3600]), g.game, g.cc, g.sdev, g.acct, 1, 0 from (select e.session_id, coalesce(nullif(e.game, ''), '-') as game, e.cc, e.sdev, e.acct, sum(coalesce(private.jnum(e.p, 'sec'), 0)) as sec from pg_temp.sd_e e where e.event = 'game_time' group by 1, 2, 3, 4, 5) g
    union all select 'm12.fin', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'rounds'), 0) from pg_temp.sd_e e where e.event = 'game_quit'
    union all select 'm12.start', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'rs'), private.jnum(e.p, 'rounds'), 0) from pg_temp.sd_e e where e.event = 'game_quit'
    union all select 'm12.ab', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'ab'), 0) from pg_temp.sd_e e where e.event = 'game_quit'
    union all select 'm13.lv:' || case when private.jnum(e.p, 'lv') is null then 'none' when private.jnum(e.p, 'lv') >= 50 then '50+' else greatest(0, floor(private.jnum(e.p, 'lv')))::int::text end, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_quit'
    union all select 'm13.why:' || left(coalesce(e.p ->> 'why', '?'), 12), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_quit'
    union all select 'm13.last', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'last') from pg_temp.sd_e e where e.event = 'game_quit' and private.jnum(e.p, 'last') is not null
    union all select 'm14.n:' || left(coalesce(nullif(e.p ->> 'dif', ''), '-'), 24), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'w'), 0) from pg_temp.sd_e e where e.event = 'game_quit' and (coalesce(e.p ->> 'dif', '') <> '' or coalesce(private.jnum(e.p, 'w'), 0) + coalesce(private.jnum(e.p, 'l'), 0) > 0)
    union all select 'm14.l:' || left(coalesce(nullif(e.p ->> 'dif', ''), '-'), 24), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'l'), 0) from pg_temp.sd_e e where e.event = 'game_quit' and (coalesce(e.p ->> 'dif', '') <> '' or coalesce(private.jnum(e.p, 'w'), 0) + coalesce(private.jnum(e.p, 'l'), 0) > 0)
    union all select 'm15.b:' || to_char(floor(log(10, v.v::numeric) * 4) / 4, 'FM990.00'), v.game, v.cc, v.sdev, v.acct, 1, v.v
      from (select coalesce(nullif(e.game, ''), '-') as game, e.cc, e.sdev, e.acct, x.value::float8 as v
        from pg_temp.sd_e e, jsonb_array_elements_text(case when jsonb_typeof(e.p -> 'sc') = 'array' and jsonb_array_length(e.p -> 'sc') > 0 then e.p -> 'sc' when jsonb_typeof(e.p -> 'last') = 'number' then jsonb_build_array(e.p -> 'last') else '[]'::jsonb end) x
        where e.event = 'game_quit' and x.value ~ '^[0-9.eE+-]+$') v
      where v.v > 0 and v.v < 1e15
    union all select 'm16:' || left(coalesce(nullif(e.p ->> 'mo', ''), 'unknown'), 12), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_quit'
    union all select 'm17', g.game, g.cc, g.sdev, g.acct, 1, g.n from (select e.session_id, coalesce(nullif(e.game, ''), '-') as game, e.cc, e.sdev, e.acct, count(*) as n from pg_temp.sd_e e where e.event = 'restart' group by 1, 2, 3, 4, 5) g
    union all select 'm18.show:' || left(coalesce(nullif(split_part(i.v, '|', 2), ''), '?'), 12), split_part(i.v, '|', 1), e.cc, e.sdev, e.acct, 1, 0
      from pg_temp.sd_e e, jsonb_array_elements_text(case when jsonb_typeof(e.p -> 'l') = 'array' then e.p -> 'l' else '[]'::jsonb end) i(v)
      where e.event = 'impr' and split_part(i.v, '|', 1) ~ '^[a-z0-9][a-z0-9-]{0,39}$'
    union all select 'm18.click:' || left(coalesce(nullif(e.p ->> 'src', ''), '?'), 12), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'tile_click'
    union all select 'm19.fav:' || case when private.jbool(e.p, 'on') then 'on' else 'off' end, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'favourite'
    union all select 'm19.search', '', e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'search'
    union all select 'm19.search_go', '', e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'search_go'
    union all select 'm19.cat:' || left(coalesce(e.p ->> 'k', '?') || '=' || coalesce(e.p ->> 'v', '?'), 40), '', e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'filter' and private.jbool(e.p, 'on') is not false
    union all select 'm19.sort:' || left(coalesce(e.p ->> 'v', '?'), 20), '', e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'sort'
    union all select 'm20:' || left(lower(btrim(e.p ->> 'q')), 40), '', e.cc, e.sdev, e.acct, 1, case when private.jnum(e.p, 'n') = 0 then 1 else 0 end from pg_temp.sd_e e where e.event = 'search' and coalesce(btrim(e.p ->> 'q'), '') <> ''
    union all select 'm21.fs', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'fullscreen'
    union all select 'm21.th:' || case when e.p ->> 'v' in ('true', 'false') then case when (e.p ->> 'v')::boolean then 'on' else 'off' end else '?' end, '', e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'setting' and e.p ->> 'k' = 'theater'
    union all select 'm22.best', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'record'
    union all select 'm22.' || case when e.p ->> 'k' in ('ach', 'level') then e.p ->> 'k' else 'ach' end, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'milestone'
    union all select 'm28.fr', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'fr') from pg_temp.sd_e e where e.event = 'game_time' and private.jnum(e.p, 'fr') >= 60 and private.jnum(e.p, 'fps') > 0
    union all select 'm28.ft', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'fr') / private.jnum(e.p, 'fps') from pg_temp.sd_e e where e.event = 'game_time' and private.jnum(e.p, 'fr') >= 60 and private.jnum(e.p, 'fps') > 0
    union all select 'm28.sl', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'sl'), 0) from pg_temp.sd_e e where e.event = 'game_time' and private.jnum(e.p, 'fr') >= 60 and private.jnum(e.p, 'fps') > 0
    union all select 'm28.lf', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'lf'), 0) from pg_temp.sd_e e where e.event = 'game_time' and private.jnum(e.p, 'fr') >= 60 and private.jnum(e.p, 'fps') > 0
    union all select 'm28.b:' || private.sd_bk(private.jnum(e.p, 'fps'), array[20, 30, 45, 55]), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'game_time' and private.jnum(e.p, 'fr') >= 60 and private.jnum(e.p, 'fps') > 0
    union all select 'm29.t', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'mb') from pg_temp.sd_e e where e.event = 'mem10' and private.jnum(e.p, 'mb') > 0
    union all select 'm29.b:' || private.sd_bk(private.jnum(e.p, 'mb'), array[50, 100, 200, 400, 800, 1600]), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'mem10' and private.jnum(e.p, 'mb') > 0
    union all select 'm30.' || m.k || ':' || private.sd_bk(private.jnum(e.p, m.k), array[100, 200, 500, 800, 1000, 1500, 2000, 2500, 3000, 4000, 6000, 10000]), '', e.cc, e.sdev, e.acct, 1, private.jnum(e.p, m.k)
      from pg_temp.sd_e e, unnest(array['ttfb', 'fp', 'fcp', 'lcp']) m(k)
      where e.event = 'vitals' and private.jnum(e.p, m.k) between 0 and 600000
    union all select 'm32:' || private.sd_sig(e.p), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'error'
    union all select 'm32.br:' || left(coalesce(nullif(s.dv ->> 'brv', ''), 'Unknown'), 30), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e join pg_temp.sd_s s on s.session_id = e.session_id where e.event = 'error'
    union all select 'm33.create:' || case when private.jnum(e.p, 'rt') = 1 and private.jnum(e.p, 'peer') = 1 then 'both' when private.jnum(e.p, 'rt') = 1 then 'site' when private.jnum(e.p, 'peer') = 1 then 'peerjs' else '?' end, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_create'
    union all select 'm33.join:' || left(coalesce(nullif(e.p ->> 'via', ''), '?'), 16), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_join'
    union all select 'm33.fail:' || left(coalesce(nullif(e.p ->> 'why', ''), '?'), 24), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_fail'
    union all select 'm33.retry', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_retry'
    union all select 'm34.t', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'ms') from pg_temp.sd_e e where e.event = 'party_join' and private.jnum(e.p, 'ms') between 0 and 600000
    union all select 'm34.b:' || private.sd_bk(private.jnum(e.p, 'ms') / 1000, array[2, 5, 10, 20, 40]), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_join' and private.jnum(e.p, 'ms') between 0 and 600000
    union all select 'm35:' || left(coalesce(nullif(e.p ->> 'via', ''), '?'), 16) || case when private.jnum(e.p, 'turn') = 1 or private.jbool(e.p, 'turn') then '+turn' else '' end, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_join'
    union all select 'm36.drop', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'drops'), 0) from pg_temp.sd_e e where e.event = 'party_end'
    union all select 'm36.back', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, coalesce(private.jnum(e.p, 'backs'), 0) from pg_temp.sd_e e where e.event = 'party_end'
    union all select 'm37.size:' || least(greatest(coalesce(private.jnum(e.p, 'players'), 0), 0), 99)::int, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_play'
    union all select 'm37.dur', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'sec') from pg_temp.sd_e e where e.event = 'party_end' and private.jnum(e.p, 'sec') >= 0
    union all select 'm37.b:' || private.sd_bk(private.jnum(e.p, 'sec'), array[60, 300, 900, 1800, 3600]), coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_end' and private.jnum(e.p, 'sec') >= 0
    union all select 'm38.' || case when private.jnum(e.p, 'pub') = 1 then 'pub' else 'priv' end, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_create'
    union all select 'm38.acc', coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'party_join' and private.jnum(e.p, 'inv') = 1
    union all select 'm44.' || left(coalesce(nullif(g.m, ''), '?'), 12) || ':' || left(coalesce(nullif(g.st, ''), '?'), 12), '', g.cc, g.sdev, g.acct, 1, 0 from (select distinct e.session_id, e.p ->> 'm' as m, e.p ->> 's' as st, e.cc, e.sdev, e.acct from pg_temp.sd_e e where e.event = 'su_step'
      and (not exists (select 1 from pg_temp.sd_e a where a.session_id = e.session_id and a.event = 'auth' and a.p ->> 'act' = 'signin')
        or exists (select 1 from pg_temp.sd_e a where a.session_id = e.session_id and a.event = 'su_step' and a.p ->> 'm' = e.p ->> 'm' and a.p ->> 's' not in ('open', 'start')))) g
    union all select 'm49:' || left(coalesce(e.p ->> 'k', '?'), 20) || ':' || left(coalesce(e.p ->> 'old', '?'), 20) || '>' || left(coalesce(e.p ->> 'v', '?'), 20), '', e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'setting'

    union all select 'm38.inv', '', '*', '*', private.sd_acct(d.from_id), 1, 0 from public.dms d where d.kind = 'invite' and d.created_at >= v_t0 and d.created_at < v_t1
    union all select 'm40:' || left(coalesce(d.kind, '?'), 12), '', '*', '*', private.sd_acct(d.from_id), 1, 0 from public.dms d where d.created_at >= v_t0 and d.created_at < v_t1
    union all select 'm39.sent', '', '*', '*', private.sd_acct(f.from_id), 1, 0 from public.friend_requests f where f.created_at >= v_t0 and f.created_at < v_t1
    union all select 'm39.' || left(f.status, 12), '', '*', '*', private.sd_acct(f.to_id), 1, extract(epoch from f.updated_at - f.created_at) from public.friend_requests f where f.status <> 'pending' and f.updated_at >= v_t0 and f.updated_at < v_t1
    union all select 'm41.block', '', '*', '*', private.sd_acct(b.blocker), 1, 0 from public.user_blocks b where b.created_at >= v_t0 and b.created_at < v_t1
    union all select 'm41.rep:' || left(coalesce(r.reason, '?'), 24), '', '*', '*', private.sd_acct(r.reporter), 1, 0 from public.user_reports r where r.created_at >= v_t0 and r.created_at < v_t1
    union all select 'm42.open', '', '*', '*', t.acct, 1, 0 from private.sd_ticket t where t.opened_at >= v_t0 and t.opened_at < v_t1
    union all select 'm42.reply', '', '*', '*', t.acct, 1, extract(epoch from t.first_staff_at - t.opened_at) from private.sd_ticket t where t.first_staff_at >= v_t0 and t.first_staff_at < v_t1
    union all select 'm42.res', '', '*', '*', t.acct, 1, extract(epoch from t.closed_at - t.opened_at) from private.sd_ticket t where t.closed_at >= v_t0 and t.closed_at < v_t1
    union all select 'm43.idea:' || left(coalesce(i.kind, '?'), 16), '', '*', '*', private.sd_acct(i.user_id), 1, 0 from public.ideas i where i.created_at >= v_t0 and i.created_at < v_t1
    union all select 'm43.vote:' || case when v.vote > 0 then 'up' else 'down' end, v.game_id, '*', '*', private.sd_acct(v.user_id), 1, 0 from public.game_votes v where v.created_at >= v_t0 and v.created_at < v_t1
    union all select 'm44.acct:' || left(coalesce(u.raw_app_meta_data ->> 'provider', 'email'), 12), '', '*', '*', private.sd_acct(u.id), 1, 0 from auth.users u where u.created_at >= v_t0 and u.created_at < v_t1
    union all select 'm45.' || q.method || ':' || case when q.ok then 'ok' else 'fail' end, '', q.cc, '*', private.sd_acct(q.uid), 1, 0 from private.sd_sec q where q.kind = 'login' and q.at >= v_t0 and q.at < v_t1
    union all select 'm45.code:' || coalesce(nullif(q.code, ''), '?'), '', q.cc, '*', private.sd_acct(q.uid), 1, 0 from private.sd_sec q where q.kind = 'login' and not q.ok and q.at >= v_t0 and q.at < v_t1
    union all select 'm44.srv:' || q.kind || ':' || case when q.ok then 'ok' else 'fail' end, '', q.cc, '*', private.sd_acct(q.uid), 1, 0 from private.sd_sec q where (q.kind = 'signup' or (q.kind = 'verify' and q.method = 'email')) and q.at >= v_t0 and q.at < v_t1
    union all select 'm46.' || g.kind || ':' || coalesce(nullif(g.reason, ''), 'none'), '', '*', '*', g.acct, 1, coalesce(g.age_days, 0) from private.sd_gone g where g.at >= v_t0 and g.at < v_t1
    union all select 'm47:' || left(h.action, 30), '', '*', '*', private.sd_acct(h.uid), 1, case when h.full_hit then 1 else 0 end from private.rate_hits h where h.at >= v_t0 and h.at < v_t1
    union all select 'm50:' || private.sd_ban_kind(l.action, l.detail), '', '*', '*', private.sd_acct(l.target_user), 1, 0 from public.admin_log l where l.at >= v_t0 and l.at < v_t1 and private.sd_ban_kind(l.action, l.detail) is not null
    union all select 'm50.rep:' || private.sd_ban_kind(l.action, l.detail), '', '*', '*', private.sd_acct(l.target_user), 1, 0 from public.admin_log l
      where l.at >= v_t0 and l.at < v_t1 and private.sd_ban_kind(l.action, l.detail) in ('account', 'device', 'ip')
        and exists (select 1 from public.admin_log o where o.at < l.at and private.sd_ban_kind(o.action, o.detail) in ('account', 'device', 'ip')
          and ((l.target_user is not null and o.target_user = l.target_user) or (l.target_user is null and coalesce(l.detail ->> 'net', '') <> '' and o.detail ->> 'net' = l.detail ->> 'net')))
  ) u
  where u.k is not null and u.s is not null
  group by u.k, u.game, u.cc, u.dev, u.acct;
  get diagnostics v_n = row_count;

  insert into private.sd_act (day, who, game, acct, cc, dev, born, hrs)
  select p_day, a.who, a.game,
    (array['anon', 'user', 'staff', 'test'])[a.lv + 1], a.cc, a.dev,
    coalesce((select (p.created_at at time zone 'Europe/Paris')::date from public.profiles p where p.id = a.uid),
      (select min(o.day) from private.sd_act o where o.who = a.who and o.day < p_day), p_day),
    a.hrs
  from (
    select e.who, g.game, max(case e.acct when 'test' then 3 when 'staff' then 2 when 'user' then 1 else 0 end) as lv,
      max(e.cc) as cc, max(e.sdev) as dev, max(e.uid::text)::uuid as uid,
      bit_or(1 << extract(hour from e.created_at at time zone 'Europe/Paris')::int) as hrs
    from pg_temp.sd_e e
    cross join lateral (select '' as game union all select e.game where e.game <> '' and e.event in ('game_launch', 'game_play', 'game_time', 'game_quit', 'game_active')) g
    where e.who is not null
    group by e.who, g.game
  ) a;

  if to_regprocedure('private.sd_roll_x(date)') is not null then
    perform private.sd_roll_x(p_day);
  end if;
  insert into private.sd_mark as m (day, at, ms, final)
  values (p_day, now(), (extract(epoch from clock_timestamp() - v_c0) * 1000)::integer, now() > v_t1 + interval '3 hours')
  on conflict (day) do update set at = excluded.at, ms = excluded.ms, final = excluded.final;
  if to_regclass('pg_temp.sd_x') is not null then drop table pg_temp.sd_x; end if;
  if to_regclass('pg_temp.sd_s') is not null then drop table pg_temp.sd_s; end if;
  if to_regclass('pg_temp.sd_e') is not null then drop table pg_temp.sd_e; end if;
  if to_regclass('pg_temp.sd_q') is not null then drop table pg_temp.sd_q; end if;
  return v_n;
end;
$$;
revoke all on function private.sd_roll_day(date) from public, anon, authenticated;

create or replace function private.sd_sweep()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  delete from private.sd_sess where first_at < now() - interval '400 days';
  update private.sd_sec set ip_h = null where ip_h is not null and at < now() - interval '30 days';
  delete from private.sd_sec where at < now() - interval '90 days';
  delete from private.sd_act where day < (now() at time zone 'Europe/Paris')::date - 730;
  delete from private.sd_roll where day < (now() at time zone 'Europe/Paris')::date - 1096;
  if to_regclass('private.sd_consent') is not null then
    delete from private.sd_consent where day < (now() at time zone 'Europe/Paris')::date - 1096;
  end if;
  delete from private.sd_roll where k like 'm20:%' and day < (now() at time zone 'Europe/Paris')::date - 400;
  delete from private.sd_gone where at < now() - interval '1096 days';
  delete from private.sd_ticket where opened_at < now() - interval '1096 days';
  if to_regclass('private.sd_adb') is not null then
    delete from private.sd_adb where day < (now() at time zone 'Europe/Paris')::date - 1096;
  end if;
  if to_regclass('private.sd_ticket_ev') is not null then
    delete from private.sd_ticket_ev where at < now() - interval '1096 days';
  end if;
  delete from private.sd_mark where day < (now() at time zone 'Europe/Paris')::date - 1096;
end;
$$;
revoke all on function private.sd_sweep() from public, anon, authenticated;

create or replace function private.sd_roll_due(p_from date default null, p_to date default null, p_max integer default 7)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_to date := least(coalesce(p_to, v_today), v_today);
  v_from date := greatest(coalesce(p_from, v_today - 7), v_today - 400);
  v_d date;
  v_n integer := 0;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('gameplay:sd_due', 0)) then
    return -1;
  end if;
  for v_d in
    select g.d::date from generate_series(v_to, v_from, interval '-1 day') g(d)
    left join private.sd_mark m on m.day = g.d::date
    where m.day is null or (not m.final and m.at < now() - case when g.d::date = v_today then interval '5 minutes' else interval '30 minutes' end)
    order by (m.day is not null), g.d desc
  loop
    exit when v_n >= greatest(1, coalesce(p_max, 7));
    perform private.sd_roll_day(v_d);
    v_n := v_n + 1;
  end loop;
  if random() < 0.05 or not exists (select 1 from private.sd_mark m where m.day = v_today - 1) then
    perform private.sd_sweep();
  end if;
  return v_n;
end;
$$;
revoke all on function private.sd_roll_due(date, date, integer) from public, anon, authenticated;

create or replace function private.sd_tick()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or exists (select 1 from pg_catalog.pg_extension x where x.extname = 'pg_cron') then
    return null;
  end if;
  if coalesce((select m.at from private.sd_mark m where m.day = (now() at time zone 'Europe/Paris')::date), 'epoch') < now() - interval '20 minutes' then
    perform private.sd_roll_due(null, null, 2);
  end if;
  return null;
exception when others then
  return null;
end;
$$;
revoke all on function private.sd_tick() from public, anon, authenticated;
drop trigger if exists analytics_sd_tick on public.analytics_events;
create trigger analytics_sd_tick after insert on public.analytics_events
  for each statement execute function private.sd_tick();

do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'gameplay-sd-roll';
    perform cron.schedule('gameplay-sd-roll', '*/10 * * * *', 'select private.sd_roll_due(null, null, 4)');
  end if;
exception when others then
  raise notice 'pg_cron job not created: %', sqlerrm;
end;
$$;

create or replace function private.sd_m6(p_from date, p_to date, p_game text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_g text := nullif(btrim(coalesce(p_game, '')), '');
  r jsonb;
begin
  with s48 as (
    select s.at, case when v_g is null then s.n else coalesce((s.g ->> v_g)::integer, 0) end as n
    from private.online_sec s where s.at > now() - interval '48 hours'
  ), m48 as (
    select m.at, case when v_g is null then m.n else coalesce((m.g ->> v_g)::integer, 0) end as n
    from private.online_min m where m.at > now() - interval '48 hours'
  )
  select jsonb_build_object(
    'src', 'sec',
    'now', coalesce((select x.n from s48 x where x.at > now() - interval '10 seconds' order by x.at desc limit 1), 0),
    'best', (select jsonb_build_object('n', p.n, 'at', p.at) from private.online_peak p where p.scope = coalesce('g:' || v_g, 'site')),
    'sec', (select jsonb_build_object('n', x.n, 'at', x.at) from s48 x order by x.n desc, x.at desc limit 1),
    'min', (select jsonb_build_object('n', x.n, 'at', x.at) from m48 x order by x.n desc, x.at desc limit 1),
    'h1', coalesce((select jsonb_agg(jsonb_build_array(extract(epoch from x.at)::bigint, x.n) order by x.at) from m48 x where x.at > now() - interval '1 hour'), '[]'::jsonb),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('d', d.day, 'n', case when v_g is null then d.n else coalesce((d.g -> v_g ->> 'n')::integer, 0) end,
        'at', case when v_g is null then d.at else (d.g -> v_g ->> 'at')::timestamptz end) order by d.day)
      from private.online_day d where d.day between p_from and p_to
    ), '[]'::jsonb),
    'games', coalesce((
      select jsonb_agg(jsonb_build_object('g', k.key, 'n', k.value::integer) order by k.value::integer desc)
      from (select s.g from private.online_sec s where s.at > now() - interval '10 seconds' order by s.at desc limit 1) z, jsonb_each_text(z.g) k
      where k.value ~ '^[0-9]+$' and k.value::integer > 0
    ), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;
revoke all on function private.sd_m6(date, date, text) from public, anon, authenticated;

drop function if exists public.admin_measures(date, date, text, text, text, text);
create or replace function public.admin_measures(p_from date default null, p_to date default null, p_game text default null, p_cc text default null, p_dev text default null, p_acct text default 'players', p_fresh boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_to date := least(coalesce(p_to, (now() at time zone 'Europe/Paris')::date), (now() at time zone 'Europe/Paris')::date);
  v_from date;
  v_acct text[];
  v_game text := nullif(btrim(coalesce(p_game, '')), '');
  v_cc text := nullif(upper(btrim(coalesce(p_cc, ''))), '');
  v_dev text := nullif(btrim(coalesce(p_dev, '')), '');
  v_gm integer[] := array[9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 28, 29, 32, 33, 34, 35, 36, 37, 38, 43];
  v_step integer;
  v_pend integer;
  r jsonb;
begin
  v_from := greatest(least(coalesce(p_from, v_to - 29), v_to), v_to - 1095);
  v_acct := case coalesce(p_acct, 'players')
    when 'all' then array['anon', 'user', 'staff', 'test']
    when 'user' then array['user', 'staff']
    when 'anon' then array['anon']
    when 'staff' then array['staff']
    when 'test' then array['test']
    else array['anon', 'user', 'staff'] end;
  if coalesce(p_fresh, false) and v_to = v_today then
    perform private.sd_roll_day(v_today);
  end if;
  perform private.sd_roll_due(greatest(v_from - 30, v_today - 400), v_to, 45);
  select count(*) into v_pend
  from generate_series(greatest(v_from - 30, v_today - 400), v_to, interval '1 day') g(d)
  left join private.sd_mark m on m.day = g.d::date
  where m.day is null;
  v_step := case when v_to - v_from > 120 then 7 else 1 end;
  with r0 as materialized (
    select x.day, x.k, x.game, x.n, x.s
    from private.sd_roll x
    where x.day between v_from and v_to
      and x.acct = any (v_acct)
      and (v_cc is null or x.cc in (v_cc, '*'))
      and (v_dev is null or x.dev in (v_dev, '*'))
      and (v_game is null or x.game = v_game or (x.game = '' and coalesce(substring(x.k from '^m([0-9]+)')::int, 0) <> all (v_gm)))
  ), a0 as materialized (
    select a.day, a.who, a.born, a.hrs
    from private.sd_act a
    where a.day between v_from - 29 and v_to
      and a.game = coalesce(v_game, '')
      and a.acct = any (v_acct)
      and (v_cc is null or a.cc = v_cc)
      and (v_dev is null or a.dev = v_dev)
  ), c0 as (
    select distinct on (a.who) a.who, a.born
    from private.sd_act a
    where a.game = '' and a.born between v_from and v_to and a.acct = any (v_acct)
      and (v_cc is null or a.cc = v_cc) and (v_dev is null or a.dev = v_dev)
    order by a.who, a.day
  )
  select jsonb_build_object(
    'from', v_from, 'to', v_to, 'today', v_today, 'at', now(), 'pending', v_pend,
    'filters', jsonb_build_object('game', v_game, 'cc', v_cc, 'dev', v_dev, 'acct', coalesce(p_acct, 'players')),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_array(q.k, q.game, q.n, round(q.s::numeric, 2)))
      from (
        select r0.k, r0.game, sum(r0.n) as n, sum(r0.s) as s from r0
        where r0.k not like 'm20:%' and r0.k not like 'm32:%'
        group by r0.k, r0.game
        union all
        select * from (select r0.k, '' as game, sum(r0.n) as n, sum(r0.s) as s from r0 where r0.k like 'm20:%' group by r0.k order by 3 desc, 1 limit 300) t20
        union all
        select * from (select r0.k, r0.game, sum(r0.n) as n, sum(r0.s) as s from r0 where r0.k like 'm32:%' group by r0.k, r0.game order by 3 desc, 1 limit 300) t32
      ) q
    ), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_array(q.day - v_from, q.f, q.n, round(q.s::numeric, 2)) order by q.day, q.f)
      from (
        select v_from + ((r0.day - v_from) / v_step) * v_step as day, split_part(r0.k, ':', 1) as f, sum(r0.n) as n, sum(r0.s) as s
        from r0
        group by 1, 2
      ) q
    ), '[]'::jsonb),
    'act', coalesce((
      select jsonb_agg(jsonb_build_object('d', q.d, 'dau', q.dau, 'wau', q.wau, 'mau', q.mau) order by q.d)
      from (
        select d.d::date as d,
          count(distinct a0.who) filter (where a0.day = d.d::date) as dau,
          count(distinct a0.who) filter (where a0.day > d.d::date - 7) as wau,
          count(distinct a0.who) as mau
        from generate_series(v_from, v_to, make_interval(days => v_step)) d(d)
        join a0 on a0.day > d.d::date - 30 and a0.day <= d.d::date
        group by 1
      ) q
    ), '[]'::jsonb),
    'ret', coalesce((
      select jsonb_agg(jsonb_build_object('wk', q.wk, 'n', q.n, 'e1', q.e1, 'r1', q.r1, 'e7', q.e7, 'r7', q.r7, 'e30', q.e30, 'r30', q.r30) order by q.wk)
      from (
        select date_trunc('week', c0.born)::date as wk, count(*) as n,
          count(*) filter (where c0.born + 1 <= v_today) as e1,
          count(*) filter (where c0.born + 1 <= v_today and exists (select 1 from private.sd_act b where b.who = c0.who and b.game = '' and b.day = c0.born + 1)) as r1,
          count(*) filter (where c0.born + 7 <= v_today) as e7,
          count(*) filter (where c0.born + 7 <= v_today and exists (select 1 from private.sd_act b where b.who = c0.who and b.game = '' and b.day = c0.born + 7)) as r7,
          count(*) filter (where c0.born + 30 <= v_today) as e30,
          count(*) filter (where c0.born + 30 <= v_today and exists (select 1 from private.sd_act b where b.who = c0.who and b.game = '' and b.day = c0.born + 30)) as r30
        from c0
        group by 1
      ) q
    ), '[]'::jsonb),
    'heat', coalesce((
      select jsonb_agg(jsonb_build_array(w.dw, h.h, round(coalesce(c.n, 0)::numeric / greatest(w.days, 1), 2)) order by w.dw, h.h)
      from (select g.dw, (select count(*) from generate_series(v_from, v_to, interval '1 day') z(d) where extract(isodow from z.d)::int - 1 = g.dw) as days from generate_series(0, 6) g(dw)) w
      cross join generate_series(0, 23) h(h)
      left join (
        select extract(isodow from a0.day)::int - 1 as dw, hh.h, count(*) as n
        from a0 cross join generate_series(0, 23) hh(h)
        where a0.day >= v_from and (a0.hrs >> hh.h) & 1 = 1
        group by 1, 2
      ) c on c.dw = w.dw and c.h = h.h
    ), '[]'::jsonb),
    'x', private.sd_more(v_from, v_to, v_game, v_cc, v_dev, v_acct),
    'm6', private.sd_m6(v_from, v_to, v_game),
    'errs', coalesce((
      select jsonb_agg(to_jsonb(q) order by q.n desc)
      from (
        select t.k, t.game, t.n, e.created_at as at, left(e.props ->> 'msg', 200) as msg, left(e.props ->> 'stk', 600) as stk, e.props ->> 'src' as src, private.jnum(e.props, 'line') as line, e.device
        from (select r0.k, r0.game, sum(r0.n) as n from r0 where r0.k like 'm32:%' group by 1, 2 order by 3 desc limit 40) t
        left join lateral (
          select x.created_at, x.props, x.device
          from public.analytics_events x
          where x.event = 'error' and x.created_at >= (v_from::timestamp at time zone 'Europe/Paris') and x.created_at < ((v_to + 1)::timestamp at time zone 'Europe/Paris')
            and (case when t.game = '-' then x.game_id is null else x.game_id = t.game end) and 'm32:' || private.sd_sig(x.props) = t.k
          order by x.created_at desc
          limit 1
        ) e on true
      ) q
    ), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;
revoke all on function public.admin_measures(date, date, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.admin_measures(date, date, text, text, text, text, boolean) to authenticated;

-- 2026-12-07 Header tile "Active today": the Data view's daily active number for today (accounts plus signed-out devices, staff included, test accounts left out)
create or replace function public.admin_active_today()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_today date := (now() at time zone 'Europe/Paris')::date;
begin
  if not exists (select 1 from private.sd_mark m where m.day = v_today and m.at > now() - interval '1 minute')
    and pg_try_advisory_xact_lock(hashtextextended('gameplay:sd_due', 0)) then
    perform private.sd_roll_day(v_today);
  end if;
  return jsonb_build_object('day', v_today, 'at', (select m.at from private.sd_mark m where m.day = v_today),
    'n', (select count(distinct a.who) from private.sd_act a where a.day = v_today and a.game = '' and a.acct in ('anon', 'user', 'staff')));
end;
$$;
revoke all on function public.admin_active_today() from public, anon, authenticated;
grant execute on function public.admin_active_today() to authenticated;

create or replace function public.admin_measures_dims()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return jsonb_build_object(
    'cc', coalesce((select jsonb_agg(q.cc order by q.n desc) from (select x.cc, sum(x.n) as n from private.sd_roll x where x.k = 'm3.n' and x.cc not in ('', '*') group by x.cc) q), '[]'::jsonb),
    'dev', coalesce((select jsonb_agg(distinct x.dev) from private.sd_roll x where x.k = 'm3.n' and x.dev not in ('', '*')), '[]'::jsonb),
    'first', (select min(m.day) from private.sd_mark m)
  );
end;
$$;
revoke all on function public.admin_measures_dims() from public, anon, authenticated;
grant execute on function public.admin_measures_dims() to authenticated;

-- ============================================================================
-- 2026-11-13 Playtime kept across sync batches: time over the per-batch limit is carried to later batches
-- ============================================================================
create table if not exists private.sync_carry (
  user_id uuid not null references auth.users (id) on delete cascade,
  game_id text not null,
  seconds double precision not null default 0,
  primary key (user_id, game_id)
);
alter table private.sync_carry enable row level security;
revoke all on table private.sync_carry from public, anon, authenticated;

revoke all on function public.sync_game_stats(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.sync_game_stats(uuid, jsonb) to authenticated;

-- ============================================================================
-- 2026-11-13 Game services
-- ============================================================================
create table if not exists public.long_shot_counts (
  prompt text not null,
  answer text not null,
  n integer not null default 0,
  primary key (prompt, answer),
  constraint long_shot_counts_prompt_check check (prompt ~ '^[a-z0-9.-]{2,48}$'),
  constraint long_shot_counts_answer_check check (answer ~ '^[a-z0-9-]{1,40}$'),
  constraint long_shot_counts_n_check check (n >= 0)
);
create index if not exists long_shot_counts_top on public.long_shot_counts (prompt, n desc);

create table if not exists public.long_shot_totals (
  prompt text primary key,
  n integer not null default 0,
  keys integer not null default 0,
  constraint long_shot_totals_prompt_check check (prompt ~ '^[a-z0-9.-]{2,48}$'),
  constraint long_shot_totals_n_check check (n >= 0 and keys >= 0)
);

create table if not exists public.long_shot_seen (
  day integer not null,
  uid uuid not null references auth.users (id) on delete cascade,
  prompt text not null,
  primary key (day, uid, prompt)
);

alter table public.long_shot_counts enable row level security;
alter table public.long_shot_totals enable row level security;
alter table public.long_shot_seen enable row level security;
revoke all on table public.long_shot_counts from public, anon, authenticated;
revoke all on table public.long_shot_totals from public, anon, authenticated;
revoke all on table public.long_shot_seen from public, anon, authenticated;

create or replace function public.long_shot_answer(p_prompt text, p_answer text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_day integer := floor(extract(epoch from now()) / 86400)::integer;
  v_new boolean := false;
  v_had boolean;
  v_keys integer;
  v_today integer;
  v_n integer;
  v_t integer;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  if p_prompt is null or p_prompt !~ '^[a-z0-9.-]{2,48}$' or p_answer is null or p_answer !~ '^[a-z0-9-]{1,40}$' then
    raise exception 'Bad answer' using errcode = '22023';
  end if;
  if private.rate_ok('long_shot_answer', 100, interval '10 minutes') then
    select count(*) into v_today from public.long_shot_seen s where s.day = v_day and s.uid = v_uid;
    if v_today < 300 then
      insert into public.long_shot_seen (day, uid, prompt) values (v_day, v_uid, p_prompt) on conflict do nothing;
      v_new := found;
    end if;
  end if;
  if v_new then
    select exists (select 1 from public.long_shot_counts c where c.prompt = p_prompt and c.answer = p_answer) into v_had;
    select t.keys into v_keys from public.long_shot_totals t where t.prompt = p_prompt;
    if v_had or coalesce(v_keys, 0) < 2000 then
      insert into public.long_shot_counts as c (prompt, answer, n) values (p_prompt, p_answer, 1)
        on conflict (prompt, answer) do update set n = c.n + 1;
      insert into public.long_shot_totals as t (prompt, n, keys) values (p_prompt, 1, 1)
        on conflict (prompt) do update set n = t.n + 1, keys = t.keys + case when v_had then 0 else 1 end;
    else
      v_new := false;
    end if;
  end if;
  if random() < 0.01 then
    delete from public.long_shot_seen where day < v_day - 1;
  end if;
  select c.n into v_n from public.long_shot_counts c where c.prompt = p_prompt and c.answer = p_answer;
  select t.n into v_t from public.long_shot_totals t where t.prompt = p_prompt;
  return jsonb_build_object('n', coalesce(v_n, 0), 't', coalesce(v_t, 0), 'c', v_new);
end;
$$;
revoke all on function public.long_shot_answer(text, text) from public, anon, authenticated;
grant execute on function public.long_shot_answer(text, text) to authenticated;

create or replace function public.long_shot_stats(p_prompts text[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  if p_prompts is null or cardinality(p_prompts) = 0 then
    return '[]'::jsonb;
  end if;
  if cardinality(p_prompts) > 10 or exists (select 1 from unnest(p_prompts) x where x is null or x !~ '^[a-z0-9.-]{2,48}$') then
    raise exception 'Bad prompts' using errcode = '22023';
  end if;
  if auth.uid() is not null and exists (select 1 from public.profiles where id = auth.uid() and locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  perform private.rate_check('long_shot_stats', 60, interval '10 minutes');
  select coalesce(jsonb_agg(jsonb_build_object(
      'p', q.p,
      't', coalesce(t.n, 0),
      'a', coalesce((select jsonb_agg(jsonb_build_array(c.answer, c.n) order by c.n desc, c.answer)
                     from (select c2.answer, c2.n from public.long_shot_counts c2 where c2.prompt = q.p order by c2.n desc, c2.answer limit 40) c), '[]'::jsonb)
    )), '[]'::jsonb)
    into v
    from (select distinct x as p from unnest(p_prompts) x) q
    left join public.long_shot_totals t on t.prompt = q.p;
  return v;
end;
$$;
revoke all on function public.long_shot_stats(text[]) from public, anon, authenticated;
grant execute on function public.long_shot_stats(text[]) to anon, authenticated;

create table if not exists private.level_codes (
  code text primary key,
  game text not null,
  body text not null,
  h text not null,
  owner uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  used_at timestamptz not null default now(),
  constraint level_codes_code_check check (code ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$'),
  constraint level_codes_body_check check (length(body) between 8 and 60000)
);
create unique index if not exists level_codes_owner_h on private.level_codes (owner, game, h);
create index if not exists level_codes_used on private.level_codes (used_at);
alter table private.level_codes enable row level security;
revoke all on table private.level_codes from public, anon, authenticated;

create or replace function private.level_game_ok(p_game text, p_body text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_game
    when 'wobble-ride' then coalesce(length(p_body) between 8 and 60000 and p_body ~ '^WR[01][A-Za-z0-9_-]+$', false)
    when 'low-lap' then coalesce(length(p_body) between 12 and 4000 and p_body ~ '^LL[A-Za-z0-9_-]+$', false)
    else false
  end;
$$;
revoke all on function private.level_game_ok(text, text) from public, anon, authenticated;

create or replace function public.level_share(p_game text, p_body text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_h text;
  v_code text;
  v_n integer;
  v_abc constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  if p_game is null or p_body is null or not private.level_game_ok(p_game, p_body) then
    raise exception 'Bad level' using errcode = '22023';
  end if;
  v_h := md5(p_body);
  update private.level_codes set used_at = now() where owner = v_uid and game = p_game and h = v_h returning code into v_code;
  if v_code is not null then
    return v_code;
  end if;
  perform private.rate_check('level_share', 30, interval '1 hour');
  select count(*) into v_n from private.level_codes where owner = v_uid;
  if v_n >= 300 then
    delete from private.level_codes where code = (select c.code from private.level_codes c where c.owner = v_uid order by c.used_at limit 1);
  end if;
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_abc, 1 + floor(random() * 31)::integer, 1);
    end loop;
    begin
      insert into private.level_codes (code, game, body, h, owner) values (v_code, p_game, p_body, v_h, v_uid);
      exit;
    exception when unique_violation then
      if exists (select 1 from private.level_codes where owner = v_uid and game = p_game and h = v_h) then
        select c.code into v_code from private.level_codes c where c.owner = v_uid and c.game = p_game and c.h = v_h;
        return v_code;
      end if;
    end;
  end loop;
  if random() < 0.01 then
    delete from private.level_codes where used_at < now() - interval '365 days';
  end if;
  return v_code;
end;
$$;
revoke all on function public.level_share(text, text) from public, anon, authenticated;
grant execute on function public.level_share(text, text) to authenticated;

create or replace function public.level_get(p_game text, p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_body text;
  v_used timestamptz;
begin
  if p_game is null or p_game !~ '^[a-z0-9-]{2,40}$' then
    raise exception 'Bad game' using errcode = '22023';
  end if;
  if v_code !~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$' then
    return null;
  end if;
  if auth.uid() is not null and exists (select 1 from public.profiles where id = auth.uid() and locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  perform private.rate_check('level_get', 60, interval '10 minutes');
  select c.body, c.used_at into v_body, v_used from private.level_codes c where c.code = v_code and c.game = p_game;
  if v_body is not null and v_used < now() - interval '1 day' then
    update private.level_codes set used_at = now() where code = v_code;
  end if;
  return v_body;
end;
$$;
revoke all on function public.level_get(text, text) from public, anon, authenticated;
grant execute on function public.level_get(text, text) to anon, authenticated;

revoke all on function public.export_my_data() from public, anon, authenticated;
grant execute on function public.export_my_data() to authenticated;

-- ============================================================================
-- 2026-11-13 One-time clean-ups (each runs once, recorded in private.once_done)
-- ============================================================================
create table if not exists private.once_done (
  id text primary key,
  at timestamptz not null default now()
);
alter table private.once_done enable row level security;
revoke all on table private.once_done from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from private.once_done where id = '2026-11-13 analytics clean-up') then
    if not coalesce((select h.retention from private.housekeep h where h.id = 1), false) then
      perform set_config('statement_timeout', '0', true);
      delete from public.analytics_events a using public.analytics_events b
        where a.session_id = b.session_id and a.event = b.event and a.client_at = b.client_at and a.props = b.props and a.id > b.id;
      update public.analytics_events e set props = e.props - array['lh', 'wd', 'asn', 'city', 'isp']
        where e.event = 'env_geo' and e.props ?| array['lh', 'wd', 'asn', 'city', 'isp'];
      update public.analytics_events e set props = e.props - array['sw', 'sh', 'aw', 'ah']
        where e.event = 'env_scr' and e.props ?| array['sw', 'sh', 'aw', 'ah'];
      update public.analytics_events e set props = (e.props - 'adb') || case when jsonb_typeof(e.props -> 'langs') = 'array' and jsonb_array_length(e.props -> 'langs') > 1 then jsonb_build_object('langs', jsonb_build_array(e.props -> 'langs' -> 0)) else '{}'::jsonb end
        where e.event = 'env_dev' and (e.props ? 'adb' or (jsonb_typeof(e.props -> 'langs') = 'array' and jsonb_array_length(e.props -> 'langs') > 1));
      update public.analytics_events e set props = e.props - array['mdist', 'wheel', 'scr', 'copy', 'rsz']
        where e.event = 'sess_sum' and e.props ?| array['mdist', 'wheel', 'scr', 'copy', 'rsz'];
      update public.analytics_events e set props = e.props - array['ck', 'dnt', 'gpc', 'pdf', 'sab', 'coi', 'swk', 'notif', 'vib', 'bt', 'usb', 'ser', 'hid', 'xr', 'midi', 'share', 'wl', 'voices', 'mic', 'cam', 'spk', 'sr', 'ach',
          'h264', 'vp9', 'av1', 'hevc', 'mtex', 'glx', 'gpuv', 'quota', 'used', 'qb', 'pers', 'heap', 'bat', 'batb', 'chg', 'bench', 'benchb', 'loc', 'cal', 'num', 'hc', 'fdw', 'hist', 'plat', 'vend', 'ua']
        where e.event = 'env_caps' and e.props ?| array['ua', 'bat', 'mic', 'cam', 'bench', 'quota', 'dnt', 'gpc', 'plat', 'vend', 'hist', 'loc', 'voices', 'heap', 'ck'];
      update private.housekeep set retention = true where id = 1;
    end if;
    insert into private.once_done (id) values ('2026-11-13 analytics clean-up');
  end if;
end;
$$;

-- 2026-12-07 One-time: Data view days recounted with the 30-minute session rule (session rows only; days without complete raw events keep their numbers)
create table if not exists private.sd_recount (
  day date primary key,
  at timestamptz not null default now(),
  old_n bigint not null default 0,
  new_n bigint not null default 0,
  kept boolean not null default false
);
alter table private.sd_recount enable row level security;
revoke all on table private.sd_recount from public, anon, authenticated;

do $$
declare
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_c0 timestamptz := clock_timestamp();
  v_d date;
  v_old bigint;
  v_new bigint;
begin
  if exists (select 1 from private.once_done where id = '2026-12-07 data view session recount') then
    return;
  end if;
  if not pg_try_advisory_xact_lock(hashtextextended('gameplay:sd_due', 0)) or not pg_try_advisory_xact_lock(hashtextextended('gameplay:sd_roll', 0)) then
    return;
  end if;
  for v_d in
    select m.day from private.sd_mark m
    where m.final and m.day < v_today and m.day > v_today - 399
      and not exists (select 1 from private.sd_recount r where r.day = m.day)
    order by m.day desc
  loop
    exit when clock_timestamp() - v_c0 > interval '20 seconds';
    select coalesce(sum(x.n), 0) into v_old from private.sd_roll x where x.day = v_d and x.k = 'm3.n';
    if not exists (select 1 from public.analytics_events e where e.created_at >= (v_d::timestamp at time zone 'Europe/Paris') and e.created_at < ((v_d + 1)::timestamp at time zone 'Europe/Paris')) then
      insert into private.sd_recount (day, old_n, new_n, kept) values (v_d, v_old, v_old, true);
      continue;
    end if;
    create temporary table sd_keep on commit drop as select * from private.sd_roll where day = v_d;
    create temporary table sd_keepa on commit drop as select * from private.sd_act where day = v_d;
    create temporary table sd_keepm on commit drop as select * from private.sd_mark where day = v_d;
    perform private.sd_roll_day(v_d);
    select coalesce(sum(x.n), 0) into v_new from private.sd_roll x where x.day = v_d and x.k = 'm3.n';
    delete from private.sd_roll x where x.day = v_d and (x.k not like 'm3.%' or v_new < v_old);
    insert into private.sd_roll select * from pg_temp.sd_keep k where k.k not like 'm3.%' or v_new < v_old;
    delete from private.sd_act a where a.day = v_d;
    insert into private.sd_act select * from pg_temp.sd_keepa;
    update private.sd_mark m set at = k.at, ms = k.ms, final = k.final from pg_temp.sd_keepm k where m.day = k.day;
    insert into private.sd_recount (day, old_n, new_n, kept) values (v_d, v_old, v_new, v_new < v_old);
    drop table pg_temp.sd_keep;
    drop table pg_temp.sd_keepa;
    drop table pg_temp.sd_keepm;
  end loop;
  if not exists (
    select 1 from private.sd_mark m
    where m.final and m.day < v_today and m.day > v_today - 399
      and not exists (select 1 from private.sd_recount r where r.day = m.day)
  ) then
    insert into private.once_done (id) values ('2026-12-07 data view session recount') on conflict (id) do nothing;
  end if;
end;
$$;

do $$
begin
  if coalesce(current_setting('gameplay.wipe_test_passwords', true), '') = 'yes'
    and not exists (select 1 from private.once_done where id = '2026-11-13 test account password copies') then
    update public.test_accounts set password = '' where password <> '';
    insert into private.once_done (id) values ('2026-11-13 test account password copies');
  end if;
end;
$$;

-- 2026-12-07 Display names and group names that fail the name filter (owner decisions 7 and 8). Runs with the filter
-- that reads a number at the end of a name as a number. A display name is cleared, so the username shows. A group
-- name goes back to its members' names, the name the app gives a group made without one ("Group chat" when that is
-- empty or not allowed), and the same names are replaced in the group's lines. Staff keep staff-looking names.
do $$
declare
  g record;
  v_name text;
begin
  if not exists (select 1 from private.once_done where id = '2026-12-07 display and group names')
    and exists (select 1 from private.name_rules_cache c where c.id = 1 and c.rules ? 'bad_s') then
    perform set_config('statement_timeout', '0', true);
    update public.profiles p set display_name = null
      where p.display_name is not null
        and (private.name_hit(p.display_name, 'bad') or (coalesce(p.role, 'user') = 'user' and private.name_hit(p.display_name, 'reserved')));
    for g in select c.id, c.name, c.created_by from public.chat_groups c where private.name_hit(c.name, 'bad') or private.name_hit(c.name, 'reserved') loop
      if not private.name_hit(g.name, 'bad') and private.is_staff(coalesce((select d.from_id from public.dms d
          where d.group_id = g.id and d.kind = 'system' and d.meta ->> 'type' in ('created', 'renamed') order by d.id desc limit 1), g.created_by)) then
        continue;
      end if;
      select rtrim(left(string_agg(private.chat_uname(m.user_id), ', ' order by m.joined_at, m.user_id), 40), ', ') into v_name
        from public.chat_members m where m.group_id = g.id and m.user_id is distinct from g.created_by;
      if coalesce(v_name, '') = '' or private.name_hit(v_name, 'bad') or private.name_hit(v_name, 'reserved') then
        v_name := 'Group chat';
      end if;
      update public.chat_groups set name = v_name, updated_at = now() where id = g.id;
    end loop;
    update public.dms d set meta = d.meta || jsonb_build_object('name', c.name), changed_at = now()
      from public.chat_groups c
      where d.group_id = c.id and d.kind = 'system' and d.meta ->> 'type' in ('created', 'renamed') and d.meta ->> 'name' is distinct from c.name
        and (private.name_hit(d.meta ->> 'name', 'bad') or (not private.is_staff(d.from_id) and private.name_hit(d.meta ->> 'name', 'reserved')));
    update public.dms d set meta = d.meta - 'old', changed_at = now()
      where d.group_id is not null and d.kind = 'system' and d.meta ->> 'type' = 'renamed'
        and (private.name_hit(d.meta ->> 'old', 'bad') or private.name_hit(d.meta ->> 'old', 'reserved'));
    update public.dms d set meta = d.meta || jsonb_build_object('n', coalesce(private.chat_uname((d.meta ->> 'who')::uuid), 'Player')), changed_at = now()
      where d.group_id is not null and d.kind = 'system' and jsonb_typeof(d.meta -> 'who') = 'string' and d.meta ->> 'who' ~ '^[0-9a-f-]{36}$'
        and (private.name_hit(d.meta ->> 'n', 'bad') or private.name_hit(d.meta ->> 'n', 'reserved'))
        and d.meta ->> 'n' is distinct from coalesce(private.chat_uname((d.meta ->> 'who')::uuid), 'Player');
    update public.dms d set meta = jsonb_set(d.meta, '{who}', (select jsonb_agg(case
        when jsonb_typeof(w) = 'object' and w ->> 'id' ~ '^[0-9a-f-]{36}$' and (private.name_hit(w ->> 'n', 'bad') or private.name_hit(w ->> 'n', 'reserved'))
        then w || jsonb_build_object('n', coalesce(private.chat_uname((w ->> 'id')::uuid), 'Player')) else w end order by o)
        from jsonb_array_elements(d.meta -> 'who') with ordinality x (w, o))), changed_at = now()
      where d.group_id is not null and d.kind = 'system' and jsonb_typeof(d.meta -> 'who') = 'array'
        and exists (select 1 from jsonb_array_elements(d.meta -> 'who') w where jsonb_typeof(w) = 'object' and w ->> 'id' ~ '^[0-9a-f-]{36}$'
          and (private.name_hit(w ->> 'n', 'bad') or private.name_hit(w ->> 'n', 'reserved'))
          and w ->> 'n' is distinct from coalesce(private.chat_uname((w ->> 'id')::uuid), 'Player'));
    insert into private.once_done (id) values ('2026-12-07 display and group names');
  end if;
end;
$$;

-- 2026-12-07 ops: feature switches. site_flags.features holds {name: {mode: off|staff|share|on, share: 0-100, added, at, by}}.
-- A name never set counts as on. Staff (owner, admin) pass unless the mode is off. A share is a stable split of devices
-- by a hash of the device key the browser sends (x-gp-device), computed the same way in website/ops.js.
create or replace function private.feature_bucket(p_name text, p_dk text)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_b bytea := convert_to(coalesce(p_name, '') || ':' || coalesce(p_dk, ''), 'UTF8');
  v_h bigint := 2166136261;
  i integer;
begin
  for i in 0 .. length(v_b) - 1 loop
    v_h := ((v_h # get_byte(v_b, i)) * 16777619) % 4294967296;
  end loop;
  return (v_h % 100)::integer;
end;
$$;

create or replace function private.feature_on(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_f jsonb;
  v_m text;
  v_dk text;
begin
  select f.features -> p_name into v_f from public.site_flags f where f.id = 1;
  if v_f is null or jsonb_typeof(v_f) <> 'object' then
    return true;
  end if;
  v_m := coalesce(v_f ->> 'mode', 'on');
  if v_m = 'off' then
    return false;
  end if;
  if v_m not in ('staff', 'share') then
    return true;
  end if;
  if auth.uid() is not null and private.is_staff(auth.uid()) then
    return true;
  end if;
  if v_m = 'staff' then
    return false;
  end if;
  v_dk := btrim(coalesce(private.req_headers() ->> 'x-gp-device', ''));
  if v_dk !~ '^[A-Za-z0-9_-]{16,64}$' then
    return false;
  end if;
  return private.feature_bucket(p_name, v_dk) < least(100, greatest(0, coalesce((v_f ->> 'share')::integer, 0)));
end;
$$;

create or replace function private.feature_need(p_name text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.feature_on(p_name) then
    raise exception 'feature_off' using errcode = 'P0001', detail = p_name, hint = 'This feature is turned off for now.';
  end if;
end;
$$;

create or replace function public.feature_check(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_name ~ '^[a-z][a-z0-9_]{1,31}$' then private.feature_on(p_name) else true end;
$$;

create or replace function public.admin_features()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', k.key,
      'mode', k.value ->> 'mode',
      'share', coalesce((k.value ->> 'share')::integer, 0),
      'added', k.value ->> 'added',
      'at', k.value ->> 'at',
      'by_name', p.username
    ) order by k.key)
    from public.site_flags f
    cross join lateral jsonb_each(f.features) k
    left join public.profiles p on p.id = case when k.value ->> 'by' ~ '^[0-9a-f-]{36}$' then (k.value ->> 'by')::uuid end
    where f.id = 1 and jsonb_typeof(k.value) = 'object'
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_set_feature(p_name text, p_mode text, p_share integer default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_old jsonb;
  v_all jsonb;
  v_share integer;
begin
  if p_name is null or p_name !~ '^[a-z][a-z0-9_]{1,31}$' then
    raise exception 'Bad switch name' using errcode = '22023';
  end if;
  if p_mode is null or p_mode not in ('off', 'staff', 'share', 'on') then
    raise exception 'Bad switch mode' using errcode = '22023';
  end if;
  if p_share is not null and (p_share < 0 or p_share > 100) then
    raise exception 'Bad share' using errcode = '22023';
  end if;
  insert into public.site_flags (id) values (1) on conflict (id) do nothing;
  select f.features into v_all from public.site_flags f where f.id = 1 for update;
  v_old := v_all -> p_name;
  if jsonb_typeof(v_old) is distinct from 'object' then
    v_old := null;
    if (select count(*) from jsonb_object_keys(v_all)) >= 100 then
      raise exception 'Too many switches' using errcode = '22023';
    end if;
  end if;
  v_share := coalesce(p_share, (v_old ->> 'share')::integer, 50);
  if v_old is not null and v_old ->> 'mode' = p_mode and coalesce((v_old ->> 'share')::integer, 0) = v_share then
    return public.admin_features();
  end if;
  update public.site_flags f set
    features = f.features || jsonb_build_object(p_name, jsonb_build_object(
      'mode', p_mode,
      'share', v_share,
      'added', coalesce(v_old ->> 'added', to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD')),
      'at', now(),
      'by', v_me)),
    updated_at = now(),
    updated_by = v_me
  where f.id = 1;
  perform private.admin_log('feature_' || p_mode, null, jsonb_build_object('name', p_name, 'from', coalesce(v_old ->> 'mode', 'unset'), 'to', p_mode,
    'share_from', (v_old ->> 'share')::integer, 'share', v_share));
  return public.admin_features();
end;
$$;

create or replace function public.admin_drop_feature(p_name text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_old jsonb;
begin
  if p_name is null or p_name !~ '^[a-z][a-z0-9_]{1,31}$' then
    raise exception 'Bad switch name' using errcode = '22023';
  end if;
  select f.features -> p_name into v_old from public.site_flags f where f.id = 1 for update;
  if v_old is null then
    return public.admin_features();
  end if;
  update public.site_flags f set features = f.features - p_name, updated_at = now(), updated_by = v_me where f.id = 1;
  perform private.admin_log('feature_drop', null, jsonb_build_object('name', p_name, 'from', v_old ->> 'mode', 'share_from', (v_old ->> 'share')::integer));
  return public.admin_features();
end;
$$;

revoke all on function private.feature_bucket(text, text) from public, anon, authenticated;
revoke all on function private.feature_on(text) from public, anon, authenticated;
revoke all on function private.feature_need(text) from public, anon, authenticated;
revoke all on function public.feature_check(text) from public, anon, authenticated;
revoke all on function public.admin_features() from public, anon, authenticated;
revoke all on function public.admin_set_feature(text, text, integer) from public, anon, authenticated;
revoke all on function public.admin_drop_feature(text) from public, anon, authenticated;
grant execute on function public.feature_check(text) to anon, authenticated;
grant execute on function public.admin_features() to authenticated;
grant execute on function public.admin_set_feature(text, text, integer) to authenticated;
grant execute on function public.admin_drop_feature(text) to authenticated;

-- 2026-12-07 ops: error alerts and the game health table. private.ops_check() compares each game's errors in the last hour
-- with its hourly rate over the 7 days before; it runs every 5 minutes from pg_cron and, when that job is off, each time
-- staff open or refresh the dashboard (admin_alerts). Counts follow the statistics rules (private.an_ev).
create table if not exists private.ops_alerts (
  id bigint generated always as identity primary key,
  game_id text not null check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  opened_at timestamptz not null default now(),
  since timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  n integer not null default 0,
  peak integer not null default 0,
  sessions integer not null default 0,
  base numeric not null default 0,
  msg text check (msg is null or char_length(msg) <= 300),
  closed_at timestamptz,
  closed_by uuid,
  close_why text check (close_why is null or close_why in ('off', 'dismissed', 'quiet'))
);
create unique index if not exists ops_alerts_open_idx on private.ops_alerts (game_id) where closed_at is null;
create index if not exists ops_alerts_closed_idx on private.ops_alerts (closed_at desc) where closed_at is not null;
alter table private.ops_alerts enable row level security;
revoke all on private.ops_alerts from public, anon, authenticated;
create table if not exists private.ops_state (
  id smallint primary key default 1 check (id = 1),
  checked_at timestamptz,
  took_ms integer,
  by_cron boolean
);
alter table private.ops_state enable row level security;
revoke all on private.ops_state from public, anon, authenticated;
create index if not exists analytics_error_game_idx on public.analytics_events (created_at) where event = 'error' and game_id is not null;

create or replace function private.ops_cron_on()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_on boolean := false;
begin
  if not exists (select 1 from pg_catalog.pg_extension x where x.extname = 'pg_cron') or to_regclass('cron.job') is null then
    return false;
  end if;
  execute 'select exists (select 1 from cron.job j where j.jobname = $1 and j.active)' into v_on using 'gameplay-ops-alerts';
  return coalesce(v_on, false);
exception when others then
  return false;
end;
$$;

create or replace function private.ops_check(p_force boolean default false)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_t0 timestamptz := clock_timestamp();
  v_now timestamptz := now();
  v_n integer := 0;
  v_id bigint;
  v_off text[];
  r record;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('gameplay ops_check', 0)) then
    return 0;
  end if;
  if not p_force and coalesce((select s.checked_at from private.ops_state s where s.id = 1), 'epoch') > v_now - interval '50 seconds' then
    return 0;
  end if;
  perform set_config('gp.an_lvl', '1', true);
  v_off := coalesce((select f.disabled_games from public.site_flags f where f.id = 1), '{}'::text[]);
  for r in
    with lc as (
      select a.game_id, max(a.closed_at) as closed from private.ops_alerts a where a.closed_at > v_now - interval '1 hour' group by a.game_id
    ), e as materialized (
      select a.game_id, a.session_id, a.user_id, a.created_at, a.props ->> 'msg' as msg,
        a.created_at > greatest(v_now - interval '1 hour', coalesce(lc.closed, '-infinity'::timestamptz)) as fresh
      from private.an_ev a
      left join lc on lc.game_id = a.game_id
      where a.event = 'error' and a.game_id is not null and a.created_at > v_now - interval '7 days 1 hour'
    )
    select e.game_id,
      count(*) filter (where e.fresh) as n,
      count(distinct e.session_id) filter (where e.fresh) as s,
      count(distinct e.user_id) filter (where e.fresh) as u,
      count(*) filter (where e.created_at <= v_now - interval '1 hour') / 168.0 as base,
      min(e.created_at) filter (where e.fresh) as since,
      (array_agg(left(e.msg, 300) order by e.created_at desc) filter (where e.fresh and e.user_id is not null and coalesce(e.msg, '') <> ''))[1] as msg
    from e
    group by e.game_id
  loop
    v_id := null;
    update private.ops_alerts a set n = r.n, peak = greatest(a.peak, r.n), sessions = greatest(a.sessions, r.s), msg = coalesce(r.msg, a.msg),
      seen_at = case when r.n >= 15 and r.s >= 3 and r.u >= 1 and r.n >= 5 * r.base then v_now else a.seen_at end
      where a.game_id = r.game_id and a.closed_at is null
      returning a.id into v_id;
    if v_id is null and not (r.game_id = any (v_off)) and r.n >= 15 and r.s >= 3 and r.u >= 1 and r.n >= 5 * r.base then
      insert into private.ops_alerts (game_id, since, n, peak, sessions, base, msg)
        values (r.game_id, coalesce(r.since, v_now), r.n, r.n, r.s, round(r.base, 3), r.msg)
        on conflict do nothing
        returning id into v_id;
      if v_id is not null then
        v_n := v_n + 1;
        insert into public.admin_log (admin_id, action, target_user, detail)
          values (null, 'alert_open', null, jsonb_build_object('game', r.game_id, 'id', v_id, 'n', r.n, 'sessions', r.s, 'base', round(r.base, 2)));
      end if;
    end if;
  end loop;
  update private.ops_alerts a set n = 0
    where a.closed_at is null and a.n <> 0
      and not exists (select 1 from private.an_ev e where e.event = 'error' and e.game_id = a.game_id and e.created_at > v_now - interval '1 hour');
  with q as (
    update private.ops_alerts a set closed_at = v_now, close_why = 'quiet'
      where a.closed_at is null and a.seen_at < v_now - interval '24 hours'
      returning a.id, a.game_id
  )
  insert into public.admin_log (admin_id, action, target_user, detail)
    select null, 'alert_quiet', null, jsonb_build_object('game', q.game_id, 'id', q.id) from q;
  delete from private.ops_alerts a where a.closed_at < v_now - interval '90 days';
  insert into private.ops_state (id, checked_at, took_ms, by_cron) values (1, v_now, round(extract(epoch from clock_timestamp() - v_t0) * 1000), auth.uid() is null)
    on conflict (id) do update set checked_at = excluded.checked_at, took_ms = excluded.took_ms, by_cron = excluded.by_cron;
  return v_n;
end;
$$;

create or replace function public.admin_alerts()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_off text[];
begin
  perform private.ops_check(false);
  v_off := coalesce((select f.disabled_games from public.site_flags f where f.id = 1), '{}'::text[]);
  return jsonb_build_object(
    'at', now(),
    'checked_at', (select s.checked_at from private.ops_state s where s.id = 1),
    'took_ms', (select s.took_ms from private.ops_state s where s.id = 1),
    'cron', private.ops_cron_on(),
    'open', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'game', a.game_id, 'n', a.n, 'peak', a.peak, 'sessions', a.sessions, 'base', a.base,
        'since', a.since, 'opened_at', a.opened_at, 'seen_at', a.seen_at, 'msg', a.msg, 'off', a.game_id = any (v_off)) order by a.opened_at desc)
      from private.ops_alerts a where a.closed_at is null
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'game', t.game_id, 'peak', t.peak, 'opened_at', t.opened_at, 'closed_at', t.closed_at, 'why', t.close_why, 'by', p.username) order by t.closed_at desc)
      from (select * from private.ops_alerts a where a.closed_at > now() - interval '7 days' order by a.closed_at desc limit 20) t
      left join public.profiles p on p.id = t.closed_by
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_alert_act(p_id bigint, p_act text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_a private.ops_alerts;
begin
  if p_act is null or p_act not in ('off', 'dismiss') then
    raise exception 'Bad action' using errcode = '22023';
  end if;
  select * into v_a from private.ops_alerts a where a.id = p_id and a.closed_at is null for update;
  if v_a.id is null then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if p_act = 'off' then
    insert into public.site_flags (id) values (1) on conflict (id) do nothing;
    update public.site_flags f set
      disabled_games = (select array_agg(distinct g order by g) from unnest(f.disabled_games || v_a.game_id) g),
      updated_at = now(), updated_by = v_me
    where f.id = 1 and not (v_a.game_id = any (f.disabled_games));
  end if;
  update private.ops_alerts a set closed_at = now(), closed_by = v_me, close_why = case when p_act = 'off' then 'off' else 'dismissed' end where a.id = v_a.id;
  perform private.admin_log(case when p_act = 'off' then 'alert_off' else 'alert_dismiss' end, null,
    jsonb_build_object('game', v_a.game_id, 'id', v_a.id, 'n', v_a.peak));
  return public.admin_alerts();
end;
$$;

create or replace function private.ops_health(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := (((now() at time zone 'Europe/Paris')::date - (greatest(1, p_days) - 1))::timestamp at time zone 'Europe/Paris');
  v_off text[] := coalesce((select f.disabled_games from public.site_flags f where f.id = 1), '{}'::text[]);
  r jsonb;
begin
  with ev as materialized (
    select e.game_id, e.event, e.who, e.session_id, e.props, e.created_at
    from private.an_ev e
    where e.created_at >= v_since and e.game_id is not null and e.event in ('game_launch', 'error', 'game_time')
  ), c as (
    select ev.game_id,
      count(*) filter (where ev.event = 'game_launch') as launches,
      count(distinct ev.who) filter (where ev.event = 'game_launch') as players,
      count(distinct ev.session_id) filter (where ev.event = 'game_launch') as sess,
      count(*) filter (where ev.event = 'error') as errors,
      count(distinct ev.session_id) filter (where ev.event = 'error') as err_sess,
      max(ev.created_at) filter (where ev.event = 'error') as last_error
    from ev
    group by ev.game_id
  ), el as (
    select ev.game_id, count(distinct ev.session_id) as n
    from ev
    where ev.event = 'error' and exists (select 1 from ev l where l.event = 'game_launch' and l.game_id = ev.game_id and l.session_id = ev.session_id)
    group by ev.game_id
  ), pf as (
    select x.game_id, count(*) as n, count(*) filter (where x.fps < 30 or coalesce(x.slow, 0) >= 0.2) as bad
    from (
      select ev.game_id, ev.session_id,
        sum(private.jnum(ev.props, 'fr')) / nullif(sum(private.jnum(ev.props, 'fr') / private.jnum(ev.props, 'fps')), 0) as fps,
        sum(private.jnum(ev.props, 'sl')) / nullif(sum(private.jnum(ev.props, 'fr')), 0) as slow
      from ev
      where ev.event = 'game_time' and private.jnum(ev.props, 'fps') > 0 and private.jnum(ev.props, 'fr') > 0
      group by ev.game_id, ev.session_id
      having sum(private.jnum(ev.props, 'fr')) >= 120
    ) x
    group by x.game_id
  ), t as (
    select x.game_id, sum(x.sec) as sec
    from private.play_rows(v_since) x
    group by x.game_id
  ), v as (
    select g.game_id, count(*) filter (where g.vote = 1) as up, count(*) as votes
    from public.game_votes g
    left join public.profiles p on p.id = g.user_id
    where g.user_id is null or (coalesce(p.role, 'user') = 'user' and not private.is_test(g.user_id))
    group by g.game_id
  ), a as (
    select al.game_id, al.id from private.ops_alerts al where al.closed_at is null
  ), ids as (
    select c.game_id from c union select pf.game_id from pf union select v.game_id from v union select a.game_id from a
  ), rw as (
    select i.game_id as id,
      coalesce(c.launches, 0) as launches, coalesce(c.players, 0) as players, coalesce(c.sess, 0) as sess,
      coalesce(c.errors, 0) as errors, coalesce(c.err_sess, 0) as err_sess, least(coalesce(el.n, 0), coalesce(c.sess, 0)) as err_ls, c.last_error,
      coalesce(t.sec, 0) as sec,
      coalesce(pf.n, 0) as pn, coalesce(pf.bad, 0) as pbad,
      coalesce(v.up, 0) as up, coalesce(v.votes, 0) as votes,
      a.id as alert, i.game_id = any (v_off) as off,
      round((
        (case when coalesce(c.sess, 0) > 0 then 100.0 * least(coalesce(el.n, 0), c.sess) / c.sess when coalesce(c.errors, 0) > 0 then 100 else 0 end)
        + (case when coalesce(pf.n, 0) > 0 then 50.0 * pf.bad / pf.n else 0 end)
        + (case when coalesce(v.votes, 0) >= 5 then 50.0 * (v.votes - v.up) / v.votes else 0 end)
      ) * ln(2 + coalesce(c.sess, 0))) + case when a.id is not null then 100000 else 0 end as score
    from ids i
    left join c on c.game_id = i.game_id
    left join el on el.game_id = i.game_id
    left join pf on pf.game_id = i.game_id
    left join t on t.game_id = i.game_id
    left join v on v.game_id = i.game_id
    left join a on a.game_id = i.game_id
  )
  select jsonb_build_object(
    'days', p_days, 'at', now(),
    'checked_at', (select s.checked_at from private.ops_state s where s.id = 1),
    'cron', private.ops_cron_on(),
    'alerts', (select count(*) from a),
    'off', cardinality(v_off),
    'games', coalesce((select jsonb_agg(to_jsonb(x) order by x.score desc, x.launches desc) from rw x), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

revoke all on function private.ops_cron_on() from public, anon, authenticated;
revoke all on function private.ops_check(boolean) from public, anon, authenticated;
revoke all on function private.ops_health(integer) from public, anon, authenticated;
revoke all on function public.admin_alerts() from public, anon, authenticated;
revoke all on function public.admin_alert_act(bigint, text) from public, anon, authenticated;
grant execute on function public.admin_alerts() to authenticated;
grant execute on function public.admin_alert_act(bigint, text) to authenticated;

do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'gameplay-ops-alerts';
    perform cron.schedule('gameplay-ops-alerts', '*/5 * * * *', 'select private.ops_check(false)');
  end if;
exception when others then
  raise notice 'pg_cron job not created: %', sqlerrm;
end;
$$;

notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-12-07 stories: 24-hour posts for friends (a text card, a picture or a voice recording with a caption), who can see them (all friends,
-- all friends except some, only some friends), views, replies and reactions sent as private chat messages, mutes, reports,
-- the staff view from the player card. Expired and deleted stories stay for staff 30 days, reported ones until the report closes.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stories', 'stories', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'audio/webm', 'audio/ogg', 'audio/mp4'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.stories (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  body text,
  bg smallint not null default 0,
  font smallint not null default 0,
  path text,
  w integer,
  h integer,
  aud text not null default 'all',
  aud_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null
);
alter table public.stories add column if not exists secs numeric(4, 1);
alter table public.stories add column if not exists wave text;
alter table public.stories drop constraint if exists stories_kind_check;
alter table public.stories add constraint stories_kind_check check ((kind = 'text' and body is not null and path is null) or (kind = 'image' and path is not null) or (kind = 'voice' and path is not null and secs is not null));
alter table public.stories drop constraint if exists stories_body_check;
alter table public.stories add constraint stories_body_check check (body is null or char_length(body) between 1 and 700);
alter table public.stories drop constraint if exists stories_look_check;
alter table public.stories add constraint stories_look_check check (bg between 0 and 5 and font between 0 and 2 and (w is null or w between 1 and 20000) and (h is null or h between 1 and 20000) and (secs is null or secs between 0.5 and 60) and (wave is null or wave ~ '^[a-p]{0,64}$'));
alter table public.stories drop constraint if exists stories_path_check;
alter table public.stories add constraint stories_path_check check (path is null or (char_length(path) <= 120 and path ~ '^[0-9a-f-]{36}/[a-z0-9-]{8,64}\.(png|jpg|webp|gif|webm|ogg|m4a)$'));
alter table public.stories drop constraint if exists stories_aud_check;
alter table public.stories add constraint stories_aud_check check (aud in ('all', 'except', 'only') and cardinality(aud_ids) <= 1000);
create index if not exists stories_user_idx on public.stories (user_id, id desc);
create index if not exists stories_live_idx on public.stories (expires_at) where deleted_at is null;
create unique index if not exists stories_path_idx on public.stories (path) where path is not null;
alter table public.stories enable row level security;
revoke all on table public.stories from public, anon, authenticated;

create table if not exists public.story_views (
  story_id bigint not null references public.stories (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  rx text,
  primary key (story_id, user_id)
);
alter table public.story_views drop constraint if exists story_views_rx_check;
alter table public.story_views add constraint story_views_rx_check check (rx is null or char_length(rx) <= 16);
create index if not exists story_views_user_idx on public.story_views (user_id);
alter table public.story_views enable row level security;
revoke all on table public.story_views from public, anon, authenticated;

create table if not exists public.story_mutes (
  user_id uuid not null references auth.users (id) on delete cascade,
  muted uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, muted)
);
create index if not exists story_mutes_muted_idx on public.story_mutes (muted);
alter table public.story_mutes enable row level security;
revoke all on table public.story_mutes from public, anon, authenticated;

create table if not exists public.story_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  aud text not null default 'all',
  ids uuid[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.story_prefs drop constraint if exists story_prefs_aud_check;
alter table public.story_prefs add constraint story_prefs_aud_check check (aud in ('all', 'except', 'only') and cardinality(ids) <= 1000);
alter table public.story_prefs enable row level security;
revoke all on table public.story_prefs from public, anon, authenticated;

create table if not exists private.story_holds (
  report_id bigint not null references public.user_reports (id) on delete cascade,
  story_id bigint not null,
  path text,
  created_at timestamptz not null default now(),
  primary key (report_id, story_id)
);
create index if not exists story_holds_story_idx on private.story_holds (story_id);
create index if not exists story_holds_path_idx on private.story_holds (path) where path is not null;
alter table private.story_holds enable row level security;
revoke all on table private.story_holds from public, anon, authenticated;

create or replace function private.story_rx()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['👍', '❤️', '😂', '😮', '😢', '🔥'];
$$;

create or replace function private.story_sees(p_owner uuid, p_aud text, p_ids uuid[], p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_uid is not null and p_owner is not null and (p_uid = p_owner or (
    exists (select 1 from public.friends f where f.user_id = p_owner and f.friend_id = p_uid)
    and not private.blocked_between(p_owner, p_uid)
    and not exists (select 1 from public.profiles x where x.id = p_owner and x.locked)
    and case coalesce(p_aud, 'all') when 'except' then not (p_uid = any (coalesce(p_ids, '{}'))) when 'only' then p_uid = any (coalesce(p_ids, '{}')) else true end));
$$;

create or replace function private.story_json(p_s public.stories, p_me uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', p_s.id, 'kind', p_s.kind, 'body', p_s.body, 'bg', p_s.bg, 'font', p_s.font, 'path', p_s.path, 'w', p_s.w, 'h', p_s.h,
    'secs', p_s.secs, 'wave', p_s.wave, 'at', p_s.created_at, 'exp', p_s.expires_at,
    'seen', exists (select 1 from public.story_views v where v.story_id = p_s.id and v.user_id = p_me),
    'rx', (select v.rx from public.story_views v where v.story_id = p_s.id and v.user_id = p_me));
$$;

create or replace function private.story_nudge(p_owner uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.chat_nudge(array(select f.friend_id from public.friends f where f.user_id = p_owner and not private.blocked_between(p_owner, f.friend_id) limit 1000) || p_owner, jsonb_build_object('t', 'st', 'u', p_owner));
end;
$$;

create or replace function private.story_limit(p_me uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer;
  v_old timestamptz;
begin
  if private.is_staff(p_me) then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('story:' || p_me::text, 0));
  select count(*), min(s.created_at) into v_n, v_old from public.stories s where s.user_id = p_me and s.created_at > now() - interval '1 minute';
  if v_n >= 5 then
    raise exception 'rate_limited' using errcode = 'PT429', detail = 'story', hint = 'retry_after=' || greatest(1, ceil(extract(epoch from v_old + interval '1 minute' - now())))::integer;
  end if;
  select count(*), min(s.created_at) into v_n, v_old from public.stories s where s.user_id = p_me and s.created_at > now() - interval '1 day';
  if v_n >= 20 then
    raise exception 'rate_limited' using errcode = 'PT429', detail = 'story_d', hint = 'retry_after=' || greatest(1, ceil(extract(epoch from v_old + interval '1 day' - now())))::integer;
  end if;
end;
$$;

create or replace function public.story_prefs_get()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_aud text;
  v_ids uuid[];
begin
  perform private.feature_need('stories');
  select p.aud, p.ids into v_aud, v_ids from public.story_prefs p where p.user_id = v_me;
  return jsonb_build_object('aud', coalesce(v_aud, 'all'),
    'ids', coalesce((select jsonb_agg(jsonb_build_object('id', f.friend_id, 'username', x.username, 'name', coalesce(nullif(x.display_name, ''), x.username)) order by lower(coalesce(nullif(x.display_name, ''), x.username)))
      from public.friends f join public.profiles x on x.id = f.friend_id where f.user_id = v_me and f.friend_id = any (coalesce(v_ids, '{}'))), '[]'::jsonb),
    'muted', coalesce((select jsonb_agg(jsonb_build_object('id', m.muted, 'username', x.username, 'name', coalesce(nullif(x.display_name, ''), x.username)) order by m.created_at)
      from public.story_mutes m join public.profiles x on x.id = m.muted where m.user_id = v_me), '[]'::jsonb));
end;
$$;

create or replace function public.story_prefs_set(p_aud text, p_ids uuid[] default '{}')
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_ids uuid[];
begin
  perform private.feature_need('stories');
  if p_aud is null or p_aud not in ('all', 'except', 'only') then
    raise exception 'Bad audience' using errcode = '22023';
  end if;
  if cardinality(coalesce(p_ids, '{}')) > 1000 then
    raise exception 'Too many people' using errcode = '22023';
  end if;
  perform private.rate_check('story_prefs', 30, interval '1 minute');
  v_ids := array(select distinct f.friend_id from public.friends f where f.user_id = v_me and f.friend_id = any (coalesce(p_ids, '{}')));
  if p_aud = 'only' and cardinality(v_ids) = 0 then
    raise exception 'pick_friends' using errcode = '22023';
  end if;
  insert into public.story_prefs as p (user_id, aud, ids, updated_at) values (v_me, p_aud, case when p_aud = 'all' then '{}' else v_ids end, now())
    on conflict (user_id) do update set aud = excluded.aud, ids = excluded.ids, updated_at = now();
  return public.story_prefs_get();
end;
$$;

drop function if exists public.story_post(text, text, integer, integer, text, integer, integer);
create or replace function public.story_post(p_kind text, p_body text default null, p_bg integer default 0, p_font integer default 0, p_path text default null, p_w integer default null, p_h integer default null, p_secs numeric default null, p_wave text default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_body text;
  v_file jsonb;
  v_aud text;
  v_ids uuid[];
  v_id bigint;
  v_secs numeric;
  v_wave text;
begin
  perform private.feature_need('stories');
  if p_kind is null or p_kind not in ('text', 'image', 'voice') then
    raise exception 'Bad kind' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) > (case when p_kind = 'text' then 700 else 200 end) then
    raise exception 'Too long' using errcode = '22001';
  end if;
  v_body := private.long_text(p_body, case when p_kind = 'text' then 700 else 200 end);
  if p_kind = 'text' and v_body is null then
    raise exception 'Write something' using errcode = '22023';
  end if;
  if v_body is not null and (char_length(v_body) - char_length(replace(v_body, E'\n', ''))) > 20 then
    raise exception 'Too many lines' using errcode = '22023';
  end if;
  if v_body is not null and not public.name_clean(v_body) then
    raise exception 'not_allowed' using errcode = '23514', hint = 'not_allowed';
  end if;
  if p_kind = 'image' then
    if coalesce(p_path, '') !~ ('^' || v_me::text || '/[a-z0-9-]{8,64}\.(webp|jpg|png|gif)$') then
      raise exception 'Bad image' using errcode = '22023';
    end if;
    v_file := private.files_clean('stories', v_me::text, jsonb_build_array(jsonb_build_object('path', p_path, 'w', p_w, 'h', p_h)), 1) -> 0;
    if v_file ->> 'kind' is distinct from 'image' or exists (select 1 from public.stories s where s.path = p_path) then
      raise exception 'Bad image' using errcode = '22023';
    end if;
  end if;
  if p_kind = 'voice' then
    if coalesce(p_path, '') !~ ('^' || v_me::text || '/[a-z0-9-]{8,64}\.(webm|ogg|m4a)$') or p_secs is null or p_secs < 0.5 or p_secs > 60 then
      raise exception 'Bad voice' using errcode = '22023';
    end if;
    v_secs := round(p_secs, 1);
    v_wave := case when coalesce(p_wave, '') ~ '^[a-p]{0,64}$' then nullif(p_wave, '') end;
    v_file := private.files_clean('stories', v_me::text, jsonb_build_array(jsonb_build_object('path', p_path, 'name', 'voice')), 1) -> 0;
    if v_file ->> 'kind' is distinct from 'audio' or coalesce((v_file ->> 'size')::bigint, 0) > 3145728 or exists (select 1 from public.stories s where s.path = p_path) then
      raise exception 'Bad voice' using errcode = '22023';
    end if;
  end if;
  perform private.story_limit(v_me);
  select p.aud, p.ids into v_aud, v_ids from public.story_prefs p where p.user_id = v_me;
  v_aud := coalesce(v_aud, 'all');
  v_ids := case when v_aud = 'all' then '{}'::uuid[] else array(select f.friend_id from public.friends f where f.user_id = v_me and f.friend_id = any (coalesce(v_ids, '{}'))) end;
  insert into public.stories (user_id, kind, body, bg, font, path, w, h, secs, wave, aud, aud_ids)
    values (v_me, p_kind, v_body, least(greatest(coalesce(p_bg, 0), 0), 5), least(greatest(coalesce(p_font, 0), 0), 2),
      case when p_kind in ('image', 'voice') then p_path end, case when p_kind = 'image' then (v_file ->> 'w')::integer end, case when p_kind = 'image' then (v_file ->> 'h')::integer end,
      v_secs, v_wave, v_aud, v_ids)
    returning id into v_id;
  perform private.story_nudge(v_me);
  return v_id;
end;
$$;

create or replace function public.story_delete(p_id bigint)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_s public.stories%rowtype;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select * into v_s from public.stories s where s.id = p_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_s.user_id <> v_me and not private.is_staff(v_me) then
    raise exception 'not_yours' using errcode = '42501';
  end if;
  if v_s.deleted_at is not null then
    return;
  end if;
  update public.stories set deleted_at = now(), deleted_by = v_me where id = p_id;
  if v_s.user_id <> v_me then
    perform private.admin_log('story_delete', v_s.user_id, jsonb_build_object('story', p_id, 'kind', v_s.kind));
  end if;
  perform private.story_nudge(v_s.user_id);
end;
$$;

create or replace function public.story_feed()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  perform private.feature_need('stories');
  return jsonb_build_object(
    'me', coalesce((select jsonb_agg(private.story_json(s, v_me) || jsonb_build_object('views', (select count(*) from public.story_views v where v.story_id = s.id and not private.blocked_between(v_me, v.user_id)), 'aud', s.aud) order by s.id)
      from public.stories s where s.user_id = v_me and s.deleted_at is null and s.expires_at > now()), '[]'::jsonb),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', x.user_id, 'username', p.username, 'name', coalesce(nullif(p.display_name, ''), p.username),
        'muted', exists (select 1 from public.story_mutes m where m.user_id = v_me and m.muted = x.user_id), 'stories', x.items) order by x.last desc)
      from (select s.user_id, jsonb_agg(private.story_json(s.st, v_me) order by s.id) as items, max(s.created_at) as last
        from (select y as st, y.user_id, y.id, y.created_at, row_number() over (partition by y.user_id order by y.id desc) as rn from public.stories y
          where y.deleted_at is null and y.expires_at > now() and y.user_id <> v_me
            and exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = y.user_id)
            and private.story_sees(y.user_id, y.aud, y.aud_ids, v_me)) s
        where s.rn <= 30
        group by s.user_id) x
      join public.profiles p on p.id = x.user_id), '[]'::jsonb),
    'rx', to_jsonb(private.story_rx()),
    'now', now());
end;
$$;

create or replace function public.story_seen(p_ids bigint[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_n integer;
begin
  perform private.feature_need('stories');
  if p_ids is null or cardinality(p_ids) = 0 then
    return 0;
  end if;
  if cardinality(p_ids) > 50 then
    raise exception 'Too many' using errcode = '22023';
  end if;
  perform private.rate_check('story_seen', 240, interval '1 minute');
  insert into public.story_views (story_id, user_id)
    select s.id, v_me from public.stories s
    where s.id = any (p_ids) and s.user_id <> v_me and s.deleted_at is null and s.expires_at > now() and private.story_sees(s.user_id, s.aud, s.aud_ids, v_me)
    on conflict do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

create or replace function public.story_viewers(p_id bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_owner uuid;
begin
  perform private.feature_need('stories');
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select s.user_id into v_owner from public.stories s where s.id = p_id;
  if v_owner is null or (v_owner <> v_me and not private.is_staff(v_me)) then
    raise exception 'not_yours' using errcode = '42501';
  end if;
  if v_owner <> v_me then
    perform private.admin_log('story_viewers', v_owner, jsonb_build_object('story', p_id));
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', v.user_id, 'username', p.username, 'name', coalesce(nullif(p.display_name, ''), p.username), 'at', v.at, 'rx', v.rx) order by v.at desc)
    from public.story_views v join public.profiles p on p.id = v.user_id
    where v.story_id = p_id and not private.blocked_between(v_owner, v.user_id)), '[]'::jsonb);
end;
$$;

create or replace function public.story_mute(p_uid uuid, p_on boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  perform private.feature_need('stories');
  if p_uid is null or p_uid = v_me then
    raise exception 'Bad target' using errcode = '22023';
  end if;
  perform private.rate_check('story_mute', 30, interval '1 minute');
  if coalesce(p_on, false) then
    if not exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = p_uid) then
      raise exception 'not_friends' using errcode = '42501';
    end if;
    insert into public.story_mutes (user_id, muted) values (v_me, p_uid) on conflict do nothing;
  else
    delete from public.story_mutes where user_id = v_me and muted = p_uid;
  end if;
  return coalesce(p_on, false);
end;
$$;

create or replace function public.story_reply(p_id bigint, p_body text default null, p_emoji text default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_s public.stories%rowtype;
  v_body text;
  v_msg bigint;
  v_q jsonb;
begin
  perform private.feature_need('stories');
  select * into v_s from public.stories s where s.id = p_id;
  if not found or v_s.user_id = v_me or v_s.deleted_at is not null or v_s.expires_at <= now() or not private.story_sees(v_s.user_id, v_s.aud, v_s.aud_ids, v_me) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_emoji is not null then
    if not (p_emoji = any (private.story_rx())) then
      raise exception 'bad_emoji' using errcode = '22023';
    end if;
    v_body := p_emoji;
  else
    v_body := p_body;
  end if;
  perform private.rate_check('story_reply', 30, interval '1 minute');
  v_msg := public.chat_send('dm', v_s.user_id, 'text', v_body, '{}'::jsonb, null);
  v_q := jsonb_strip_nulls(jsonb_build_object('id', v_s.id, 'k', v_s.kind, 't', nullif(left(coalesce(v_s.body, ''), 100), ''), 'bg', v_s.bg, 'f', v_s.font, 'p', v_s.path, 'w', v_s.w, 'h', v_s.h, 's', v_s.secs, 'rx', p_emoji));
  update public.dms d set meta = coalesce(d.meta, '{}'::jsonb) || jsonb_build_object('story', v_q) where d.id = v_msg;
  if p_emoji is not null then
    insert into public.story_views as v (story_id, user_id, rx) values (v_s.id, v_me, p_emoji)
      on conflict (story_id, user_id) do update set rx = excluded.rx;
  end if;
  return v_msg;
end;
$$;

create or replace function public.story_report(p_id bigint, p_reason text)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_s public.stories%rowtype;
  v_rep bigint;
  v_one jsonb;
begin
  select * into v_s from public.stories s where s.id = p_id;
  if not found or v_s.user_id = v_me
    or not (exists (select 1 from public.story_views v where v.story_id = p_id and v.user_id = v_me)
      or (v_s.deleted_at is null and v_s.expires_at > now() and private.story_sees(v_s.user_id, v_s.aud, v_s.aud_ids, v_me))) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  v_rep := public.report_user(v_s.user_id, p_reason, 'Reported story #' || p_id, false);
  v_one := jsonb_build_object('id', v_s.id, 'kind', v_s.kind, 'text', v_s.body, 'bg', v_s.bg, 'font', v_s.font, 'path', v_s.path, 'w', v_s.w, 'h', v_s.h, 'secs', v_s.secs,
    'posted_at', v_s.created_at, 'expires_at', v_s.expires_at, 'deleted_at', v_s.deleted_at, 'audience', v_s.aud);
  update public.user_reports r set context = coalesce(r.context, '{}'::jsonb) || jsonb_build_object('story', v_one,
      'stories', case when coalesce(r.context -> 'stories', '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('id', v_s.id)) or jsonb_array_length(coalesce(r.context -> 'stories', '[]'::jsonb)) >= 10
        then coalesce(r.context -> 'stories', '[]'::jsonb) else coalesce(r.context -> 'stories', '[]'::jsonb) || jsonb_build_array(v_one) end)
    where r.id = v_rep;
  insert into private.story_holds (report_id, story_id, path) values (v_rep, v_s.id, v_s.path) on conflict do nothing;
  return v_rep;
end;
$$;

create or replace function public.admin_user_stories(p_uid uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
begin
  if p_uid is null then
    raise exception 'Bad target' using errcode = '22023';
  end if;
  perform private.admin_log('view_stories', p_uid, '{}'::jsonb);
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'body', s.body, 'bg', s.bg, 'font', s.font, 'path', s.path, 'w', s.w, 'h', s.h, 'secs', s.secs,
      'at', s.created_at, 'exp', s.expires_at, 'deleted_at', s.deleted_at, 'deleted_by', (select x.username from public.profiles x where x.id = s.deleted_by), 'by_staff', s.deleted_by is not null and s.deleted_by <> s.user_id,
      'aud', s.aud, 'aud_names', (select jsonb_agg(x.username order by x.username) from public.profiles x where x.id = any (s.aud_ids)),
      'reported', exists (select 1 from private.story_holds h where h.story_id = s.id),
      'viewers', coalesce((select jsonb_agg(jsonb_build_object('username', x.username, 'at', v.at, 'rx', v.rx) order by v.at) from public.story_views v join public.profiles x on x.id = v.user_id where v.story_id = s.id), '[]'::jsonb)) order by s.id desc)
    from (select y.* from public.stories y where y.user_id = p_uid order by y.id desc limit 200) s), '[]'::jsonb);
end;
$$;

create or replace function public.story_upload_ok()
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or exists (select 1 from public.profiles p where p.id = v_me and p.locked) then
    return false;
  end if;
  if private.is_staff(v_me) then
    return true;
  end if;
  if (select coalesce(sum(case when (o.metadata ->> 'size') ~ '^[0-9]{1,12}$' then (o.metadata ->> 'size')::bigint else 0 end), 0) from storage.objects o where o.bucket_id = 'stories' and o.name like v_me::text || '/%') >= 104857600 then
    return false;
  end if;
  return private.rate_ok('story_upload', 10, interval '1 minute') and private.rate_ok('story_upload_d', 40, interval '1 day');
end;
$$;

create or replace function public.story_file_ok(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or p_name is null or exists (select 1 from public.profiles p where p.id = v_me and p.locked) then
    return false;
  end if;
  if split_part(p_name, '/', 1) = v_me::text then
    return true;
  end if;
  if private.is_staff(v_me) then
    return exists (select 1 from public.stories s where s.path = p_name) or exists (select 1 from private.story_holds h where h.path = p_name);
  end if;
  return coalesce(current_setting('storage.operation', true), '') in ('storage.object.get_authenticated', 'storage.object.get')
    and exists (select 1 from public.stories s where s.path = p_name and s.deleted_at is null and s.expires_at > now() and private.story_sees(s.user_id, s.aud, s.aud_ids, v_me));
end;
$$;

drop policy if exists "stories: upload own" on storage.objects;
create policy "stories: upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'stories'
    and name ~ ('^' || (select auth.uid())::text || '/[a-z0-9-]{8,64}\.(png|jpg|webp|gif|webm|ogg|m4a)$')
    and public.story_upload_ok()
  );
drop policy if exists "stories: read" on storage.objects;
create policy "stories: read" on storage.objects for select to authenticated
  using (bucket_id = 'stories' and public.story_file_ok(name));

create or replace function private.story_purge()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer := 0;
  v_f integer := 0;
begin
  delete from private.story_holds h where not exists (select 1 from public.user_reports r where r.id = h.report_id and r.status = 'open');
  delete from public.stories s
    where least(coalesce(s.deleted_at, s.expires_at), s.expires_at) < now() - interval '30 days'
      and not exists (select 1 from private.story_holds h where h.story_id = s.id);
  get diagnostics v_n = row_count;
  perform set_config('storage.allow_delete_query', 'true', true);
  delete from storage.objects o
    where o.bucket_id = 'stories' and o.created_at < now() - interval '1 hour'
      and not exists (select 1 from public.stories s where s.path = o.name)
      and not exists (select 1 from private.story_holds h where h.path = o.name);
  get diagnostics v_f = row_count;
  perform set_config('storage.allow_delete_query', 'false', true);
  return v_n + v_f;
end;
$$;

create or replace function private.story_wipe(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_uid is null then
    return;
  end if;
  delete from public.stories where user_id = p_uid;
  delete from public.story_views where user_id = p_uid;
  delete from public.story_mutes where user_id = p_uid or muted = p_uid;
  delete from public.story_prefs where user_id = p_uid;
  update public.story_prefs set ids = array_remove(ids, p_uid) where p_uid = any (ids);
  update public.stories set aud_ids = array_remove(aud_ids, p_uid) where p_uid = any (aud_ids);
  update public.stories set deleted_by = null where deleted_by = p_uid;
  perform set_config('storage.allow_delete_query', 'true', true);
  delete from storage.objects o
    where o.bucket_id = 'stories' and o.name like p_uid::text || '/%'
      and not exists (select 1 from private.story_holds h join public.user_reports r on r.id = h.report_id and r.status = 'open' where h.path = o.name);
  perform set_config('storage.allow_delete_query', 'false', true);
end;
$$;

create or replace function private.story_export(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'posted', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'text', s.body, 'background', s.bg, 'font', s.font, 'picture', case when s.kind = 'image' then s.path end, 'width', s.w, 'height', s.h,
        'recording', case when s.kind = 'voice' then s.path end, 'seconds', s.secs,
        'posted_at', s.created_at, 'expires_at', s.expires_at, 'deleted_at', s.deleted_at, 'who_could_see', s.aud,
        'people_in_the_list', (select jsonb_agg(x.username order by x.username) from public.profiles x where x.id = any (s.aud_ids)),
        'viewers', coalesce((select jsonb_agg(jsonb_build_object('player', x.username, 'at', v.at, 'reaction', v.rx) order by v.at) from public.story_views v join public.profiles x on x.id = v.user_id where v.story_id = s.id and not private.blocked_between(p_uid, v.user_id)), '[]'::jsonb)) order by s.id)
      from public.stories s where s.user_id = p_uid), '[]'::jsonb),
    'viewed', coalesce((select jsonb_agg(jsonb_build_object('story', v.story_id, 'of', (select x.username from public.stories s join public.profiles x on x.id = s.user_id where s.id = v.story_id), 'at', v.at, 'reaction', v.rx) order by v.at)
      from public.story_views v where v.user_id = p_uid), '[]'::jsonb),
    'muted', coalesce((select jsonb_agg(jsonb_build_object('player', x.username, 'since', m.created_at) order by m.created_at) from public.story_mutes m join public.profiles x on x.id = m.muted where m.user_id = p_uid), '[]'::jsonb),
    'settings', (select jsonb_build_object('who_can_see', p.aud, 'people_in_the_list', (select jsonb_agg(x.username order by x.username) from public.profiles x where x.id = any (p.ids)), 'updated_at', p.updated_at) from public.story_prefs p where p.user_id = p_uid));
$$;

revoke all on function private.story_rx() from public, anon, authenticated;
revoke all on function private.story_sees(uuid, text, uuid[], uuid) from public, anon, authenticated;
revoke all on function private.story_json(public.stories, uuid) from public, anon, authenticated;
revoke all on function private.story_nudge(uuid) from public, anon, authenticated;
revoke all on function private.story_limit(uuid) from public, anon, authenticated;
revoke all on function private.story_purge() from public, anon, authenticated;
revoke all on function private.story_wipe(uuid) from public, anon, authenticated;
revoke all on function private.story_export(uuid) from public, anon, authenticated;
revoke all on function public.story_prefs_get() from public, anon, authenticated;
revoke all on function public.story_prefs_set(text, uuid[]) from public, anon, authenticated;
revoke all on function public.story_post(text, text, integer, integer, text, integer, integer, numeric, text) from public, anon, authenticated;
revoke all on function public.story_delete(bigint) from public, anon, authenticated;
revoke all on function public.story_feed() from public, anon, authenticated;
revoke all on function public.story_seen(bigint[]) from public, anon, authenticated;
revoke all on function public.story_viewers(bigint) from public, anon, authenticated;
revoke all on function public.story_mute(uuid, boolean) from public, anon, authenticated;
revoke all on function public.story_reply(bigint, text, text) from public, anon, authenticated;
revoke all on function public.story_report(bigint, text) from public, anon, authenticated;
revoke all on function public.admin_user_stories(uuid) from public, anon, authenticated;
revoke all on function public.story_upload_ok() from public, anon, authenticated;
revoke all on function public.story_file_ok(text) from public, anon, authenticated;
grant execute on function public.story_prefs_get() to authenticated;
grant execute on function public.story_prefs_set(text, uuid[]) to authenticated;
grant execute on function public.story_post(text, text, integer, integer, text, integer, integer, numeric, text) to authenticated;
grant execute on function public.story_delete(bigint) to authenticated;
grant execute on function public.story_feed() to authenticated;
grant execute on function public.story_seen(bigint[]) to authenticated;
grant execute on function public.story_viewers(bigint) to authenticated;
grant execute on function public.story_mute(uuid, boolean) to authenticated;
grant execute on function public.story_reply(bigint, text, text) to authenticated;
grant execute on function public.story_report(bigint, text) to authenticated;
grant execute on function public.admin_user_stories(uuid) to authenticated;
grant execute on function public.story_upload_ok() to authenticated;
grant execute on function public.story_file_ok(text) to authenticated;

notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-12-07 chatgrp: archive and clear chat, chat privacy (last seen, read receipts, who can add me to groups), group settings and description, invitations and join requests, invite links, call history, search in all chats, media per conversation, profile card, group reports, staff views
-- ============================================================================

alter table public.chat_prefs add column if not exists archived_at timestamptz;
alter table public.chat_prefs add column if not exists cleared_upto bigint not null default 0;

alter table public.chat_groups add column if not exists descr text;
alter table public.chat_groups add column if not exists descr_by uuid references auth.users (id) on delete set null;
alter table public.chat_groups add column if not exists descr_at timestamptz;
alter table public.chat_groups add column if not exists send_who text not null default 'all';
alter table public.chat_groups add column if not exists edit_who text not null default 'all';
alter table public.chat_groups add column if not exists add_who text not null default 'all';
alter table public.chat_groups add column if not exists approve boolean not null default false;
alter table public.chat_groups add column if not exists link_approve boolean not null default true;
alter table public.chat_groups drop constraint if exists chat_groups_cg_check;
alter table public.chat_groups add constraint chat_groups_cg_check check (send_who in ('all', 'admins') and edit_who in ('all', 'admins') and add_who in ('all', 'admins') and (descr is null or char_length(descr) between 1 and 500));

create table if not exists private.chat_privacy (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_seen text not null default 'friends',
  receipts boolean not null default true,
  group_add text not null default 'friends',
  calls_seen timestamptz,
  updated_at timestamptz not null default now()
);
alter table private.chat_privacy drop constraint if exists chat_privacy_cg_check;
alter table private.chat_privacy add constraint chat_privacy_cg_check check (last_seen in ('everyone', 'friends', 'nobody') and group_add in ('friends', 'ask'));
alter table private.chat_privacy enable row level security;
revoke all on table private.chat_privacy from public, anon, authenticated;

create table if not exists public.chat_pending (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  by_id uuid references auth.users (id) on delete cascade,
  kind text not null,
  link_id uuid,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
alter table public.chat_pending drop constraint if exists chat_pending_kind_check;
alter table public.chat_pending add constraint chat_pending_kind_check check (kind in ('invite', 'request'));
create index if not exists chat_pending_user_idx on public.chat_pending (user_id);
create index if not exists chat_pending_by_idx on public.chat_pending (by_id);
alter table public.chat_pending enable row level security;
revoke all on table public.chat_pending from anon, authenticated;
grant all on table public.chat_pending to service_role;

create table if not exists public.chat_links (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  token text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  max_uses integer not null,
  uses integer not null default 0,
  revoked_at timestamptz,
  revoked_by uuid references auth.users (id) on delete set null
);
alter table public.chat_links drop constraint if exists chat_links_cg_check;
alter table public.chat_links add constraint chat_links_cg_check check (max_uses between 1 and 30 and uses >= 0 and token ~ '^[A-Za-z0-9_-]{24}$');
create index if not exists chat_links_group_idx on public.chat_links (group_id);
create index if not exists chat_links_by_idx on public.chat_links (created_by);
alter table public.chat_links enable row level security;
revoke all on table public.chat_links from anon, authenticated;
grant all on table public.chat_links to service_role;

create table if not exists public.chat_link_joins (
  link_id uuid not null references public.chat_links (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  state text not null default 'seen',
  at timestamptz not null default now(),
  primary key (link_id, user_id)
);
alter table public.chat_link_joins drop constraint if exists chat_link_joins_state_check;
alter table public.chat_link_joins add constraint chat_link_joins_state_check check (state in ('seen', 'joined', 'asked', 'refused'));
create index if not exists chat_link_joins_user_idx on public.chat_link_joins (user_id);
alter table public.chat_link_joins enable row level security;
revoke all on table public.chat_link_joins from anon, authenticated;
grant all on table public.chat_link_joins to service_role;

do $$
begin
  if to_regprocedure('private.chat_timer(text,uuid)') is null then
    execute $f$create function private.chat_timer(p_kind text, p_id uuid) returns integer language sql stable security definer set search_path = '' as 'select 0'$f$;
    execute 'revoke all on function private.chat_timer(text, uuid) from public, anon, authenticated';
  end if;
end;
$$;

create or replace function private.chat_rr(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select x.receipts from private.chat_privacy x where x.user_id = p_uid), true);
$$;

create or replace function private.chat_seen_ok(p_viewer uuid, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_viewer is null or p_uid is null then false
    when p_viewer = p_uid or private.is_staff(p_viewer) then true
    when private.presence_hidden(p_uid) or private.blocked_between(p_viewer, p_uid) then false
    when coalesce((select b.last_seen from private.chat_privacy b where b.user_id = p_viewer), 'friends') = 'nobody' then false
    else case coalesce((select a.last_seen from private.chat_privacy a where a.user_id = p_uid), 'friends')
      when 'nobody' then false
      when 'friends' then exists (select 1 from public.friends f where f.user_id = p_viewer and f.friend_id = p_uid)
      else exists (select 1 from public.friends f where f.user_id = p_viewer and f.friend_id = p_uid)
        or exists (select 1 from public.chat_members m1 join public.chat_members m2 on m2.group_id = m1.group_id and m2.user_id = p_uid join public.chat_groups g on g.id = m1.group_id and g.deleted_at is null where m1.user_id = p_viewer)
    end
  end;
$$;

create or replace function private.chat_can_send(p_group uuid, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_staff(p_uid)
    or coalesce((select g.send_who from public.chat_groups g where g.id = p_group), 'all') = 'all'
    or exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = p_uid and m.role = 'admin');
$$;

create or replace function private.chat_can_edit(p_group uuid, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_staff(p_uid)
    or coalesce((select g.edit_who from public.chat_groups g where g.id = p_group), 'all') = 'all'
    or exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = p_uid and m.role = 'admin');
$$;

create or replace function private.chat_can_add(p_group uuid, p_uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select case
    when private.chat_admin_of(g.id, p_uid) then 'add'
    when not exists (select 1 from public.chat_members m where m.group_id = g.id and m.user_id = p_uid) then 'no'
    when g.add_who = 'admins' then 'no'
    when g.approve then 'request'
    else 'add' end
  from public.chat_groups g where g.id = p_group and g.deleted_at is null), 'no');
$$;

create or replace function private.cg_removed(p_group uuid, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select max(d.id) from public.dms d where d.group_id = p_group and d.kind = 'system' and d.meta ->> 'type' = 'removed' and d.meta ->> 'who' = p_uid::text), 0)
    > coalesce((select max(d.id) from public.dms d where d.group_id = p_group and d.kind = 'system'
      and ((d.meta ->> 'type' = 'added' and (d.meta -> 'who' @> jsonb_build_array(jsonb_build_object('id', p_uid)) or d.meta -> 'more' @> jsonb_build_array(to_jsonb(p_uid))))
        or (d.meta ->> 'type' = 'joined' and d.from_id = p_uid))), 0);
$$;

create or replace function private.cg_ask_first(p_group uuid, p_by uuid, p_uid uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if private.is_staff(p_by) or coalesce((select x.group_add from private.chat_privacy x where x.user_id = p_uid), 'friends') <> 'ask' then
    return false;
  end if;
  if exists (select 1 from public.chat_pending p where p.group_id = p_group and p.user_id = p_uid and p.kind = 'request' and p.by_id is null) then
    return false;
  end if;
  insert into public.chat_pending (group_id, user_id, by_id, kind) values (p_group, p_uid, p_by, 'invite')
    on conflict (group_id, user_id) do update set by_id = excluded.by_id, kind = 'invite', link_id = null, created_at = now();
  perform private.chat_nudge(array[p_uid], jsonb_build_object('t', 'cgi', 'k', 'group', 'i', p_group, 'f', p_by));
  return true;
end;
$$;

create or replace function private.cg_add_request(p_group uuid, p_me uuid, p_users uuid[])
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_how text := private.chat_can_add(p_group, p_me);
  v_u uuid;
  v_n integer := 0;
begin
  if v_how = 'add' then
    return false;
  end if;
  if v_how = 'no' then
    raise exception 'admins_only' using errcode = '42501';
  end if;
  if p_users is null or cardinality(p_users) = 0 then
    return true;
  end if;
  if cardinality(p_users) > 60 then
    raise exception 'Too many people' using errcode = '22023';
  end if;
  foreach v_u in array p_users loop
    continue when v_u is null or v_u = p_me;
    continue when exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = v_u);
    if not exists (select 1 from public.friends f where f.user_id = p_me and f.friend_id = v_u) or private.blocked_between(p_me, v_u) then
      raise exception 'not_friends' using errcode = '42501';
    end if;
    if exists (select 1 from public.chat_group_blocks b where b.user_id = v_u and b.group_id = p_group) then
      raise exception 'group_blocked' using errcode = '42501', detail = v_u::text;
    end if;
    insert into public.chat_pending (group_id, user_id, by_id, kind) values (p_group, v_u, p_me, 'request') on conflict (group_id, user_id) do nothing;
    v_n := v_n + 1;
  end loop;
  if v_n > 0 then
    perform private.chat_nudge(array(select m.user_id from public.chat_members m where m.group_id = p_group and m.role = 'admin'), jsonb_build_object('t', 'cgi', 'k', 'group', 'i', p_group, 'f', p_me));
  end if;
  return true;
end;
$$;

create or replace function private.cg_join(p_group uuid, p_uid uuid, p_by uuid, p_via text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_since bigint;
  v_staff boolean := private.is_staff(p_uid) or (p_by is not null and private.is_staff(p_by));
begin
  perform 1 from public.chat_groups g where g.id = p_group and g.deleted_at is null for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('chat_groups_of:' || p_uid::text, 0));
  if exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = p_uid) then
    delete from public.chat_pending where group_id = p_group and user_id = p_uid;
    return;
  end if;
  if exists (select 1 from public.chat_group_blocks b where b.user_id = p_uid and b.group_id = p_group) then
    raise exception 'group_blocked' using errcode = '42501';
  end if;
  if not v_staff and (select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.user_id = p_uid) >= 50 then
    raise exception 'too_many_groups' using errcode = '54000';
  end if;
  if not v_staff and (select count(*) from public.chat_members m where m.group_id = p_group) >= 30 then
    raise exception 'group_full' using errcode = '54000';
  end if;
  v_since := coalesce((select max(d.id) from public.dms d), 0);
  insert into public.chat_members (group_id, user_id, role, added_by, since_id, last_read)
    values (p_group, p_uid, 'member', coalesce(p_by, p_uid), v_since, v_since) on conflict (group_id, user_id) do nothing;
  if p_via = 'approved' then
    perform private.chat_system_line('group', p_group, p_by, 'added', jsonb_build_object('who', jsonb_build_array(jsonb_build_object('id', p_uid, 'n', private.chat_uname(p_uid)))));
  else
    perform private.chat_system_line('group', p_group, p_uid, 'joined', jsonb_build_object('via', p_via)
      || case when p_by is not null and p_by <> p_uid then jsonb_build_object('by', p_by, 'bn', private.chat_uname(p_by)) else '{}'::jsonb end);
  end if;
end;
$$;

create or replace function private.cg_member_in()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.chat_pending where group_id = new.group_id and user_id = new.user_id;
  return null;
end;
$$;
revoke all on function private.cg_member_in() from public, anon, authenticated;
drop trigger if exists chat_members_cg_in on public.chat_members;
create trigger chat_members_cg_in after insert on public.chat_members
  for each row execute function private.cg_member_in();

create or replace function private.cg_group_more(p_group uuid, p_me uuid, p_role text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'descr', g.descr, 'descr_at', g.descr_at, 'descr_by', g.descr_by, 'descr_name', private.chat_uname(g.descr_by),
    'creator', private.chat_uname(g.created_by),
    'settings', jsonb_build_object('send', g.send_who, 'edit', g.edit_who, 'add', g.add_who, 'approve', g.approve, 'lapp', g.link_approve),
    'can', jsonb_build_object('send', private.chat_can_send(g.id, p_me), 'edit', private.chat_can_edit(g.id, p_me), 'add', private.chat_can_add(g.id, p_me),
      'admin', private.chat_admin_of(g.id, p_me), 'lapp', g.created_by = p_me or private.is_staff(p_me)),
    'presence', coalesce((select jsonb_object_agg(m.user_id::text, jsonb_build_object(
        'o', private.chat_seen_ok(p_me, m.user_id) and exists (select 1 from private.presence_now n where n.user_id = m.user_id and n.at > now() - interval '100 seconds' and not n.hidden),
        's', case when private.chat_seen_ok(p_me, m.user_id) then p.last_seen end))
      from public.chat_members m left join public.profiles p on p.id = m.user_id where m.group_id = g.id), '{}'::jsonb),
    'pending', coalesce((select jsonb_agg(jsonb_build_object('id', x.user_id, 'n', private.chat_uname(x.user_id), 'u', pr.username, 'kind', x.kind, 'by', x.by_id, 'bn', private.chat_uname(x.by_id), 'link', x.link_id is not null, 'at', x.created_at) order by x.created_at)
      from public.chat_pending x left join public.profiles pr on pr.id = x.user_id
      where x.group_id = g.id and (x.kind = 'request' or x.created_at > now() - interval '14 days') and (private.chat_admin_of(g.id, p_me) or x.by_id = p_me)), '[]'::jsonb),
    'links', case when private.chat_admin_of(g.id, p_me) then (select count(*) from public.chat_links l where l.group_id = g.id and l.revoked_at is null and l.expires_at > now() and l.uses < l.max_uses) end)
  from public.chat_groups g where g.id = p_group;
$$;

create or replace function private.cg_staff_more(p_group uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('pic', g.pic, 'hue', g.hue, 'descr', g.descr, 'descr_by', g.descr_by, 'descr_name', private.chat_uname(g.descr_by), 'descr_at', g.descr_at,
    'settings', jsonb_build_object('send', g.send_who, 'edit', g.edit_who, 'add', g.add_who, 'approve', g.approve, 'lapp', g.link_approve),
    'links', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'by', l.created_by, 'by_name', private.chat_uname(l.created_by), 'at', l.created_at, 'expires_at', l.expires_at,
        'max', l.max_uses, 'uses', l.uses, 'revoked_at', l.revoked_at, 'revoked_name', private.chat_uname(l.revoked_by),
        'joins', coalesce((select jsonb_agg(jsonb_build_object('id', j.user_id, 'name', private.chat_uname(j.user_id), 'state', j.state, 'at', j.at) order by j.at) from public.chat_link_joins j where j.link_id = l.id and j.state <> 'seen'), '[]'::jsonb))
      order by l.created_at desc) from public.chat_links l where l.group_id = g.id), '[]'::jsonb),
    'pending', coalesce((select jsonb_agg(jsonb_build_object('id', x.user_id, 'name', private.chat_uname(x.user_id), 'kind', x.kind, 'by_name', private.chat_uname(x.by_id), 'link', x.link_id is not null, 'at', x.created_at) order by x.created_at)
      from public.chat_pending x where x.group_id = g.id), '[]'::jsonb))
  from public.chat_groups g where g.id = p_group;
$$;

create or replace function private.cg_export(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'privacy', (select jsonb_build_object('last_seen', x.last_seen, 'read_receipts', x.receipts, 'who_can_add_you_to_groups', x.group_add, 'calls_list_seen_at', x.calls_seen, 'updated_at', x.updated_at) from private.chat_privacy x where x.user_id = p_uid),
    'group_invitations_and_requests', coalesce((select jsonb_agg(jsonb_build_object('group', p.group_id, 'group_name', g.name, 'kind', p.kind, 'about_you', p.user_id = p_uid,
        'player', case when p.user_id <> p_uid then private.chat_uname(p.user_id) end, 'by', private.chat_uname(p.by_id), 'through_invite_link', p.link_id is not null, 'at', p.created_at) order by p.created_at)
      from public.chat_pending p left join public.chat_groups g on g.id = p.group_id where p.user_id = p_uid or p.by_id = p_uid), '[]'::jsonb),
    'invite_links_you_created', coalesce((select jsonb_agg(jsonb_build_object('group', l.group_id, 'group_name', g.name, 'created_at', l.created_at, 'expires_at', l.expires_at, 'max_uses', l.max_uses, 'uses', l.uses, 'revoked_at', l.revoked_at) order by l.created_at)
      from public.chat_links l left join public.chat_groups g on g.id = l.group_id where l.created_by = p_uid), '[]'::jsonb),
    'invite_links_you_opened', coalesce((select jsonb_agg(jsonb_build_object('group', l.group_id, 'group_name', g.name, 'state', j.state, 'at', j.at) order by j.at)
      from public.chat_link_joins j join public.chat_links l on l.id = j.link_id left join public.chat_groups g on g.id = l.group_id where j.user_id = p_uid), '[]'::jsonb),
    'group_descriptions_you_wrote', coalesce((select jsonb_agg(jsonb_build_object('group', g.id, 'group_name', g.name, 'description', g.descr, 'at', g.descr_at) order by g.descr_at)
      from public.chat_groups g where g.descr_by = p_uid), '[]'::jsonb));
$$;

create or replace function private.cg_forget()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.chat_privacy where user_id = new.user_id;
  delete from public.chat_pending where user_id = new.user_id or by_id = new.user_id;
  delete from public.chat_link_joins where user_id = new.user_id;
  update public.chat_links set created_by = null where created_by = new.user_id;
  update public.chat_links set revoked_by = null where revoked_by = new.user_id;
  update public.chat_groups set descr_by = null where descr_by = new.user_id;
  return null;
end;
$$;
revoke all on function private.cg_forget() from public, anon, authenticated;
drop trigger if exists account_deletion_cg on public.account_deletion_requests;
create trigger account_deletion_cg after insert on public.account_deletion_requests
  for each row execute function private.cg_forget();

create or replace function public.chat_archive(p_kind text, p_id uuid, p_on boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if p_kind not in ('dm', 'group') or p_id is null or p_id = v_me then
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  if p_kind = 'group' and not private.chat_in('group', p_id, v_me) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if p_kind = 'dm' and not exists (select 1 from public.profiles p where p.id = p_id) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.rate_check('chat_prefs', 120, interval '1 minute');
  insert into public.chat_prefs (user_id, kind, conv, archived_at) values (v_me, p_kind, p_id, case when p_on then now() end)
    on conflict (user_id, kind, conv) do update set archived_at = case when p_on then now() end,
      pinned_at = case when p_on then null else public.chat_prefs.pinned_at end, updated_at = now();
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', p_kind, 'i', p_id, 'f', v_me));
  return coalesce(p_on, false);
end;
$$;

create or replace function public.chat_clear(p_kind text, p_id uuid)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_max bigint;
begin
  if p_kind not in ('dm', 'group') or p_id is null or p_id = v_me then
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  if p_kind = 'group' then
    if not private.chat_in('group', p_id, v_me) then
      raise exception 'not_member' using errcode = '42501';
    end if;
    select max(d.id) into v_max from public.dms d where d.group_id = p_id;
  else
    select max(d.id) into v_max from public.dms d where d.group_id is null and ((d.from_id = v_me and d.to_id = p_id) or (d.from_id = p_id and d.to_id = v_me));
  end if;
  perform private.rate_check('chat_clear', 30, interval '1 minute');
  v_max := coalesce(v_max, 0);
  insert into public.chat_prefs (user_id, kind, conv, cleared_upto) values (v_me, p_kind, p_id, v_max)
    on conflict (user_id, kind, conv) do update set cleared_upto = greatest(public.chat_prefs.cleared_upto, excluded.cleared_upto), unread_mark = false, updated_at = now();
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', p_kind, 'i', p_id, 'f', v_me));
  return v_max;
end;
$$;

create or replace function public.chat_privacy_get()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  return coalesce((select jsonb_build_object('last_seen', x.last_seen, 'receipts', x.receipts, 'group_add', x.group_add, 'calls_seen', x.calls_seen) from private.chat_privacy x where x.user_id = v_me),
    jsonb_build_object('last_seen', 'friends', 'receipts', true, 'group_add', 'friends', 'calls_seen', null));
end;
$$;

create or replace function public.chat_privacy_set(p_last_seen text default null, p_receipts boolean default null, p_group_add text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if (p_last_seen is not null and p_last_seen not in ('everyone', 'friends', 'nobody')) or (p_group_add is not null and p_group_add not in ('friends', 'ask')) then
    raise exception 'Bad setting' using errcode = '22023';
  end if;
  perform private.rate_check('chat_privacy', 30, interval '1 minute');
  insert into private.chat_privacy (user_id, last_seen, receipts, group_add) values (v_me, coalesce(p_last_seen, 'friends'), coalesce(p_receipts, true), coalesce(p_group_add, 'friends'))
    on conflict (user_id) do update set last_seen = coalesce(p_last_seen, private.chat_privacy.last_seen), receipts = coalesce(p_receipts, private.chat_privacy.receipts),
      group_add = coalesce(p_group_add, private.chat_privacy.group_add), updated_at = now();
  return public.chat_privacy_get();
end;
$$;

create or replace function public.chat_invites()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('group', g.id, 'name', g.name, 'pic', g.pic, 'hue', g.hue, 'kind', p.kind, 'by', p.by_id, 'bn', private.chat_uname(p.by_id), 'at', p.created_at,
      'members', (select count(*) from public.chat_members m where m.group_id = g.id)) order by p.created_at desc)
    from public.chat_pending p join public.chat_groups g on g.id = p.group_id and g.deleted_at is null
    where p.user_id = v_me and ((p.kind = 'invite' and p.created_at > now() - interval '14 days') or (p.kind = 'request' and p.by_id is null))
      and not (p.by_id is not null and private.blocked_between(v_me, p.by_id))), '[]'::jsonb);
end;
$$;

create or replace function public.chat_invite_answer(p_group uuid, p_yes boolean, p_block boolean default false)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_p public.chat_pending%rowtype;
  v_found boolean;
begin
  perform private.rate_check('chat_invite', 30, interval '1 minute');
  select * into v_p from public.chat_pending x where x.group_id = p_group and x.user_id = v_me for update;
  v_found := found;
  if v_found and v_p.kind = 'request' then
    if coalesce(p_yes, false) then
      return 'waiting';
    end if;
    delete from public.chat_pending where group_id = p_group and user_id = v_me;
    if v_p.link_id is not null then
      update public.chat_links set uses = greatest(uses - 1, 0) where id = v_p.link_id;
    end if;
    return 'cancelled';
  end if;
  if v_found and coalesce(p_yes, false) and v_p.created_at > now() - interval '14 days' and v_p.by_id is not null and not private.blocked_between(v_me, v_p.by_id) then
    perform private.cg_join(p_group, v_me, v_p.by_id, 'invite');
    perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', 'group', 'i', p_group, 'f', v_me));
    return 'joined';
  end if;
  delete from public.chat_pending where group_id = p_group and user_id = v_me;
  if coalesce(p_block, false) and exists (select 1 from public.chat_groups g where g.id = p_group) then
    insert into public.chat_group_blocks (user_id, group_id) values (v_me, p_group) on conflict do nothing;
  end if;
  if v_found and v_p.by_id is not null then
    perform private.chat_nudge(array[v_p.by_id], jsonb_build_object('t', 'cgi', 'k', 'group', 'i', p_group, 'f', v_me));
  end if;
  return case when v_found then 'declined' else 'gone' end;
end;
$$;

create or replace function public.chat_request_answer(p_group uuid, p_user uuid, p_yes boolean)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_p public.chat_pending%rowtype;
begin
  if not private.chat_admin_of(p_group, v_me) then
    if coalesce(p_yes, false) or not exists (select 1 from public.chat_pending x where x.group_id = p_group and x.user_id = p_user and x.by_id = v_me) then
      raise exception 'not_allowed' using errcode = '42501';
    end if;
  end if;
  perform private.rate_check('chat_request', 120, interval '1 hour');
  select * into v_p from public.chat_pending x where x.group_id = p_group and x.user_id = p_user for update;
  if not found then
    return 'gone';
  end if;
  if v_p.kind = 'invite' or not coalesce(p_yes, false) then
    delete from public.chat_pending where group_id = p_group and user_id = p_user;
    if v_p.link_id is not null then
      update public.chat_link_joins set state = 'refused', at = now() where link_id = v_p.link_id and user_id = p_user;
      update public.chat_links set uses = greatest(uses - 1, 0) where id = v_p.link_id;
    end if;
    perform private.chat_nudge(array[p_user], jsonb_build_object('t', 'cgi', 'k', 'group', 'i', p_group, 'f', v_me));
    return case when v_p.kind = 'invite' then 'cancelled' else 'refused' end;
  end if;
  if private.blocked_between(v_me, p_user)
    or (v_p.by_id is null and exists (select 1 from public.chat_members m where m.group_id = p_group and private.blocked_between(m.user_id, p_user)))
    or (v_p.by_id is not null and (private.blocked_between(v_p.by_id, p_user)
      or not exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = v_p.by_id)
      or not exists (select 1 from public.friends f where f.user_id = v_p.by_id and f.friend_id = p_user))) then
    delete from public.chat_pending where group_id = p_group and user_id = p_user;
    if v_p.link_id is not null then
      update public.chat_links set uses = greatest(uses - 1, 0) where id = v_p.link_id;
    end if;
    return 'gone';
  end if;
  if v_p.by_id is null then
    perform private.cg_join(p_group, p_user, v_me, 'link');
    if v_p.link_id is not null then
      update public.chat_link_joins set state = 'joined', at = now() where link_id = v_p.link_id and user_id = p_user;
    end if;
  else
    if private.cg_ask_first(p_group, v_me, p_user) then
      return 'invited';
    end if;
    perform private.cg_join(p_group, p_user, v_me, 'approved');
  end if;
  perform private.chat_nudge(array[p_user], jsonb_build_object('t', 'cv', 'k', 'group', 'i', p_group, 'f', v_me));
  return 'joined';
end;
$$;

create or replace function public.chat_group_settings(p_group uuid, p_send text default null, p_edit text default null, p_add text default null, p_approve boolean default null, p_link_approve boolean default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_g public.chat_groups%rowtype;
  v_ch jsonb := '{}'::jsonb;
begin
  if not private.chat_admin_of(p_group, v_me) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into v_g from public.chat_groups g where g.id = p_group and g.deleted_at is null for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if (p_send is not null and p_send not in ('all', 'admins')) or (p_edit is not null and p_edit not in ('all', 'admins')) or (p_add is not null and p_add not in ('all', 'admins')) then
    raise exception 'Bad setting' using errcode = '22023';
  end if;
  if p_link_approve is false and v_g.link_approve and v_g.created_by is distinct from v_me and not private.is_staff(v_me) then
    raise exception 'creator_only' using errcode = '42501';
  end if;
  if p_send is not null and p_send <> v_g.send_who then
    v_ch := v_ch || jsonb_build_object('send', p_send);
  end if;
  if p_edit is not null and p_edit <> v_g.edit_who then
    v_ch := v_ch || jsonb_build_object('edit', p_edit);
  end if;
  if p_add is not null and p_add <> v_g.add_who then
    v_ch := v_ch || jsonb_build_object('add', p_add);
  end if;
  if p_approve is not null and p_approve <> v_g.approve then
    v_ch := v_ch || jsonb_build_object('approve', p_approve);
  end if;
  if p_link_approve is not null and p_link_approve <> v_g.link_approve then
    v_ch := v_ch || jsonb_build_object('lapp', p_link_approve);
  end if;
  if v_ch <> '{}'::jsonb then
    perform private.rate_check('group_edit', 20, interval '1 hour');
    update public.chat_groups set send_who = coalesce(p_send, send_who), edit_who = coalesce(p_edit, edit_who), add_who = coalesce(p_add, add_who),
      approve = coalesce(p_approve, approve), link_approve = coalesce(p_link_approve, link_approve), updated_at = now() where id = p_group;
    perform private.chat_system_line('group', p_group, v_me, 'gset', v_ch);
  end if;
  return (select jsonb_build_object('send', g.send_who, 'edit', g.edit_who, 'add', g.add_who, 'approve', g.approve, 'lapp', g.link_approve) from public.chat_groups g where g.id = p_group);
end;
$$;

create or replace function public.chat_group_descr(p_group uuid, p_text text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_t text := nullif(left(btrim(regexp_replace(regexp_replace(regexp_replace(replace(coalesce(p_text, ''), E'\r', ''), '[\u202A-\u202E\u2066-\u2069\u200B-\u200F]', '', 'g'), '[\u0001-\u0009\u000B-\u001F\u007F]', '', 'g'), E'\n{3,}', E'\n\n', 'g'), E' \n\t'), 500), '');
  v_ok boolean;
  v_old text;
begin
  if not (private.chat_in('group', p_group, v_me) or private.chat_admin_of(p_group, v_me)) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if not private.chat_can_edit(p_group, v_me) then
    raise exception 'admins_only' using errcode = '42501';
  end if;
  if v_t is not null and to_regprocedure('public.name_clean(text)') is not null then
    execute 'select public.name_clean($1)' into v_ok using v_t;
    if v_ok is false or (private.name_hit(v_t, 'reserved') and not private.name_staff()) then
      raise exception 'bad_name' using errcode = '22023';
    end if;
  end if;
  select g.descr into v_old from public.chat_groups g where g.id = p_group and g.deleted_at is null for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_old is not distinct from v_t then
    return v_t;
  end if;
  perform private.rate_check('group_edit', 20, interval '1 hour');
  update public.chat_groups set descr = v_t, descr_by = v_me, descr_at = now(), updated_at = now() where id = p_group;
  perform private.chat_system_line('group', p_group, v_me, 'descr', jsonb_build_object('on', v_t is not null));
  return v_t;
end;
$$;

create or replace function public.chat_search_all(p_q text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_q text := btrim(coalesce(p_q, ''));
begin
  if char_length(v_q) < 2 then
    return '[]'::jsonb;
  end if;
  perform private.rate_check('chat_search_all', 60, interval '1 minute');
  v_q := '%' || replace(replace(replace(private.chat_fold(left(v_q, 80)), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  return coalesce((select jsonb_agg(jsonb_build_object('k', r.k, 'c', r.c, 'mid', r.mid, 'f', r.f, 'fn', private.chat_uname(r.f), 'b', r.b, 'at', r.at) order by r.mid desc) from (
    select u.* from (
      (select 'dm'::text as k, case when d.from_id = v_me then d.to_id else d.from_id end as c, d.id as mid, d.from_id as f, left(d.body, 300) as b, d.created_at as at
        from public.dms d
        where d.group_id is null and (d.from_id = v_me or d.to_id = v_me) and d.deleted_at is null and d.kind in ('text', 'file', 'image', 'poll') and coalesce(d.meta ->> 'once', '') <> 'true'
          and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
          and d.id > coalesce((select cp.cleared_upto from public.chat_prefs cp where cp.user_id = v_me and cp.kind = 'dm' and cp.conv = case when d.from_id = v_me then d.to_id else d.from_id end), 0)
          and not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = case when d.from_id = v_me then d.to_id else d.from_id end)
          and private.chat_fold(d.body) like v_q
        order by d.id desc limit 40)
      union all
      (select 'group'::text, d.group_id, d.id, d.from_id, left(d.body, 300), d.created_at
        from public.chat_members m
        join public.chat_groups g on g.id = m.group_id and g.deleted_at is null
        join public.dms d on d.group_id = m.group_id and d.id > greatest(m.since_id, coalesce((select cp.cleared_upto from public.chat_prefs cp where cp.user_id = v_me and cp.kind = 'group' and cp.conv = m.group_id), 0))
        where m.user_id = v_me and d.deleted_at is null and d.kind in ('text', 'file', 'image', 'poll') and coalesce(d.meta ->> 'once', '') <> 'true'
          and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
          and not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = d.from_id)
          and private.chat_fold(d.body) like v_q
        order by d.id desc limit 40)
    ) u order by u.mid desc limit 40) r), '[]'::jsonb);
end;
$$;

create or replace function public.chat_media(p_kind text, p_id uuid, p_type text, p_before bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_since bigint := 0;
  v_clear bigint;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if coalesce(p_type, '') not in ('pic', 'file', 'link', 'voice') or p_id is null then
    raise exception 'Bad type' using errcode = '22023';
  end if;
  if p_kind = 'group' then
    select m.since_id into v_since from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_id and m.user_id = v_me;
    if not found then
      raise exception 'not_member' using errcode = '42501';
    end if;
  elsif p_kind is distinct from 'dm' or p_id = v_me then
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  v_clear := coalesce((select cp.cleared_upto from public.chat_prefs cp where cp.user_id = v_me and cp.kind = p_kind and cp.conv = p_id), 0);
  return (with t as (
      select d.id, d.from_id, d.kind, d.body, d.meta, d.created_at,
        case when d.kind = 'image' then 'pic' when d.kind = 'file' then 'file' when d.kind = 'voice' then 'voice' when d.kind = 'text' and d.body ~* 'https?://' then 'link' end as ty
      from public.dms d
      where d.deleted_at is null and d.id > greatest(coalesce(v_since, 0), v_clear)
        and ((p_kind = 'group' and d.group_id = p_id) or (p_kind = 'dm' and d.group_id is null and ((d.from_id = v_me and d.to_id = p_id) or (d.from_id = p_id and d.to_id = v_me))))
        and d.kind in ('image', 'file', 'voice', 'text')
        and coalesce(d.meta ->> 'once', '') <> 'true'
        and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
        and not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = d.from_id)
    )
    select jsonb_build_object(
      'counts', jsonb_build_object('pic', count(*) filter (where t.ty = 'pic'), 'file', count(*) filter (where t.ty = 'file'), 'link', count(*) filter (where t.ty = 'link'), 'voice', count(*) filter (where t.ty = 'voice')),
      'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'from', x.from_id, 'n', private.chat_uname(x.from_id), 'kind', x.kind, 'body', left(x.body, 500), 'meta', x.meta, 'at', x.created_at) order by x.id desc)
        from (select y.* from t y where y.ty = p_type and (p_before is null or y.id < p_before) order by y.id desc limit 60) x), '[]'::jsonb))
    from t);
end;
$$;

create or replace function public.chat_profile(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_clear bigint;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_uid is null or not exists (select 1 from public.profiles p where p.id = p_uid) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not (p_uid = v_me or private.is_staff(v_me)
    or exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = p_uid)
    or exists (select 1 from public.chat_members m1 join public.chat_members m2 on m2.group_id = m1.group_id and m2.user_id = p_uid join public.chat_groups g on g.id = m1.group_id and g.deleted_at is null where m1.user_id = v_me)
    or exists (select 1 from public.dms d where d.group_id is null and ((d.from_id = v_me and d.to_id = p_uid) or (d.from_id = p_uid and d.to_id = v_me)))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  v_clear := coalesce((select cp.cleared_upto from public.chat_prefs cp where cp.user_id = v_me and cp.kind = 'dm' and cp.conv = p_uid), 0);
  return (select jsonb_build_object('id', p.id, 'username', p.username, 'name', coalesce(nullif(p.display_name, ''), p.username),
      'friend', exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = p_uid),
      'friend_since', (select f.created_at from public.friends f where f.user_id = v_me and f.friend_id = p_uid),
      'seen', case when private.chat_seen_ok(v_me, p_uid) then p.last_seen end,
      'online', private.chat_seen_ok(v_me, p_uid) and exists (select 1 from private.presence_now n where n.user_id = p_uid and n.at > now() - interval '100 seconds' and not n.hidden),
      'blocked', exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = p_uid),
      'muted_until', (select case when cp.muted_until > now() then cp.muted_until end from public.chat_prefs cp where cp.user_id = v_me and cp.kind = 'dm' and cp.conv = p_uid),
      'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'pic', g.pic, 'hue', g.hue, 'members', (select count(*) from public.chat_members x where x.group_id = g.id)) order by g.name)
        from public.chat_groups g where g.deleted_at is null
          and exists (select 1 from public.chat_members a where a.group_id = g.id and a.user_id = v_me)
          and exists (select 1 from public.chat_members b where b.group_id = g.id and b.user_id = p_uid)), '[]'::jsonb),
      'media', case when p_uid = v_me then 0 else (select count(*) from public.dms d where d.group_id is null and ((d.from_id = v_me and d.to_id = p_uid) or (d.from_id = p_uid and d.to_id = v_me))
        and d.deleted_at is null and d.id > v_clear and coalesce(d.meta ->> 'once', '') <> 'true' and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id) and (d.exp_at is null or d.exp_at > now())
        and (d.kind in ('image', 'file', 'voice') or (d.kind = 'text' and d.body ~* 'https?://'))) end)
    from public.profiles p where p.id = p_uid);
end;
$$;

create or replace function public.call_history(p_before timestamptz default null, p_limit integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_seen timestamptz;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  v_seen := (select x.calls_seen from private.chat_privacy x where x.user_id = v_me);
  return jsonb_build_object('seen', v_seen,
    'missed', (select count(*) from private.call_people p join private.calls c on c.id = p.call_id
      where p.user_id = v_me and c.started_by <> v_me and p.joined_at is null and p.state not in ('declined', 'skip') and c.ended_at is not null
        and c.created_at > coalesce(v_seen, '-infinity'::timestamptz)
        and not (c.kind = 'dm' and exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = c.started_by))),
    'items', coalesce((select jsonb_agg(t.r order by t.at desc) from (
      select c.created_at as at, jsonb_build_object('id', c.id, 'kind', c.kind, 'video', c.video, 'out', c.started_by = v_me, 'state', p.state, 'joined', p.joined_at is not null,
        'secs', case when p.joined_at is not null then greatest(0, extract(epoch from (coalesce(p.left_at, c.ended_at, now()) - p.joined_at)))::integer end,
        'live', c.ended_at is null, 'at', c.created_at,
        'missed', c.started_by <> v_me and p.joined_at is null and p.state not in ('declined', 'skip') and c.ended_at is not null,
        'declined', p.state = 'declined',
        'conv', case when c.kind = 'dm' then o.user_id else c.group_id end,
        'name', case when c.kind = 'dm' then coalesce(nullif(op.display_name, ''), op.username) else g.name end,
        'username', op.username, 'pic', g.pic, 'hue', g.hue,
        'n', (select count(*) from private.call_people z where z.call_id = c.id and z.joined_at is not null)) as r
      from private.call_people p
      join private.calls c on c.id = p.call_id
      left join lateral (select z.user_id from private.call_people z where z.call_id = c.id and z.user_id <> v_me order by z.user_id limit 1) o on c.kind = 'dm'
      left join public.profiles op on op.id = o.user_id
      left join public.chat_groups g on g.id = c.group_id
      where p.user_id = v_me and (p_before is null or c.created_at < p_before)
        and (c.kind = 'group' or not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = o.user_id))
        and (c.kind = 'dm' or g.deleted_at is null)
      order by c.created_at desc limit greatest(1, least(coalesce(p_limit, 50), 100))) t), '[]'::jsonb));
end;
$$;

create or replace function public.call_history_seen()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if not private.rate_ok('chat_calls_seen', 60, interval '1 minute') then
    return;
  end if;
  insert into private.chat_privacy (user_id, calls_seen) values (v_me, now())
    on conflict (user_id) do update set calls_seen = now();
end;
$$;

create or replace function private.cg_link_slow()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not private.is_staff(auth.uid()) and (select count(*) from private.rate_hits h where h.k = private.rate_key('chat_link_bad') and h.at > now() - interval '1 hour') >= private.rate_scale('chat_link_bad', 20);
$$;

create or replace function private.cg_link_why(p_link uuid, p_uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when g.deleted_at is not null then 'gone'
    when l.revoked_at is not null then 'revoked'
    when l.expires_at <= now() then 'expired'
    when exists (select 1 from public.chat_members m where m.group_id = g.id and m.user_id = p_uid) then 'member'
    when l.uses >= l.max_uses then 'used'
    when exists (select 1 from public.chat_group_blocks b where b.user_id = p_uid and b.group_id = g.id) then 'group_blocked'
    when private.cg_removed(g.id, p_uid) then 'removed'
    when (l.created_by is not null and private.blocked_between(p_uid, l.created_by))
      or exists (select 1 from public.chat_members m where m.group_id = g.id and private.blocked_between(p_uid, m.user_id)) then 'blocked'
    when (select count(*) from public.chat_members m where m.group_id = g.id) >= 30 then 'full'
    when not private.is_staff(p_uid) and (select count(*) from public.chat_members m join public.chat_groups x on x.id = m.group_id and x.deleted_at is null where m.user_id = p_uid) >= 50 then 'too_many_groups'
  end
  from public.chat_links l join public.chat_groups g on g.id = l.group_id where l.id = p_link;
$$;

create or replace function public.chat_link_create(p_group uuid, p_days integer, p_max integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_l public.chat_links%rowtype;
begin
  perform private.feature_need('invitelinks');
  if not exists (select 1 from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.group_id = p_group and m.user_id = v_me and m.role = 'admin') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if coalesce(p_days, 0) not in (1, 7, 30) or coalesce(p_max, 0) not between 1 and 30 then
    raise exception 'Bad link' using errcode = '22023';
  end if;
  perform 1 from public.chat_groups g where g.id = p_group for update;
  if (select count(*) from public.chat_links l where l.group_id = p_group and l.revoked_at is null and l.expires_at > now() and l.uses < l.max_uses) >= 5 then
    raise exception 'too_many_links' using errcode = '54000';
  end if;
  perform private.rate_check('chat_link_new', 10, interval '1 hour');
  delete from public.chat_links l where coalesce(l.revoked_at, l.expires_at) < now() - interval '30 days';
  delete from public.chat_pending p where p.kind = 'invite' and p.created_at < now() - interval '14 days';
  insert into public.chat_links (group_id, token, created_by, expires_at, max_uses)
    values (p_group, translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_'), v_me, now() + make_interval(days => p_days), p_max)
    returning * into v_l;
  perform private.chat_system_line('group', p_group, v_me, 'link_new', jsonb_build_object('days', p_days, 'max', p_max));
  return jsonb_build_object('id', v_l.id, 'token', v_l.token, 'expires_at', v_l.expires_at, 'max', v_l.max_uses, 'uses', 0);
end;
$$;

create or replace function public.chat_link_revoke(p_link uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_l public.chat_links%rowtype;
begin
  select * into v_l from public.chat_links l where l.id = p_link for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not private.chat_admin_of(v_l.group_id, v_me) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if v_l.revoked_at is not null then
    return;
  end if;
  perform private.rate_check('chat_link_off', 30, interval '1 hour');
  update public.chat_links set revoked_at = now(), revoked_by = v_me where id = p_link;
  if exists (select 1 from public.chat_members m where m.group_id = v_l.group_id and m.user_id = v_me) then
    perform private.chat_system_line('group', v_l.group_id, v_me, 'link_off', '{}'::jsonb);
  else
    perform private.admin_log('chat_link_revoke', v_l.created_by, jsonb_build_object('group', v_l.group_id, 'link', p_link, 'name', (select g.name from public.chat_groups g where g.id = v_l.group_id)));
    if exists (select 1 from public.chat_groups g where g.id = v_l.group_id and g.deleted_at is null) then
      perform private.chat_system_line('group', v_l.group_id, v_me, 'link_off', jsonb_build_object('staff', true));
    end if;
  end if;
end;
$$;

create or replace function public.chat_links(p_group uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_mem boolean;
begin
  if v_me is null or not private.chat_admin_of(p_group, v_me) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  v_mem := exists (select 1 from public.chat_members m where m.group_id = p_group and m.user_id = v_me and m.role = 'admin');
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'token', case when v_mem and l.revoked_at is null and l.expires_at > now() then l.token end,
      'by', l.created_by, 'bn', private.chat_uname(l.created_by), 'at', l.created_at, 'expires_at', l.expires_at, 'max', l.max_uses, 'uses', l.uses,
      'revoked_at', l.revoked_at, 'rn', private.chat_uname(l.revoked_by), 'live', l.revoked_at is null and l.expires_at > now() and l.uses < l.max_uses,
      'joins', coalesce((select jsonb_agg(jsonb_build_object('id', j.user_id, 'n', private.chat_uname(j.user_id), 'u', p.username, 'state', j.state, 'at', j.at) order by j.at)
        from public.chat_link_joins j left join public.profiles p on p.id = j.user_id where j.link_id = l.id and j.state <> 'seen'), '[]'::jsonb))
    order by l.created_at desc)
    from public.chat_links l where l.group_id = p_group and coalesce(l.revoked_at, l.expires_at) > now() - interval '30 days'), '[]'::jsonb);
end;
$$;

create or replace function public.chat_link_peek(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_l public.chat_links%rowtype;
  v_g public.chat_groups%rowtype;
  v_why text;
begin
  perform private.feature_need('invitelinks');
  if private.cg_link_slow() or not private.rate_ok('chat_link_try', 30, interval '1 minute') then
    return jsonb_build_object('ok', false, 'why', 'slow');
  end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{24}$' then
    select * into v_l from public.chat_links l where l.token = p_token;
  end if;
  if v_l.id is null then
    perform private.rate_ok('chat_link_bad', 20, interval '1 hour');
    return jsonb_build_object('ok', false, 'why', 'invalid');
  end if;
  select * into v_g from public.chat_groups g where g.id = v_l.group_id;
  v_why := private.cg_link_why(v_l.id, v_me);
  if v_why in ('gone', 'revoked', 'expired', 'used', 'removed', 'blocked', 'group_blocked') then
    return jsonb_build_object('ok', false, 'why', v_why);
  end if;
  insert into public.chat_link_joins (link_id, user_id, state) values (v_l.id, v_me, 'seen') on conflict (link_id, user_id) do nothing;
  return jsonb_build_object('ok', true, 'why', v_why, 'group', jsonb_build_object('id', v_g.id, 'name', v_g.name, 'pic', v_g.pic, 'hue', v_g.hue, 'descr', v_g.descr,
      'members', (select count(*) from public.chat_members m where m.group_id = v_g.id)),
    'approve', v_g.link_approve,
    'asked', exists (select 1 from public.chat_pending p where p.group_id = v_g.id and p.user_id = v_me and p.kind = 'request' and p.by_id is null));
end;
$$;

create or replace function public.chat_link_join(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_l public.chat_links%rowtype;
  v_g public.chat_groups%rowtype;
  v_why text;
  v_inv public.chat_pending%rowtype;
begin
  perform private.feature_need('invitelinks');
  if private.cg_link_slow() or not private.rate_ok('chat_link_join', 10, interval '1 hour') then
    return jsonb_build_object('ok', false, 'why', 'slow');
  end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{24}$' then
    select * into v_l from public.chat_links l where l.token = p_token for update;
  end if;
  if v_l.id is null then
    perform private.rate_ok('chat_link_bad', 20, interval '1 hour');
    return jsonb_build_object('ok', false, 'why', 'invalid');
  end if;
  select * into v_g from public.chat_groups g where g.id = v_l.group_id for update;
  perform pg_advisory_xact_lock(hashtextextended('chat_groups_of:' || v_me::text, 0));
  v_why := private.cg_link_why(v_l.id, v_me);
  if v_why = 'member' then
    return jsonb_build_object('ok', true, 'state', 'member', 'group', v_g.id);
  end if;
  if v_why is not null then
    return jsonb_build_object('ok', false, 'why', v_why);
  end if;
  select * into v_inv from public.chat_pending p where p.group_id = v_g.id and p.user_id = v_me;
  if v_inv.kind = 'request' and v_inv.by_id is null then
    return jsonb_build_object('ok', true, 'state', 'asked', 'group', v_g.id);
  end if;
  update public.chat_links set uses = uses + 1 where id = v_l.id;
  if v_g.link_approve and not (v_inv.kind is not distinct from 'invite' and v_inv.by_id is not null and v_inv.created_at > now() - interval '14 days') then
    insert into public.chat_pending (group_id, user_id, by_id, kind, link_id) values (v_g.id, v_me, null, 'request', v_l.id)
      on conflict (group_id, user_id) do update set kind = 'request', by_id = null, link_id = excluded.link_id, created_at = now();
    insert into public.chat_link_joins (link_id, user_id, state) values (v_l.id, v_me, 'asked') on conflict (link_id, user_id) do update set state = 'asked', at = now();
    perform private.chat_nudge(array(select m.user_id from public.chat_members m where m.group_id = v_g.id and m.role = 'admin'), jsonb_build_object('t', 'cgi', 'k', 'group', 'i', v_g.id, 'f', v_me));
    return jsonb_build_object('ok', true, 'state', 'asked', 'group', v_g.id);
  end if;
  perform private.cg_join(v_g.id, v_me, coalesce(v_inv.by_id, v_l.created_by), 'link');
  insert into public.chat_link_joins (link_id, user_id, state) values (v_l.id, v_me, 'joined') on conflict (link_id, user_id) do update set state = 'joined', at = now();
  perform private.chat_nudge(array[v_me], jsonb_build_object('t', 'cv', 'k', 'group', 'i', v_g.id, 'f', v_me));
  return jsonb_build_object('ok', true, 'state', 'joined', 'group', v_g.id);
end;
$$;

create or replace function public.chat_link_pic_ok(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and coalesce(current_setting('storage.operation', true), '') in ('storage.object.get_authenticated', 'storage.object.get') and exists (
    select 1 from public.chat_groups g where g.pic = p_name and g.deleted_at is null and (
      exists (select 1 from public.chat_links l join public.chat_link_joins j on j.link_id = l.id and j.user_id = auth.uid() where l.group_id = g.id and l.revoked_at is null and l.expires_at > now())
      or exists (select 1 from public.chat_pending p where p.group_id = g.id and p.user_id = auth.uid())));
$$;
drop policy if exists "dm: read group pic before joining" on storage.objects;
create policy "dm: read group pic before joining" on storage.objects for select to authenticated
  using (bucket_id = 'dm' and public.chat_link_pic_ok(name));

create or replace function public.chat_group_report(p_group uuid, p_reason text, p_details text default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_g public.chat_groups%rowtype;
  v_t uuid;
  v_id bigint;
  v_list jsonb;
begin
  select * into v_g from public.chat_groups g where g.id = p_group and g.deleted_at is null;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not (private.chat_in('group', p_group, v_me) or exists (select 1 from public.chat_pending p where p.group_id = p_group and p.user_id = v_me)
    or exists (select 1 from public.chat_links l join public.chat_link_joins j on j.link_id = l.id and j.user_id = v_me where l.group_id = p_group)) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform private.rate_check('group_report', 4, interval '1 hour');
  select d.from_id into v_t from public.dms d where d.group_id = p_group and d.kind = 'system' and d.meta ->> 'type' in ('renamed', 'pic', 'descr', 'created') and d.from_id <> v_me order by d.id desc limit 1;
  v_t := coalesce(v_t, case when v_g.descr_by <> v_me then v_g.descr_by end, case when v_g.created_by <> v_me then v_g.created_by end);
  if v_t is null then
    raise exception 'Bad target' using errcode = '22023';
  end if;
  v_id := public.report_user(v_t, p_reason, coalesce(nullif(btrim(coalesce(p_details, '')), ''), 'Reported group: ' || v_g.name), false);
  select coalesce(r.context -> 'groups', '[]'::jsonb) into v_list from public.user_reports r where r.id = v_id for update;
  v_list := coalesce((select jsonb_agg(e.x order by e.o) from jsonb_array_elements(v_list) with ordinality e(x, o) where not (e.x ->> 'id' = v_g.id::text and e.x ->> 'pic' is not distinct from v_g.pic)), '[]'::jsonb);
  v_list := coalesce((select jsonb_agg(e.x order by e.o) from jsonb_array_elements(v_list) with ordinality e(x, o) where e.o > jsonb_array_length(v_list) - 9), '[]'::jsonb)
    || jsonb_build_array(jsonb_build_object('id', v_g.id, 'name', v_g.name, 'descr', v_g.descr, 'pic', v_g.pic, 'created_by', v_g.created_by, 'descr_by', v_g.descr_by, 'at', now()));
  update public.user_reports set context = coalesce(context, '{}'::jsonb) || jsonb_build_object('groups', v_list)
    where id = v_id;
  return v_id;
end;
$$;

revoke all on function private.chat_rr(uuid) from public, anon, authenticated;
revoke all on function private.chat_seen_ok(uuid, uuid) from public, anon, authenticated;
revoke all on function private.chat_can_send(uuid, uuid) from public, anon, authenticated;
revoke all on function private.chat_can_edit(uuid, uuid) from public, anon, authenticated;
revoke all on function private.chat_can_add(uuid, uuid) from public, anon, authenticated;
revoke all on function private.cg_removed(uuid, uuid) from public, anon, authenticated;
revoke all on function private.cg_ask_first(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function private.cg_add_request(uuid, uuid, uuid[]) from public, anon, authenticated;
revoke all on function private.cg_join(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function private.cg_group_more(uuid, uuid, text) from public, anon, authenticated;
revoke all on function private.cg_staff_more(uuid) from public, anon, authenticated;
revoke all on function private.cg_export(uuid) from public, anon, authenticated;
revoke all on function private.cg_link_slow() from public, anon, authenticated;
revoke all on function private.cg_link_why(uuid, uuid) from public, anon, authenticated;
revoke all on function public.chat_archive(text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.chat_clear(text, uuid) from public, anon, authenticated;
revoke all on function public.chat_privacy_get() from public, anon, authenticated;
revoke all on function public.chat_privacy_set(text, boolean, text) from public, anon, authenticated;
revoke all on function public.chat_invites() from public, anon, authenticated;
revoke all on function public.chat_invite_answer(uuid, boolean, boolean) from public, anon, authenticated;
revoke all on function public.chat_request_answer(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.chat_group_settings(uuid, text, text, text, boolean, boolean) from public, anon, authenticated;
revoke all on function public.chat_group_descr(uuid, text) from public, anon, authenticated;
revoke all on function public.chat_search_all(text) from public, anon, authenticated;
revoke all on function public.chat_media(text, uuid, text, bigint) from public, anon, authenticated;
revoke all on function public.chat_profile(uuid) from public, anon, authenticated;
revoke all on function public.call_history(timestamptz, integer) from public, anon, authenticated;
revoke all on function public.call_history_seen() from public, anon, authenticated;
revoke all on function public.chat_link_create(uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.chat_link_revoke(uuid) from public, anon, authenticated;
revoke all on function public.chat_links(uuid) from public, anon, authenticated;
revoke all on function public.chat_link_peek(text) from public, anon, authenticated;
revoke all on function public.chat_link_join(text) from public, anon, authenticated;
revoke all on function public.chat_link_pic_ok(text) from public, anon, authenticated;
revoke all on function public.chat_group_report(uuid, text, text) from public, anon, authenticated;
grant execute on function public.chat_archive(text, uuid, boolean) to authenticated;
grant execute on function public.chat_clear(text, uuid) to authenticated;
grant execute on function public.chat_privacy_get() to authenticated;
grant execute on function public.chat_privacy_set(text, boolean, text) to authenticated;
grant execute on function public.chat_invites() to authenticated;
grant execute on function public.chat_invite_answer(uuid, boolean, boolean) to authenticated;
grant execute on function public.chat_request_answer(uuid, uuid, boolean) to authenticated;
grant execute on function public.chat_group_settings(uuid, text, text, text, boolean, boolean) to authenticated;
grant execute on function public.chat_group_descr(uuid, text) to authenticated;
grant execute on function public.chat_search_all(text) to authenticated;
grant execute on function public.chat_media(text, uuid, text, bigint) to authenticated;
grant execute on function public.chat_profile(uuid) to authenticated;
grant execute on function public.call_history(timestamptz, integer) to authenticated;
grant execute on function public.call_history_seen() to authenticated;
grant execute on function public.chat_link_create(uuid, integer, integer) to authenticated;
grant execute on function public.chat_link_revoke(uuid) to authenticated;
grant execute on function public.chat_links(uuid) to authenticated;
grant execute on function public.chat_link_peek(text) to authenticated;
grant execute on function public.chat_link_join(text) to authenticated;
grant execute on function public.chat_link_pic_ok(text) to authenticated;
grant execute on function public.chat_group_report(uuid, text, text) to authenticated;

create or replace function private.cg_dnd_nudge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or (to_jsonb(new) ->> 'dnd_until') is distinct from (to_jsonb(old) ->> 'dnd_until') then
    perform private.chat_nudge(array[new.user_id], jsonb_build_object('t', 'dnd'));
  end if;
  return null;
end;
$$;
revoke all on function private.cg_dnd_nudge() from public, anon, authenticated;
drop trigger if exists call_prefs_dnd_cg on private.call_prefs;
create trigger call_prefs_dnd_cg after insert or update on private.call_prefs
  for each row execute function private.cg_dnd_nudge();

create index if not exists user_reports_groups_idx on public.user_reports using gin ((context -> 'groups') jsonb_path_ops) where status = 'open';

create or replace function private.cg_report_closed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pics text[];
begin
  select array_agg(distinct e ->> 'pic') into v_pics from jsonb_array_elements(new.context -> 'groups') e
    where e ->> 'pic' is not null and not private.file_used('dm', e ->> 'pic');
  if v_pics is not null then
    perform private.files_rm('dm', v_pics);
  end if;
  return null;
end;
$$;
revoke all on function private.cg_report_closed() from public, anon, authenticated;
drop trigger if exists user_reports_group_pic_cg on public.user_reports;
create trigger user_reports_group_pic_cg after update of status on public.user_reports
  for each row when (old.status = 'open' and new.status <> 'open' and jsonb_typeof(new.context -> 'groups') = 'array')
  execute function private.cg_report_closed();

create or replace function public.admin_report_pic(p_report bigint, p_pic text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_r public.user_reports%rowtype;
  v_g jsonb;
  v_path text;
begin
  select * into v_r from public.user_reports r where r.id = p_report;
  select e into v_g from jsonb_array_elements(case when jsonb_typeof(v_r.context -> 'groups') = 'array' then v_r.context -> 'groups' else '[]'::jsonb end) e where e ->> 'pic' = p_pic limit 1;
  v_path := v_g ->> 'pic';
  if v_path is null or not exists (select 1 from storage.objects o where o.bucket_id = 'dm' and o.name = v_path) then
    raise exception 'no_file' using errcode = '22023';
  end if;
  insert into private.file_opens as f (admin_id, bucket, path, at) values (v_me, 'dm', v_path, now())
    on conflict (admin_id, bucket, path) do update set at = excluded.at;
  if not exists (select 1 from public.admin_log l where l.admin_id = v_me and l.action = 'report_group_pic' and l.detail ->> 'report' = p_report::text and l.at > now() - interval '30 minutes') then
    perform private.admin_log('report_group_pic', v_r.target, jsonb_build_object('report', p_report, 'group', v_g ->> 'id', 'name', v_g ->> 'name'));
  end if;
  return jsonb_build_object('path', v_path);
end;
$$;
revoke all on function public.admin_report_pic(bigint, text) from public, anon, authenticated;
grant execute on function public.admin_report_pic(bigint, text) to authenticated;

notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-12-07 chatmsg: forward, star, delete for me, pinned messages, delivery and message info, polls, voice messages, mentions, captions and albums, view-once media, disappearing messages, location
-- ============================================================================

create or replace function private.chatmsg_caption(p_body text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(left(btrim(regexp_replace(coalesce(p_body, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), 1000), '');
$$;

create or replace function private.chatmsg_tag(p_meta jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(p_meta) = 'object' and coalesce(p_meta ->> 'alb', '') ~ '^[a-z0-9]{6,16}$' then jsonb_build_object('alb', p_meta ->> 'alb') else '{}'::jsonb end;
$$;

create or replace function private.chatmsg_voice(p_me uuid, p_conv uuid, p_meta jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_path text := case when jsonb_typeof(p_meta) = 'object' then p_meta ->> 'path' end;
  v_wave text := case when jsonb_typeof(p_meta) = 'object' then coalesce(p_meta ->> 'wave', '') end;
  v_file jsonb;
  v_secs numeric;
begin
  perform private.feature_need('voice');
  if coalesce(v_path, '') !~ ('^' || p_me::text || '/' || p_conv::text || '/[a-z0-9-]{8,64}\.(webm|ogg|m4a)$') or coalesce(jsonb_typeof(p_meta -> 'secs'), '') <> 'number' then
    raise exception 'Bad voice message' using errcode = '22023';
  end if;
  v_secs := round((p_meta ->> 'secs')::numeric, 1);
  if v_secs < 0.5 or v_secs > 125 then
    raise exception 'Bad voice message' using errcode = '22023';
  end if;
  if coalesce(v_wave, '') !~ '^[a-p]{0,64}$' then
    v_wave := '';
  end if;
  v_file := private.files_clean('dm', p_me::text || '/' || p_conv::text, jsonb_build_array(jsonb_build_object('path', v_path, 'name', 'voice')), 1) -> 0;
  if coalesce((v_file ->> 'size')::bigint, 0) > 3145728 then
    raise exception 'Attachment too large' using errcode = '22023';
  end if;
  perform private.rate_check('dm_voice', 10, interval '1 minute');
  perform private.rate_check('dm_voice_d', 120, interval '1 day');
  return jsonb_build_object('path', v_path, 'secs', v_secs, 'size', v_file -> 'size', 'type', v_file ->> 'type', 'wave', v_wave);
end;
$$;

create or replace function private.chatmsg_poll(p_meta jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_q text;
  v_opts text[] := '{}'::text[];
  v_o text;
  v_e jsonb;
begin
  perform private.feature_need('polls');
  if coalesce(jsonb_typeof(p_meta), '') <> 'object' or coalesce(jsonb_typeof(p_meta -> 'opts'), '') <> 'array' then
    raise exception 'Bad poll' using errcode = '22023';
  end if;
  v_q := private.clean_text(p_meta ->> 'q', 200);
  if v_q is null then
    raise exception 'Write a question' using errcode = '22023';
  end if;
  if jsonb_array_length(p_meta -> 'opts') < 2 or jsonb_array_length(p_meta -> 'opts') > 12 then
    raise exception 'Bad poll' using errcode = '22023';
  end if;
  for v_e in select e from jsonb_array_elements(p_meta -> 'opts') e loop
    v_o := case when jsonb_typeof(v_e) = 'string' then private.clean_text(v_e #>> '{}', 80) end;
    if v_o is null or lower(v_o) = any (select lower(x) from unnest(v_opts) x) then
      raise exception 'Bad poll' using errcode = '22023';
    end if;
    v_opts := v_opts || v_o;
  end loop;
  foreach v_o in array array_prepend(v_q, v_opts) loop
    if not public.name_clean(v_o) then
      raise exception 'bad_words' using errcode = '22023';
    end if;
  end loop;
  perform private.rate_check('chat_poll', 5, interval '1 minute');
  perform private.rate_check('chat_poll_h', 30, interval '1 hour');
  return jsonb_build_object('body', v_q || E'\n' || (select string_agg('- ' || x, E'\n') from unnest(v_opts) x),
    'meta', jsonb_build_object('q', v_q, 'opts', to_jsonb(v_opts), 'multi', coalesce(p_meta -> 'multi' = 'true'::jsonb, false)));
end;
$$;

create or replace function private.chatmsg_mentions(p_group uuid, p_me uuid, p_meta jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ids jsonb;
begin
  if coalesce(jsonb_typeof(p_meta), '') <> 'object' or coalesce(jsonb_typeof(p_meta -> 'mn'), '') <> 'array' then
    return '{}'::jsonb;
  end if;
  select jsonb_agg(m.user_id) into v_ids
    from public.chat_members m
    where m.group_id = p_group and m.user_id <> p_me
      and m.user_id::text in (select e from jsonb_array_elements_text(p_meta -> 'mn') e limit 40);
  if v_ids is null then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('mn', v_ids);
end;
$$;

create or replace function private.chatmsg_once()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.feature_need('viewonce');
  perform private.rate_check('chat_once_s', 20, interval '1 hour');
  return jsonb_build_object('once', true);
end;
$$;

create or replace function private.chatmsg_once_ok(p_msg bigint, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(current_setting('storage.operation', true), '') in ('storage.object.get_authenticated', 'storage.object.get')
    and exists (select 1 from public.chat_once o where o.msg_id = p_msg and o.user_id = p_uid and o.at > now() - interval '60 seconds');
$$;

create or replace function private.chatmsg_loc(p_meta jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_lat numeric;
  v_lng numeric;
  v_approx boolean;
begin
  perform private.feature_need('location');
  if coalesce(jsonb_typeof(p_meta), '') <> 'object' or coalesce(jsonb_typeof(p_meta -> 'lat'), '') <> 'number' or coalesce(jsonb_typeof(p_meta -> 'lng'), '') <> 'number' then
    raise exception 'Bad location' using errcode = '22023';
  end if;
  v_lat := (p_meta ->> 'lat')::numeric;
  v_lng := (p_meta ->> 'lng')::numeric;
  v_approx := coalesce(p_meta -> 'approx', 'true'::jsonb) <> 'false'::jsonb;
  if not v_approx then
    perform private.feature_need('location_exact');
  end if;
  if v_lat < -90 or v_lat > 90 or v_lng < -180 or v_lng > 180 then
    raise exception 'Bad location' using errcode = '22023';
  end if;
  if v_approx and (round(v_lat, 2) <> v_lat or round(v_lng, 2) <> v_lng) then
    raise exception 'Bad location' using errcode = '22023';
  end if;
  perform private.rate_check('chat_loc', 5, interval '1 minute');
  perform private.rate_check('chat_loc_d', 40, interval '1 day');
  return jsonb_build_object('lat', round(v_lat, case when v_approx then 2 else 5 end), 'lng', round(v_lng, case when v_approx then 2 else 5 end), 'approx', v_approx);
end;
$$;

create or replace function private.chatmsg_timer_of(p_kind text, p_id uuid, p_me uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not private.feature_on('timers') then 0
    when p_kind = 'dm' and p_me is not null and p_id is not null then coalesce((select t.secs from public.chat_dm_timers t where t.a = least(p_me, p_id) and t.b = greatest(p_me, p_id)), 0)
    when p_kind = 'group' then coalesce((select g.timer from public.chat_groups g where g.id = p_id), 0)
    else 0 end;
$$;

create or replace function private.chat_timer(p_kind text, p_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select private.chatmsg_timer_of(p_kind, p_id, auth.uid());
$$;

create or replace function private.chatmsg_exp(p_kind text, p_id uuid, p_me uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select case when x.t > 0 then now() + make_interval(secs => x.t) end from (select private.chatmsg_timer_of(p_kind, p_id, p_me) as t) x;
$$;

create or replace function private.chatmsg_held(p_msg bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.user_reports r where r.status = 'open'
    and (r.context ->> 'msg' = p_msg::text or r.context -> 'reported' @> jsonb_build_array(p_msg) or r.context -> 'messages' @> jsonb_build_array(jsonb_build_object('id', p_msg))));
$$;

create or replace function private.chatmsg_report_ctx(p_d public.dms)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object('kind', p_d.kind,
    'once', case when p_d.meta ->> 'once' = 'true' then true end,
    'file', case when p_d.kind in ('image', 'voice', 'file') then p_d.meta ->> 'path' end,
    'opened_at', case when p_d.meta ->> 'once' = 'true' then (select o.at from public.chat_once o where o.msg_id = p_d.id and o.user_id = auth.uid()) end,
    'exp_at', p_d.exp_at));
$$;

create or replace function public.chat_once_open(p_msg bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
  v_at timestamptz;
begin
  select * into v_d from public.dms d where d.id = p_msg;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or v_d.deleted_at is not null or coalesce(v_d.meta ->> 'once', '') <> 'true' then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_d.from_id = v_me then
    raise exception 'once_sender' using errcode = '42501';
  end if;
  if v_c.kind = 'dm' and private.blocked_between(v_me, v_c.conv) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select o.at into v_at from public.chat_once o where o.msg_id = p_msg and o.user_id = v_me;
  if v_at is not null and v_at < now() - interval '45 seconds' then
    raise exception 'once_opened' using errcode = '42501';
  end if;
  if v_d.meta ->> 'path' is null or (v_at is null and v_d.created_at < now() - interval '14 days') then
    raise exception 'once_expired' using errcode = '42501';
  end if;
  if v_at is null then
    perform private.rate_check('chat_once', 30, interval '1 minute');
    insert into public.chat_once (msg_id, user_id) values (p_msg, v_me);
    update public.dms set changed_at = now() where id = p_msg;
    perform private.chat_touch(v_c.kind, v_c.conv, v_me);
  end if;
  return jsonb_build_object('path', v_d.meta ->> 'path', 'kind', v_d.kind, 'secs', v_d.meta -> 'secs', 'wave', v_d.meta -> 'wave', 'w', v_d.meta -> 'w', 'h', v_d.meta -> 'h');
end;
$$;

create or replace function public.chat_timer_set(p_kind text, p_id uuid, p_secs integer)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  perform private.feature_need('timers');
  if p_secs is null or p_secs not in (0, 86400, 604800, 7776000) then
    raise exception 'Bad timer' using errcode = '22023';
  end if;
  if p_kind = 'dm' then
    if not private.chat_in('dm', p_id, v_me) then
      raise exception 'not_friends' using errcode = '42501';
    end if;
  elsif p_kind = 'group' then
    if not private.chat_in('group', p_id, v_me) then
      raise exception 'not_member' using errcode = '42501';
    end if;
    if not private.chat_admin_of(p_id, v_me) then
      raise exception 'not_admin' using errcode = '42501';
    end if;
  else
    raise exception 'Bad conversation' using errcode = '22023';
  end if;
  if private.chatmsg_timer_of(p_kind, p_id, v_me) = p_secs then
    return p_secs;
  end if;
  perform private.rate_check('chat_timer', 6, interval '1 minute');
  perform private.rate_check('chat_timer_d', 40, interval '1 day');
  if p_kind = 'dm' then
    insert into public.chat_dm_timers (a, b, secs, by_id, at) values (least(v_me, p_id), greatest(v_me, p_id), p_secs, v_me, now())
      on conflict (a, b) do update set secs = excluded.secs, by_id = excluded.by_id, at = excluded.at;
  else
    update public.chat_groups set timer = p_secs where id = p_id;
  end if;
  perform private.chat_system_line(p_kind, p_id, v_me, 'timer', jsonb_build_object('secs', p_secs));
  return p_secs;
end;
$$;

create or replace function public.chat_forward(p_msg bigint, p_kind text, p_id uuid, p_meta jsonb default null)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
  v_id bigint;
  v_meta jsonb := '{}'::jsonb;
begin
  select * into v_d from public.dms d where d.id = p_msg;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or v_d.deleted_at is not null or v_d.kind not in ('text', 'image', 'file', 'voice') or coalesce(v_d.meta ->> 'once', '') = 'true'
    or (v_c.kind = 'dm' and private.blocked_between(v_me, v_c.conv)) then
    raise exception 'cannot_forward' using errcode = '22023';
  end if;
  perform private.rate_check('chat_fwd', 25, interval '1 minute');
  perform private.rate_check('chat_fwd_h', 300, interval '1 hour');
  if v_d.kind <> 'text' then
    if coalesce(jsonb_typeof(p_meta), '') <> 'object' then
      raise exception 'Bad file' using errcode = '22023';
    end if;
    v_meta := jsonb_strip_nulls(jsonb_build_object('path', p_meta ->> 'path', 'name', coalesce(p_meta ->> 'name', v_d.meta ->> 'name'),
      'w', v_d.meta -> 'w', 'h', v_d.meta -> 'h', 'secs', v_d.meta -> 'secs', 'wave', v_d.meta -> 'wave'));
  end if;
  v_id := public.chat_send(p_kind, p_id, v_d.kind, case when v_d.kind in ('text', 'image') then v_d.body end, v_meta, null);
  update public.dms set fwd = least(v_d.fwd + 1, 99) where id = v_id;
  return v_id;
end;
$$;

create or replace function public.chat_star(p_msgs bigint[], p_on boolean default true)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_ids bigint[];
  v_n integer := 0;
begin
  if p_msgs is null or cardinality(p_msgs) = 0 then
    return 0;
  end if;
  if cardinality(p_msgs) > 100 then
    raise exception 'Too many messages' using errcode = '22023';
  end if;
  perform private.rate_check('chat_star', 60, interval '1 minute');
  if coalesce(p_on, true) then
    select array_agg(d.id) into v_ids from public.dms d
      where d.id = any (p_msgs) and d.deleted_at is null and d.kind <> 'system' and coalesce(d.meta ->> 'once', '') <> 'true'
        and (select c.ok from private.chat_msg_conv(d, v_me) c);
    if v_ids is null then
      return 0;
    end if;
    if (select count(*) from public.chat_stars s where s.user_id = v_me) + cardinality(v_ids) > 2000 then
      raise exception 'too_many_stars' using errcode = '54000';
    end if;
    insert into public.chat_stars (user_id, msg_id) select v_me, x from unnest(v_ids) x on conflict do nothing;
    get diagnostics v_n = row_count;
  else
    delete from public.chat_stars s where s.user_id = v_me and s.msg_id = any (p_msgs);
    get diagnostics v_n = row_count;
  end if;
  return v_n;
end;
$$;

create or replace function public.chat_starred(p_kind text default null, p_id uuid default null, p_before timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_rows jsonb;
  v_ids bigint[];
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'at', x.at, 'k', x.k, 'c', x.c) order by x.at desc), '[]'::jsonb), array_agg(x.id)
    into v_rows, v_ids
    from (
      select d.id, s.at, case when d.group_id is null then 'dm' else 'group' end as k,
        case when d.group_id is not null then d.group_id when d.from_id = v_me then d.to_id else d.from_id end as c
      from public.chat_stars s join public.dms d on d.id = s.msg_id
      where s.user_id = v_me and (p_before is null or s.at < p_before)
        and d.deleted_at is null and (d.exp_at is null or d.exp_at > now())
        and not exists (select 1 from public.chat_hidden h where h.user_id = v_me and h.msg_id = d.id)
        and (p_kind is null or (p_kind = 'dm' and d.group_id is null and p_id in (d.from_id, d.to_id)) or (p_kind = 'group' and d.group_id = p_id))
        and (d.group_id is not null or not exists (select 1 from public.user_blocks b where b.blocker = v_me and b.blocked = case when d.from_id = v_me then d.to_id else d.from_id end))
        and (select c.ok from private.chat_msg_conv(d, v_me) c)
      order by s.at desc
      limit 100
    ) x;
  return jsonb_build_object('stars', v_rows, 'msgs', private.chat_json(coalesce(v_ids, '{}'::bigint[]), true));
end;
$$;

create or replace function public.chat_hide(p_msgs bigint[], p_on boolean default true)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_n integer := 0;
begin
  if p_msgs is null or cardinality(p_msgs) = 0 then
    return 0;
  end if;
  if cardinality(p_msgs) > 100 then
    raise exception 'Too many messages' using errcode = '22023';
  end if;
  perform private.rate_check('chat_hide', 60, interval '1 minute');
  perform private.rate_check('chat_hide_d', 1000, interval '1 day');
  if coalesce(p_on, true) then
    insert into public.chat_hidden (user_id, msg_id)
      select v_me, d.id from public.dms d where d.id = any (p_msgs) and (select c.ok from private.chat_msg_conv(d, v_me) c)
      on conflict do nothing;
    get diagnostics v_n = row_count;
    delete from public.chat_stars s where s.user_id = v_me and s.msg_id = any (p_msgs);
  else
    delete from public.chat_hidden h where h.user_id = v_me and h.msg_id = any (p_msgs) and h.at > now() - interval '1 hour';
    get diagnostics v_n = row_count;
  end if;
  return v_n;
end;
$$;

create or replace function public.chat_msg_pin(p_msg bigint, p_on boolean default true)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
begin
  select * into v_d from public.dms d where d.id = p_msg for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or v_d.deleted_at is not null or v_d.kind = 'system' or coalesce(v_d.meta ->> 'once', '') = 'true' then
    raise exception 'cannot_pin' using errcode = '22023';
  end if;
  if v_c.kind = 'group' and not private.chat_admin_of(v_d.group_id, v_me) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if v_c.kind = 'dm' and not private.chat_in('dm', v_c.conv, v_me) then
    raise exception 'not_friends' using errcode = '42501';
  end if;
  if coalesce(p_on, true) = (v_d.pin_at is not null) then
    return;
  end if;
  perform private.rate_check('chat_pin_msg', 20, interval '1 minute');
  if coalesce(p_on, true) then
    update public.dms d set pin_at = null, pin_by = null, changed_at = now()
      where d.id in (select x.id from public.dms x where x.pin_at is not null and x.deleted_at is null
        and ((v_c.kind = 'group' and x.group_id = v_d.group_id)
          or (v_c.kind = 'dm' and x.group_id is null and ((x.from_id = v_d.from_id and x.to_id = v_d.to_id) or (x.from_id = v_d.to_id and x.to_id = v_d.from_id))))
        order by x.pin_at desc offset 2);
    update public.dms set pin_at = now(), pin_by = v_me, changed_at = now() where id = p_msg;
    perform private.chat_system_line(v_c.kind, v_c.conv, v_me, 'pinned', jsonb_build_object('msg', p_msg));
  else
    update public.dms set pin_at = null, pin_by = null, changed_at = now() where id = p_msg;
    perform private.chat_touch(v_c.kind, v_c.conv, v_me);
  end if;
end;
$$;

create or replace function public.chat_poll_vote(p_msg bigint, p_opts integer[])
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
  v_opts integer[];
begin
  select * into v_d from public.dms d where d.id = p_msg;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or v_d.kind <> 'poll' or v_d.deleted_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_d.meta ? 'closed_at' then
    raise exception 'poll_closed' using errcode = '22023';
  end if;
  v_opts := array(select distinct x from unnest(coalesce(p_opts, '{}'::integer[])) x);
  if exists (select 1 from unnest(v_opts) x where x is null or x < 0 or x >= jsonb_array_length(v_d.meta -> 'opts'))
    or (cardinality(v_opts) > 1 and coalesce(v_d.meta -> 'multi', 'false'::jsonb) <> 'true'::jsonb) then
    raise exception 'Bad vote' using errcode = '22023';
  end if;
  perform private.rate_check('chat_vote', 30, interval '1 minute');
  delete from public.chat_poll_votes v where v.msg_id = p_msg and v.user_id = v_me;
  insert into public.chat_poll_votes (msg_id, user_id, opt) select p_msg, v_me, x from unnest(v_opts) x;
  update public.dms set changed_at = now() where id = p_msg;
  perform private.chat_touch(v_c.kind, v_c.conv, v_me);
end;
$$;

create or replace function public.chat_poll_close(p_msg bigint)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
begin
  select * into v_d from public.dms d where d.id = p_msg for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or v_d.kind <> 'poll' or v_d.deleted_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not (v_d.from_id = v_me or (v_d.group_id is not null and private.chat_admin_of(v_d.group_id, v_me))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if v_d.meta ? 'closed_at' then
    return;
  end if;
  perform private.rate_check('chat_poll_close', 20, interval '1 minute');
  update public.dms set meta = meta || jsonb_build_object('closed_at', now(), 'closed_by', v_me), changed_at = now() where id = p_msg;
  perform private.chat_touch(v_c.kind, v_c.conv, v_me);
end;
$$;

create or replace function public.chat_got(p_list jsonb)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_e jsonb;
  v_i uuid;
  v_u bigint;
  v_n integer := 0;
  v_x integer;
begin
  if v_me is null or coalesce(jsonb_typeof(p_list), '') <> 'array' or jsonb_array_length(p_list) = 0 or jsonb_array_length(p_list) > 60 then
    return 0;
  end if;
  if not private.rate_ok('chat_got', 60, interval '1 minute') then
    return 0;
  end if;
  for v_e in select e from jsonb_array_elements(p_list) e loop
    continue when jsonb_typeof(v_e) <> 'object' or coalesce(v_e ->> 'i', '') !~ '^[0-9a-f-]{36}$' or coalesce(v_e ->> 'u', '') !~ '^[0-9]{1,18}$';
    v_i := (v_e ->> 'i')::uuid;
    v_u := (v_e ->> 'u')::bigint;
    if v_e ->> 'k' = 'dm' then
      update public.dms d set got_at = now()
        where d.to_id = v_me and d.from_id = v_i and d.group_id is null and d.read_at is null and d.got_at is null and d.id <= v_u;
      get diagnostics v_x = row_count;
      if v_x > 0 then
        v_n := v_n + v_x;
        if private.rate_ok('chat_got_n', 30, interval '1 minute') then
          perform private.chat_nudge(array[v_i], jsonb_build_object('t', 'rd', 'k', 'dm', 'i', v_me, 'f', v_me));
        end if;
      end if;
    elsif v_e ->> 'k' = 'group' then
      update public.chat_members m set got = v_u
        where m.group_id = v_i and m.user_id = v_me and m.got < v_u and m.last_read < v_u
          and v_u <= coalesce((select max(d.id) from public.dms d where d.group_id = v_i), 0);
      get diagnostics v_x = row_count;
      if v_x > 0 then
        insert into private.chat_receipts (group_id, user_id, kind, upto) values (v_i, v_me, 'd', v_u);
        v_n := v_n + 1;
      end if;
    end if;
  end loop;
  return v_n;
end;
$$;

create or replace function public.chat_info(p_msg bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_d public.dms%rowtype;
  v_c record;
begin
  select * into v_d from public.dms d where d.id = p_msg;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_c from private.chat_msg_conv(v_d, v_me);
  if not v_c.ok or v_d.from_id <> v_me or v_d.kind = 'system' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if v_c.kind = 'dm' then
    return jsonb_build_object('k', 'dm', 'sent', v_d.created_at, 'got', coalesce(v_d.got_at, v_d.read_at),
      'read', case when private.chatmsg_rr(v_d.to_id, v_me) then v_d.read_at end, 'rr', private.chatmsg_rr(v_d.to_id, v_me),
      'opened', (select o.at from public.chat_once o where o.msg_id = p_msg and o.user_id = v_d.to_id));
  end if;
  return jsonb_build_object('k', 'group', 'sent', v_d.created_at, 'rr', private.chatmsg_rr(v_me, v_me),
    'people', coalesce((select jsonb_agg(jsonb_build_object('u', m.user_id, 'name', coalesce(nullif(p.display_name, ''), p.username), 'username', p.username,
        'read', case when m.last_read >= p_msg and private.chatmsg_rr(v_me, m.user_id) then coalesce(to_jsonb((select min(r.at) from private.chat_receipts r where r.group_id = v_d.group_id and r.user_id = m.user_id and r.kind = 'r' and r.upto >= p_msg)), 'true'::jsonb) end,
        'got', case when greatest(m.got, m.last_read) >= p_msg then coalesce(to_jsonb((select min(r.at) from private.chat_receipts r where r.group_id = v_d.group_id and r.user_id = m.user_id and r.upto >= p_msg)), 'true'::jsonb) end,
        'opened', (select o.at from public.chat_once o where o.msg_id = p_msg and o.user_id = m.user_id)) order by m.joined_at)
      from public.chat_members m left join public.profiles p on p.id = m.user_id
      where m.group_id = v_d.group_id and m.user_id <> v_me and m.since_id < p_msg), '[]'::jsonb));
end;
$$;

create or replace function public.admin_chat_file(p_msg bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_d public.dms%rowtype;
  v_path text;
begin
  select * into v_d from public.dms d where d.id = p_msg;
  if found and v_d.kind in ('image', 'voice', 'file') then
    v_path := v_d.meta ->> 'path';
  end if;
  if v_path is null then
    raise exception 'no_file' using errcode = '22023';
  end if;
  insert into private.file_opens as f (admin_id, bucket, path, at) values (v_me, 'dm', v_path, now())
    on conflict (admin_id, bucket, path) do update set at = excluded.at;
  if not exists (select 1 from public.admin_log l where l.admin_id = v_me and l.action = 'chat_file' and l.detail ->> 'msg' = p_msg::text and l.at > now() - interval '30 minutes') then
    perform private.admin_log('chat_file', v_d.from_id, jsonb_build_object('msg', p_msg, 'kind', v_d.kind, 'once', coalesce(v_d.meta ->> 'once', '') = 'true'));
  end if;
  return jsonb_build_object('path', v_path, 'kind', v_d.kind, 'type', v_d.meta ->> 'type', 'name', v_d.meta ->> 'name');
end;
$$;

create or replace function public.admin_chat_extra(p_ids bigint[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.need_admin();
  if p_ids is null or cardinality(p_ids) > 400 then
    raise exception 'Bad request' using errcode = '22023';
  end if;
  if cardinality(p_ids) > 0 and not exists (select 1 from public.admin_log l where l.admin_id = auth.uid() and l.action = 'chat_extra'
      and l.detail ->> 'lo' = (select min(x)::text from unnest(p_ids) x) and l.detail ->> 'hi' = (select max(x)::text from unnest(p_ids) x) and l.at > now() - interval '30 minutes') then
    perform private.admin_log('chat_extra', null, jsonb_build_object('n', cardinality(p_ids), 'lo', (select min(x)::text from unnest(p_ids) x), 'hi', (select max(x)::text from unnest(p_ids) x)));
  end if;
  return coalesce((select jsonb_object_agg(d.id::text, jsonb_strip_nulls(jsonb_build_object(
      'kind', d.kind,
      'once', case when d.meta ->> 'once' = 'true' then true end,
      'opened', case when d.meta ->> 'once' = 'true' then (select jsonb_agg(jsonb_build_object('u', p.username, 'at', o.at) order by o.at) from public.chat_once o left join public.profiles p on p.id = o.user_id where o.msg_id = d.id) end,
      'exp_at', d.exp_at, 'gone', case when d.exp_at <= now() then true end,
      'loc', case when d.kind = 'loc' and d.meta ? 'lat' then jsonb_build_object('lat', d.meta -> 'lat', 'lng', d.meta -> 'lng', 'approx', d.meta -> 'approx') end,
      'secs', case when d.kind = 'voice' then d.meta -> 'secs' end,
      'file', case when d.kind in ('image', 'voice', 'file') and d.meta ? 'path' then true end,
      'purged', case when d.meta ->> 'gone' = 'true' then true end,
      'fwd', nullif(d.fwd, 0), 'pin_at', d.pin_at,
      'poll', case when d.kind = 'poll' then jsonb_build_object('q', d.meta -> 'q', 'opts', d.meta -> 'opts', 'multi', d.meta -> 'multi', 'closed_at', d.meta -> 'closed_at',
        'votes', (select jsonb_agg(jsonb_build_object('o', v.opt, 'u', p.username) order by v.at) from public.chat_poll_votes v left join public.profiles p on p.id = v.user_id where v.msg_id = d.id)) end,
      'held', case when private.chatmsg_held(d.id) then true end)))
    from public.dms d where d.id = any (p_ids)), '{}'::jsonb);
end;
$$;

create or replace function private.chatmsg_purge()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ids bigint[];
  v_paths text[];
begin
  select array_agg(d.id), array_agg(d.meta ->> 'path') into v_ids, v_paths
    from public.dms d
    where d.kind in ('image', 'file', 'voice') and d.meta ->> 'path' is not null
      and ((d.deleted_at < now() - interval '30 days' and (d.kind = 'voice' or d.meta ->> 'once' = 'true'))
        or (d.meta ->> 'once' = 'true' and d.created_at < now() - interval '44 days')
        or d.exp_at < now() - interval '30 days')
      and not private.chatmsg_held(d.id);
  if v_ids is not null then
    update public.dms set meta = (meta - 'path') || jsonb_build_object('gone', true) where id = any (v_ids);
    perform private.files_rm('dm', v_paths);
  end if;
  v_ids := null;
  select array_agg(d.id) into v_ids from public.dms d
    where d.exp_at < now() - interval '30 days' and (d.body is not null or d.meta <> '{}'::jsonb) and not private.chatmsg_held(d.id);
  if v_ids is not null then
    delete from public.dm_edits where msg_id = any (v_ids);
    delete from public.dm_reactions where msg_id = any (v_ids);
    delete from public.chat_stars where msg_id = any (v_ids);
    delete from public.chat_poll_votes where msg_id = any (v_ids);
    delete from public.chat_once where msg_id = any (v_ids);
    update public.dms set body = null, meta = '{}'::jsonb, pin_at = null, pin_by = null where id = any (v_ids);
  end if;
  delete from public.chat_poll_votes v using public.dms d where v.msg_id = d.id and d.deleted_at < now() - interval '30 days' and not private.chatmsg_held(d.id);
  delete from private.chat_receipts where at < now() - interval '30 days';
end;
$$;

create or replace function private.chatmsg_export(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'starred_messages', coalesce((select jsonb_agg(jsonb_build_object('message', s.msg_id, 'at', s.at) order by s.at) from public.chat_stars s where s.user_id = p_uid), '[]'::jsonb),
    'messages_deleted_for_you', coalesce((select jsonb_agg(jsonb_build_object('message', h.msg_id, 'at', h.at) order by h.at) from public.chat_hidden h where h.user_id = p_uid), '[]'::jsonb),
    'poll_votes', coalesce((select jsonb_agg(jsonb_build_object('poll', v.msg_id, 'option', d.meta -> 'opts' ->> v.opt::integer, 'at', v.at) order by v.at) from public.chat_poll_votes v join public.dms d on d.id = v.msg_id where v.user_id = p_uid), '[]'::jsonb),
    'messages_you_pinned', coalesce((select jsonb_agg(jsonb_build_object('message', d.id, 'at', d.pin_at) order by d.pin_at) from public.dms d where d.pin_by = p_uid and d.pin_at is not null), '[]'::jsonb),
    'view_once_opened', coalesce((select jsonb_agg(jsonb_build_object('message', o.msg_id, 'at', o.at) order by o.at) from public.chat_once o where o.user_id = p_uid), '[]'::jsonb),
    'disappearing_message_timers', coalesce((select jsonb_agg(jsonb_build_object('with', p.username, 'seconds', t.secs, 'set_by_you', t.by_id = p_uid, 'at', t.at) order by t.at)
      from public.chat_dm_timers t left join public.profiles p on p.id = case when t.a = p_uid then t.b else t.a end where p_uid in (t.a, t.b)), '[]'::jsonb),
    'locations_you_sent', coalesce((select jsonb_agg(jsonb_build_object('message', d.id, 'lat', d.meta -> 'lat', 'lng', d.meta -> 'lng', 'approximate', d.meta -> 'approx', 'sent_at', d.created_at, 'deleted_at', d.deleted_at) order by d.id)
      from public.dms d where d.from_id = p_uid and d.kind = 'loc'), '[]'::jsonb),
    'group_delivery_and_read_marks', coalesce((select jsonb_agg(jsonb_build_object('group', r.group_id, 'kind', case when r.kind = 'r' then 'read' else 'delivered' end, 'up_to_message', r.upto, 'at', r.at) order by r.id)
      from (select x.* from private.chat_receipts x where x.user_id = p_uid order by x.id desc limit 5000) r), '[]'::jsonb));
$$;

create or replace function private.chatmsg_forget(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_uid is null then
    return;
  end if;
  delete from public.chat_stars where user_id = p_uid;
  delete from public.chat_hidden where user_id = p_uid;
  delete from public.chat_poll_votes where user_id = p_uid;
  delete from public.chat_once where user_id = p_uid;
  delete from private.chat_receipts where user_id = p_uid;
  delete from public.chat_dm_timers where p_uid in (a, b);
  update public.dms set pin_by = null where pin_by = p_uid;
end;
$$;

create or replace function private.chatmsg_pv(p_id bigint, p_from uuid, p_meta jsonb, p_me uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_meta ->> 'once' = 'true' then (p_meta - 'path')
      || jsonb_build_object('opened', (select count(*) from public.chat_once o where o.msg_id = p_id and (p_from = p_me or o.user_id = p_me)))
    else p_meta end
$$;

drop policy if exists "dm: staff opens chat files" on storage.objects;
create policy "dm: staff opens chat files" on storage.objects for select to authenticated
  using (bucket_id = 'dm' and public.file_staff_ok('dm', name));

revoke all on function private.chatmsg_caption(text) from public, anon, authenticated;
revoke all on function private.chatmsg_tag(jsonb) from public, anon, authenticated;
revoke all on function private.chatmsg_voice(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function private.chatmsg_poll(jsonb) from public, anon, authenticated;
revoke all on function private.chatmsg_mentions(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function private.chatmsg_once() from public, anon, authenticated;
revoke all on function private.chatmsg_once_ok(bigint, uuid) from public, anon, authenticated;
revoke all on function private.chatmsg_loc(jsonb) from public, anon, authenticated;
revoke all on function private.chatmsg_timer_of(text, uuid, uuid) from public, anon, authenticated;
revoke all on function private.chat_timer(text, uuid) from public, anon, authenticated;
revoke all on function private.chatmsg_exp(text, uuid, uuid) from public, anon, authenticated;
revoke all on function private.chatmsg_held(bigint) from public, anon, authenticated;
revoke all on function private.chatmsg_report_ctx(public.dms) from public, anon, authenticated;
revoke all on function private.chatmsg_purge() from public, anon, authenticated;
revoke all on function private.chatmsg_export(uuid) from public, anon, authenticated;
revoke all on function private.chatmsg_forget(uuid) from public, anon, authenticated;
revoke all on function private.chatmsg_rr(uuid, uuid) from public, anon, authenticated;
revoke all on function private.chatmsg_pv(bigint, uuid, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.chat_once_open(bigint) from public, anon, authenticated;
revoke all on function public.chat_timer_set(text, uuid, integer) from public, anon, authenticated;
revoke all on function public.chat_forward(bigint, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.chat_star(bigint[], boolean) from public, anon, authenticated;
revoke all on function public.chat_starred(text, uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.chat_hide(bigint[], boolean) from public, anon, authenticated;
revoke all on function public.chat_msg_pin(bigint, boolean) from public, anon, authenticated;
revoke all on function public.chat_poll_vote(bigint, integer[]) from public, anon, authenticated;
revoke all on function public.chat_poll_close(bigint) from public, anon, authenticated;
revoke all on function public.chat_got(jsonb) from public, anon, authenticated;
revoke all on function public.chat_info(bigint) from public, anon, authenticated;
revoke all on function public.admin_chat_file(bigint) from public, anon, authenticated;
revoke all on function public.admin_chat_extra(bigint[]) from public, anon, authenticated;
grant execute on function public.chat_once_open(bigint) to authenticated;
grant execute on function public.chat_timer_set(text, uuid, integer) to authenticated;
grant execute on function public.chat_forward(bigint, text, uuid, jsonb) to authenticated;
grant execute on function public.chat_star(bigint[], boolean) to authenticated;
grant execute on function public.chat_starred(text, uuid, timestamptz) to authenticated;
grant execute on function public.chat_hide(bigint[], boolean) to authenticated;
grant execute on function public.chat_msg_pin(bigint, boolean) to authenticated;
grant execute on function public.chat_poll_vote(bigint, integer[]) to authenticated;
grant execute on function public.chat_poll_close(bigint) to authenticated;
grant execute on function public.chat_got(jsonb) to authenticated;
grant execute on function public.chat_info(bigint) to authenticated;
grant execute on function public.admin_chat_file(bigint) to authenticated;
grant execute on function public.admin_chat_extra(bigint[]) to authenticated;

notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-12-07 Calls: raise hand and call leader (mute one, ask everyone to mute, stop a screen share, remove for 5 minutes)
-- ============================================================================
create or replace function public.call_hand(p_id uuid, p_up boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  perform private.rate_check('call_hand', 30, interval '1 minute');
  update private.call_people p set hand_at = case when coalesce(p_up, false) then coalesce(p.hand_at, now()) end
  from private.calls c
  where p.call_id = p_id and p.user_id = v_me and p.state = 'in' and c.id = p.call_id and c.kind = 'group' and c.ended_at is null;
  if not found then
    raise exception 'no_call' using errcode = '42501';
  end if;
  perform private.call_ping(p_id);
  return private.call_view(p_id, v_me) - 'key';
end;
$$;

create or replace function public.call_lead(p_id uuid, p_act text, p_who uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  c private.calls%rowtype;
  v_leads uuid[];
  v_staff boolean;
  v_t private.call_people%rowtype;
  v_g public.chat_groups%rowtype;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if coalesce(p_act, '') not in ('mute', 'muteall', 'stopscr', 'remove', 'lower', 'lowerall') then
    raise exception 'Bad action' using errcode = '22023';
  end if;
  select * into c from private.calls x where x.id = p_id for update;
  if not found or c.ended_at is not null then
    raise exception 'call_ended' using errcode = '55000';
  end if;
  if c.kind <> 'group' then
    raise exception 'not_leader' using errcode = '42501';
  end if;
  v_leads := private.call_leads(p_id);
  v_staff := private.is_staff(v_me);
  if not (v_me = any(v_leads)) then
    raise exception 'not_leader' using errcode = '42501';
  end if;
  perform private.rate_check('call_lead', 40, interval '1 minute');
  if p_act in ('mute', 'stopscr', 'remove', 'lower') then
    select * into v_t from private.call_people p where p.call_id = p_id and p.user_id = p_who and p.state = 'in';
    if not found or p_who = v_me then
      raise exception 'not_in_call' using errcode = '22023';
    end if;
    if p_act <> 'lower' and not v_staff and (private.is_staff(p_who) or p_who = any(v_leads)) then
      raise exception 'not_leader' using errcode = '42501';
    end if;
  end if;
  if p_act = 'mute' then
    update private.call_people p set muted_at = now(), muted_by = v_me where p.call_id = p_id and p.user_id = p_who;
  elsif p_act = 'stopscr' then
    update private.call_people p set stop_at = now(), stop_by = v_me where p.call_id = p_id and p.user_id = p_who;
  elsif p_act = 'remove' then
    update private.call_people p set state = 'removed', out_at = now(), out_by = v_me, left_at = now(), hand_at = null where p.call_id = p_id and p.user_id = p_who;
    perform private.call_tell(p_who, jsonb_build_object('t', 'call', 'e', 'end', 'c', p_id));
    perform private.call_rekey(p_id);
  elsif p_act = 'lower' then
    update private.call_people p set hand_at = null where p.call_id = p_id and p.user_id = p_who;
  elsif p_act = 'lowerall' then
    update private.call_people p set hand_at = null where p.call_id = p_id and p.hand_at is not null;
  else
    update private.calls x set mute_at = now(), mute_by = v_me where x.id = p_id;
  end if;
  if v_staff and v_me <> c.started_by and not exists (select 1 from public.chat_members m where m.group_id = c.group_id and m.user_id = v_me and m.role = 'admin') and p_act not in ('lower', 'lowerall') then
    select * into v_g from public.chat_groups g where g.id = c.group_id;
    perform private.admin_log('call_' || p_act, coalesce(p_who, v_g.created_by), jsonb_build_object('group', c.group_id, 'name', v_g.name, 'call', p_id));
  end if;
  if p_act = 'remove' then
    perform private.call_tidy(p_id);
  end if;
  perform private.call_ping(p_id);
  return private.call_view(p_id, v_me) - 'key';
end;
$$;

revoke all on function public.call_hand(uuid, boolean) from public, anon, authenticated;
revoke all on function public.call_lead(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.call_hand(uuid, boolean) to authenticated;
grant execute on function public.call_lead(uuid, text, uuid) to authenticated;
notify pgrst, 'reload schema';

-- 2026-12-07 Calls: "How was the call?" rating with the call's technical summary, kept 90 days; in export and deletion; admin average and reasons
create table if not exists private.call_ratings (
  id bigint generated always as identity primary key,
  call_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  stars smallint not null,
  reasons text[] not null default '{}',
  kind text not null,
  video boolean not null default false,
  secs integer not null,
  people smallint not null,
  route text not null,
  reconnects smallint not null default 0,
  device text not null,
  created_at timestamptz not null default now(),
  unique (call_id, user_id)
);
alter table private.call_ratings drop constraint if exists call_ratings_ok;
alter table private.call_ratings add constraint call_ratings_ok check (
  stars between 1 and 5 and reasons <@ array['hear', 'echo', 'froze', 'dropped', 'delay']::text[] and cardinality(reasons) <= 5
  and kind in ('dm', 'group') and secs between 0 and 86400 and people between 1 and 64
  and route in ('direct', 'relay', 'mixed', 'none') and reconnects between 0 and 1000 and device in ('desktop', 'phone'));
create index if not exists call_ratings_at_idx on private.call_ratings (created_at);
create index if not exists call_ratings_user_idx on private.call_ratings (user_id);
alter table private.call_ratings enable row level security;
revoke all on table private.call_ratings from public, anon, authenticated;

create or replace function public.call_rate(p_id uuid, p_stars integer, p_reasons text[] default '{}', p_route text default 'none', p_reconnects integer default 0, p_device text default 'desktop')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_c private.calls;
  v_p private.call_people;
  v_secs integer;
  v_n integer;
  v_r text[];
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_id is null or p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'Bad rating' using errcode = '22023';
  end if;
  perform private.rate_check('call_rate', 20, interval '1 hour');
  select * into v_c from private.calls x where x.id = p_id;
  select * into v_p from private.call_people x where x.call_id = p_id and x.user_id = v_me;
  if v_c.id is null or v_p.user_id is null or v_p.joined_at is null or v_c.answered_at is null then
    raise exception 'no_call' using errcode = 'P0002';
  end if;
  if coalesce(v_p.left_at, v_c.ended_at, now()) < now() - interval '1 hour' then
    raise exception 'too_late' using errcode = '22023';
  end if;
  v_secs := greatest(0, least(86400, extract(epoch from (coalesce(v_p.left_at, v_c.ended_at, now()) - v_p.joined_at))::integer));
  if v_secs < 10 then
    raise exception 'too_short' using errcode = '22023';
  end if;
  select count(*) into v_n from private.call_people x where x.call_id = p_id and x.joined_at is not null;
  select coalesce(array_agg(distinct r order by r), '{}') into v_r from unnest(coalesce(p_reasons, '{}')) r where r in ('hear', 'echo', 'froze', 'dropped', 'delay');
  if p_stars = 5 then
    v_r := '{}';
  end if;
  if random() < 0.05 then
    delete from private.call_ratings x where x.created_at < now() - interval '90 days';
  end if;
  insert into private.call_ratings (call_id, user_id, stars, reasons, kind, video, secs, people, route, reconnects, device)
  values (p_id, v_me, p_stars, v_r, v_c.kind, v_c.video, v_secs, greatest(1, least(64, v_n)),
    case when p_route in ('direct', 'relay', 'mixed') then p_route else 'none' end,
    greatest(0, least(1000, coalesce(p_reconnects, 0))),
    case when p_device = 'phone' then 'phone' else 'desktop' end)
  on conflict (call_id, user_id) do update set stars = excluded.stars, reasons = excluded.reasons, route = excluded.route, reconnects = excluded.reconnects, device = excluded.device, created_at = now();
  return jsonb_build_object('ok', true, 'stars', p_stars, 'reasons', to_jsonb(v_r), 'secs', v_secs, 'people', v_n);
end;
$$;

create or replace function public.admin_call_quality(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_from timestamptz := now() - make_interval(days => greatest(1, least(90, coalesce(p_days, 30))));
begin
  return (
    with r as (select * from private.call_ratings x where x.created_at >= v_from)
    select jsonb_build_object(
      'days', greatest(1, least(90, coalesce(p_days, 30))),
      'n', (select count(*) from r),
      'avg', (select round(avg(stars)::numeric, 2) from r),
      'stars', (select jsonb_object_agg(s, (select count(*) from r where r.stars = s)) from generate_series(1, 5) s),
      'reasons', (select jsonb_object_agg(k, (select count(*) from r where k = any (r.reasons))) from unnest(array['hear', 'echo', 'froze', 'dropped', 'delay']) k),
      'low', (select count(*) from r where r.stars <= 3),
      'route', coalesce((select jsonb_agg(jsonb_build_object('v', q.route, 'n', q.n, 'avg', q.a) order by q.n desc) from (select route, count(*) n, round(avg(stars)::numeric, 2) a from r group by route) q), '[]'::jsonb),
      'device', coalesce((select jsonb_agg(jsonb_build_object('v', q.device, 'n', q.n, 'avg', q.a) order by q.n desc) from (select device, count(*) n, round(avg(stars)::numeric, 2) a from r group by device) q), '[]'::jsonb),
      'kind', coalesce((select jsonb_agg(jsonb_build_object('v', q.kind, 'n', q.n, 'avg', q.a) order by q.n desc) from (select kind, count(*) n, round(avg(stars)::numeric, 2) a from r group by kind) q), '[]'::jsonb),
      'secs', (select round(avg(secs)) from r),
      'reconnects', (select round(avg(reconnects)::numeric, 2) from r)
    )
  );
end;
$$;

set check_function_bodies = off;
create or replace function private.call_export(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'calls_do_not_disturb_until', (select x.dnd_until from private.call_prefs x where x.user_id = p_uid and x.dnd_until > now()),
    'call_ratings', coalesce((select jsonb_agg(jsonb_build_object('call', x.call_id, 'at', x.created_at, 'stars', x.stars, 'reasons', x.reasons, 'kind', x.kind, 'video', x.video, 'seconds', x.secs, 'people', x.people, 'route', x.route, 'reconnects', x.reconnects, 'device', x.device) order by x.created_at) from private.call_ratings x where x.user_id = p_uid), '[]'::jsonb),
    'calls_hand_and_leader', coalesce((select jsonb_agg(jsonb_build_object('call', p.call_id, 'hand_raised_at', p.hand_at,
        'muted_at', p.muted_at, 'muted_by', (select pr.username from public.profiles pr where pr.id = p.muted_by),
        'screen_share_stopped_at', p.stop_at, 'screen_share_stopped_by', (select pr.username from public.profiles pr where pr.id = p.stop_by),
        'removed_at', p.out_at, 'removed_by', (select pr.username from public.profiles pr where pr.id = p.out_by)) order by p.call_id)
      from private.call_people p where p.user_id = p_uid and (p.hand_at is not null or p.muted_at is not null or p.stop_at is not null or p.out_at is not null)), '[]'::jsonb),
    'call_leader_actions_you_took', coalesce((select jsonb_agg(a order by a ->> 'at') from (
        select jsonb_build_object('call', p.call_id, 'action', 'mute', 'player', (select pr.username from public.profiles pr where pr.id = p.user_id), 'at', p.muted_at) a from private.call_people p where p.muted_by = p_uid
        union all select jsonb_build_object('call', p.call_id, 'action', 'stop_screen_share', 'player', (select pr.username from public.profiles pr where pr.id = p.user_id), 'at', p.stop_at) from private.call_people p where p.stop_by = p_uid
        union all select jsonb_build_object('call', p.call_id, 'action', 'remove', 'player', (select pr.username from public.profiles pr where pr.id = p.user_id), 'at', p.out_at) from private.call_people p where p.out_by = p_uid
        union all select jsonb_build_object('call', c.id, 'action', 'ask_everyone_to_mute', 'at', c.mute_at) from private.calls c where c.mute_by = p_uid) q), '[]'::jsonb)
  );
$$;
reset check_function_bodies;

create or replace function private.call_forget(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.call_ratings where user_id = p_uid;
  update private.call_people set muted_by = null where muted_by = p_uid;
  update private.call_people set stop_by = null where stop_by = p_uid;
  update private.call_people set out_by = null where out_by = p_uid;
  update private.calls set mute_by = null where mute_by = p_uid;
end;
$$;
revoke all on function public.call_rate(uuid, integer, text[], text, integer, text) from public, anon, authenticated;
revoke all on function public.admin_call_quality(integer) from public, anon, authenticated;
revoke all on function private.call_export(uuid) from public, anon, authenticated;
revoke all on function private.call_forget(uuid) from public, anon, authenticated;
grant execute on function public.call_rate(uuid, integer, text[], text, integer, text) to authenticated;
grant execute on function public.admin_call_quality(integer) to authenticated;

revoke all on function public.export_my_data() from public, anon, authenticated;
revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.export_my_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
notify pgrst, 'reload schema';

-- 2026-12-07 Calls: do not disturb (calls ring silently on every device of the account until the chosen time; missed calls still shown)
alter table private.call_prefs add column if not exists dnd_until timestamptz;

create or replace function public.call_dnd(p_minutes integer default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_until timestamptz;
begin
  if v_me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_minutes is not null then
    if p_minutes not in (0, 60, 480, 525600) then
      raise exception 'Bad setting' using errcode = '22023';
    end if;
    perform private.rate_check('call_dnd', 30, interval '1 hour');
    v_until := case when p_minutes = 0 then null else now() + make_interval(mins => p_minutes) end;
    insert into private.call_prefs as x (user_id, who, dnd_until, updated_at) values (v_me, 'friends', v_until, now())
      on conflict (user_id) do update set dnd_until = excluded.dnd_until, updated_at = now();
  end if;
  select x.dnd_until into v_until from private.call_prefs x where x.user_id = v_me;
  return jsonb_build_object('until', case when v_until > now() then v_until end, 'now', now());
end;
$$;

revoke all on function public.call_dnd(integer) from public, anon, authenticated;
revoke all on function private.call_export(uuid) from public, anon, authenticated;
grant execute on function public.call_dnd(integer) to authenticated;
notify pgrst, 'reload schema';

-- 2026-12-07 stats: new Data view measures 51 and up (gp-board/stats_new.md). Day roll-up keys m51 to m67 from the same temporary tables as private.sd_roll_day, and figures worked out when the view is read (private.sd_more)
create or replace function private.sd_roll_x(p_day date)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_t0 timestamptz := (p_day::timestamp at time zone 'Europe/Paris');
  v_t1 timestamptz := ((p_day + 1)::timestamp at time zone 'Europe/Paris');
  v_n integer;
begin
  if to_regclass('pg_temp.sd_e') is null or to_regclass('pg_temp.sd_s') is null then
    return 0;
  end if;
  if to_regclass('pg_temp.sd_dm') is not null then drop table pg_temp.sd_dm; end if;
  if to_regclass('pg_temp.sd_ua') is not null then drop table pg_temp.sd_ua; end if;
  if to_regclass('pg_temp.sd_run') is not null then drop table pg_temp.sd_run; end if;
  if to_regclass('pg_temp.sd_su') is not null then drop table pg_temp.sd_su; end if;
  create temporary table sd_su on commit drop as
  select a.session_id, s.cc, s.dev, s.acct, a.t, a.vid, f.sid as fsid, f.at as f0,
    left(coalesce((
      select coalesce((array_agg(h.props ->> 'ref' order by h.created_at, h.id) filter (where h.event = 'env_caps' and coalesce(h.props ->> 'ref', '') <> ''))[1],
        (array_agg(coalesce(nullif(h.props ->> 'ref', ''), 'direct') order by h.created_at, h.id) filter (where h.event = 'session'))[1])
      from public.analytics_events h where h.session_id = coalesce(f.sid, a.session_id) and h.event in ('env_caps', 'session')), nullif(s.ref, ''), 'direct'), 60) as ref,
    coalesce(
      (select h.game_id from public.analytics_events h where a.vid is not null and h.visitor_id = a.vid and h.event = 'game_launch' and h.game_id is not null and h.created_at <= a.t order by h.created_at, h.id limit 1),
      (select h.game_id from public.analytics_events h where h.session_id = a.session_id and h.event = 'game_launch' and h.game_id is not null and h.created_at <= a.t order by h.created_at, h.id limit 1)) as g
  from (
    select e.session_id, min(e.created_at) as t, max(e.visitor_id) as vid
    from pg_temp.sd_e e where e.event = 'su_step' and e.p ->> 's' in ('created', 'saved') group by e.session_id
  ) a
  join pg_temp.sd_s s on s.session_id = a.session_id
  left join lateral (
    select h.session_id as sid, h.created_at as at from public.analytics_events h
    where a.vid is not null and h.visitor_id = a.vid and h.created_at <= a.t
    order by h.created_at, h.id limit 1
  ) f on true;
  create temporary table sd_dm on commit drop as
  select d.id, d.from_id, d.to_id, d.group_id, d.kind, d.created_at
  from public.dms d
  where d.created_at >= v_t0 - interval '1 day' and d.created_at < v_t1 + interval '3 hours' and d.from_id is not null and d.kind <> 'system';
  create temporary table sd_ua on commit drop as
  select u.from_id, private.sd_acct(u.from_id) as acct from (select distinct d.from_id from pg_temp.sd_dm d) u;
  create temporary table sd_run on commit drop as
  select z.pr, min(z.created_at) as f0, max(z.created_at) as l1, max(z.acct) as acct,
    lead(min(z.created_at)) over (partition by z.pr order by min(z.created_at)) as nx
  from (
    select y.pr, y.created_at, y.acct, sum(y.nr) over (partition by y.pr order by y.created_at, y.id) as rn
    from (
      select d.id, d.created_at, u.acct, least(d.from_id::text, d.to_id::text) || greatest(d.from_id::text, d.to_id::text) as pr,
        case when lag(d.from_id) over (partition by least(d.from_id::text, d.to_id::text) || greatest(d.from_id::text, d.to_id::text) order by d.created_at, d.id) = d.from_id then 0 else 1 end as nr
      from pg_temp.sd_dm d join pg_temp.sd_ua u on u.from_id = d.from_id
      where d.group_id is null and d.to_id is not null
    ) y
  ) z
  group by z.pr, z.rn;

  insert into private.sd_roll (day, k, game, cc, dev, acct, n, s)
  select p_day, u.k, u.game, u.cc, u.dev, u.acct, sum(u.n), sum(u.s)
  from (
    select 'm51' as k, coalesce(nullif(e.game, ''), '-') as game, e.cc, e.sdev as dev, e.acct, 1::bigint as n, (case when private.jnum(e.p, 'sec') < 30 then 1 else 0 end)::float8 as s
      from pg_temp.sd_e e where e.event = 'game_quit' and private.jnum(e.p, 'sec') >= 0
    union all select v.k, f.game, f.cc, f.sdev, f.acct, 1, v.s
      from (select coalesce(nullif(e.game, ''), '-') as game, e.cc, e.sdev, e.acct, e.event,
          lag(e.event) over (partition by e.session_id, e.game order by e.at, e.id) as pev,
          extract(epoch from e.at - lag(e.at) over (partition by e.session_id, e.game order by e.at, e.id)) as sec
        from pg_temp.sd_e e where e.event in ('game_launch', 'game_play')) f
      cross join lateral (values ('m52.t', f.sec::float8), ('m52.b:' || private.sd_bk(f.sec::numeric, array[2, 5, 10, 20, 40, 60]), 0::float8)) v(k, s)
      where f.event = 'game_play' and f.pev = 'game_launch' and f.sec >= 0 and f.sec < 3600
    union all select 'm53.b:' || private.sd_bk(g.sec, array[300, 900, 1800, 3600, 7200]), '', g.cc, g.dev, g.acct, 1, g.sec::float8
      from (select max(e.cc) as cc, max(e.sdev) as dev,
          (array['anon', 'user', 'staff', 'test'])[max(case e.acct when 'test' then 3 when 'staff' then 2 when 'user' then 1 else 0 end) + 1] as acct,
          sum(coalesce(private.jnum(e.p, 'sec'), 0)) as sec
        from pg_temp.sd_e e where e.event = 'game_time' and e.who is not null group by e.who) g
      where g.sec > 0
    union all select case when f.ns <= f.at + interval '10 seconds' then 'm54.re' else 'm54' end, '', f.cc, f.sdev, f.acct, 1,
        case when f.ns <= f.at + interval '10 seconds' then 0 when f.nl <= f.at + interval '60 seconds' then 1 else 0 end
      from (select e.cc, e.sdev, e.acct, e.event, e.at,
          min(case when e.event = 'search' then e.at end) over (partition by e.session_id order by e.at, e.id rows between 1 following and unbounded following) as ns,
          min(case when e.event = 'game_launch' then e.at end) over (partition by e.session_id order by e.at, e.id rows between 1 following and unbounded following) as nl
        from pg_temp.sd_e e where e.event in ('search', 'game_launch')) f
      where f.event = 'search'
    union all select 'm55:' || left(coalesce(f.p ->> 'k', '?') || '=' || coalesce(f.p ->> 'v', '?'), 40), '', f.cc, f.sdev, f.acct, 1, case when f.nl <= f.at + interval '120 seconds' then 1 else 0 end
      from (select e.cc, e.sdev, e.acct, e.event, e.at, e.p,
          min(case when e.event = 'game_launch' then e.at end) over (partition by e.session_id order by e.at, e.id rows between 1 following and unbounded following) as nl
        from pg_temp.sd_e e where e.event = 'game_launch' or (e.event = 'filter' and private.jbool(e.p, 'on') is not false)) f
      where f.event = 'filter'
    union all select 'm56:' || case when e.p ->> 'src' = 'bar' then 'bar' else 'key' end, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'pause'
    union all select 'm57.s', '', g.cc, g.dev, g.acct, 1, g.bad
      from (select max(e.cc) as cc, max(e.sdev) as dev, max(e.acct) as acct, max(case when e.event = 'error' then 1 else 0 end)::float8 as bad from pg_temp.sd_e e group by e.session_id) g
    union all select 'm57.g', g.game, g.cc, g.dev, g.acct, 1, g.bad
      from (select coalesce(nullif(e.game, ''), '-') as game, max(e.cc) as cc, max(e.sdev) as dev, max(e.acct) as acct, max(case when e.event = 'error' then 1 else 0 end)::float8 as bad, bool_or(e.event = 'game_launch') as l
        from pg_temp.sd_e e where e.game <> '' group by e.session_id, 1) g
      where g.l
    union all select 'm58.inp:' || private.sd_bk(private.jnum(e.p, 'inp'), array[100, 200, 500, 1000]), '', e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'inp') from pg_temp.sd_e e where e.event = 'vitals' and private.jnum(e.p, 'inp') between 0 and 60000
    union all select 'm58.cls:' || private.sd_bk(private.jnum(e.p, 'cls'), array[0.05, 0.1, 0.25, 0.5]), '', e.cc, e.sdev, e.acct, 1, private.jnum(e.p, 'cls') from pg_temp.sd_e e where e.event = 'vitals' and private.jnum(e.p, 'cls') between 0 and 100
    union all select v.k, '', g.cc, g.dev, g.acct, 1, v.s
      from (select max(e.cc) as cc, max(e.sdev) as dev, max(e.acct) as acct,
          coalesce(sum(private.jnum(e.p, 'rounds')) filter (where e.event = 'game_quit' and private.jnum(e.p, 'rounds') > 0), 0) as r,
          count(*) filter (where e.event = 'game_quit') as q,
          count(*) filter (where e.event = 'pause') as pz
        from pg_temp.sd_e e group by e.session_id) g
      cross join lateral (values ('m59.s', (g.r + g.q + g.pz)::float8), ('m59.b:' || private.sd_bk((g.r + g.q + g.pz)::numeric, array[1, 2, 4, 8, 16]), 0::float8),
        ('m59.k:round', g.r::float8), ('m59.k:quit', g.q::float8), ('m59.k:pause', g.pz::float8)) v(k, s)
    union all select 'm60', '', e.cc, e.sdev, e.acct, 1, case when private.jbool(e.p, 'limited') then 1 else 0 end from pg_temp.sd_e e where e.event = 'data_download'

    union all select 'm61', '', '*', '*', u.acct, 1, g.n from (select d.from_id, count(*) as n from pg_temp.sd_dm d where d.created_at >= v_t0 and d.created_at < v_t1 group by 1) g join pg_temp.sd_ua u on u.from_id = g.from_id
    union all select case when d.group_id is null then 'm62.dm' else 'm62.grp' end, '', '*', '*', u.acct, 1, 0 from pg_temp.sd_dm d join pg_temp.sd_ua u on u.from_id = d.from_id where d.created_at >= v_t0 and d.created_at < v_t1
    union all select 'm62.g', '', '*', '*', g.acct, 1, 0
      from (select d.group_id, (array_agg(u.acct order by d.created_at, d.id))[1] as acct from pg_temp.sd_dm d join pg_temp.sd_ua u on u.from_id = d.from_id
        where d.group_id is not null and d.created_at >= v_t0 and d.created_at < v_t1 group by 1) g
    union all select 'm63', '', '*', '*', r.acct, 1, case when r.nx <= r.l1 + interval '2 hours' then 1 else 0 end from pg_temp.sd_run r where r.f0 >= v_t0 and r.f0 < v_t1
    union all select v.k, '', '*', '*', r.acct, 1, v.s from pg_temp.sd_run r
      cross join lateral (values ('m63.t', extract(epoch from r.nx - r.l1)::float8), ('m63.b:' || private.sd_bk(extract(epoch from r.nx - r.l1)::numeric, array[60, 300, 900, 3600]), 0::float8)) v(k, s)
      where r.f0 >= v_t0 and r.f0 < v_t1 and r.nx <= r.l1 + interval '2 hours'
    union all select 'm64.react', '', '*', '*', private.sd_acct(r.user_id), 1, 0 from public.dm_reactions r where r.created_at >= v_t0 and r.created_at < v_t1
    union all select 'm64.edit', '', '*', '*', private.sd_acct(d.from_id), 1, 0 from public.dm_edits x join public.dms d on d.id = x.msg_id where x.replaced_at >= v_t0 and x.replaced_at < v_t1
    union all select 'm64.del', '', '*', '*', private.sd_acct(d.from_id), 1, 0 from public.dms d where d.deleted_at >= v_t0 and d.deleted_at < v_t1
    union all select 'm65.' || c.kind || ':' || case when c.answered_at is not null then 'ans' else 'no' end, '', '*', '*', private.sd_acct(c.started_by), 1,
        case when c.answered_at is not null and c.ended_at is not null then greatest(0, extract(epoch from c.ended_at - c.answered_at)) else 0 end
      from private.calls c where c.created_at >= v_t0 and c.created_at < v_t1
    union all select 'm65.vid', '', '*', '*', private.sd_acct(c.started_by), 1, 0 from private.calls c where c.video and c.created_at >= v_t0 and c.created_at < v_t1
    union all select 'm65.ppl:' || least(p.n, 10)::text, '', '*', '*', private.sd_acct(c.started_by), 1, 0
      from private.calls c cross join lateral (select count(*) as n from private.call_people x where x.call_id = c.id and x.joined_at is not null) p
      where c.answered_at is not null and c.created_at >= v_t0 and c.created_at < v_t1
    union all select 'm65.st:' || left(x.state, 12), '', '*', '*', private.sd_acct(c.started_by), 1, 0
      from private.calls c join private.call_people x on x.call_id = c.id and x.user_id is distinct from c.started_by
      where c.created_at >= v_t0 and c.created_at < v_t1
    union all select v.k, '', '*', '*', private.sd_acct(r.reporter), 1, v.s from public.user_reports r
      cross join lateral (values ('m66.t', extract(epoch from r.closed_at - r.created_at)::float8), ('m66.b:' || private.sd_bk(extract(epoch from r.closed_at - r.created_at)::numeric, array[3600, 21600, 86400, 259200, 604800]), 0::float8)) v(k, s)
      where r.closed_at >= v_t0 and r.closed_at < v_t1
    union all select 'm67:' || left(l.action, 24), '', '*', '*', private.sd_acct(l.admin_id), 1, 0 from public.admin_log l where l.at >= v_t0 and l.at < v_t1
    union all select 'm68:' || case when e.p ->> 'how' = 'menu' then 'menu' else 'auto' end, '', e.cc, e.sdev, e.acct, 1, least(3600, greatest(0, coalesce(private.jnum(e.p, 'sec'), 0)))
      from pg_temp.sd_e e where e.event = 'whatsnew'
    union all select 'm68.v:' || private.jnum(e.p, 'v')::int, '', e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'whatsnew' and private.jnum(e.p, 'v') between 1 and 9999
    union all select 'm69:' || (s.sm ->> 'bld'), '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where s.sm ->> 'bld' ~ '^[0-9]{1,4}(\.[0-9]{1,9})?$'
    union all select 'm69.r:' || private.jnum(s.sm, 'rel')::int, '', s.cc, s.dev, s.acct, 1, 0 from pg_temp.sd_s s where private.jnum(s.sm, 'rel') between 1 and 9999
    union all select 'm70.' || case when e.p ->> 'act' = 'close' then 'c' else 'v' end || ':' || case when e.p ->> 'lv' = 'warning' then 'warning' else 'info' end, '', e.cc, e.sdev, e.acct, 1, 0
      from pg_temp.sd_e e where e.event = 'banner' and e.p ->> 'act' in ('view', 'close')
    union all select 'm71', e.game, e.cc, e.sdev, e.acct, 1, 0 from pg_temp.sd_e e where e.event = 'img_fail' and e.game <> ''
    union all select v.k, coalesce(nullif(e.game, ''), '-'), e.cc, e.sdev, e.acct, 1, v.s
      from pg_temp.sd_e e
      cross join lateral (values ('m72.side:' || private.sd_bk(private.jnum(e.p, 'side'), array[160, 300]), 0::float8),
        ('m72.t', least(86400, greatest(0, private.jnum(e.p, 'vsec')))::float8), ('m72.fs', least(86400, greatest(0, coalesce(private.jnum(e.p, 'fss'), 0)))::float8),
        ('m72.th', least(86400, greatest(0, coalesce(private.jnum(e.p, 'ths'), 0)))::float8)) v(k, s)
      where e.event = 'game_quit' and private.jnum(e.p, 'vsec') >= 0
    union all select v.k, '', g.cc, g.dev, g.acct, 1, v.s
      from (select max(e.cc) as cc, max(e.sdev) as dev, max(e.acct) as acct,
          coalesce(sum(least(86400, greatest(0, coalesce(private.jnum(e.p, 'vsd'), 0)))) filter (where e.event = 'game_quit'), 0) as sd,
          coalesce(sum(least(86400, greatest(0, coalesce(private.jnum(e.p, 'vpz'), 0)))) filter (where e.event = 'game_quit'), 0) as pz,
          coalesce(sum(least(86400, greatest(0, coalesce(private.jnum(e.p, 'vov'), 0)))) filter (where e.event = 'game_quit'), 0) as ov,
          coalesce(max(least(86400, greatest(0, coalesce(private.jnum(e.p, 'vtop'), 0)))) filter (where e.event = 'sess_sum'), 0) as tp,
          coalesce(max(least(86400, greatest(0, coalesce(private.jnum(e.p, 'vrow'), 0)))) filter (where e.event = 'sess_sum'), 0) as rw,
          coalesce(sum(private.jnum(e.p, 'rounds')) filter (where e.event = 'game_quit' and private.jnum(e.p, 'rounds') > 0), 0) + count(*) filter (where e.event in ('game_quit', 'pause')) as br
        from pg_temp.sd_e e where e.event in ('game_quit', 'sess_sum', 'pause') group by e.session_id) g
      cross join lateral (values ('m73:side', g.sd::float8), ('m73:pause', g.pz::float8), ('m73:over', g.ov::float8), ('m73:top', g.tp::float8), ('m73:rows', g.rw::float8),
        ('m74:side', least(10, floor(g.sd / 30))::float8), ('m74:pause', least(10, floor(g.pz / 30))::float8), ('m74:over', least(10, floor(g.ov / 30))::float8),
        ('m74:top', least(10, floor(g.tp / 30))::float8), ('m74:rows', least(10, floor(g.rw / 30))::float8), ('m74:break', least(10, g.br)::float8)) v(k, s)
      where v.s > 0
    union all select 'm76.' || case q.kind when 'recover' then 'req' when 'verify' then 'code' else 'pw:' || case when q.method = 'recovery' then 'recovery' else 'settings' end end || ':' || case when q.ok then 'ok' else 'fail' end,
      '', q.cc, '*', private.sd_acct(q.uid), 1, 0
      from private.sd_sec q where (q.kind in ('recover', 'password') or (q.kind = 'verify' and q.method = 'recovery')) and q.at >= v_t0 and q.at < v_t1
    union all select 'm76.err:' || coalesce(nullif(q.code, ''), '?'), '', q.cc, '*', private.sd_acct(q.uid), 1, 0
      from private.sd_sec q where (q.kind in ('recover', 'password') or (q.kind = 'verify' and q.method = 'recovery')) and not q.ok and q.at >= v_t0 and q.at < v_t1
    union all select 'm77.' || q.method || ':' || case when q.ok then 'ok' else coalesce(nullif(q.code, ''), '?') end, '', q.cc, '*', coalesce(q.acct, private.sd_acct(q.uid)), 1, 0
      from private.sd_sec q where q.kind = 'name' and q.at >= v_t0 and q.at < v_t1
    union all select 'm78:' || u.ref, '', u.cc, u.dev, u.acct, 1, 0 from pg_temp.sd_su u
    union all select 'm78.g', coalesce(u.g, '-'), u.cc, u.dev, u.acct, 1, 0 from pg_temp.sd_su u
    union all select 'm78.t:' || case when u.vid is null or u.f0 is null then '?' when u.fsid = u.session_id then 'visit' when u.t - u.f0 < interval '1 day' then 'day' when u.t - u.f0 < interval '7 days' then 'week' else 'later' end,
      '', u.cc, u.dev, u.acct, 1, case when u.vid is null or u.f0 is null then 0 else greatest(0, extract(epoch from u.t - u.f0)) end
      from pg_temp.sd_su u
    union all select v.k, '', '*', '*', private.sd_acct(r.user_id), 1, v.s
      from private.call_ratings r
      cross join lateral (values ('m79:' || r.stars, 0::float8), ('m79.r:' || r.route, r.stars::float8), ('m79.d:' || r.device, r.stars::float8),
        ('m79.k:' || r.kind, r.stars::float8), ('m79.v:' || case when r.video then 'video' else 'voice' end, r.stars::float8), ('m79.rc', r.reconnects::float8)) v(k, s)
      where r.created_at >= v_t0 and r.created_at < v_t1
    union all select 'm79.why:' || w.r, '', '*', '*', private.sd_acct(r.user_id), 1, 0
      from private.call_ratings r cross join lateral unnest(r.reasons) w(r) where r.created_at >= v_t0 and r.created_at < v_t1
    union all select 'm80:' || a.k, '', '*', '*', private.sd_acct(a.by), 1, 0
      from (select 'mute' as k, p.muted_by as by from private.call_people p where p.muted_at >= v_t0 and p.muted_at < v_t1
        union all select 'stopscr', p.stop_by from private.call_people p where p.stop_at >= v_t0 and p.stop_at < v_t1
        union all select 'remove', p.out_by from private.call_people p where p.out_at >= v_t0 and p.out_at < v_t1
        union all select 'muteall', c.mute_by from private.calls c where c.mute_at >= v_t0 and c.mute_at < v_t1) a
    union all select v.k, '', e.cc, e.sdev, e.acct, 1, v.s
      from pg_temp.sd_e e
      cross join lateral (values ('m81', least(86400, greatest(0, coalesce(private.jnum(e.p, 'sec'), 0)))::float8),
        ('m81.k:' || case when e.p ->> 'k' = 'group' then 'group' else 'dm' end, 0::float8),
        ('m81.lay:' || case when e.p ->> 'lay' in ('auto', 'grid', 'spk') then e.p ->> 'lay' else '?' end, 0::float8),
        (case when private.jnum(e.p, 'con') in (0, 1) then 'm82.con:' || case when private.jnum(e.p, 'con') = 1 then 'ok' else 'fail' end end, 0::float8),
        (case when private.jnum(e.p, 'ct') between 0 and 600000 then 'm82.ct' end, coalesce(private.jnum(e.p, 'ct'), 0)::float8 / 1000),
        (case when private.jnum(e.p, 'ct') between 0 and 600000 then 'm82.ct:' || private.sd_bk(private.jnum(e.p, 'ct') / 1000, array[1, 2, 5, 10, 30]) end, 0::float8),
        (case when private.jnum(e.p, 'con') = 1 then 'm82.rt:' || case when e.p ->> 'rt' in ('direct', 'relay', 'mixed') then e.p ->> 'rt' else 'none' end end, 0::float8),
        (case when private.jnum(e.p, 'con') = 1 then 'm82.rc' end, least(1000, greatest(0, coalesce(private.jnum(e.p, 'rc'), 0)))::float8),
        (case when private.jnum(e.p, 'con') = 1 and private.jnum(e.p, 'rc') >= 1 then 'm82.drop' end, 0::float8)) v(k, s)
      where e.event = 'call_sum'
    union all select 'm81.u:' || a.k, '', e.cc, e.sdev, e.acct, 1, least(999, private.jnum(e.p, a.k))::float8
      from pg_temp.sd_e e cross join unnest(array['mv', 'rz', 'min', 'max', 'pip', 'ly', 'pin', 'fs', 'self', 'hand', 'tab', 'cam', 'scr', 'lead', 'chat']) a(k)
      where e.event = 'call_sum' and private.jnum(e.p, a.k) >= 1
    union all select v.k, '', '*', '*', u.acct, 1, v.s
      from pg_temp.sd_dm x join public.dms d on d.id = x.id join pg_temp.sd_ua u on u.from_id = x.from_id
      cross join lateral (values
        (case when x.kind = 'voice' then 'm83.' || case when x.group_id is null then 'dm' else 'group' end end, least(600, greatest(0, coalesce(private.jnum(d.meta, 'secs'), 0)))::float8),
        (case when x.kind = 'poll' then 'm84' end, coalesce(case when jsonb_typeof(d.meta -> 'opts') = 'array' then jsonb_array_length(d.meta -> 'opts') end, 0)::float8),
        (case when x.kind = 'poll' and d.meta ->> 'multi' = 'true' then 'm84.multi' end, 0::float8),
        (case when x.kind in ('image', 'voice') and d.meta ->> 'once' = 'true' then 'm85.once:' || x.kind end, 0::float8),
        (case when x.kind = 'loc' then 'm85.loc:' || case when d.meta ->> 'approx' = 'false' then 'exact' else 'approx' end end, 0::float8),
        (case when d.exp_at is not null then 'm85.exp' end, 0::float8),
        (case when d.meta ? 'story' then case when d.meta -> 'story' ? 'rx' then 'm86.rx' else 'm86.re' end end, 0::float8)) v(k, s)
      where x.created_at >= v_t0 and x.created_at < v_t1 and v.k is not null
    union all select 'm84.r', '', '*', '*', u.acct, (select count(*) from public.chat_members m where m.group_id = x.group_id),
        (select count(distinct pv.user_id) from public.chat_poll_votes pv where pv.msg_id = x.id)
      from pg_temp.sd_dm x join pg_temp.sd_ua u on u.from_id = x.from_id where x.kind = 'poll' and x.group_id is not null and x.created_at >= v_t0 and x.created_at < v_t1
    union all select 'm84.v', '', '*', '*', private.sd_acct(pv.user_id), 1, 0 from public.chat_poll_votes pv where pv.at >= v_t0 and pv.at < v_t1
    union all select 'm85.open:' || d.kind, '', '*', '*', private.sd_acct(o.user_id), 1, least(2592000, greatest(0, extract(epoch from o.at - d.created_at)))::float8
      from public.chat_once o join public.dms d on d.id = o.msg_id where o.at >= v_t0 and o.at < v_t1
    union all select 'm85.first:' || d.kind, '', '*', '*', private.sd_acct(d.from_id), 1, least(2592000, greatest(0, extract(epoch from o.at - d.created_at)))::float8
      from public.chat_once o join public.dms d on d.id = o.msg_id where o.at >= v_t0 and o.at < v_t1
        and not exists (select 1 from public.chat_once p where p.msg_id = o.msg_id and (p.at < o.at or (p.at = o.at and p.user_id < o.user_id)))
    union all select case when d.meta ->> 'type' = 'timer' then 'm85.tm:' || coalesce(private.jnum(d.meta, 'secs')::bigint::text, '?')
        when d.meta ->> 'type' = 'joined' and d.meta ->> 'via' = 'link' then 'm87.ok' end, '', '*', '*', private.sd_acct(d.from_id), 1, 0
      from public.dms d
      where d.id between coalesce((select min(x.id) from pg_temp.sd_dm x), 0) and coalesce((select max(x.id) from pg_temp.sd_dm x), -1)
        and d.kind = 'system' and d.created_at >= v_t0 and d.created_at < v_t1 and d.meta ->> 'type' in ('timer', 'joined')
    union all select v.k, '', '*', '*', private.sd_acct(s.user_id), 1, v.s
      from public.stories s cross join lateral (values ('m86:' || s.kind, coalesce(s.secs, 0)::float8), ('m86.aud:' || s.aud, 0::float8)) v(k, s)
      where s.created_at >= v_t0 and s.created_at < v_t1
    union all select 'm86.del', '', '*', '*', private.sd_acct(s.user_id), 1, 0 from public.stories s where s.deleted_at >= v_t0 and s.deleted_at < v_t1
    union all select 'm86.view', '', '*', '*', private.sd_acct(w.user_id), 1, case when w.rx is not null then 1 else 0 end from public.story_views w where w.at >= v_t0 and w.at < v_t1
    union all select 'm86.vu', '', '*', '*', private.sd_acct(w.user_id), 1, 0 from (select distinct x.user_id from public.story_views x where x.at >= v_t0 and x.at < v_t1) w
    union all select 'm86.rep', '', '*', '*', private.sd_acct(r.reporter), 1, 0 from public.user_reports r where r.details like 'Reported story #%' and r.created_at >= v_t0 and r.created_at < v_t1
    union all select 'm87.new', '', '*', '*', private.sd_acct(l.created_by), 1, 0 from public.chat_links l where l.created_at >= v_t0 and l.created_at < v_t1
    union all select 'm87.off', '', '*', '*', private.sd_acct(coalesce(l.revoked_by, l.created_by)), 1, 0 from public.chat_links l where l.revoked_at >= v_t0 and l.revoked_at < v_t1
    union all select 'm87.j:' || j.state, '', '*', '*', private.sd_acct(j.user_id), 1, 0 from public.chat_link_joins j where j.at >= v_t0 and j.at < v_t1
    union all select case e.event when 'notif' then case when e.p ->> 'a' = 'open' then 'm88:open' when e.p ->> 'a' in ('click', 'toast') then 'm88.' || (e.p ->> 'a') || ':' || case when e.p ->> 'k' ~ '^[a-z_]{1,12}$' then e.p ->> 'k' else '?' end end
        when 'friend' then case when e.p ->> 'act' = 'request' and e.p ->> 'via' = 'code' then 'm89:fcode' when e.p ->> 'act' = 'code_reset' then 'm89:fcreset' end
        when 'recap' then case when e.p ->> 'act' = 'open' then 'm89:recap' end
        when 'tile_click' then case when e.p ->> 'src' = 'today' then 'm89:today' end end, '', e.cc, e.sdev, e.acct, 1, 0
      from pg_temp.sd_e e where e.event in ('notif', 'friend', 'recap', 'tile_click')
    union all select 'm90:' || coalesce(t.topic, 'none'), '', '*', '*', t.acct, 1, 0 from private.sd_ticket t where t.opened_at >= v_t0 and t.opened_at < v_t1
    union all select v.k, '', '*', '*', t.acct, 1, 0
      from private.sd_ticket_ev e join private.sd_ticket t on t.ticket_id = e.ticket_id
      cross join lateral (values ('m90.ro:' || coalesce(t.topic, 'none')), ('m90.rb:' || case when e.by_staff then 'staff' else 'player' end)) v(k)
      where e.at >= v_t0 and e.at < v_t1
    union all select 'm92:' || q.method, '', q.cc, '*', coalesce(q.acct, 'anon'), 1, 0
      from private.sd_sec q where q.kind = 'word' and q.at >= v_t0 and q.at < v_t1
  ) u
  where u.k is not null and u.s is not null
  group by u.k, u.game, u.cc, u.dev, u.acct;
  get diagnostics v_n = row_count;
  drop table pg_temp.sd_dm;
  drop table pg_temp.sd_ua;
  drop table pg_temp.sd_run;
  drop table pg_temp.sd_su;
  return v_n;
end;
$$;
revoke all on function private.sd_roll_x(date) from public, anon, authenticated;

create or replace function private.sd_more(p_from date, p_to date, p_game text, p_cc text, p_dev text, p_acct text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_t0 timestamptz := (p_from::timestamp at time zone 'Europe/Paris');
  v_t1 timestamptz := ((p_to + 1)::timestamp at time zone 'Europe/Paris');
  v_g text := coalesce(p_game, '');
  r jsonb;
begin
  select jsonb_build_object(
    'rg', coalesce((
      select jsonb_agg(jsonb_build_array(q.game, q.n, q.b) order by q.n desc)
      from (
        select f.game, count(*) as n,
          count(*) filter (where exists (select 1 from private.sd_act b where b.who = f.who and b.day > f.d0 and b.day <= f.d0 + 7 and b.game = f.game)) as b
        from (
          select x.who, x.game, min(x.day) as d0 from private.sd_act x
          where x.game <> '' and x.day between p_from and least(p_to, v_today - 7) and x.acct = any (p_acct)
            and (p_game is null or x.game = p_game) and (p_cc is null or x.cc = p_cc) and (p_dev is null or x.dev = p_dev)
          group by 1, 2
        ) f
        group by f.game
      ) q
    ), '[]'::jsonb),
    'fg', coalesce((
      select jsonb_agg(jsonb_build_array(q.game, q.n, q.e1, q.r1, q.e7, q.r7) order by q.n desc)
      from (
        select g.game, count(*) as n,
          count(*) filter (where g.born + 1 <= v_today) as e1,
          count(*) filter (where g.born + 1 <= v_today and exists (select 1 from private.sd_act b where b.who = g.who and b.day = g.born + 1 and b.game = '')) as r1,
          count(*) filter (where g.born + 7 <= v_today) as e7,
          count(*) filter (where g.born + 7 <= v_today and exists (select 1 from private.sd_act b where b.who = g.who and b.day = g.born + 7 and b.game = '')) as r7
        from (
          select distinct x.who, x.game, x.born from private.sd_act x
          where x.game <> '' and x.day between p_from and p_to and x.day = x.born and x.acct = any (p_acct)
            and (p_game is null or x.game = p_game) and (p_cc is null or x.cc = p_cc) and (p_dev is null or x.dev = p_dev)
        ) g
        group by g.game
      ) q
    ), '[]'::jsonb),
    'freq', coalesce((
      select jsonb_object_agg(q.b, q.n)
      from (
        select case when c.d = 1 then '1' when c.d <= 3 then '2-3' when c.d <= 7 then '4-7' when c.d <= 15 then '8-15' else '16+' end as b, count(*) as n
        from (
          select x.who, count(*) as d from private.sd_act x
          where x.game = v_g and x.day between p_to - 29 and p_to and x.acct = any (p_acct) and (p_cc is null or x.cc = p_cc) and (p_dev is null or x.dev = p_dev)
          group by 1
        ) c
        group by 1
      ) q
    ), '{}'::jsonb),
    'churn', (
      select jsonb_build_object('prev', count(*) filter (where z.p), 'cur', count(*) filter (where z.c), 'kept', count(*) filter (where z.p and z.c))
      from (
        select x.who, bool_or(x.day <= p_to - 30) as p, bool_or(x.day > p_to - 30) as c from private.sd_act x
        where x.game = v_g and x.day between p_to - 59 and p_to and x.acct = any (p_acct) and (p_cc is null or x.cc = p_cc) and (p_dev is null or x.dev = p_dev)
        group by 1
      ) z
    ),
    'back', coalesce((
      select jsonb_agg(jsonb_build_array(q.wk, q.n, q.b) order by q.wk)
      from (
        select date_trunc('week', x.day)::date as wk, count(distinct x.who) as n,
          count(*) filter (where (select max(y.day) from private.sd_act y where y.who = x.who and y.day < x.day and y.game = '') < x.day - 30) as b
        from private.sd_act x
        where x.game = '' and x.day between p_from and p_to and x.acct = any (p_acct) and (p_cc is null or x.cc = p_cc) and (p_dev is null or x.dev = p_dev)
        group by 1
      ) q
    ), '[]'::jsonb),
    'fr', (
      select jsonb_build_object('n', count(*), 'f0', count(*) filter (where z.k = 0), 'f1', count(*) filter (where z.k = 1), 'f2', count(*) filter (where z.k between 2 and 4),
        'f5', count(*) filter (where z.k between 5 and 9), 'f10', count(*) filter (where z.k >= 10), 'hid', count(*) filter (where z.h))
      from (
        select (select count(*) from public.friends f where f.user_id = p.id) as k,
          coalesce((select pp.hidden from private.presence_pref pp where pp.user_id = p.id), false) as h
        from public.profiles p
        where private.sd_hash(p.id::text) in (
          select x.who from private.sd_act x
          where x.game = '' and x.day between p_from and p_to and x.acct in ('user', 'staff') and x.acct = any (p_acct)
            and (p_cc is null or x.cc = p_cc) and (p_dev is null or x.dev = p_dev)
        )
      ) z
    ),
    'fav', coalesce((
      select jsonb_agg(jsonb_build_array(q.game_id, q.n) order by q.n desc)
      from (select f.game_id, count(*) as n from public.favourites f where private.sd_acct(f.user_id) = any (p_acct) and (p_game is null or f.game_id = p_game) group by 1) q
    ), '[]'::jsonb),
    'gact', (select count(distinct d.group_id) from public.dms d where d.group_id is not null and d.created_at >= v_t0 and d.created_at < v_t1 and d.kind <> 'system'),
    'grp', coalesce((
      select jsonb_object_agg(q.b, q.n)
      from (
        select case when z.m <= 2 then '2' when z.m <= 4 then '3-4' when z.m <= 9 then '5-9' when z.m <= 19 then '10-19' else '20+' end as b, count(*) as n
        from (select g.id, (select count(*) from public.chat_members cm where cm.group_id = g.id) as m from public.chat_groups g where g.deleted_at is null) z
        group by 1
      ) q
    ), '{}'::jsonb),
    'rep3', (
      select count(*) from (
        select r.target from public.user_reports r
        where r.created_at >= v_t0 and r.created_at < v_t1 and r.target is not null and private.sd_acct(r.reporter) = any (p_acct)
        group by 1 having count(distinct r.reporter) >= 3
      ) z
    ),
    'open', coalesce((
      select jsonb_object_agg(q.b, q.n)
      from (
        select case when now() - r.created_at < interval '1 hour' then '<1h' when now() - r.created_at < interval '1 day' then '<1d'
          when now() - r.created_at < interval '3 days' then '<3d' when now() - r.created_at < interval '7 days' then '<7d' else '7d+' end as b, count(*) as n
        from public.user_reports r where r.status = 'open'
        group by 1
      ) q
    ), '{}'::jsonb),
    'ideas', (
      select jsonb_build_object('n', coalesce(sum(z.n), 0), 'st', coalesce(jsonb_object_agg(z.st, z.n) filter (where z.st is not null), '{}'::jsonb), 'rn', coalesce(sum(z.rn), 0), 'rs', coalesce(sum(z.rs), 0))
      from (
        select coalesce(i.status, 'new') as st, count(*) as n, count(i.reply_at) as rn, sum(extract(epoch from i.reply_at - i.created_at)) filter (where i.reply_at >= i.created_at) as rs
        from public.ideas i
        where i.created_at >= v_t0 and i.created_at < v_t1 and private.sd_acct(i.user_id) = any (p_acct)
        group by 1
      ) z
    ),
    'nw', coalesce((
      select jsonb_agg(jsonb_build_array(q.game, q.d0, q.l, q.p) order by q.d0 desc, q.game)
      from (
        select f.game, f.d0,
          (select coalesce(sum(y.n), 0) from private.sd_roll y where y.k = 'm9.launch' and y.game = f.game and y.day between f.d0 and f.d0 + 6 and y.acct = any (p_acct)) as l,
          (select count(distinct y.who) from private.sd_act y where y.game = f.game and y.day between f.d0 and f.d0 + 6 and y.acct = any (p_acct)) as p
        from (select x.game, min(x.day) as d0 from private.sd_roll x where x.k = 'm9.launch' and x.game not in ('', '-') group by 1) f
        where f.d0 between p_from and p_to and f.d0 > (select min(m.day) + 7 from private.sd_mark m)
      ) q
    ), '[]'::jsonb),
    'bld', coalesce((
      select jsonb_agg(jsonb_build_array(q.b, q.d0, q.n, q.nl) order by q.d0 desc, q.n desc)
      from (
        select substr(x.k, 5) as b, min(x.day) as d0, coalesce(sum(x.n) filter (where x.day >= p_from), 0) as n, coalesce(sum(x.n) filter (where x.day = p_to), 0) as nl
        from private.sd_roll x
        where x.day between greatest(p_from, p_to - 89) - 30 and p_to and left(x.k, 4) = 'm69:' and x.acct = any (p_acct) and (p_cc is null or x.cc = p_cc) and (p_dev is null or x.dev = p_dev)
        group by 1
        having coalesce(sum(x.n) filter (where x.day >= p_from), 0) > 0
        order by 2 desc, 3 desc
        limit 40
      ) q
    ), '[]'::jsonb),
    'rel', (
      select jsonb_build_object('v', z.v, 'd0', z.d0, 'd90', (
          select min(t.day) from (
            select y.day, sum(y.n) filter (where y.k = 'm69.r:' || z.v) as a, sum(y.n) as b
            from private.sd_roll y
            where y.day between z.d0 and p_to and left(y.k, 6) = 'm69.r:' and y.acct = any (p_acct) and (p_cc is null or y.cc = p_cc) and (p_dev is null or y.dev = p_dev)
            group by y.day
          ) t
          where t.a >= 0.9 * t.b))
      from (
        select substr(x.k, 7)::int as v, min(x.day) as d0 from private.sd_roll x
        where x.day between greatest(p_from, p_to - 89) - 30 and p_to and left(x.k, 6) = 'm69.r:' and substr(x.k, 7) ~ '^[0-9]{1,4}$' and x.acct = any (p_acct)
        group by 1 order by 1 desc limit 1
      ) z
    )
  ) into r;
  r := r || jsonb_build_object(
    'cons', coalesce((
      select jsonb_agg(jsonb_build_array(c.day, c.shown, c.al, c.se, c.es) order by c.day)
      from (
        select x.day, coalesce(sum(x.n) filter (where x.k = 'shown'), 0) as shown, coalesce(sum(x.n) filter (where x.k = 'all'), 0) as al,
          coalesce(sum(x.n) filter (where x.k = 'session'), 0) as se, coalesce(sum(x.n) filter (where x.k = 'essential'), 0) as es
        from private.sd_consent x where x.day between p_from and p_to group by x.day
      ) c
    ), '[]'::jsonb),
    'pgs', private.sd_pgs());
  r := r || jsonb_build_object(
    'cg', jsonb_build_object(
      'g', (select count(*) from public.chat_groups g where g.deleted_at is null),
      'g2a', (select count(*) from public.chat_groups g where g.deleted_at is null and (select count(*) from public.chat_members m where m.group_id = g.id and m.role = 'admin') > 1),
      'gsend', (select count(*) from public.chat_groups g where g.deleted_at is null and g.send_who = 'admins'),
      'gedit', (select count(*) from public.chat_groups g where g.deleted_at is null and g.edit_who = 'admins'),
      'gadd', (select count(*) from public.chat_groups g where g.deleted_at is null and g.add_who = 'admins'),
      'gappr', (select count(*) from public.chat_groups g where g.deleted_at is null and g.approve),
      'glink', (select count(*) from public.chat_groups g where g.deleted_at is null and g.link_approve),
      'gdesc', (select count(*) from public.chat_groups g where g.deleted_at is null and coalesce(g.descr, '') <> ''),
      'gtm', (select count(*) from public.chat_groups g where g.deleted_at is null and coalesce(g.timer, 0) > 0),
      'arch', (select jsonb_build_object('dm', count(*) filter (where p.kind = 'dm'), 'group', count(*) filter (where p.kind = 'group')) from public.chat_prefs p where p.archived_at is not null),
      'mute', (select jsonb_build_object('dm', count(*) filter (where p.kind = 'dm'), 'group', count(*) filter (where p.kind = 'group')) from public.chat_prefs p where p.muted_until > now()),
      'clr', (select count(*) from public.chat_prefs p where coalesce(p.cleared_upto, 0) > 0),
      'rcpt', (select count(*) from private.chat_privacy p where not p.receipts),
      'ls', coalesce((select jsonb_object_agg(q.v, q.n) from (select coalesce(p.last_seen, '?') as v, count(*) as n from private.chat_privacy p group by 1) q), '{}'::jsonb),
      'gask', (select count(*) from private.chat_privacy p where p.group_add = 'ask'),
      'dmt', coalesce((select jsonb_object_agg(q.v, q.n) from (select t.secs::text as v, count(*) as n from public.chat_dm_timers t where t.secs > 0 group by 1) q), '{}'::jsonb),
      'smu', (select count(*) from public.story_mutes),
      'sau', coalesce((select jsonb_object_agg(q.v, q.n) from (select p.aud as v, count(*) as n from public.story_prefs p group by 1) q), '{}'::jsonb)),
    'nf', jsonb_build_object(
      'fc', (select count(*) from private.friend_find f where f.code is not null),
      'fcn', (select count(*) from private.friend_find f where f.code_at >= v_t0 and f.code_at < v_t1),
      'sc', (select count(*) from private.profile_showcase s where cardinality(s.pins) > 0 or s.genre is not null),
      'bd', (select count(*) from private.profile_showcase s where cardinality(s.badges) > 0),
      'vl', (select count(*) from public.game_votes v where v.vote > 0 and v.created_at >= v_t0 and v.created_at < v_t1),
      'vn', (select count(*) from public.game_votes v where v.vote < 0 and v.created_at >= v_t0 and v.created_at < v_t1),
      'pc', (select count(*) from private.play_calls c where c.created_at >= v_t0 and c.created_at < v_t1),
      'pca', (select count(*) from private.play_calls c where c.created_at >= v_t0 and c.created_at < v_t1 and exists (select 1 from private.play_call_joins j where j.call_id = c.id)),
      'ch', (select count(*) from private.challenges c where c.created_at >= v_t0 and c.created_at < v_t1),
      'chp', (select count(*) from private.challenges c where c.created_at >= v_t0 and c.created_at < v_t1 and exists (select 1 from private.challenge_results x where x.challenge_id = c.id and x.tries > 0)),
      'che', (select count(*) from private.challenges c where c.created_at >= v_t0 and c.created_at < v_t1 and c.ends_at <= now()),
      'stk', coalesce((select jsonb_object_agg(q.b, q.n) from (
        select case when s.len >= 31 then '31+' when s.len >= 15 then '15-30' when s.len >= 8 then '8-14' when s.len >= 4 then '4-7' when s.len >= 2 then '2-3' else '1' end as b, count(*) as n
        from (select z.user_id, max(z.day) - min(z.day) + 1 as len
          from (select y.user_id, y.day, sum(y.brk) over (partition by y.user_id order by y.day) as grp, max(y.day) over (partition by y.user_id) as last
            from (select d.user_id, d.day, case when d.day - lag(d.day) over (partition by d.user_id order by d.day) <= 2 then 0 else 1 end as brk
              from public.play_days d where d.day > v_today - 120 and d.day <= v_today + 1) y) z
          where z.last >= v_today - 2
          group by z.user_id, z.grp having max(z.day) = max(z.last)) s
        group by 1) q), '{}'::jsonb),
      'off', coalesce((select jsonb_agg(jsonb_build_array(e.k, coalesce(e.v ->> 'mode', 'on'), private.jnum(e.v, 'share')) order by e.k)
        from public.site_flags f cross join lateral jsonb_each(f.features) e(k, v) where f.id = 1 and jsonb_typeof(e.v) = 'object' and coalesce(e.v ->> 'mode', 'on') <> 'on'), '[]'::jsonb)));
  if to_regclass('private.sd_adb') is not null then
    r := r || jsonb_build_object('adb', coalesce((
      select jsonb_agg(jsonb_build_array(q.dev, q.yes, q.no) order by q.dev)
      from (select a.dev, coalesce(sum(a.n) filter (where a.k = 'on'), 0) as yes, coalesce(sum(a.n) filter (where a.k = 'off'), 0) as no
        from private.sd_adb a where a.day between p_from and p_to and (p_dev is null or a.dev = p_dev) group by a.dev) q), '[]'::jsonb));
  end if;
  if to_regclass('private.sd_cal') is not null then
    with d as materialized (
      select z.d::date as day, private.sd_daytype(z.d::date) as t from generate_series(p_from, least(p_to, v_today), interval '1 day') z(d)
    )
    select r || jsonb_build_object(
      'sch', jsonb_build_object(
        'days', coalesce((select jsonb_object_agg(q.t, q.n) from (select d.t, count(*) as n from d group by 1) q), '{}'::jsonb),
        'h', coalesce((select jsonb_agg(jsonb_build_array(q.t, q.h, q.n) order by q.t, q.h) from (
          select d.t, hh.h, count(*) as n
          from private.sd_act a join d on d.day = a.day cross join generate_series(0, 23) hh(h)
          where a.game = v_g and a.acct = any (p_acct) and (p_cc is null or a.cc = p_cc) and (p_dev is null or a.dev = p_dev) and (a.hrs >> hh.h) & 1 = 1
          group by 1, 2) q), '[]'::jsonb)),
      'cal', coalesce((select jsonb_agg(jsonb_build_array(c.id, c.kind, c.zone, c.d0, c.d1, c.label) order by c.d0, c.zone, c.id) from private.sd_cal c), '[]'::jsonb))
    into r;
  end if;
  return r;
end;
$$;
revoke all on function private.sd_more(date, date, text, text, text, text[]) from public, anon, authenticated;

-- 2026-12-07 stats: client events for What's new, announcements and cover pictures that fail to load (gp-board/stats_new.md N10, N11, N43)
insert into private.an_events (event)
select unnest(array['whatsnew', 'banner', 'img_fail'])
on conflict (event) do nothing;

-- 2026-12-07 stats: statistics choice counter, password resets, username refusals, slowest site functions (gp-board/stats_new.md N7, N8, N9, N45)
create table if not exists private.sd_consent (
  day date not null,
  k text not null,
  n integer not null default 0,
  primary key (day, k)
);
alter table private.sd_consent enable row level security;
revoke all on table private.sd_consent from public, anon, authenticated;
alter table private.sd_sec add column if not exists acct text;

create or replace function public.consent_note(p_k text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_k text := lower(coalesce(p_k, ''));
  v_ip text := nullif(private.client_ip(), '');
begin
  if v_k not in ('shown', 'all', 'session', 'essential') then
    return false;
  end if;
  if private.over('cn:' || coalesce(md5(v_ip), 'none'), date_trunc('hour', now()), 600) then
    return false;
  end if;
  insert into private.sd_consent as c (day, k, n) values ((now() at time zone 'Europe/Paris')::date, v_k, 1)
    on conflict (day, k) do update set n = c.n + 1 where c.n < 1000000;
  return true;
end;
$$;
revoke all on function public.consent_note(text) from public, anon, authenticated;
grant execute on function public.consent_note(text) to anon, authenticated;

revoke all on function public.sec_note(text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.sec_note(text, text, boolean, text) to anon, authenticated;

create or replace function private.sd_pgs()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  if to_regclass('extensions.pg_stat_statements') is null then
    return null;
  end if;
  execute $q$
    select jsonb_build_object(
      'since', (select i.stats_reset from extensions.pg_stat_statements_info i limit 1),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_array(z.f, z.calls, round(z.tot::numeric, 1), round((z.tot / z.calls)::numeric, 2), round(z.mx::numeric, 1)) order by z.tot desc)
        from (
          select m[1] as f, sum(s.calls) as calls, sum(s.total_exec_time) as tot, max(s.max_exec_time) as mx
          from extensions.pg_stat_statements s
          cross join lateral regexp_match(s.query, '"public"\."([a-z0-9_]+)"\(') m
          where s.calls > 0 and m is not null
            and exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = m[1])
          group by 1
          order by 3 desc
          limit 30
        ) z
      ), '[]'::jsonb))
  $q$ into r;
  return r;
exception when others then
  return null;
end;
$$;
revoke all on function private.sd_pgs() from public, anon, authenticated;

-- 2026-12-07 stats: one-time backfill of the Data view measures 51 and up (keys m51 to m78) for past final days that still
-- have all their raw events (gp-board/stats_new.md, build order item 4). Every other key of those days keeps its stored
-- value, a key family already stored for a day is kept, and a day with fewer sessions in its raw events than stored gets nothing.
create table if not exists private.sd_backfill (
  day date primary key,
  at timestamptz not null default now(),
  added integer not null default 0,
  kept boolean not null default false
);
alter table private.sd_backfill enable row level security;
revoke all on table private.sd_backfill from public, anon, authenticated;

create or replace function private.sd_backfill_run(p_budget interval default interval '20 seconds', p_only date default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_c0 timestamptz := clock_timestamp();
  v_d date;
  v_n integer;
  v_old bigint;
  v_new bigint;
  v_done integer := 0;
begin
  if p_only is null and exists (select 1 from private.once_done where id = '2026-12-07 data view new measures backfill') then
    return 0;
  end if;
  if not pg_try_advisory_xact_lock(hashtextextended('gameplay:sd_due', 0)) or not pg_try_advisory_xact_lock(hashtextextended('gameplay:sd_roll', 0)) then
    return -1;
  end if;
  for v_d in
    select m.day from private.sd_mark m
    where m.final and m.day < v_today and m.day > v_today - 399 and (p_only is null or m.day = p_only)
      and not exists (select 1 from private.sd_backfill b where b.day = m.day)
    order by m.day desc
  loop
    exit when clock_timestamp() - v_c0 > p_budget;
    if not exists (select 1 from public.analytics_events e where e.created_at >= (v_d::timestamp at time zone 'Europe/Paris') and e.created_at < ((v_d + 1)::timestamp at time zone 'Europe/Paris')) then
      insert into private.sd_backfill (day, added) values (v_d, 0);
      v_done := v_done + 1;
      continue;
    end if;
    select coalesce(sum(x.n), 0) into v_old from private.sd_roll x where x.day = v_d and x.k = 'm3.n';
    create temporary table sd_bk0 on commit drop as select * from private.sd_roll where day = v_d;
    create temporary table sd_bka on commit drop as select * from private.sd_act where day = v_d;
    create temporary table sd_bkm on commit drop as select * from private.sd_mark where day = v_d;
    perform private.sd_roll_day(v_d);
    select coalesce(sum(x.n), 0) into v_new from private.sd_roll x where x.day = v_d and x.k = 'm3.n';
    delete from private.sd_roll x where x.day = v_d and (v_new < v_old
      or coalesce(substring(x.k from '^m([0-9]+)')::int, 0) not between 51 and 78
      or exists (select 1 from pg_temp.sd_bk0 o where substring(o.k from '^m([0-9]+)') = substring(x.k from '^m([0-9]+)')));
    select count(*) into v_n from private.sd_roll x where x.day = v_d;
    insert into private.sd_roll select * from pg_temp.sd_bk0;
    delete from private.sd_act a where a.day = v_d;
    insert into private.sd_act select * from pg_temp.sd_bka;
    update private.sd_mark m set at = k.at, ms = k.ms, final = k.final from pg_temp.sd_bkm k where m.day = k.day;
    insert into private.sd_backfill (day, added, kept) values (v_d, v_n, v_new < v_old);
    drop table pg_temp.sd_bk0;
    drop table pg_temp.sd_bka;
    drop table pg_temp.sd_bkm;
    v_done := v_done + 1;
  end loop;
  if p_only is null and not exists (
    select 1 from private.sd_mark m
    where m.final and m.day < v_today and m.day > v_today - 399
      and not exists (select 1 from private.sd_backfill b where b.day = m.day)
  ) then
    insert into private.once_done (id) values ('2026-12-07 data view new measures backfill') on conflict (id) do nothing;
  end if;
  return v_done;
end;
$$;
revoke all on function private.sd_backfill_run(interval, date) from public, anon, authenticated;

do $$
begin
  perform private.sd_backfill_run(interval '20 seconds', null);
end;
$$;

-- 2026-12-08 stats: calls in the Data view (gp-board/stats_new.md N30, N54, N55, N56): one summary event per call, sent by the
-- browser of a player who allows statistics when the call ends (counts of buttons used, connection route, time to connect)
insert into private.an_events (event) select unnest(array['call_sum']) on conflict (event) do nothing;

-- ============================================================================
-- 2026-12-08 together: friends board on each game, "Who wants to play?", challenge a friend and send a game (chat card kind 'game')
-- ============================================================================
create or replace function private.tg_need(p_name text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if to_regprocedure('private.feature_need(text)') is not null then
    execute 'select private.feature_need($1)' using p_name;
  end if;
end;
$$;

create or replace function private.tg_on(p_name text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v boolean;
begin
  if to_regprocedure('private.feature_on(text)') is null then
    return true;
  end if;
  execute 'select private.feature_on($1)' into v using p_name;
  return coalesce(v, true);
end;
$$;

create table if not exists private.tg_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  records boolean not null default true,
  invites text not null default 'friends',
  updated_at timestamptz not null default now()
);
alter table private.tg_prefs drop constraint if exists tg_prefs_invites_check;
alter table private.tg_prefs add constraint tg_prefs_invites_check check (invites in ('friends', 'nobody'));
alter table private.tg_prefs enable row level security;
revoke all on table private.tg_prefs from public, anon, authenticated;

alter table public.game_stats add column if not exists best_at timestamptz;

create or replace function private.tg_best_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.best_score is null then
    new.best_at := null;
  elsif tg_op = 'INSERT' or new.best_score is distinct from old.best_score then
    new.best_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists game_stats_best_at on public.game_stats;
create trigger game_stats_best_at before insert or update on public.game_stats
  for each row execute function private.tg_best_at();

create or replace function private.tg_sees(p_from uuid, p_to uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_from is not null and p_to is not null and p_from <> p_to
    and exists (select 1 from public.friends f where f.user_id = p_to and f.friend_id = p_from)
    and not private.blocked_between(p_from, p_to)
    and not exists (select 1 from public.profiles p where p.id = p_from and p.locked)
    and coalesce((select x.invites from private.tg_prefs x where x.user_id = p_to), 'friends') = 'friends';
$$;

create or replace function public.tg_hello()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_p private.tg_prefs%rowtype;
begin
  select * into v_p from private.tg_prefs x where x.user_id = v_me;
  return jsonb_build_object('records', coalesce(v_p.records, true), 'invites', coalesce(v_p.invites, 'friends'), 'set', v_p.user_id is not null);
end;
$$;

create or replace function public.tg_pref_set(p_records boolean default null, p_invites text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if p_invites is not null and p_invites not in ('friends', 'nobody') then
    raise exception 'Bad choice' using errcode = '22023';
  end if;
  perform private.rate_check('tg_pref', 30, interval '1 minute');
  insert into private.tg_prefs as x (user_id, records, invites) values (v_me, coalesce(p_records, true), coalesce(p_invites, 'friends'))
  on conflict (user_id) do update set records = coalesce(p_records, x.records), invites = coalesce(p_invites, x.invites), updated_at = now();
  return public.tg_hello();
end;
$$;

create or replace function public.friends_bests(p_game text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_rows jsonb;
begin
  perform private.tg_need('friendsboard');
  if coalesce(p_game, '') !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    raise exception 'Bad game' using errcode = '22023';
  end if;
  perform private.rate_check('tg_board', 60, interval '1 minute');
  select coalesce(jsonb_agg(jsonb_build_object('id', s.user_id, 'u', p.username, 'n', coalesce(nullif(p.display_name, ''), p.username), 'b', s.best_score, 'lo', s.best_better = 'low', 'at', s.best_at, 'me', s.user_id = v_me)), '[]'::jsonb)
    into v_rows
    from public.game_stats s
    join public.profiles p on p.id = s.user_id
   where s.game_id = p_game and s.best_score is not null
     and (s.user_id = v_me
       or (exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = s.user_id)
         and not private.blocked_between(v_me, s.user_id)
         and not coalesce(p.locked, false)
         and coalesce((select x.records from private.tg_prefs x where x.user_id = s.user_id), true)));
  return jsonb_build_object('rows', v_rows, 'scored', exists (select 1 from public.game_stats s where s.game_id = p_game and s.best_score is not null));
end;
$$;

create table if not exists private.play_calls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  game_id text not null,
  seats integer not null default 2,
  created_at timestamptz not null default now(),
  ends_at timestamptz not null default now() + interval '15 minutes',
  closed_at timestamptz
);
alter table private.play_calls drop constraint if exists play_calls_game_check;
alter table private.play_calls add constraint play_calls_game_check check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table private.play_calls drop constraint if exists play_calls_seats_check;
alter table private.play_calls add constraint play_calls_seats_check check (seats between 2 and 16);
create index if not exists play_calls_user_idx on private.play_calls (user_id, created_at desc);
create index if not exists play_calls_open_idx on private.play_calls (ends_at) where closed_at is null;
alter table private.play_calls enable row level security;
revoke all on table private.play_calls from public, anon, authenticated;

create table if not exists private.play_call_joins (
  call_id uuid not null references private.play_calls (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (call_id, user_id)
);
create index if not exists play_call_joins_user_idx on private.play_call_joins (user_id);
alter table private.play_call_joins enable row level security;
revoke all on table private.play_call_joins from public, anon, authenticated;

create or replace function public.play_call_open(p_game text, p_seats integer default 2)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_n integer;
  v_old timestamptz;
  v_id uuid;
  v_ends timestamptz;
  v_to uuid[];
  v_on integer;
begin
  perform private.tg_need('playcall');
  if coalesce(p_game, '') !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    raise exception 'Bad game' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('play_call:' || v_me::text, 0));
  if not private.is_staff(v_me) then
    select count(*), min(c.created_at) into v_n, v_old from private.play_calls c where c.user_id = v_me and c.created_at > now() - interval '1 hour';
    if v_n >= 5 then
      raise exception 'rate_limited' using errcode = 'PT429', detail = 'playcall', hint = 'retry_after=' || greatest(1, ceil(extract(epoch from (v_old + interval '1 hour' - now()))))::integer;
    end if;
  end if;
  update private.play_calls set closed_at = now() where user_id = v_me and closed_at is null;
  insert into private.play_calls (user_id, game_id, seats) values (v_me, p_game, least(greatest(coalesce(p_seats, 2), 2), 16)) returning id, ends_at into v_id, v_ends;
  select coalesce(array_agg(f.friend_id), '{}'::uuid[]) into v_to from public.friends f where f.user_id = v_me and private.tg_sees(v_me, f.friend_id);
  select count(*) into v_on from private.presence_now n where n.user_id = any (v_to) and n.at > now() - interval '100 seconds' and not n.hidden;
  perform private.chat_nudge(v_to || v_me, jsonb_build_object('t', 'tg', 'k', 'pc'));
  if random() < 0.05 then
    delete from private.play_calls where created_at < now() - interval '2 days';
  end if;
  return jsonb_build_object('id', v_id, 'ends', v_ends, 'on', v_on);
end;
$$;

create or replace function public.play_call_list()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if not private.tg_on('playcall') then
    return '[]'::jsonb;
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'from', x.user_id, 'u', p.username, 'n', coalesce(nullif(p.display_name, ''), p.username), 'g', x.game_id, 'seats', x.seats, 'at', x.created_at, 'ends', x.ends_at,
      'mine', x.user_id = v_me, 'in', x.joined, 'k', x.k,
      'who', case when x.user_id = v_me then coalesce((select jsonb_agg(jsonb_build_object('id', j.user_id, 'u', q.username, 'n', coalesce(nullif(q.display_name, ''), q.username)) order by j.at)
        from private.play_call_joins j join public.profiles q on q.id = j.user_id where j.call_id = x.id and not private.blocked_between(v_me, j.user_id)), '[]'::jsonb) end) order by x.created_at desc)
    from (select c.*, (select count(*) from private.play_call_joins j where j.call_id = c.id) as k,
            exists (select 1 from private.play_call_joins j where j.call_id = c.id and j.user_id = v_me) as joined
          from private.play_calls c where c.closed_at is null and c.ends_at > now()) x
    join public.profiles p on p.id = x.user_id
   where x.user_id = v_me or (private.tg_sees(x.user_id, v_me) and (x.joined or x.k < x.seats - 1))), '[]'::jsonb);
end;
$$;

create or replace function public.play_call_join(p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_c private.play_calls%rowtype;
  v_k integer;
begin
  perform private.tg_need('playcall');
  perform private.rate_check('playcall_join', 20, interval '1 hour');
  select * into v_c from private.play_calls c where c.id = p_id for update;
  if not found or not private.tg_sees(v_c.user_id, v_me) then
    raise exception 'no_call' using errcode = '42501';
  end if;
  if v_c.closed_at is not null or v_c.ends_at <= now() then
    raise exception 'call_over' using errcode = '22023';
  end if;
  if exists (select 1 from private.play_call_joins j where j.call_id = p_id and j.user_id = v_me) then
    perform private.chat_nudge(array[v_c.user_id], jsonb_build_object('t', 'tg', 'k', 'pj', 'i', p_id));
    return jsonb_build_object('from', v_c.user_id, 'g', v_c.game_id, 'again', true);
  end if;
  select count(*) into v_k from private.play_call_joins j where j.call_id = p_id;
  if v_k >= v_c.seats - 1 then
    raise exception 'call_full' using errcode = '22023';
  end if;
  insert into private.play_call_joins (call_id, user_id) values (p_id, v_me);
  perform private.chat_nudge(array[v_c.user_id], jsonb_build_object('t', 'tg', 'k', 'pj', 'i', p_id));
  return jsonb_build_object('from', v_c.user_id, 'g', v_c.game_id);
end;
$$;

create or replace function public.play_call_close(p_id uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_c private.play_calls%rowtype;
  v_to uuid[];
begin
  select * into v_c from private.play_calls c where c.id = p_id for update;
  if not found or (v_c.user_id <> v_me and not private.is_staff(v_me)) then
    raise exception 'no_call' using errcode = '42501';
  end if;
  if v_c.closed_at is not null then
    return false;
  end if;
  update private.play_calls set closed_at = now() where id = p_id;
  select coalesce(array_agg(f.friend_id), '{}'::uuid[]) into v_to from public.friends f where f.user_id = v_c.user_id and private.tg_sees(v_c.user_id, f.friend_id);
  perform private.chat_nudge(v_to || v_c.user_id, jsonb_build_object('t', 'tg', 'k', 'pc'));
  return true;
end;
$$;

create table if not exists private.challenges (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  conv uuid not null,
  game_id text not null,
  score double precision not null,
  lo boolean not null default false,
  created_at timestamptz not null default now(),
  ends_at timestamptz not null default now() + interval '7 days'
);
alter table private.challenges drop constraint if exists challenges_kind_check;
alter table private.challenges add constraint challenges_kind_check check (kind in ('dm', 'group'));
alter table private.challenges drop constraint if exists challenges_game_check;
alter table private.challenges add constraint challenges_game_check check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table private.challenges drop constraint if exists challenges_score_check;
alter table private.challenges add constraint challenges_score_check check (score > 0 and score < 1e15);
create index if not exists challenges_from_idx on private.challenges (from_id, created_at desc);
create index if not exists challenges_conv_idx on private.challenges (conv);
alter table private.challenges enable row level security;
revoke all on table private.challenges from public, anon, authenticated;

create table if not exists private.challenge_results (
  challenge_id uuid not null references private.challenges (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  best double precision,
  tries integer not null default 0,
  first_at timestamptz not null default now(),
  best_at timestamptz,
  primary key (challenge_id, user_id)
);
create index if not exists challenge_results_user_idx on private.challenge_results (user_id);
alter table private.challenge_results enable row level security;
revoke all on table private.challenge_results from public, anon, authenticated;

create index if not exists dms_game_card_idx on public.dms ((meta ->> 'c')) where kind = 'game';

create or replace function private.tg_card(p_me uuid, p_kind text, p_id uuid, p_meta jsonb, out meta jsonb, out body text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_g text := coalesce(p_meta ->> 'g', '');
  v_s double precision;
  v_lo boolean := coalesce(p_meta -> 'lo' = 'true'::jsonb, false);
  v_c uuid;
  v_n integer;
  v_old timestamptz;
begin
  if v_g !~ '^[a-z0-9][a-z0-9-]{0,39}$' then
    raise exception 'Bad game' using errcode = '22023';
  end if;
  if p_meta ? 's' then
    perform private.tg_need('challenge');
    if jsonb_typeof(p_meta -> 's') <> 'number' then
      raise exception 'Bad score' using errcode = '22023';
    end if;
    v_s := (p_meta ->> 's')::double precision;
    if not (v_s > 0 and v_s < 1e15) then
      raise exception 'Bad score' using errcode = '22023';
    end if;
    perform private.rate_check('challenge', 1, interval '3 seconds');
    if not private.is_staff(p_me) then
      select count(*), min(c.created_at) into v_n, v_old from private.challenges c where c.from_id = p_me and c.created_at > now() - interval '1 day';
      if v_n >= 30 then
        raise exception 'rate_limited' using errcode = 'PT429', detail = 'challenge_d', hint = 'retry_after=' || greatest(1, ceil(extract(epoch from (v_old + interval '1 day' - now()))))::integer;
      end if;
    end if;
    insert into private.challenges (from_id, kind, conv, game_id, score, lo) values (p_me, p_kind, p_id, v_g, v_s, v_lo) returning id into v_c;
    meta := jsonb_build_object('g', v_g, 's', v_s, 'lo', v_lo, 'c', v_c);
    body := 'Challenge: ' || v_g || ' · ' || v_s::text;
    if random() < 0.05 then
      delete from private.challenges where ends_at < now() - interval '30 days';
    end if;
  else
    perform private.tg_need('sendgame');
    perform private.rate_check('tg_card', 10, interval '1 minute');
    perform private.rate_check('tg_card_d', 150, interval '1 day');
    meta := jsonb_build_object('g', v_g);
    body := 'Game: ' || v_g;
  end if;
end;
$$;

create or replace function private.tg_ch_ok(p_c private.challenges, p_me uuid, p_play boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.dms d where d.kind = 'game' and d.meta ->> 'c' = p_c.id::text and d.deleted_at is null)
    and (case
      when p_c.from_id = p_me then not p_play
      when p_c.kind = 'dm' then p_c.conv = p_me and (case when p_play then private.chat_in('dm', p_c.from_id, p_me) else not private.blocked_between(p_c.from_id, p_me) end)
      else private.chat_in('group', p_c.conv, p_me) and not private.blocked_between(p_c.from_id, p_me)
    end);
$$;

create or replace function private.tg_ch_json(p_c private.challenges, p_me uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', p_c.id, 'from', p_c.from_id, 'g', p_c.game_id, 's', p_c.score, 'lo', p_c.lo, 'ends', p_c.ends_at, 'over', p_c.ends_at <= now(), 'k', p_c.kind, 'cv', p_c.conv,
    'res', coalesce((select jsonb_agg(jsonb_build_object('id', r.user_id, 'u', p.username, 'n', coalesce(nullif(p.display_name, ''), p.username), 'b', r.best, 't', r.tries, 'at', r.best_at) order by r.best_at, r.user_id)
      from private.challenge_results r join public.profiles p on p.id = r.user_id
      where r.challenge_id = p_c.id and r.best is not null and (r.user_id = p_me or not private.blocked_between(p_me, r.user_id))), '[]'::jsonb),
    'mine', (select jsonb_build_object('b', r.best, 't', r.tries) from private.challenge_results r where r.challenge_id = p_c.id and r.user_id = p_me));
$$;

create or replace function public.challenge_get(p_ids uuid[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
begin
  if p_ids is null or cardinality(p_ids) > 50 then
    raise exception 'Bad list' using errcode = '22023';
  end if;
  perform private.rate_check('tg_chget', 120, interval '1 minute');
  return coalesce((select jsonb_agg(private.tg_ch_json(c, v_me)) from private.challenges c where c.id = any (p_ids) and private.tg_ch_ok(c, v_me)), '[]'::jsonb);
end;
$$;

create or replace function public.challenge_result(p_id uuid, p_score double precision)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_user();
  v_c private.challenges%rowtype;
  v_r private.challenge_results%rowtype;
  v_up boolean;
begin
  perform private.tg_need('challenge');
  select * into v_c from private.challenges c where c.id = p_id;
  if not found or not private.tg_ch_ok(v_c, v_me, true) then
    raise exception 'no_challenge' using errcode = '42501';
  end if;
  if v_c.ends_at <= now() then
    raise exception 'challenge_over' using errcode = '22023';
  end if;
  if p_score is null or p_score = 'NaN'::double precision or not (p_score > 0 and p_score < 1e15) then
    raise exception 'Bad score' using errcode = '22023';
  end if;
  perform private.rate_check('ch_result', 30, interval '1 minute');
  insert into private.challenge_results (challenge_id, user_id) values (p_id, v_me) on conflict do nothing;
  select * into v_r from private.challenge_results r where r.challenge_id = p_id and r.user_id = v_me for update;
  if v_r.tries >= 3 then
    return private.tg_ch_json(v_c, v_me) || jsonb_build_object('max', true);
  end if;
  v_up := v_r.best is null or (case when v_c.lo then p_score < v_r.best else p_score > v_r.best end);
  update private.challenge_results set tries = tries + 1, best = case when v_up then p_score else best end, best_at = case when v_up then now() else best_at end
    where challenge_id = p_id and user_id = v_me;
  if v_up then
    perform private.chat_nudge(array[v_c.from_id, v_me], jsonb_build_object('t', 'tg', 'k', 'ch', 'i', p_id));
  end if;
  return private.tg_ch_json(v_c, v_me);
end;
$$;

create or replace function private.tg_export(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'records_shown_to_friends', coalesce((select x.records from private.tg_prefs x where x.user_id = p_uid), true),
    'party_invites_from', coalesce((select x.invites from private.tg_prefs x where x.user_id = p_uid), 'friends'),
    'who_wants_to_play_calls', coalesce((select jsonb_agg(jsonb_build_object('game', c.game_id, 'seats', c.seats, 'created_at', c.created_at, 'ends_at', c.ends_at, 'closed_at', c.closed_at,
        'joined_by', (select jsonb_agg(p.username order by j.at) from private.play_call_joins j join public.profiles p on p.id = j.user_id where j.call_id = c.id)) order by c.created_at)
      from private.play_calls c where c.user_id = p_uid), '[]'::jsonb),
    'who_wants_to_play_joined', coalesce((select jsonb_agg(jsonb_build_object('from', p.username, 'game', c.game_id, 'at', j.at) order by j.at)
      from private.play_call_joins j join private.play_calls c on c.id = j.call_id left join public.profiles p on p.id = c.user_id where j.user_id = p_uid), '[]'::jsonb),
    'challenges_sent', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'game', c.game_id, 'score', c.score, 'lower_is_better', c.lo,
        'to', case when c.kind = 'dm' then (select p.username from public.profiles p where p.id = c.conv) end, 'group', case when c.kind = 'group' then c.conv end,
        'created_at', c.created_at, 'ends_at', c.ends_at) order by c.created_at) from private.challenges c where c.from_id = p_uid), '[]'::jsonb),
    'challenge_results', coalesce((select jsonb_agg(jsonb_build_object('challenge', r.challenge_id, 'game', c.game_id, 'best', r.best, 'tries', r.tries, 'first_at', r.first_at, 'best_at', r.best_at) order by r.first_at)
      from private.challenge_results r join private.challenges c on c.id = r.challenge_id where r.user_id = p_uid), '[]'::jsonb));
$$;

create or replace function private.tg_forget(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  delete from private.challenge_results where user_id = p_uid;
  delete from private.challenges where from_id = p_uid or (kind = 'dm' and conv = p_uid);
  delete from private.play_call_joins where user_id = p_uid;
  delete from private.play_calls where user_id = p_uid;
  delete from private.tg_prefs where user_id = p_uid;
end;
$$;

revoke all on function private.tg_need(text) from public, anon, authenticated;
revoke all on function private.tg_on(text) from public, anon, authenticated;
revoke all on function private.tg_best_at() from public, anon, authenticated;
revoke all on function private.tg_sees(uuid, uuid) from public, anon, authenticated;
revoke all on function private.tg_card(uuid, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function private.tg_ch_ok(private.challenges, uuid, boolean) from public, anon, authenticated;
revoke all on function private.tg_ch_json(private.challenges, uuid) from public, anon, authenticated;
revoke all on function private.tg_export(uuid) from public, anon, authenticated;
revoke all on function private.tg_forget(uuid) from public, anon, authenticated;
revoke all on function public.tg_hello() from public, anon, authenticated;
revoke all on function public.tg_pref_set(boolean, text) from public, anon, authenticated;
revoke all on function public.friends_bests(text) from public, anon, authenticated;
revoke all on function public.play_call_open(text, integer) from public, anon, authenticated;
revoke all on function public.play_call_list() from public, anon, authenticated;
revoke all on function public.play_call_join(uuid) from public, anon, authenticated;
revoke all on function public.play_call_close(uuid) from public, anon, authenticated;
revoke all on function public.challenge_get(uuid[]) from public, anon, authenticated;
revoke all on function public.challenge_result(uuid, double precision) from public, anon, authenticated;
grant execute on function public.tg_hello() to authenticated;
grant execute on function public.tg_pref_set(boolean, text) to authenticated;
grant execute on function public.friends_bests(text) to authenticated;
grant execute on function public.play_call_open(text, integer) to authenticated;
grant execute on function public.play_call_list() to authenticated;
grant execute on function public.play_call_join(uuid) to authenticated;
grant execute on function public.play_call_close(uuid) to authenticated;
grant execute on function public.challenge_get(uuid[]) to authenticated;
grant execute on function public.challenge_result(uuid, double precision) to authenticated;
notify pgrst, 'reload schema';

-- 2026-12-08 home: real "Popular now", what players think of each game, gentle streak days
create or replace function private.home_on(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v boolean := true;
begin
  if to_regprocedure('private.feature_on(text)') is not null then
    execute 'select private.feature_on($1)' into v using p_name;
  end if;
  return coalesce(v, true);
end;
$$;

create table if not exists private.home_cache (
  k text primary key,
  at timestamptz not null default now(),
  data jsonb not null default '[]'::jsonb
);
alter table private.home_cache enable row level security;
revoke all on table private.home_cache from public, anon, authenticated;

create table if not exists private.home_likes_hidden (
  game_id text primary key,
  hidden_by uuid references auth.users (id) on delete set null,
  at timestamptz not null default now()
);
alter table private.home_likes_hidden drop constraint if exists home_likes_hidden_game_check;
alter table private.home_likes_hidden add constraint home_likes_hidden_game_check check (game_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table private.home_likes_hidden enable row level security;
revoke all on table private.home_likes_hidden from public, anon, authenticated;

create table if not exists public.play_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
alter table public.play_days enable row level security;
revoke all on public.play_days from public, anon, authenticated;
grant all on public.play_days to service_role;

create or replace function private.home_popular_calc()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with p as (
    select s.game_id, 'u:' || s.user_id::text as who
      from public.game_stats s
      where s.last_played >= now() - interval '7 days' and s.plays > 0 and private.an_level(s.user_id) = 0
    union
    select e.game_id, coalesce('u:' || l.user_id::text, 'v:' || e.visitor_id)
      from public.analytics_events e
      left join private.an_link l on l.k = 'v:' || e.visitor_id
      where e.event = 'game_play' and e.created_at >= now() - interval '7 days' and e.user_id is null and e.skip = 0
        and e.visitor_id is not null and e.game_id is not null and (l.user_id is null or private.an_level(l.user_id) = 0)
  )
  select coalesce(jsonb_agg(t.game_id order by t.n desc, t.game_id), '[]'::jsonb)
    from (select p.game_id, count(distinct p.who) as n from p group by p.game_id having count(distinct p.who) >= 3 order by 2 desc, 1 limit 18) t;
$$;

create or replace function private.home_likes_calc()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('g', t.game_id, 'pct', round(100.0 * t.up / t.n)::integer, 'n', t.n,
      'w', round(((t.up::numeric / t.n + 1.9208 / t.n - 1.96 * sqrt((t.up::numeric / t.n * (1 - t.up::numeric / t.n) + 0.9604 / t.n) / t.n)) / (1 + 3.8416 / t.n))::numeric, 4),
      'h', exists (select 1 from private.home_likes_hidden h where h.game_id = t.game_id)) order by t.game_id), '[]'::jsonb)
    from (select v.game_id, count(*) as n, count(*) filter (where v.vote = 1) as up
      from public.game_votes v
      join public.game_stats s on s.user_id = v.user_id and s.game_id = v.game_id
      where v.user_id is not null and s.plays > 0 and s.seconds_played >= 30 and private.an_level(v.user_id) = 0
      group by v.game_id having count(*) >= 20) t;
$$;

create or replace function private.home_refresh(p_k text, p_force boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v jsonb;
  v_at timestamptz;
begin
  select c.data, c.at into v, v_at from private.home_cache c where c.k = p_k;
  if p_force or v_at is null or v_at < now() - interval '1 hour' then
    if p_force or pg_try_advisory_xact_lock(hashtextextended('home_cache:' || p_k, 0)) then
      v := case p_k when 'popular' then private.home_popular_calc() when 'likes' then private.home_likes_calc() end;
      insert into private.home_cache as c (k, at, data) values (p_k, now(), coalesce(v, '[]'::jsonb))
        on conflict (k) do update set at = excluded.at, data = excluded.data;
    end if;
  end if;
  return coalesce(v, '[]'::jsonb);
end;
$$;

create or replace function public.popular_games()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.home_on('popular') then
    return null;
  end if;
  return private.home_refresh('popular');
end;
$$;

create or replace function public.game_likes()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v jsonb;
  v_staff boolean := auth.uid() is not null and private.is_staff(auth.uid());
begin
  if not private.home_on('likes') then
    return '[]'::jsonb;
  end if;
  v := private.home_refresh('likes');
  return coalesce((select jsonb_agg(case when v_staff then x else x - 'h' end order by x ->> 'g')
    from jsonb_array_elements(v) x where v_staff or not coalesce((x ->> 'h')::boolean, false)), '[]'::jsonb);
end;
$$;

create or replace function public.likes_hide(p_game text, p_hide boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not private.is_staff(v_uid) then
    raise exception 'Staff only' using errcode = '42501';
  end if;
  if p_game is null or p_game !~ '^[a-z0-9][a-z0-9-]{0,39}$' or p_hide is null then
    raise exception 'Bad game' using errcode = '22023';
  end if;
  if p_hide then
    insert into private.home_likes_hidden (game_id, hidden_by) values (p_game, v_uid) on conflict (game_id) do nothing;
  else
    delete from private.home_likes_hidden where game_id = p_game;
  end if;
  perform private.admin_log(case when p_hide then 'likes_hide' else 'likes_show' end, null, jsonb_build_object('game', p_game));
  perform private.home_refresh('likes', true);
  return public.game_likes();
end;
$$;

create or replace function public.play_days_sync(p_days text[] default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_max date := (now() at time zone 'Europe/Paris')::date + 1;
  v_min date;
  v_d date;
  v_s text;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.home_on('streak') then
    return null;
  end if;
  if p_days is not null and cardinality(p_days) > 0 then
    if cardinality(p_days) > 400 then
      raise exception 'Bad days' using errcode = '22023';
    end if;
    perform private.rate_check('play_days', 30, interval '1 hour');
    select greatest((u.created_at at time zone 'Europe/Paris')::date - 1, v_max - 401) into v_min from auth.users u where u.id = v_uid;
    foreach v_s in array p_days loop
      continue when v_s is null or v_s !~ '^\d{4}-\d{2}-\d{2}$';
      begin
        v_d := v_s::date;
      exception when others then
        continue;
      end;
      if v_d between v_min and v_max then
        insert into public.play_days (user_id, day) values (v_uid, v_d) on conflict do nothing;
      end if;
    end loop;
    delete from public.play_days where user_id = v_uid and day < v_max - 401;
  end if;
  return coalesce((select jsonb_agg(to_char(d.day, 'YYYY-MM-DD') order by d.day) from public.play_days d where d.user_id = v_uid and d.day >= v_max - 401), '[]'::jsonb);
end;
$$;

create or replace function private.home_export(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'play_days', coalesce((select jsonb_agg(to_char(d.day, 'YYYY-MM-DD') order by d.day) from public.play_days d where d.user_id = p_uid), '[]'::jsonb),
    'game_votes', coalesce((select jsonb_agg(jsonb_build_object('game', v.game_id, 'vote', case when v.vote > 0 then 'like' else 'not for me' end, 'at', v.created_at) order by v.created_at) from public.game_votes v where v.user_id = p_uid), '[]'::jsonb));
$$;

create or replace function private.home_forget(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  delete from public.play_days where user_id = p_uid;
  update private.home_likes_hidden set hidden_by = null where hidden_by = p_uid;
end;
$$;

revoke all on function private.home_on(text) from public, anon, authenticated;
revoke all on function private.home_popular_calc() from public, anon, authenticated;
revoke all on function private.home_likes_calc() from public, anon, authenticated;
revoke all on function private.home_refresh(text, boolean) from public, anon, authenticated;
revoke all on function private.home_export(uuid) from public, anon, authenticated;
revoke all on function private.home_forget(uuid) from public, anon, authenticated;
revoke all on function public.popular_games() from public, anon, authenticated;
revoke all on function public.game_likes() from public, anon, authenticated;
revoke all on function public.likes_hide(text, boolean) from public, anon, authenticated;
revoke all on function public.play_days_sync(text[]) from public, anon, authenticated;
grant execute on function public.popular_games() to anon, authenticated;
grant execute on function public.game_likes() to anon, authenticated;
grant execute on function public.likes_hide(text, boolean) to authenticated;
grant execute on function public.play_days_sync(text[]) to authenticated;
notify pgrst, 'reload schema';

-- 2026-12-07 profile: who can find you (exact username only, "Find me by username" on by default) and friend codes
create table if not exists private.friend_find (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text unique check (code is null or code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  code_at timestamptz,
  find_me boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table private.friend_find enable row level security;
revoke all on private.friend_find from public, anon, authenticated;
grant all on private.friend_find to service_role;

create or replace function private.pf_on(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_on boolean := true;
begin
  if to_regprocedure('private.feature_on(text)') is not null then
    execute 'select private.feature_on($1)' into v_on using p_name;
  end if;
  return coalesce(v_on, true);
end;
$$;

create or replace function private.pf_need(p_name text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if to_regprocedure('private.feature_need(text)') is not null then
    execute 'select private.feature_need($1)' using p_name;
  end if;
end;
$$;

create or replace function private.find_me(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select f.find_me from private.friend_find f where f.user_id = p_uid), true);
$$;

create or replace function private.friend_reachable(p_me uuid, p_to uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.find_me(p_to)
    or private.is_staff(p_me)
    or exists (select 1 from public.friends f where f.user_id = p_me and f.friend_id = p_to)
    or exists (select 1 from public.friend_requests r where r.status = 'pending' and ((r.from_id = p_me and r.to_id = p_to) or (r.from_id = p_to and r.to_id = p_me)));
$$;

create or replace function private.friend_code_new()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_b bytea;
  v_c text;
  i integer;
begin
  loop
    v_b := extensions.gen_random_bytes(8);
    v_c := '';
    for i in 0..7 loop
      v_c := v_c || substr(v_a, (get_byte(v_b, i) & 31) + 1, 1);
    end loop;
    exit when not exists (select 1 from private.friend_find f where f.code = v_c);
  end loop;
  return v_c;
end;
$$;

create or replace function private.friend_me()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles p where p.id = v_uid and p.locked) then
    raise exception 'Account locked' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

create or replace function public.friend_code_get()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.friend_me();
  r private.friend_find;
begin
  perform private.pf_need('friendcode');
  perform private.rate_check('friend_code_get', 60, interval '1 minute');
  select * into r from private.friend_find f where f.user_id = v_uid;
  if r.user_id is null or r.code is null then
    insert into private.friend_find as f (user_id, code, code_at) values (v_uid, private.friend_code_new(), now())
      on conflict (user_id) do update set code = excluded.code, code_at = excluded.code_at, updated_at = now() where f.code is null;
    select * into r from private.friend_find f where f.user_id = v_uid;
  end if;
  return jsonb_build_object('code', r.code, 'code_at', r.code_at, 'find_me', r.find_me);
end;
$$;

create or replace function public.friend_code_reset()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.friend_me();
  r private.friend_find;
begin
  perform private.pf_need('friendcode');
  perform private.rate_check('friend_code_reset', 5, interval '1 hour');
  perform private.rate_check('friend_code_reset_d', 12, interval '1 day');
  insert into private.friend_find as f (user_id, code, code_at) values (v_uid, private.friend_code_new(), now())
    on conflict (user_id) do update set code = excluded.code, code_at = now(), updated_at = now();
  select * into r from private.friend_find f where f.user_id = v_uid;
  return jsonb_build_object('code', r.code, 'code_at', r.code_at, 'find_me', r.find_me);
end;
$$;

create or replace function public.friend_find_set(p_on boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.friend_me();
  r private.friend_find;
begin
  if p_on is null then
    raise exception 'Choose on or off' using errcode = '22023';
  end if;
  if p_on then
    perform private.pf_need('findme');
  end if;
  perform private.rate_check('friend_find_set', 30, interval '1 hour');
  insert into private.friend_find as f (user_id, find_me) values (v_uid, p_on)
    on conflict (user_id) do update set find_me = excluded.find_me, updated_at = now();
  select * into r from private.friend_find f where f.user_id = v_uid;
  return jsonb_build_object('code', r.code, 'code_at', r.code_at, 'find_me', r.find_me);
end;
$$;

create or replace function private.friend_code_owner(p_code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_to uuid;
begin
  perform private.pf_need('friendcode');
  perform private.rate_check('friend_code_look', 10, interval '1 hour');
  perform private.rate_check('friend_code_look_d', 25, interval '1 day');
  if v_c !~ '^[A-HJ-NP-Z2-9]{8}$' then
    return null;
  end if;
  select f.user_id into v_to from private.friend_find f join public.profiles p on p.id = f.user_id
    where f.code = v_c and p.username is not null and not p.locked;
  if v_to is null or private.blocked_between(auth.uid(), v_to) then
    return null;
  end if;
  return v_to;
end;
$$;

create or replace function public.friend_by_code(p_code text)
returns table (id uuid, username text, display_name text, avatar_url text, created_at timestamptz, state text, request_id bigint)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.friend_me();
  v_to uuid := private.friend_code_owner(p_code);
begin
  if v_to is null then
    return;
  end if;
  return query
    select p.id, p.username, p.display_name, p.avatar_url, p.created_at,
      case when p.id = v_uid then 'self' when f.friend_id is not null then 'friend' when ri.id is not null then 'incoming' when ro.id is not null then 'outgoing' else 'none' end,
      coalesce(ri.id, ro.id)
    from public.profiles p
    left join public.friends f on f.user_id = v_uid and f.friend_id = p.id
    left join public.friend_requests ri on ri.from_id = p.id and ri.to_id = v_uid and ri.status = 'pending'
    left join public.friend_requests ro on ro.from_id = v_uid and ro.to_id = p.id and ro.status = 'pending'
    where p.id = v_to;
end;
$$;

create or replace function public.friend_code_add(p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.friend_me();
  v_to uuid;
begin
  perform private.rate_check('friend_code_add', 20, interval '1 hour');
  v_to := private.friend_code_owner(p_code);
  if v_to is null then
    return 'not_found';
  end if;
  return private.friend_ask(v_uid, v_to);
end;
$$;

revoke all on function private.find_me(uuid) from public, anon, authenticated;
revoke all on function private.friend_reachable(uuid, uuid) from public, anon, authenticated;
revoke all on function private.friend_code_new() from public, anon, authenticated;
revoke all on function private.friend_me() from public, anon, authenticated;
revoke all on function private.friend_ask(uuid, uuid) from public, anon, authenticated;
revoke all on function private.friend_code_owner(text) from public, anon, authenticated;
revoke all on function public.friend_code_get() from public, anon, authenticated;
revoke all on function public.friend_code_reset() from public, anon, authenticated;
revoke all on function public.friend_find_set(boolean) from public, anon, authenticated;
revoke all on function public.friend_by_code(text) from public, anon, authenticated;
revoke all on function public.friend_code_add(text) from public, anon, authenticated;
grant execute on function public.friend_code_get() to authenticated;
grant execute on function public.friend_code_reset() to authenticated;
grant execute on function public.friend_find_set(boolean) to authenticated;
grant execute on function public.friend_by_code(text) to authenticated;
grant execute on function public.friend_code_add(text) to authenticated;

-- 2026-12-07 profile: profile showcase (pinned games, favourite genre, chosen badges; friends only) and site-wide badges computed from existing tables
create table if not exists private.profile_showcase (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pins text[] not null default '{}',
  badges text[] not null default '{}',
  genre text,
  audience text not null default 'friends',
  updated_at timestamptz not null default now(),
  constraint profile_showcase_pins check (cardinality(pins) <= 3),
  constraint profile_showcase_badges check (cardinality(badges) <= 3),
  constraint profile_showcase_aud check (audience in ('friends', 'nobody')),
  constraint profile_showcase_genre check (genre is null or genre in ('Action', 'Arcade', 'Board', 'Brain', 'Puzzle', 'Racing', 'Runner', 'Skill', 'Sports', 'Strategy'))
);
alter table private.profile_showcase enable row level security;
revoke all on private.profile_showcase from public, anon, authenticated;
grant all on private.profile_showcase to service_role;

create table if not exists private.user_badges (
  user_id uuid not null references auth.users (id) on delete cascade,
  badge text not null check (badge ~ '^[a-z0-9_]{2,24}$'),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge)
);
alter table private.user_badges enable row level security;
revoke all on private.user_badges from public, anon, authenticated;
grant all on private.user_badges to service_role;

create or replace function private.badge_defs()
returns table (id text, k text, n numeric, ord integer)
language sql
immutable
set search_path = ''
as $$
  values ('first_game', 'tried', 1, 1), ('tried_10', 'tried', 10, 2), ('tried_25', 'tried', 25, 3), ('tried_50', 'tried', 50, 4), ('tried_100', 'tried', 100, 5),
    ('plays_100', 'plays', 100, 6), ('plays_500', 'plays', 500, 7), ('hours_10', 'hours', 10, 8), ('hours_50', 'hours', 50, 9), ('devoted', 'top_hours', 2, 10),
    ('records_10', 'records', 10, 11), ('records_50', 'records', 50, 12), ('first_friend', 'friends', 1, 13), ('friends_10', 'friends', 10, 14),
    ('first_party', 'parties', 1, 15), ('host_10', 'hosted', 10, 16), ('group_chat', 'groups', 1, 17), ('favs_5', 'favs', 5, 18), ('critic_10', 'votes', 10, 19),
    ('idea', 'ideas', 1, 20), ('year_one', 'days', 365, 21), ('class_2026', 'y2026', 1, 22), ('getting_started', 'welcome', 3, 23);
$$;

create or replace function private.badge_stats(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'tried', (select count(*) from public.game_stats s where s.user_id = p_uid and s.plays > 0),
    'plays', (select coalesce(sum(s.plays), 0) from public.game_stats s where s.user_id = p_uid),
    'hours', (select floor(coalesce(sum(s.seconds_played), 0) / 3600) from public.game_stats s where s.user_id = p_uid),
    'top_hours', (select floor(coalesce(max(s.seconds_played), 0) / 3600) from public.game_stats s where s.user_id = p_uid),
    'records', (select count(*) from public.game_stats s where s.user_id = p_uid and s.best_score is not null),
    'friends', (select count(*) from public.friends f where f.user_id = p_uid),
    'parties', (select count(*) from (select x.game, x.code from private.party_seen x where x.uid = p_uid union select y.game, y.code from private.parties y where y.host = p_uid) z),
    'hosted', (select count(*) from private.parties y where y.host = p_uid),
    'groups', (select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id where m.user_id = p_uid and g.deleted_at is null),
    'favs', (select count(*) from public.favourites v where v.user_id = p_uid),
    'votes', (select count(distinct v.game_id) from public.game_votes v where v.user_id = p_uid),
    'ideas', (select count(*) from public.ideas i where i.user_id = p_uid),
    'days', (select floor(extract(epoch from now() - u.created_at) / 86400) from auth.users u where u.id = p_uid),
    'y2026', (select case when extract(year from u.created_at at time zone 'Europe/Paris') = 2026 then 1 else 0 end from auth.users u where u.id = p_uid),
    'welcome', (select (case when (select count(*) from public.game_stats s where s.user_id = p_uid and s.plays > 0) >= 3 then 1 else 0 end)
      + (case when exists (select 1 from public.game_stats s where s.user_id = p_uid and s.plays > 0 and s.game_id in ('word-guess', 'connections', 'crossword', 'spelling-bee', 'word-search', 'wavelength', 'trivia-crack', 'globe-guess', 'wiki-race', 'brick-bros')) then 1 else 0 end)
      + (case when exists (select 1 from public.friends f where f.user_id = p_uid) then 1 else 0 end))
  );
$$;

create or replace function private.badges_update(p_uid uuid)
returns text[]
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_st jsonb := private.badge_stats(p_uid);
  v_new text[];
begin
  with ins as (
    insert into private.user_badges (user_id, badge)
      select p_uid, d.id from private.badge_defs() d where coalesce((v_st ->> d.k)::numeric, 0) >= d.n
      on conflict do nothing
      returning badge
  )
  select coalesce(array_agg(badge), '{}') into v_new from ins;
  return v_new;
end;
$$;

create or replace function public.badges_mine()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.friend_me();
  v_new text[];
begin
  perform private.pf_need('badges');
  perform private.rate_check('badges', 30, interval '1 minute');
  v_new := private.badges_update(v_me);
  return jsonb_build_object(
    'stats', private.badge_stats(v_me),
    'earned', coalesce((select jsonb_agg(jsonb_build_object('id', b.badge, 'at', b.earned_at) order by b.earned_at, d.ord) from private.user_badges b join private.badge_defs() d on d.id = b.badge where b.user_id = v_me), '[]'::jsonb),
    'fresh', to_jsonb(v_new),
    'shown', coalesce((select to_jsonb(s.badges) from private.profile_showcase s where s.user_id = v_me), '[]'::jsonb)
  );
end;
$$;

create or replace function public.profile_showcase(p_uid uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.friend_me();
  v_uid uuid := coalesce(p_uid, v_me);
  v_staff boolean := private.is_staff(v_me);
  s private.profile_showcase;
  v_b jsonb;
begin
  perform private.pf_need('showcase');
  if v_uid <> v_me and not v_staff then
    if private.blocked_between(v_me, v_uid) or not exists (select 1 from public.friends f where f.user_id = v_me and f.friend_id = v_uid)
      or exists (select 1 from public.profiles p where p.id = v_uid and p.locked) then
      return null;
    end if;
    perform private.rate_check('showcase_get', 60, interval '1 minute');
    perform private.rate_check('showcase_get_h', 600, interval '1 hour');
  end if;
  select * into s from private.profile_showcase x where x.user_id = v_uid;
  if v_uid <> v_me and not v_staff and coalesce(s.audience, 'friends') = 'nobody' then
    return jsonb_build_object('shown', false);
  end if;
  select coalesce(jsonb_agg(z.badge order by z.o), '[]'::jsonb) into v_b from (
    select b.badge, array_position(s.badges, b.badge) o from private.user_badges b where b.user_id = v_uid and b.badge = any (coalesce(s.badges, '{}'))
  ) z;
  if v_b = '[]'::jsonb then
    select coalesce(jsonb_agg(z.badge order by z.earned_at desc), '[]'::jsonb) into v_b from (select b.badge, b.earned_at from private.user_badges b where b.user_id = v_uid order by b.earned_at desc limit 3) z;
  end if;
  if not private.pf_on('badges') then
    v_b := '[]'::jsonb;
  end if;
  return jsonb_build_object(
    'shown', true,
    'audience', coalesce(s.audience, 'friends'),
    'pins', coalesce(to_jsonb(s.pins), '[]'::jsonb),
    'genre', s.genre,
    'badges', v_b,
    'badge_n', (select count(*) from private.user_badges b where b.user_id = v_uid),
    'tried', (select count(*) from public.game_stats g where g.user_id = v_uid and g.plays > 0),
    'since', (select p.created_at from public.profiles p where p.id = v_uid)
  );
end;
$$;

create or replace function public.profile_showcase_set(p_pins text[] default null, p_badges text[] default null, p_audience text default null, p_genre text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.friend_me();
  v_p text[];
  v_b text[];
begin
  perform private.pf_need('showcase');
  perform private.rate_check('showcase_set', 60, interval '1 hour');
  if p_pins is not null then
    select coalesce(array_agg(x order by o), '{}') into v_p from (select distinct on (x) x, o from unnest(p_pins) with ordinality t (x, o) order by x, o) d;
    if cardinality(v_p) > 3 then
      raise exception 'Pin up to 3 games' using errcode = '22023', hint = 'too_many';
    end if;
    if exists (select 1 from unnest(v_p) x where x !~ '^[a-z0-9][a-z0-9-]{0,39}$'
      or not (exists (select 1 from public.game_stats g where g.user_id = v_me and g.game_id = x and (g.plays > 0 or g.seconds_played > 0))
        or exists (select 1 from public.favourites f where f.user_id = v_me and f.game_id = x))) then
      raise exception 'Pin a game you played' using errcode = '22023', hint = 'not_played';
    end if;
  end if;
  if p_badges is not null then
    select coalesce(array_agg(x order by o), '{}') into v_b from (select distinct on (x) x, o from unnest(p_badges) with ordinality t (x, o) order by x, o) d;
    if cardinality(v_b) > 3 then
      raise exception 'Choose up to 3 badges' using errcode = '22023', hint = 'too_many';
    end if;
    if exists (select 1 from unnest(v_b) x where not exists (select 1 from private.user_badges b where b.user_id = v_me and b.badge = x)) then
      raise exception 'Badge not earned' using errcode = '22023', hint = 'not_earned';
    end if;
  end if;
  if p_audience is not null and p_audience not in ('friends', 'nobody') then
    raise exception 'Choose friends or nobody' using errcode = '22023';
  end if;
  if p_genre is not null and p_genre <> '' and p_genre not in ('Action', 'Arcade', 'Board', 'Brain', 'Puzzle', 'Racing', 'Runner', 'Skill', 'Sports', 'Strategy') then
    raise exception 'Bad genre' using errcode = '22023';
  end if;
  insert into private.profile_showcase as s (user_id, pins, badges, audience, genre)
    values (v_me, coalesce(v_p, '{}'), coalesce(v_b, '{}'), coalesce(p_audience, 'friends'), nullif(p_genre, ''))
    on conflict (user_id) do update set
      pins = coalesce(v_p, s.pins), badges = coalesce(v_b, s.badges), audience = coalesce(p_audience, s.audience),
      genre = case when p_genre is null then s.genre else nullif(p_genre, '') end, updated_at = now();
  return public.profile_showcase(v_me);
end;
$$;

create or replace function private.profile_export(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'find_me_by_username', private.find_me(p_uid),
    'friend_code', (select jsonb_build_object('code', f.code, 'made_at', f.code_at) from private.friend_find f where f.user_id = p_uid and f.code is not null),
    'profile_showcase', (select jsonb_build_object('pinned_games', s.pins, 'shown_badges', s.badges, 'favourite_genre', s.genre, 'who_can_see', s.audience, 'updated_at', s.updated_at) from private.profile_showcase s where s.user_id = p_uid),
    'badges', coalesce((select jsonb_agg(jsonb_build_object('badge', b.badge, 'earned_at', b.earned_at) order by b.earned_at) from private.user_badges b where b.user_id = p_uid), '[]'::jsonb)
  );
$$;

create or replace function private.profile_wipe(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  delete from private.friend_find where user_id = p_uid;
  delete from private.profile_showcase where user_id = p_uid;
  delete from private.user_badges where user_id = p_uid;
end;
$$;

revoke all on function private.pf_on(text) from public, anon, authenticated;
revoke all on function private.pf_need(text) from public, anon, authenticated;
revoke all on function private.badge_defs() from public, anon, authenticated;
revoke all on function private.badge_stats(uuid) from public, anon, authenticated;
revoke all on function private.badges_update(uuid) from public, anon, authenticated;
revoke all on function private.profile_export(uuid) from public, anon, authenticated;
revoke all on function private.profile_wipe(uuid) from public, anon, authenticated;
revoke all on function public.badges_mine() from public, anon, authenticated;
revoke all on function public.profile_showcase(uuid) from public, anon, authenticated;
revoke all on function public.profile_showcase_set(text[], text[], text, text) from public, anon, authenticated;
grant execute on function public.badges_mine() to authenticated;
grant execute on function public.profile_showcase(uuid) to authenticated;
grant execute on function public.profile_showcase_set(text[], text[], text, text) to authenticated;

notify pgrst, 'reload schema';

-- 2026-12-08 stats: voice messages, polls, view once, timers and location shares, stories, invite links, group settings,
-- archived and muted chats, notifications and the new features in use (gp-board/stats_new.md N32, N57 to N62). Counts only.
-- The browser reports when the notification list is opened and which kind of notification is clicked; the recap opening
-- the site already reports is now kept.
insert into private.an_events (event) select unnest(array['notif', 'recap']) on conflict (event) do nothing;

-- 2026-12-08 stats: the last four statistics (gp-board/stats_new.md N22, N36, N38, N46). Players per hour on French school days,
-- weekends and school holidays, from a holiday table the admins can edit (seeded once with the 2026-2027 dates of zones A, B and C
-- published by the Ministry of Education on data.education.gouv.fr, dataset fr-en-calendrier-scolaire, and the public holidays);
-- the topic of support tickets and when a closed ticket is opened again; the share of sessions with an ad blocker by device
-- class, kept only as day totals with no session, visitor or account; refusals of the word filter noted by the browser
-- without the text. Totals only, nothing per player.
create table if not exists private.sd_adb (
  day date not null,
  dev text not null,
  k text not null,
  n integer not null default 0,
  primary key (day, dev, k)
);
alter table private.sd_adb drop constraint if exists sd_adb_check;
alter table private.sd_adb add constraint sd_adb_check check (dev in ('desktop', 'tablet', 'phone', 'other') and k in ('on', 'off'));
alter table private.sd_adb enable row level security;
revoke all on table private.sd_adb from public, anon, authenticated;

create or replace function public.adb_note(p_dev text, p_on boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_d text := lower(coalesce(p_dev, ''));
  v_ip text := nullif(private.client_ip(), '');
begin
  if p_on is null then
    return false;
  end if;
  if v_d not in ('desktop', 'tablet', 'phone') then
    v_d := 'other';
  end if;
  if private.over('ab:' || coalesce(md5(v_ip), 'none'), date_trunc('hour', now()), 600) then
    return false;
  end if;
  insert into private.sd_adb as a (day, dev, k, n) values ((now() at time zone 'Europe/Paris')::date, v_d, case when p_on then 'on' else 'off' end, 1)
    on conflict (day, dev, k) do update set n = a.n + 1 where a.n < 1000000;
  return true;
end;
$$;
revoke all on function public.adb_note(text, boolean) from public, anon, authenticated;
grant execute on function public.adb_note(text, boolean) to anon, authenticated;

alter table public.tickets add column if not exists topic text;
alter table public.tickets drop constraint if exists tickets_topic_check;
alter table public.tickets add constraint tickets_topic_check check (topic is null or topic in ('account', 'game', 'chat', 'idea', 'other', 'report'));
alter table private.sd_ticket add column if not exists topic text;

create table if not exists private.sd_ticket_ev (
  id bigint generated always as identity primary key,
  ticket_id bigint not null,
  at timestamptz not null default now(),
  by_staff boolean not null default false
);
create index if not exists sd_ticket_ev_at_idx on private.sd_ticket_ev (at);
alter table private.sd_ticket_ev enable row level security;
revoke all on table private.sd_ticket_ev from public, anon, authenticated;

create or replace function public.ticket_topic(p_ticket bigint, p_topic text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_topic is null or p_topic not in ('account', 'game', 'chat', 'idea', 'other') then
    raise exception 'Bad topic' using errcode = '22023';
  end if;
  update public.tickets t set topic = p_topic where t.id = p_ticket and t.user_id = v_uid and t.topic is null;
  if not found then
    return false;
  end if;
  update private.sd_ticket s set topic = p_topic where s.ticket_id = p_ticket;
  return true;
end;
$$;
revoke all on function public.ticket_topic(bigint, text) from public, anon, authenticated;
grant execute on function public.ticket_topic(bigint, text) to authenticated;

update private.sd_ticket s set topic = 'report'
from public.tickets t where t.id = s.ticket_id and s.topic is null and t.subject like 'Report: %';

create table if not exists private.sd_cal (
  id bigint generated always as identity primary key,
  kind text not null,
  zone text not null default 'all',
  d0 date not null,
  d1 date not null,
  label text not null default '',
  at timestamptz not null default now(),
  by_id uuid
);
alter table private.sd_cal drop constraint if exists sd_cal_check;
alter table private.sd_cal add constraint sd_cal_check check (kind in ('year', 'holiday', 'public') and zone in ('A', 'B', 'C', 'all') and d1 >= d0 and d1 - d0 <= 400 and char_length(label) <= 80);
create index if not exists sd_cal_d_idx on private.sd_cal (d0, d1);
alter table private.sd_cal enable row level security;
revoke all on table private.sd_cal from public, anon, authenticated;

create or replace function private.sd_daytype(p_day date)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when extract(isodow from p_day) >= 6 then 'we'
    when exists (select 1 from private.sd_cal c where c.kind = 'public' and p_day between c.d0 and c.d1)
      or exists (select 1 from private.sd_cal c where c.kind = 'holiday' and c.zone = 'all' and p_day between c.d0 and c.d1) then 'hol'
    else case (select count(distinct c.zone) from private.sd_cal c where c.kind = 'holiday' and c.zone <> 'all' and p_day between c.d0 and c.d1)
      when 3 then 'hol'
      when 0 then case when exists (select 1 from private.sd_cal c where c.kind = 'year' and p_day between c.d0 and c.d1) then 'sch' else 'none' end
      else 'part' end
  end;
$$;
revoke all on function private.sd_daytype(date) from public, anon, authenticated;

create or replace function public.admin_sd_cal_set(p_id bigint, p_kind text, p_zone text, p_d0 date, p_d1 date, p_label text)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.need_admin();
  v_id bigint := p_id;
  v_label text := left(btrim(regexp_replace(coalesce(p_label, ''), '[[:cntrl:]]', '', 'g')), 80);
begin
  if p_kind is null then
    delete from private.sd_cal c where c.id = p_id;
    if not found then
      raise exception 'not_found' using errcode = 'P0002';
    end if;
    perform private.admin_log('sd_cal', null, jsonb_build_object('id', p_id, 'act', 'delete'));
    return p_id;
  end if;
  if p_kind not in ('year', 'holiday', 'public') or coalesce(p_zone, '') not in ('A', 'B', 'C', 'all') or p_d0 is null or p_d1 is null or p_d1 < p_d0 or p_d1 - p_d0 > 400 then
    raise exception 'bad_period' using errcode = '22023';
  end if;
  if p_id is null then
    insert into private.sd_cal (kind, zone, d0, d1, label, by_id) values (p_kind, p_zone, p_d0, p_d1, v_label, v_me) returning id into v_id;
  else
    update private.sd_cal c set kind = p_kind, zone = p_zone, d0 = p_d0, d1 = p_d1, label = v_label, at = now(), by_id = v_me where c.id = p_id;
    if not found then
      raise exception 'not_found' using errcode = 'P0002';
    end if;
  end if;
  perform private.admin_log('sd_cal', null, jsonb_build_object('id', v_id, 'act', case when p_id is null then 'add' else 'edit' end, 'kind', p_kind, 'zone', p_zone, 'd0', p_d0, 'd1', p_d1));
  return v_id;
end;
$$;
revoke all on function public.admin_sd_cal_set(bigint, text, text, date, date, text) from public, anon, authenticated;
grant execute on function public.admin_sd_cal_set(bigint, text, text, date, date, text) to authenticated;

do $$
begin
  if not exists (select 1 from private.once_done where id = '2026-12-08 school calendar 2026-2027') then
    insert into private.sd_cal (kind, zone, d0, d1, label) values
      ('year', 'all', '2026-09-01', '2027-07-02', 'School year 2026-2027'),
      ('holiday', 'all', '2026-10-17', '2026-11-01', 'Toussaint'),
      ('holiday', 'all', '2026-12-19', '2027-01-03', 'Noël'),
      ('holiday', 'C', '2027-02-06', '2027-02-21', 'Hiver'),
      ('holiday', 'A', '2027-02-13', '2027-02-28', 'Hiver'),
      ('holiday', 'B', '2027-02-20', '2027-03-07', 'Hiver'),
      ('holiday', 'C', '2027-04-03', '2027-04-18', 'Printemps'),
      ('holiday', 'A', '2027-04-10', '2027-04-25', 'Printemps'),
      ('holiday', 'B', '2027-04-17', '2027-05-02', 'Printemps'),
      ('holiday', 'all', '2027-05-07', '2027-05-07', 'Pont de l''Ascension'),
      ('holiday', 'all', '2027-07-03', '2027-08-31', 'Été'),
      ('public', 'all', '2026-11-11', '2026-11-11', 'Armistice'),
      ('public', 'all', '2027-03-29', '2027-03-29', 'Lundi de Pâques'),
      ('public', 'all', '2027-05-06', '2027-05-06', 'Ascension'),
      ('public', 'all', '2027-05-17', '2027-05-17', 'Lundi de Pentecôte');
    insert into private.once_done (id) values ('2026-12-08 school calendar 2026-2027');
  end if;
end;
$$;
