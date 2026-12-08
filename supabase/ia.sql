-- Tuteur IA : compteur de demandes par jour (limite appliquée dans la fonction « tuteur »).
-- À coller une fois dans Supabase > SQL Editor > Run.

create table if not exists public.usage_ia (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jour date not null default current_date,
  nb integer not null default 0,
  primary key (user_id, jour)
);

alter table public.usage_ia enable row level security;
create policy "usage_ia : lecture perso" on public.usage_ia for select using (user_id = auth.uid());

create or replace function public.incrementer_usage_ia() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  insert into usage_ia (user_id, jour, nb) values (auth.uid(), current_date, 1)
  on conflict (user_id, jour) do update set nb = usage_ia.nb + 1
  returning nb into n;
  return n;
end $$;

revoke all on function public.incrementer_usage_ia() from public, anon;
grant execute on function public.incrementer_usage_ia() to authenticated;
