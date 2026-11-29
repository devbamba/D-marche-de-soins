-- Autoriser uniquement l'encadreur auquel le dossier est attribué à le supprimer.
grant delete on public.records to authenticated;

drop policy if exists "Supervisors can delete assigned records" on public.records;
create policy "Supervisors can delete assigned records"
  on public.records for delete using (
    supervisor_id = auth.uid() and public.current_role() = 'supervisor'
  );
