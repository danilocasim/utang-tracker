/**
 * Hook to fetch all active stores for a household with summary data.
 *
 * Why: The Home screen needs the list of non-archived stores to display
 * store cards with balance, item count, and last activity. Fetches stores
 * and their ledger entries in a single query using Supabase nested select,
 * then computes summaries client-side.
 */
import { useEffect, useState } from "react";

import { supabase } from "../../../lib/supabase";
import type { Store } from "../../../types/database";

/** Store with computed summary fields for the Home screen. */
export interface StoreWithSummary extends Store {
  balance: number;
  itemCount: number;
  lastActivity: string | null;
}

/** Return type for useStores hook. */
interface UseStoresResult {
  stores: StoreWithSummary[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Fetches all active (non-archived) stores with balance summaries.
 *
 * Why: A single query with nested select avoids N+1. Ledger entries
 * are fetched inline, then balance (items - payments), item count,
 * and last activity date are computed per store.
 *
 * @param householdId - The household to fetch stores for.
 * @returns Object with enriched `stores` array, `loading`, `error`, `refetch`.
 */
export const useStores = (householdId: string | null): UseStoresResult => {
  const [stores, setStores] = useState<StoreWithSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStores = async (): Promise<void> => {
    if (!householdId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("stores")
      .select("*, ledger_entries(type, amount, created_at)")
      .eq("household_id", householdId)
      .eq("is_archived", false)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }

    type StoreRow = Store & {
      ledger_entries: { type: string; amount: number; created_at: string }[];
    };
    const rows = (data as StoreRow[] | null) ?? [];

    const enriched: StoreWithSummary[] = rows.map((store) => {
      const entries = store.ledger_entries ?? [];
      let balance = 0;
      let itemCount = 0;
      let lastActivity: string | null = null;

      for (const entry of entries) {
        if (entry.type === "item") {
          balance += entry.amount;
          itemCount += 1;
        } else {
          balance -= entry.amount;
        }
        if (!lastActivity || entry.created_at > lastActivity) {
          lastActivity = entry.created_at;
        }
      }

      // Omit ledger_entries from the spread to keep the shape clean
      const { ledger_entries: _, ...storeFields } = store;
      return { ...storeFields, balance, itemCount, lastActivity };
    });

    setStores(enriched);
    setError(null);
    setLoading(false);
  };

  useEffect(() => {
    void fetchStores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [householdId]);

  return { stores, loading, error, refetch: () => void fetchStores() };
};
