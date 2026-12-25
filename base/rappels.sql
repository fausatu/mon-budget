-- Rappels envoyés sur le téléphone. À lancer après schema.sql.
-- Les textes des rappels et les clés d'envoi restent dans la base, jamais dans ce dépôt.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Les appareils qui ont accepté les rappels.
create table public.abonnements (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 2000),
  personne uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  cree_le timestamptz not null default now()
);
create index on public.abonnements (personne);
alter table public.abonnements enable row level security;
revoke all on public.abonnements from anon, authenticated;
grant select, insert, update, delete on public.abonnements to authenticated;
create policy "seulement ses appareils" on public.abonnements for all to authenticated
  using (personne = (select auth.uid()) and exists (select 1 from public.acces where personne = (select auth.uid())))
  with check (personne = (select auth.uid()) and exists (select 1 from public.acces where personne = (select auth.uid())));

-- Quoi envoyer et quand (jour du mois et heure de Paris ; 30 = dernier jour en février). Lisible par la fonction d'envoi seulement.
create table public.rappels (
  id text primary key,
  jour int not null check (jour between 1 and 31),
  heure int not null check (heure between 0 and 20),
  titre text not null,
  texte text not null,
  lien text not null default './',
  dernier date
);
-- Clés d'envoi, créées toutes seules au premier appel de la fonction.
create table public.cles_envoi (
  id int primary key default 1 check (id = 1),
  publique text,
  privee text,
  minuteur text not null default encode(extensions.gen_random_bytes(32), 'hex')
);
insert into public.cles_envoi default values;
alter table public.rappels enable row level security;
alter table public.cles_envoi enable row level security;
revoke all on public.rappels, public.cles_envoi from anon, authenticated;
grant select, insert, update, delete on public.rappels, public.cles_envoi, public.abonnements to service_role;
grant select on public.acces to service_role;

-- Toutes les heures : s'il y a un rappel à envoyer, réveille la fonction. Elle réessaie pendant 3 h si l'envoi échoue.
create schema if not exists prive;
revoke all on schema prive from public;
create function prive.lance_rappels(p_url text) returns void language plpgsql set search_path = '' as $$
declare t timestamp := now() at time zone 'Europe/Paris';
begin
  if exists (select 1 from public.rappels where least(jour, extract(day from date_trunc('month', t) + interval '1 month - 1 day')) = extract(day from t) and extract(hour from t) between heure and heure + 3
             and (dernier is null or dernier < t::date)) then
    perform net.http_post(url := p_url, body := '{"action":"minuteur"}'::jsonb, timeout_milliseconds := 20000,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-minuteur', (select minuteur from public.cles_envoi)));
  end if;
end $$;
revoke execute on function prive.lance_rappels(text) from public;
-- select cron.schedule('rappels', '0 * * * *', $$select prive.lance_rappels('https://<projet>.supabase.co/functions/v1/rappels')$$);

-- Change plusieurs documents d'un coup : tout passe, ou rien. Mêmes règles d'accès que le reste (security invoker).
create function public.modifier_documents(p_lot jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare x jsonb;
begin
  for x in select * from jsonb_array_elements(p_lot) loop
    insert into public.documents (proprietaire, collection, id, donnees) values ((select auth.uid()), x->>'collection', x->>'id', x->'ajout')
    on conflict (proprietaire, collection, id) do update set donnees = public.documents.donnees || excluded.donnees;
  end loop;
end $$;
revoke execute on function public.modifier_documents(jsonb) from public, anon;
grant execute on function public.modifier_documents(jsonb) to authenticated;
