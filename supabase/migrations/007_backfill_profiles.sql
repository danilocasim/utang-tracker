-- Migration: Backfill missing profiles for existing auth users.
--
-- Root cause: If a user signed up before the handle_new_user() trigger
-- was created (or before the INSERT RLS policy on profiles existed),
-- their profile row was never created. This causes a foreign key
-- violation on households.created_by → profiles(id) when they try
-- to create a household.
--
-- Fix: Insert a profile row for every auth.users row that doesn't
-- already have one. Uses the user's raw_user_meta_data for the
-- display_name, falling back to 'User'.

insert into public.profiles (id, display_name, phone)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'display_name', 'User'),
  u.phone
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
