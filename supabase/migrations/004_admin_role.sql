-- Étape 1 : ajouter la valeur admin.
-- Exécutez cette requête seule, puis lancez la migration 005.
alter type public.app_role add value if not exists 'admin';
