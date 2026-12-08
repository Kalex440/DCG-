-- Site DCG : tables des progrès. À coller une fois dans Supabase > SQL Editor > Run.

create table if not exists public.tentatives (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapitre text not null,
  question text not null,
  juste boolean not null,
  date date not null
);

create table if not exists public.chapitres (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapitre text not null,
  statut text not null check (statut in ('À faire', 'En cours', 'Vu')),
  meilleur_score integer not null default 0 check (meilleur_score between 0 and 100),
  maj timestamptz not null default now(),
  primary key (user_id, chapitre)
);

create index if not exists tentatives_user_idx on public.tentatives (user_id, question);

-- Règles d'accès : chacun ne voit et ne modifie que ses propres lignes.
alter table public.tentatives enable row level security;
alter table public.chapitres enable row level security;

create policy "tentatives : lecture perso" on public.tentatives for select using (user_id = auth.uid());
create policy "tentatives : ajout perso" on public.tentatives for insert with check (user_id = auth.uid());
create policy "chapitres : lecture perso" on public.chapitres for select using (user_id = auth.uid());
create policy "chapitres : ajout perso" on public.chapitres for insert with check (user_id = auth.uid());
create policy "chapitres : maj perso" on public.chapitres for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Accès par l'API pour les utilisateurs connectés uniquement (les règles ci-dessus limitent à leurs lignes).
grant select, insert on public.tentatives to authenticated;
grant select, insert, update on public.chapitres to authenticated;
