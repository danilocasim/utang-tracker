-- Migration: Fix household creation RLS.
--
-- Root cause: When creating a household, the app does
-- .insert().select().single() — the SELECT requires a passing
-- SELECT policy. But the only SELECT policy checks household_members,
-- and the user isn't a member yet (that insert comes after).
--
-- Fix: Add a SELECT policy that lets users see households they created.
-- Also add an UPDATE policy for stores (archive/soft-delete).

-- Let creators see their household immediately after insert
create policy "Creators read own household" on households
  for select using (auth.uid() = created_by);

-- Allow store updates (needed for archive/soft-delete)
create policy "Members update stores" on stores
  for update using (household_id in (select get_my_household_ids()));
