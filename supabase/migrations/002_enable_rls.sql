-- Migration: Enable Row Level Security on all tables
-- Run this in the Supabase SQL editor after 001_create_tables.sql
--
-- NOTE: Uses a SECURITY DEFINER helper function to avoid infinite
-- recursion when household_members policies reference themselves.

-- Helper function: bypasses RLS to get the current user's household IDs.
-- Must be created before the policies that reference it.
create or replace function get_my_household_ids()
returns setof uuid as $$
  select household_id
  from public.household_members
  where profile_id = auth.uid();
$$ language sql security definer stable set search_path = public;

-- profiles: users can read/update their own, trigger can insert
alter table profiles enable row level security;
create policy "Users read own profile" on profiles
  for select using (auth.uid() = id);
create policy "Users update own profile" on profiles
  for update using (auth.uid() = id);
create policy "Service inserts profile on signup" on profiles
  for insert with check (true);

-- households: members can read their households
alter table households enable row level security;
create policy "Members read household" on households
  for select using (id in (select get_my_household_ids()));
create policy "Authenticated users create household" on households
  for insert with check (auth.uid() = created_by);

-- household_members: members can see co-members
alter table household_members enable row level security;
create policy "Members read co-members" on household_members
  for select using (household_id in (select get_my_household_ids()));
create policy "Users join household" on household_members
  for insert with check (auth.uid() = profile_id);

-- stores: household members can CRUD
alter table stores enable row level security;
create policy "Members read stores" on stores
  for select using (household_id in (select get_my_household_ids()));
create policy "Members create stores" on stores
  for insert with check (
    household_id in (select get_my_household_ids())
    and auth.uid() = created_by
  );

-- ledger_entries: household members can read/create
alter table ledger_entries enable row level security;
create policy "Members read entries" on ledger_entries
  for select using (
    store_id in (
      select s.id from stores s
      where s.household_id in (select get_my_household_ids())
    )
  );
create policy "Members create entries" on ledger_entries
  for insert with check (
    store_id in (
      select s.id from stores s
      where s.household_id in (select get_my_household_ids())
    )
    and auth.uid() = added_by
  );
