create table if not exists public.team_companies (
  id uuid primary key default gen_random_uuid(), name text not null,
  data jsonb not null, updated_at timestamptz not null default now()
);
create table if not exists public.team_members (
  company_id uuid references public.team_companies on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role text not null check (role in ('admin','accountant','viewer')),
  primary key (company_id, user_id)
);
alter table public.team_companies enable row level security;
alter table public.team_members enable row level security;

create or replace function public.my_role(cid uuid) returns text language sql stable security definer set search_path = '' as
$$ select role from public.team_members where company_id = cid and user_id = auth.uid() $$;

drop policy if exists team_read on public.team_companies;
create policy team_read on public.team_companies for select to authenticated using (public.my_role(id) is not null);
drop policy if exists team_write on public.team_companies;
create policy team_write on public.team_companies for update to authenticated
  using (public.my_role(id) in ('admin','accountant')) with check (public.my_role(id) in ('admin','accountant'));

create or replace function public.create_team(company_name text, company_data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.team_companies (name, data) values (company_name, company_data) returning id into cid;
  insert into public.team_members values (cid, auth.uid(), 'admin');
  return cid;
end $$;

create or replace function public.add_member(cid uuid, member_email text, member_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if public.my_role(cid) is distinct from 'admin' then raise exception 'admin only'; end if;
  select id into uid from auth.users where lower(email) = lower(member_email) and email_confirmed_at is not null;
  if uid is null then raise exception 'no confirmed account for this email'; end if;
  if uid = auth.uid() then raise exception 'you cannot change your own role'; end if;
  insert into public.team_members values (cid, uid, member_role)
  on conflict (company_id, user_id) do update set role = excluded.role;
end $$;

revoke all on public.team_companies, public.team_members from anon, authenticated;
grant select, update on public.team_companies to authenticated;
revoke execute on function public.my_role(uuid), public.create_team(text, jsonb), public.add_member(uuid, text, text) from public, anon;
grant execute on function public.my_role(uuid), public.create_team(text, jsonb), public.add_member(uuid, text, text) to authenticated;
