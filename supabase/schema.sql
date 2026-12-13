-- Life OS – database table in Supabase (the same project as Listo).
-- Paste all of this in Supabase: SQL Editor → New query → Run. Safe to run more than once.
-- Every account gets one private row with its Life OS data; the rules (RLS) make sure
-- nobody can read or change anyone else's row.

create table if not exists public.lifeos_state (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  state     jsonb not null,
  client    text,
  rev       integer not null default 0,
  saved_at  timestamptz not null default now()
);

alter table public.lifeos_state enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.lifeos_state to authenticated;
revoke all on table public.lifeos_state from anon;

drop policy if exists "lifeos: read own"   on public.lifeos_state;
drop policy if exists "lifeos: insert own" on public.lifeos_state;
drop policy if exists "lifeos: update own" on public.lifeos_state;
drop policy if exists "lifeos: delete own" on public.lifeos_state;

create policy "lifeos: read own"   on public.lifeos_state for select using (auth.uid() = user_id);
create policy "lifeos: insert own" on public.lifeos_state for insert with check (auth.uid() = user_id);
create policy "lifeos: update own" on public.lifeos_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "lifeos: delete own" on public.lifeos_state for delete using (auth.uid() = user_id);

-- live updates between devices (a change on the phone shows on the PC within seconds)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lifeos_state') then
    alter publication supabase_realtime add table public.lifeos_state;
  end if;
end $$;
