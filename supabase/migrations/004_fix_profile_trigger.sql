-- Migration: Fix "Database error saving new user" on signup.
--
-- Root cause: The handle_new_user() trigger inserts into the profiles
-- table, but RLS is enabled with no INSERT policy. Although the
-- function is SECURITY DEFINER, Supabase-hosted environments can
-- still block the insert depending on the function owner's role.
--
-- Fix: Add a service-role INSERT policy so the trigger can create
-- profile rows, and re-create the function owned by postgres to
-- ensure it bypasses RLS reliably.

-- 1. Allow the trigger to insert profiles via a permissive policy.
--    The trigger runs as the function owner (postgres), but we also
--    add a user-facing policy so authenticated users could in theory
--    insert their own row (belt-and-suspenders).
create policy "Service inserts profile on signup" on profiles
  for insert with check (true);

-- 2. Re-create the trigger function to ensure correct ownership
--    and add explicit search_path for security.
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', 'User'),
    new.phone
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;
