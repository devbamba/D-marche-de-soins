-- Allow a new user to choose the supervisor role during self-service signup.
-- Only the exact supervisor request is accepted; admin remains admin-only.

create or replace function public.create_profile_for_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'requested_role' = 'supervisor'
      then 'supervisor'::public.app_role
      else 'student'::public.app_role
    end
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
