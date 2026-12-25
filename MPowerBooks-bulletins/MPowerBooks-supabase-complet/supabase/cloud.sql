-- Une sauvegarde privée par compte utilisateur.
create table if not exists public.user_data (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
drop policy if exists own_data on public.user_data;
create policy own_data on public.user_data for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.user_data from anon;
grant select, insert, update on public.user_data to authenticated;
