-- Migration: Enable Supabase Realtime on key tables.
--
-- Why: Household members need to see new ledger entries and store
-- changes from other members in real time without manual refresh.
-- Adding tables to the supabase_realtime publication enables
-- Supabase's Realtime engine to broadcast PostgreSQL changes.

alter publication supabase_realtime add table ledger_entries;
alter publication supabase_realtime add table stores;
