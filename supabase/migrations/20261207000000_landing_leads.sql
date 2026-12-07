-- Demandes de la landing publique A'Space Marketplace.
-- Le visiteur anonyme peut seulement inserer ; personne ne lit via l'API publique.
create table if not exists public.landing_leads (
  id uuid primary key,
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  company text not null check (char_length(company) between 2 and 160),
  plan text not null check (char_length(plan) between 1 and 40),
  notes text check (notes is null or char_length(notes) <= 2000),
  source text not null default 'landing' check (char_length(source) <= 40),
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'closed'))
);

alter table public.landing_leads enable row level security;

revoke all on table public.landing_leads from anon, authenticated;
grant insert (id, full_name, email, company, plan, notes, source) on table public.landing_leads to anon;

drop policy if exists landing_leads_anon_insert on public.landing_leads;
create policy landing_leads_anon_insert on public.landing_leads
  for insert to anon
  with check (status = 'new');

comment on table public.landing_leads is 'Demandes de demonstration de la landing publique ; lecture reservee au service.';
