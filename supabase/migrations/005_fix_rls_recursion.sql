-- Migration: Fix infinite recursion in RLS policies.
--
-- Root cause: The household_members SELECT policy queries
-- household_members itself to check membership, creating
-- infinite recursion. The households and stores policies
-- also reference household_members, triggering the same loop.
--
-- Fix: Create a SECURITY DEFINER helper function that bypasses
-- RLS to look up the user's household IDs, then use it in all
-- policies that need to check household membership.

-- 1. Drop the broken policies
drop policy if exists "Members read household" on households;
drop policy if exists "Members read co-members" on household_members;
drop policy if exists "Members read stores" on stores;
drop policy if exists "Members create stores" on stores;
drop policy if exists "Members read entries" on ledger_entries;
drop policy if exists "Members create entries" on ledger_entries;

-- 2. Create a helper function that bypasses RLS to get
--    the current user's household IDs.
create or replace function get_my_household_ids()
returns setof uuid as $$
  select household_id
  from public.household_members
  where profile_id = auth.uid();
$$ language sql security definer stable set search_path = public;

-- 3. Recreate policies using the helper function

-- households: members can read their households
create policy "Members read household" on households
  for select using (id in (select get_my_household_ids()));

-- household_members: members can see co-members
create policy "Members read co-members" on household_members
  for select using (household_id in (select get_my_household_ids()));

-- stores: household members can read
create policy "Members read stores" on stores
  for select using (household_id in (select get_my_household_ids()));

-- stores: household members can create
create policy "Members create stores" on stores
  for insert with check (
    household_id in (select get_my_household_ids())
    and auth.uid() = created_by
  );

-- ledger_entries: household members can read
create policy "Members read entries" on ledger_entries
  for select using (
    store_id in (
      select s.id from stores s
      where s.household_id in (select get_my_household_ids())
    )
  );

-- ledger_entries: household members can create
create policy "Members create entries" on ledger_entries
  for insert with check (
    store_id in (
      select s.id from stores s
      where s.household_id in (select get_my_household_ids())
    )
    and auth.uid() = added_by
  );
