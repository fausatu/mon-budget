-- Base de « Mon budget ». À lancer une fois dans un projet Supabase vide.
-- Règle : seule la personne inscrite dans public.acces lit et écrit, et uniquement ses propres lignes.

create table public.acces (personne uuid primary key references auth.users(id) on delete cascade);
alter table public.acces enable row level security;
revoke all on public.acces from anon, authenticated;
grant select on public.acces to authenticated;
create policy "voir son accès" on public.acces for select to authenticated using (personne = (select auth.uid()));

create table public.documents (
  proprietaire uuid not null default auth.uid() references auth.users(id) on delete cascade,
  collection text not null check (collection in ('reglages','suivi','produits','bilans','categories','paiements','anniversaires')),
  id text not null check (length(id) between 1 and 100),
  donnees jsonb not null check (jsonb_typeof(donnees) = 'object'),
  modifie_le timestamptz not null default now(),
  primary key (proprietaire, collection, id)
);
alter table public.documents enable row level security;
revoke all on public.documents from anon, authenticated;
grant select, insert, update, delete on public.documents to authenticated;
create policy "seulement ses lignes" on public.documents for all to authenticated
  using (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where personne = (select auth.uid())))
  with check (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where personne = (select auth.uid())));

create function public.date_modif() returns trigger language plpgsql set search_path = '' as
$$ begin new.modifie_le := now(); return new; end $$;
create trigger date_modif before update on public.documents for each row execute function public.date_modif();

-- Change quelques champs sans écraser les autres. Respecte les règles ci-dessus (security invoker).
create function public.modifier_document(p_collection text, p_id text, p_ajout jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  update public.documents set donnees = donnees || p_ajout
  where proprietaire = (select auth.uid()) and collection = p_collection and id = p_id;
  return found;
end $$;
revoke execute on function public.modifier_document(text, text, jsonb) from public, anon;
grant execute on function public.modifier_document(text, text, jsonb) to authenticated;

-- L'app se met à jour toute seule quand une ligne change.
alter publication supabase_realtime add table public.documents;

-- Photos : dossier privé, un sous-dossier par personne.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg','image/png','image/webp','image/heic','image/heif']);
create policy "voir ses photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.acces where personne = (select auth.uid())));
create policy "ajouter ses photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.acces where personne = (select auth.uid())));

-- Après avoir créé le compte (Authentication > Users > Add user) :
-- insert into public.acces (personne) select id from auth.users where email = '...';
-- et couper les inscriptions : Authentication > Sign In / Providers > Allow new users to sign up.
