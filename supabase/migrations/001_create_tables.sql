-- Migration: Create initial tables for Utang Tracker
-- Run this in the Supabase SQL editor or via supabase db push

-- profiles (extends auth.users)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  phone text unique,
  avatar_emoji text default '😀',
  created_at timestamptz default now()
);

-- households
create table if not exists households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null,
  created_by uuid references profiles(id) not null,
  created_at timestamptz default now()
);

-- household_members (join table)
create table if not exists household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade not null,
  profile_id uuid references profiles(id) on delete cascade not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz default now(),
  unique(household_id, profile_id)
);

-- stores
create table if not exists stores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade not null,
  name text not null,
  notes text,
  is_archived boolean default false,
  created_by uuid references profiles(id) not null,
  created_at timestamptz default now()
);

-- ledger_entries (append-only — no edit/delete in v1)
create table if not exists ledger_entries (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references stores(id) on delete cascade not null,
  type text not null check (type in ('item', 'payment')),
  description text not null,
  amount integer not null check (amount > 0),
  added_by uuid references profiles(id) not null,
  created_at timestamptz default now()
);

-- Indexes for query performance
create index if not exists idx_profiles_phone on profiles(phone);
create index if not exists idx_households_invite_code on households(invite_code);
create index if not exists idx_household_members_household on household_members(household_id);
create index if not exists idx_household_members_profile on household_members(profile_id);
create index if not exists idx_stores_household on stores(household_id);
create index if not exists idx_ledger_store on ledger_entries(store_id);
create index if not exists idx_ledger_store_created on ledger_entries(store_id, created_at desc);

-- Trigger: auto-create profile when a user signs up via Supabase Auth
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', 'User'),
    new.phone
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
