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
  jour int check (jour between 1 and 31), -- vide : tous les jours, ou relance (voir rappels_dus)
  heure int not null check (heure between 0 and 21),
  titre text not null,
  texte text not null,
  lien text not null default './',
  dernier date,
  le date -- un seul jour précis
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
grant select, update on public.documents to service_role;

create schema if not exists prive;
revoke all on schema prive from public;

-- Les rappels à envoyer maintenant (heure de Paris). Un envoi raté est réessayé pendant 3 h.
-- Une question déjà répondue n'est pas envoyée. Après un « non », la « -relance » part tous les 2 jours, jusqu'au « oui » ou à la fin du mois.
-- Un rappel coupé dans l'app vaut false dans reglages/rappels.
create function public.rappels_dus(p_maintenant timestamp default now() at time zone 'Europe/Paris') returns setof public.rappels
language sql stable set search_path = '' as $$
  with d as (select to_char(p_maintenant, 'YYYY-MM') k, p_maintenant::date j),
  e as (select donnees->'verse'->d.k v, donnees->'achat' a from d, public.documents where collection = 'categories' and id = 'epargne' limit 1),
  -- par question : répondu « oui » ce mois-ci, et jour du dernier « non » de ce mois-ci
  q as (select 'verse' id, coalesce(v ? 'ok', false) oui, (v->>'non')::date non from e
        union all select 'achat', coalesce(a->>'dernier' >= d.k, false), case when a->>'non' like d.k || '%' then (a->>'non')::date end from e, d),
  y as (select donnees->>'nom' nom, donnees->>'note' note, donnees ? 'resilier' resilier, coalesce(donnees->'rappels', '[]') ? d.j::text du_jour,
          nullif(donnees->>'date', '')::date le, coalesce((donnees->>'rep')::int, 0) rep, d.j + 1 demain
        from d, public.documents where collection = 'paiements' and not coalesce((donnees->>'paye')::boolean, false) and not donnees ? 'anniv'), -- les anniversaires ont leurs propres rappels
  z as (select *, ((extract(year from demain) - extract(year from le)) * 12 + extract(month from demain) - extract(month from le))::int n from y),
  -- « paiement » : prévus demain, répétitions comprises. « paiement-note » : jours choisis dans « rappels », avec le texte « note »
  p as (select 'paiement' id, string_agg(distinct nom, ', ') texte, bool_or(resilier) resilier from z
          where le = demain or rep > 0 and n > 0 and n % rep = 0 and (le + make_interval(months => n))::date = demain
        union all select 'paiement-note', string_agg(coalesce(note, nom), E'\n'), bool_or(resilier) from z where du_jour
        -- cadeau : 3 semaines puis 1 semaine avant ; virement : 3 jours avant ; un 29 février se fête le 28 les autres années
        union all select 'anniv', string_agg(nom || ', le ' || replace(to_char(le, 'FMDD') || ' ', '1 ', case to_char(le, 'FMDD') when '1' then '1er ' else '1 ' end) || (array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[extract(month from le)::int]
            || case when virement then '. Pense à ton petit virement.' when idees = 0 then '. Pas encore d''idée de cadeau.' when idees = 1 then '. 1 idée notée.' else '. ' || idees || ' idées notées.' end, E'\n' order by le, nom), false
          from (select a.id, a.donnees->>'nom' nom, jsonb_array_length(coalesce(a.donnees->'idees', '[]')) idees, a.donnees->>'jour' jour, coalesce((a.donnees->>'virement')::boolean, false) virement, d.j + v le
                from d, public.documents a, unnest(case when a.donnees->>'virement' = 'true' then array[3] else array[7, 21] end) v where a.collection = 'anniversaires' and a.donnees->>'souhait' is distinct from 'true') a
          where (jour = to_char(le, 'MM-DD') or jour = '02-29' and to_char(le, 'MM-DD') = '02-28' and to_char(le + 1, 'MM-DD') = '03-01')
            -- déjà acheté ou envoyé : plus de rappel
            and not exists (select 1 from public.documents y where y.collection = 'paiements' and y.donnees->>'anniv' = a.id and y.donnees->>'date' = le::text and (y.donnees->>'paye')::boolean)
        -- juste à souhaiter : le jour même
        union all select 'souhait', string_agg(nom, ', ' order by nom) || case when count(*) > 1 then '. Pense à leur souhaiter.' else '. Pense à lui souhaiter.' end, false
          from (select a.donnees->>'nom' nom, a.donnees->>'jour' jour, d.j le from d, public.documents a where a.collection = 'anniversaires' and a.donnees->>'souhait' = 'true') a
          where jour = to_char(le, 'MM-DD') or jour = '02-29' and to_char(le, 'MM-DD') = '02-28' and to_char(le + 1, 'MM-DD') = '03-01')
  select r.id, r.jour, r.heure, r.titre, coalesce(p.texte, r.texte), case when p.resilier then './?q=resilier' else r.lien end, r.dernier, r.le
  from d cross join public.rappels r left join q on q.id = replace(r.id, '-relance', '') left join p on p.id = r.id
  where extract(hour from p_maintenant) between r.heure and r.heure + 3
    and (r.dernier is null or r.dernier < d.j) and not coalesce(q.oui, false)
    and not exists (select 1 from public.documents where collection = 'reglages' and id = 'rappels' and donnees->>regexp_replace(r.id, '-(note|relance)$', '') = 'false')
    and case when r.id like '%-relance' then coalesce(d.j > q.non and (d.j - q.non) % 2 = 0, false)
      when r.id like 'paiement%' or r.id in ('anniv', 'souhait') then p.texte is not null
      when r.le is not null then r.le = d.j
      when r.jour is null then true
      else q.non is null and least(r.jour, extract(day from date_trunc('month', p_maintenant) + interval '1 month - 1 day')) = extract(day from p_maintenant) end
$$;
revoke execute on function public.rappels_dus(timestamp) from public, anon, authenticated;
grant execute on function public.rappels_dus(timestamp) to service_role;

-- Toutes les heures : s'il y a un rappel à envoyer, réveille la fonction d'envoi.
create function prive.lance_rappels(p_url text) returns void language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.rappels_dus()) then
    perform net.http_post(url := p_url, body := '{}'::jsonb, timeout_milliseconds := 20000,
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

-- Le 2 de chaque mois : l'épargne prévue s'ajoute toute seule, une seule fois par mois (« verse » garde la trace).
create function prive.ajoute_epargne(p_jour date default (now() at time zone 'Europe/Paris')::date) returns int
language plpgsql set search_path = '' as $$
declare k text := to_char(p_jour, 'YYYY-MM'); r record; m numeric; n int := 0;
begin
  if extract(day from p_jour) < 2 then return 0; end if;
  for r in select proprietaire, donnees d from public.documents
           where collection = 'categories' and id = 'epargne' and donnees ? 'avoir' and donnees ? 'verse' and not (donnees->'verse') ? k for update loop
    m := round(coalesce(r.d->'mois'->>k, r.d->>'montant', '0')::numeric + coalesce(r.d->'plusMois'->>k, r.d->>'plus', '0')::numeric, 2);
    update public.documents set donnees = donnees || jsonb_build_object(
      'verse', (donnees->'verse') || jsonb_build_object(k, jsonb_build_object('m', m, 'auto', true)),
      'avoir', (donnees->'avoir') || jsonb_build_object('e', coalesce((donnees->'avoir'->>'e')::numeric, 0) + m))
    where proprietaire = r.proprietaire and collection = 'categories' and id = 'epargne';
    update public.documents set donnees = donnees || jsonb_build_object('epargne', coalesce((donnees->>'epargne')::numeric, 0) + m)
    where proprietaire = r.proprietaire and collection = 'bilans' and id = k;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function prive.ajoute_epargne(date) from public;
-- select cron.schedule('epargne', '1 * * * *', 'select prive.ajoute_epargne()');

-- Cours de bourse : réveille la fonction « cours » après la fermeture.

create function prive.lance_cours(p_url text) returns void language plpgsql set search_path = '' as $$
begin
  perform net.http_post(url := p_url, body := '{}'::jsonb, timeout_milliseconds := 20000,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-minuteur', (select minuteur from public.cles_envoi)));
end $$;
revoke execute on function prive.lance_cours(text) from public;
-- select cron.schedule('cours', '30 22 * * 1-5', $$select prive.lance_cours('https://<projet>.supabase.co/functions/v1/cours')$$);
-- select cron.schedule('cours-matin', '0 5 * * 2-6', $$select prive.lance_cours('https://<projet>.supabase.co/functions/v1/cours')$$);
