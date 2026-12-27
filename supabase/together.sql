-- Life OS – shared Calendar for two accounts + push notifications.
-- Paste all of this in Supabase: SQL Editor → New query → Run. Safe to run more than once.
-- Run it AFTER the function lifeos-push is deployed (see GUIDE.md), then notifications start by themselves.
--
-- Privacy: the person you connect with can read ONE thing, your row in lifeos_shared
-- (the times you chose to share). Your real data in lifeos_state stays readable only by you.

-- ============ 1) two connected people ============
create table if not exists public.lifeos_links (
  id         uuid primary key default gen_random_uuid(),
  a          uuid not null unique references auth.users (id) on delete cascade,
  b          uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (a <> b)
);
alter table public.lifeos_links enable row level security;
revoke all on table public.lifeos_links from anon, authenticated;
grant select on table public.lifeos_links to authenticated;
drop policy if exists "lifeos links: read own" on public.lifeos_links;
create policy "lifeos links: read own" on public.lifeos_links for select to authenticated
  using ((select auth.uid()) in (a, b));

-- invitations: nobody can read this table, only the functions below use it
create table if not exists public.lifeos_invites (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  code       text not null unique,
  expires_at timestamptz not null
);
alter table public.lifeos_invites enable row level security;
revoke all on table public.lifeos_invites from anon, authenticated;

-- who is the signed-in person connected with?
create or replace function public.lifeos_partner() returns uuid
language sql stable security definer set search_path = '' as $$
  select case when l.a = auth.uid() then l.b else l.a end
  from public.lifeos_links l where auth.uid() in (l.a, l.b) limit 1;
$$;

-- a new code: 8 characters, works once, for 24 hours
create or replace function public.lifeos_invite() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; raw text; c text := ''; i int;
begin
  if me is null then raise exception 'not signed in'; end if;
  if public.lifeos_partner() is not null then raise exception 'already connected'; end if;
  raw := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  for i in 0..7 loop
    c := c || substr(abc, 1 + (('x' || substr(raw, 1 + i * 3 + case when i > 3 then 20 else 0 end, 3))::bit(12)::int % 31), 1);
  end loop;
  insert into public.lifeos_invites as v (user_id, code, expires_at) values (me, c, now() + interval '24 hours')
    on conflict (user_id) do update set code = excluded.code, expires_at = excluded.expires_at;
  return c;
end $$;

create or replace function public.lifeos_join(p_code text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); other uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(720130);  -- one connection at a time, so nobody can end up with two
  select user_id into other from public.lifeos_invites
    where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and expires_at > now() for update;
  if other is null then raise exception 'wrong code'; end if;
  if other = me then raise exception 'own code'; end if;
  if exists (select 1 from public.lifeos_links where me in (a, b) or other in (a, b)) then raise exception 'already connected'; end if;
  insert into public.lifeos_links (a, b) values (other, me);
  delete from public.lifeos_invites where user_id in (me, other);
  return other;
end $$;

create or replace function public.lifeos_unlink() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); other uuid := public.lifeos_partner();
begin
  if me is null then raise exception 'not signed in'; end if;
  delete from public.lifeos_links where me in (a, b);
  -- the shared copies of both people go away with the connection
  delete from public.lifeos_shared where user_id = me or user_id = other;
end $$;

-- ============ 2) the shared copy of a calendar ============
create table if not exists public.lifeos_shared (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  data     jsonb not null check (octet_length(data::text) < 600000),
  saved_at timestamptz not null default now()
);
alter table public.lifeos_shared enable row level security;
revoke all on table public.lifeos_shared from anon, authenticated;
grant select, insert, update, delete on table public.lifeos_shared to authenticated;
drop policy if exists "lifeos shared: read"   on public.lifeos_shared;
drop policy if exists "lifeos shared: insert" on public.lifeos_shared;
drop policy if exists "lifeos shared: update" on public.lifeos_shared;
drop policy if exists "lifeos shared: delete" on public.lifeos_shared;
create policy "lifeos shared: read"   on public.lifeos_shared for select to authenticated using (user_id = (select auth.uid()) or user_id = (select public.lifeos_partner()));
create policy "lifeos shared: insert" on public.lifeos_shared for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lifeos shared: update" on public.lifeos_shared for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "lifeos shared: delete" on public.lifeos_shared for delete to authenticated using (user_id = (select auth.uid()));

