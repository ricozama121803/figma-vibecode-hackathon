-- DJ concerts: a signed-in host creates a concert; attendees join its room by short code.
create or replace function public.gen_concert_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6)
$$;

create table public.concerts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default public.gen_concert_code(),
  host_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  created_at timestamptz not null default now()
);
create index concerts_host_id_idx on public.concerts (host_id);

alter table public.concerts enable row level security;

-- Anyone can look up a concert by code (attendees, and the WebSocket Lambda verifying the host).
create policy "concerts are public" on public.concerts
  for select to anon, authenticated using (true);
-- Only the signed-in host can create / rename / delete their own concerts.
create policy "hosts create their own concerts" on public.concerts
  for insert to authenticated with check (host_id = (select auth.uid()));
create policy "hosts update their own concerts" on public.concerts
  for update to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy "hosts delete their own concerts" on public.concerts
  for delete to authenticated using (host_id = (select auth.uid()));

-- Clients may only supply the title; id, code, host and date come from defaults.
revoke insert, update on public.concerts from anon, authenticated;
grant insert (title), update (title) on public.concerts to authenticated;
grant delete on public.concerts to authenticated;
