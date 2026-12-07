-- Frein anti-spam du formulaire public : au plus 3 demandes par e-mail par heure
-- et 60 demandes au total par 10 minutes. Le visiteur anonyme ne peut pas lire
-- la table ; le comptage se fait donc dans une fonction du proprietaire.
create or replace function public.landing_leads_throttle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.landing_leads
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'landing_leads: trop de demandes pour cet e-mail' using errcode = 'P0001';
  end if;
  if (select count(*) from public.landing_leads
      where created_at > now() - interval '10 minutes') >= 60 then
    raise exception 'landing_leads: debit global depasse' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.landing_leads_throttle() from public, anon, authenticated;

create index if not exists landing_leads_email_created_idx on public.landing_leads (lower(email), created_at desc);
create index if not exists landing_leads_created_idx on public.landing_leads (created_at desc);

drop trigger if exists landing_leads_throttle on public.landing_leads;
create trigger landing_leads_throttle
  before insert on public.landing_leads
  for each row execute function public.landing_leads_throttle();
