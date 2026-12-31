-- SKYFORGE Supabase schema: Auth profiles, global multiplayer, flight records and leaderboard.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Pilot' check (char_length(display_name) between 1 and 24),
  rank text not null default 'CADET PILOT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.global_pilots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Pilot',
  rank text not null default 'CADET PILOT',
  online boolean not null default true,
  updated_at timestamptz not null default now(),
  telemetry jsonb,
  pose jsonb,
  health integer not null default 100 check (health between 0 and 100),
  score integer not null default 0 check (score between 0 and 10000),
  spawn_slot integer check (spawn_slot between 0 and 11),
  combat_event jsonb,
  combat_result jsonb
);
create index if not exists global_pilots_updated_at_idx on public.global_pilots(updated_at desc);
create table if not exists public.flight_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  submitted_at timestamptz not null default now()
);
create index if not exists flight_submissions_user_idx on public.flight_submissions(user_id, submitted_at desc);
create table if not exists public.leaderboard (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Pilot',
  rank text not null default 'CADET PILOT',
  total_xp integer not null default 0,
  flights integer not null default 0,
  best_score integer not null default 0,
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_skyforge_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data ->> 'display_name', 24), ''), 'Pilot'))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_skyforge_auth_user_created on auth.users;
create trigger on_skyforge_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_skyforge_user();

create or replace function public.process_skyforge_flight_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pts jsonb;
  n integer;
  p jsonb;
  idx integer := 0;
  t numeric;
  previous_t numeric := -1;
  alt numeric;
  speed numeric;
  peak_alt numeric := 0;
  speed_sum numeric := 0;
  duration_seconds numeric;
  safe_landing boolean;
  score_value integer;
  xp_value integer;
  total_value integer;
  rank_value text;
  display_value text;
begin
  pts := new.payload -> 'points';
  if jsonb_typeof(pts) <> 'array' then return new; end if;
  n := jsonb_array_length(pts);
  if n < 10 or n > 500 then return new; end if;
  duration_seconds := coalesce((new.payload ->> 'durationSeconds')::numeric, 0);
  if duration_seconds < 10 or duration_seconds > 3600 then return new; end if;
  for p in select value from jsonb_array_elements(pts) loop
    if coalesce(p ->> 't','') !~ '^[0-9]+([.][0-9]+)?$'
       or coalesce(p ->> 'alt','') !~ '^[0-9]+([.][0-9]+)?$'
       or coalesce(p ->> 'speed','') !~ '^[0-9]+([.][0-9]+)?$' then return new; end if;
    t := (p ->> 't')::numeric;
    alt := (p ->> 'alt')::numeric;
    speed := (p ->> 'speed')::numeric;
    if t <= previous_t or alt < 0 or alt > 20000 or speed < 0 or speed > 1200 then return new; end if;
    previous_t := t;
    peak_alt := greatest(peak_alt, alt);
    speed_sum := speed_sum + speed;
    idx := idx + 1;
  end loop;
  if idx <> n then return new; end if;
  safe_landing := coalesce((new.payload ->> 'safeLanding')::boolean, false);
  score_value := round(least(1000,duration_seconds*0.6)+least(700,peak_alt*0.35)+least(500,(speed_sum/n)*1.2)+case when safe_landing then 500 else 0 end);
  xp_value := least(500,greatest(25,round(score_value/5.0)));
  display_value := left(coalesce(nullif(new.payload ->> 'displayName',''),'Pilot'),24);
  insert into public.leaderboard(user_id,display_name,rank,total_xp,flights,best_score)
  values(new.user_id,display_value,'CADET PILOT',xp_value,1,score_value)
  on conflict(user_id) do update set
    display_name=excluded.display_name,
    total_xp=public.leaderboard.total_xp+excluded.total_xp,
    flights=public.leaderboard.flights+1,
    best_score=greatest(public.leaderboard.best_score,excluded.best_score),
    updated_at=now();
  select total_xp into total_value from public.leaderboard where user_id=new.user_id;
  rank_value := case
    when total_value >= 12000 then 'FLIGHT INSTRUCTOR'
    when total_value >= 8000 then 'MASTER AVIATOR'
    when total_value >= 5000 then 'SQUADRON ACE'
    when total_value >= 3000 then 'FLIGHT LEADER'
    when total_value >= 1600 then 'SENIOR PILOT'
    when total_value >= 800 then 'JUNIOR PILOT'
    when total_value >= 350 then 'FLIGHT TRAINEE'
    when total_value >= 100 then 'AVIATION STUDENT'
    else 'CADET PILOT' end;
  update public.leaderboard set rank=rank_value where user_id=new.user_id;
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists on_skyforge_flight_submission on public.flight_submissions;
create trigger on_skyforge_flight_submission after insert on public.flight_submissions
for each row execute procedure public.process_skyforge_flight_submission();

alter table public.profiles enable row level security;
alter table public.global_pilots enable row level security;
alter table public.flight_submissions enable row level security;
alter table public.leaderboard enable row level security;
drop policy if exists "Profiles readable by signed-in pilots" on public.profiles;
create policy "Profiles readable by signed-in pilots" on public.profiles for select to authenticated using (true);
drop policy if exists "Pilots update own profile" on public.profiles;
create policy "Pilots update own profile" on public.profiles for update to authenticated using (auth.uid()=id) with check (auth.uid()=id);
drop policy if exists "Signed-in pilots read global lobby" on public.global_pilots;
create policy "Signed-in pilots read global lobby" on public.global_pilots for select to authenticated using (true);
drop policy if exists "Pilots insert own presence" on public.global_pilots;
create policy "Pilots insert own presence" on public.global_pilots for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "Pilots update own presence" on public.global_pilots;
create policy "Pilots update own presence" on public.global_pilots for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
drop policy if exists "Pilots delete own presence" on public.global_pilots;
create policy "Pilots delete own presence" on public.global_pilots for delete to authenticated using (auth.uid()=user_id);
drop policy if exists "Pilots submit own flights" on public.flight_submissions;
create policy "Pilots submit own flights" on public.flight_submissions for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "Pilots read own submissions" on public.flight_submissions;
create policy "Pilots read own submissions" on public.flight_submissions for select to authenticated using (auth.uid()=user_id);
drop policy if exists "Signed-in pilots read leaderboard" on public.leaderboard;
create policy "Signed-in pilots read leaderboard" on public.leaderboard for select to authenticated using (true);

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='global_pilots') then
    alter publication supabase_realtime add table public.global_pilots;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='leaderboard') then
    alter publication supabase_realtime add table public.leaderboard;
  end if;
end $$;
