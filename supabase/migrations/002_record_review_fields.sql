-- À exécuter si le schéma initial a déjà été installé.
alter table public.records add column if not exists correction text not null default '';
alter table public.records add column if not exists section_corrections jsonb not null default '{}'::jsonb;
alter table public.records add column if not exists feedback text not null default '';
alter table public.records add column if not exists note numeric(4,2) check (note is null or (note >= 0 and note <= 20));
alter table public.records add column if not exists reviewed_at timestamptz;
