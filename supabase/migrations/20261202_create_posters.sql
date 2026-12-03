-- Applied via Supabase MCP. Fan "holo-pass" posters created by scanning the landing page QR code.
create table public.posters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 32),
  show_id text not null check (show_id in ('nova', 'lumi', 'choir', 'aura')),
  seat text not null default upper(substr(md5(random()::text), 1, 2)) || '-' || (floor(random() * 90) + 10)::int,
  created_at timestamptz not null default now()
);
create index posters_created_at_idx on public.posters (created_at desc);
alter table public.posters enable row level security;
create policy "posters are viewable by everyone" on public.posters for select to anon, authenticated using (true);
create policy "anyone can create a poster" on public.posters for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
revoke insert on public.posters from anon, authenticated;
grant insert (name, show_id, user_id) on public.posters to anon, authenticated;
alter publication supabase_realtime add table public.posters;
