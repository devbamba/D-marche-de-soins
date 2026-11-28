-- Autoriser les utilisateurs connectés à utiliser les tables de l'application.
-- La sécurité reste assurée par les politiques RLS ci-dessous et dans schema.sql.

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.records to authenticated;
grant select, insert, update on public.reviews to authenticated;

-- Autoriser un encadreur assigné à mettre à jour le statut et la revue du dossier.
drop policy if exists "Supervisors can update assigned records" on public.records;
create policy "Supervisors can update assigned records"
  on public.records for update using (
    supervisor_id = auth.uid() and public.current_role() = 'supervisor'
  ) with check (
    supervisor_id = auth.uid() and public.current_role() = 'supervisor'
  );