-- ============ 3) devices and what they should be told ============
create table if not exists public.lifeos_devices (
  endpoint text primary key,
  user_id  uuid not null references auth.users (id) on delete cascade,
  dev      text not null,
  name     text not null default 'Device',
  p256dh   text not null,
  auth     text not null,
  active   boolean not null default true,
  kinds    text[] not null default '{}',
  lang     text not null default 'en',
  seen_at  timestamptz not null default now()
);
create index if not exists lifeos_devices_user on public.lifeos_devices (user_id);
alter table public.lifeos_devices enable row level security;
revoke all on table public.lifeos_devices from anon, authenticated;
grant select, delete on table public.lifeos_devices to authenticated;
grant update (name, active, kinds) on table public.lifeos_devices to authenticated;
drop policy if exists "lifeos devices: own" on public.lifeos_devices;
create policy "lifeos devices: own" on public.lifeos_devices for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- a device that now belongs to another account moves with it
create or replace function public.lifeos_device_save(p_endpoint text, p_dev text, p_name text, p_p256dh text, p_auth text, p_kinds text[], p_lang text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then raise exception 'bad address'; end if;
  delete from public.lifeos_devices where (user_id = me and dev = p_dev) or endpoint = p_endpoint;
  if (select count(*) from public.lifeos_devices where user_id = me) >= 12 then raise exception 'too many devices'; end if;
  insert into public.lifeos_devices (endpoint, user_id, dev, name, p256dh, auth, active, kinds, lang)
    values (p_endpoint, me, left(p_dev, 40), left(p_name, 40), p_p256dh, p_auth, true, p_kinds, left(p_lang, 2));
end $$;

create table if not exists public.lifeos_due (
  user_id uuid not null references auth.users (id) on delete cascade,
  id      text not null,
  fire_at timestamptz not null,
  kind    text not null,
  title   text not null check (length(title) < 300),
  body    text not null default '' check (length(body) < 600),
  url     text not null default './#today',
  sent    boolean not null default false,
  primary key (user_id, id)
);
create index if not exists lifeos_due_next on public.lifeos_due (fire_at) where not sent;
alter table public.lifeos_due enable row level security;
revoke all on table public.lifeos_due from anon, authenticated;
grant select, insert, delete on table public.lifeos_due to authenticated;
drop policy if exists "lifeos due: own" on public.lifeos_due;
create policy "lifeos due: own" on public.lifeos_due for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- a short message to the person you are connected with (at most 20 an hour)
create or replace function public.lifeos_ping(p_what text, p_text text default '') returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); other uuid := public.lifeos_partner(); who text; pl boolean;
begin
  if me is null or other is null then raise exception 'not connected'; end if;
  if p_what not in ('wave', 'plan', 'yes', 'no') then raise exception 'unknown'; end if;
  if (select count(*) from public.lifeos_due where user_id = other and kind = 'partner' and fire_at > now() - interval '1 hour') >= 20 then return; end if;
  select left(coalesce(nullif(data ->> 'name', ''), 'Life OS'), 40) into who from public.lifeos_shared where user_id = me;
  who := coalesce(who, 'Life OS');
  select exists (select 1 from public.lifeos_devices where user_id = other and lang = 'pl') into pl;
  insert into public.lifeos_due (user_id, id, fire_at, kind, title, body, url) values (
    other, 'p-' || gen_random_uuid()::text, now(), 'partner',
    case p_what when 'wave' then who || case when pl then ' myśli o Tobie' else ' is thinking of you' end
                when 'plan' then who || case when pl then ' planuje coś razem' else ' planned something together' end
                when 'yes'  then who || case when pl then ' będzie' else ' is coming' end
                else who || case when pl then ' nie da rady' else ' cannot make it' end end,
    left(coalesce(p_text, ''), 200), './#calendar');
end $$;

-- only signed-in people may call these
do $$ declare f text; begin
  foreach f in array array['lifeos_partner()', 'lifeos_invite()', 'lifeos_join(text)', 'lifeos_unlink()', 'lifeos_ping(text, text)',
                           'lifeos_device_save(text, text, text, text, text, text[], text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

-- ============ 4) sending: keys + a schedule that runs every minute ============
create table if not exists public.lifeos_push_config (
  id int primary key default 1 check (id = 1), public_key text, private_key text, cron_secret text not null
);
alter table public.lifeos_push_config enable row level security;
revoke all on table public.lifeos_push_config from anon, authenticated;
insert into public.lifeos_push_config (id, cron_secret)
  values (1, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (id) do nothing;

-- the sending function (and only it, apart from you) works with these three tables
grant select, update on table public.lifeos_push_config to service_role;
grant select, update, delete on table public.lifeos_due to service_role;
grant select, delete on table public.lifeos_devices to service_role;

create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'lifeos-push';
select cron.schedule('lifeos-push', '* * * * *', $$
  select net.http_post(
    url := 'https://rymgdbonnfrzlsyfdsgb.supabase.co/functions/v1/lifeos-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'sb_publishable_qhCnlZ-73yDz5fT8tFaHwQ_cef_Gg_h', -- the public key of the app
                                  'x-lifeos-cron', (select cron_secret from public.lifeos_push_config where id = 1)),
    body := '{}'::jsonb)
  where exists (select 1 from public.lifeos_due where not sent and fire_at <= now());
$$);

-- ============ 5) live updates between the two of you ============
do $$ declare t text; begin
  foreach t in array array['lifeos_shared', 'lifeos_links'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute 'alter publication supabase_realtime add table public.' || t;
    end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
