-- Socle : entreprises, membres, rôles, isolation des données. Non encore relié à l'application.
create table companies (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz default now());
create table members (
  company_id uuid references companies on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role text not null check (role in ('admin','accountant','viewer')),
  primary key (company_id, user_id)
);
create table company_data (company_id uuid primary key references companies on delete cascade, data jsonb not null default '{}', updated_at timestamptz default now());

alter table companies enable row level security;
alter table members enable row level security;
alter table company_data enable row level security;

create policy own_membership on members for select using (user_id = auth.uid());
create policy read_company on companies for select using (id in (select company_id from members where user_id = auth.uid()));
create policy read_data on company_data for select using (company_id in (select company_id from members where user_id = auth.uid()));
create policy write_data on company_data for update using (company_id in (select company_id from members where user_id = auth.uid() and role in ('admin','accountant')));
-- La création d'entreprises et de membres doit passer par le serveur (clé service_role).
