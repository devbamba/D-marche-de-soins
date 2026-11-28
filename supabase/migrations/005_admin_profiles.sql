-- Étape 2 : préparer les profils et les droits de l'interface d'administration.
-- À exécuter après 004_admin_role.sql.

alter table public.profiles add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id and (p.email is null or p.email = '');

create or replace function public.create_profile_for_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles"
  on public.profiles for select using (public.current_role() = 'admin');

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
  on public.profiles for update using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

drop policy if exists "Admins can read all records" on public.records;
create policy "Admins can read all records"
  on public.records for select using (public.current_role() = 'admin');

drop policy if exists "Admins can update all records" on public.records;
create policy "Admins can update all records"
  on public.records for update using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
