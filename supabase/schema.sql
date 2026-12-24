-- Schéma de base pour Démarche de Soins.
-- À exécuter dans Supabase > SQL Editor.

create type public.app_role as enum ('student', 'supervisor');
create type public.record_status as enum ('draft', 'submitted', 'revision', 'validated');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.app_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  supervisor_id uuid references public.profiles(id) on delete set null,
  title text not null,
  data jsonb not null default '{}'::jsonb,
  status public.record_status not null default 'draft',
  correction text not null default '',
  section_corrections jsonb not null default '{}'::jsonb,
  feedback text not null default '',
  note numeric(4,2) check (note is null or (note >= 0 and note <= 20)),
  reviewed_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.records(id) on delete cascade,
  supervisor_id uuid not null references public.profiles(id) on delete cascade,
  section_corrections jsonb not null default '{}'::jsonb,
  comment text not null default '',
  note numeric(4,2) check (note is null or (note >= 0 and note <= 20)),
  created_at timestamptz not null default now()
);

create or replace function public.current_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.create_profile_for_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'requested_role' = 'supervisor'
      then 'supervisor'::public.app_role
      else 'student'::public.app_role
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_user();

alter table public.profiles enable row level security;
alter table public.records enable row level security;
alter table public.reviews enable row level security;

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.records to authenticated;
grant select, insert, update on public.reviews to authenticated;

create policy "Users can read their own profile"
  on public.profiles for select using (id = auth.uid());

create policy "Students can read their own records"
  on public.records for select using (student_id = auth.uid());

create policy "Supervisors can read assigned records"
  on public.records for select using (supervisor_id = auth.uid() and public.current_role() = 'supervisor');

create policy "Students can create their records"
  on public.records for insert with check (student_id = auth.uid());

create policy "Students can update their records"
  on public.records for update using (student_id = auth.uid()) with check (student_id = auth.uid());

create policy "Students and supervisors can read related reviews"
  on public.reviews for select using (
    supervisor_id = auth.uid()
    or exists (select 1 from public.records r where r.id = record_id and r.student_id = auth.uid())
  );

create policy "Assigned supervisors can create reviews"
  on public.reviews for insert with check (
    supervisor_id = auth.uid()
    and public.current_role() = 'supervisor'
    and exists (select 1 from public.records r where r.id = record_id and r.supervisor_id = auth.uid())
  );

create policy "Supervisors can update their reviews"
  on public.reviews for update using (supervisor_id = auth.uid()) with check (supervisor_id = auth.uid());
