/**
 * Hook to fetch ledger entries and compute balance for a store.
 *
 * Why: The store detail screen needs the full list of entries (items
 * and payments) plus the computed balance. Entries are fetched with
 * a join to profiles to get the display name of who added each entry.
 */
import { useEffect, useState } from "react";

import { supabase } from "../../../lib/supabase";

/** A ledger entry with the display name of who added it. */
export interface LedgerEntryWithProfile {
  id: string;
  type: "item" | "payment";
  description: string;
  amount: number;
  createdAt: string;
  addedBy: string;
  addedByName: string;
}

/** Return type for useLedger hook. */
interface UseLedgerResult {
  entries: LedgerEntryWithProfile[];
  balance: number;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Fetches ledger entries for a store and computes the balance.
 *
 * Why: Balance = sum(item amounts) - sum(payment amounts). We compute
 * this client-side from the full entry list so it stays in sync with
 * what the user sees. Entries come sorted by created_at DESC.
 *
 * @param storeId - The store to fetch entries for.
 * @returns Entries, balance, loading state, error, and refetch function.
 */
export const useLedger = (storeId: string | null): UseLedgerResult => {
  const [entries, setEntries] = useState<LedgerEntryWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEntries = async (): Promise<void> => {
    if (!storeId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error: queryError } = await supabase
      .from("ledger_entries")
      .select("*, profiles!ledger_entries_added_by_fkey(display_name)")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }

    const mapped: LedgerEntryWithProfile[] = ((data ?? []) as unknown[]).map(
      (row) => {
        const r = row as {
          id: string;
          type: "item" | "payment";
          description: string;
          amount: number;
          created_at: string;
          added_by: string;
          profiles: { display_name: string } | null;
        };
        return {
          id: r.id,
          type: r.type,
          description: r.description,
          amount: r.amount,
          createdAt: r.created_at,
          addedBy: r.added_by,
          addedByName: r.profiles?.display_name ?? "Unknown",
        };
      },
    );

    setEntries(mapped);
    setError(null);
    setLoading(false);
  };

  useEffect(() => {
    void fetchEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  const balance = entries.reduce((acc, entry) => {
    return entry.type === "item" ? acc + entry.amount : acc - entry.amount;
  }, 0);

  return { entries, balance, loading, error, refetch: () => void fetchEntries() };
};
