-- Bibliothèque et annales (PDF). À coller une fois dans Supabase > SQL Editor > Run.

-- 1. Seau de stockage privé : PDF uniquement, 50 Mo max par fichier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 52428800, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/pdf'];

-- Chacun ne lit, n'ajoute et ne supprime que les fichiers de son propre dossier (<user_id>/...).
drop policy if exists "documents : lecture perso" on storage.objects;
drop policy if exists "documents : ajout perso" on storage.objects;
drop policy if exists "documents : suppression perso" on storage.objects;
create policy "documents : lecture perso" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documents : ajout perso" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documents : suppression perso" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- 2. Fiche de chaque PDF (titre, UE, année).
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rubrique text not null check (rubrique in ('bibliotheque', 'annales')),
  titre text not null check (char_length(titre) between 1 and 200),
  ue text check (ue in ('ue1', 'ue5', 'ue8', 'ue9')),
  annee integer check (annee between 1990 and 2100),
  chemin text not null unique,
  taille bigint not null default 0,
  ajoute timestamptz not null default now()
);

alter table public.documents enable row level security;
drop policy if exists "documents : lecture" on public.documents;
drop policy if exists "documents : ajout" on public.documents;
drop policy if exists "documents : suppression" on public.documents;
create policy "documents : lecture" on public.documents for select using (user_id = auth.uid());
create policy "documents : ajout" on public.documents for insert with check (user_id = auth.uid());
create policy "documents : suppression" on public.documents for delete using (user_id = auth.uid());
grant select, insert, delete on public.documents to authenticated;
