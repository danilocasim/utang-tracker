/**
 * Hook to fetch cross-store activity feed for a household.
 *
 * Why: The Activity tab shows a chronological feed of all ledger entries
 * from every store in the household. Users need to see who added what,
 * at which store, and when — so they stay informed about household
 * spending without checking each store individually.
 */
import { useEffect, useState } from "react";

import { supabase } from "../../../lib/supabase";

/** An activity entry with store and profile context. */
export interface ActivityEntry {
  id: string;
  type: "item" | "payment";
  description: string;
  amount: number;
  createdAt: string;
  addedBy: string;
  addedByName: string;
  storeId: string;
  storeName: string;
}

/** Return type for useActivity hook. */
interface UseActivityResult {
  entries: ActivityEntry[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/** Maximum entries to fetch in the activity feed. */
const ACTIVITY_LIMIT = 50;

/**
 * Fetches all recent ledger entries across stores in a household.
 *
 * Why: We join ledger_entries with stores (for name) and profiles
 * (for display_name) so each activity item has full context. Results
 * are filtered by stores belonging to the given household and ordered
 * by created_at DESC. We limit to the most recent entries for perf.
 *
 * @param householdId - The household to fetch activity for.
 * @returns Activity entries, loading state, error, and refetch function.
 */
export const useActivity = (householdId: string | null): UseActivityResult => {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivity = async (): Promise<void> => {
    if (!householdId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error: queryError } = await supabase
      .from("ledger_entries")
      .select(
        "*, stores!ledger_entries_store_id_fkey(name), profiles!ledger_entries_added_by_fkey(display_name)",
      )
      .eq("stores.household_id", householdId)
      .order("created_at", { ascending: false })
      .limit(ACTIVITY_LIMIT);

    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }

    const mapped: ActivityEntry[] = ((data ?? []) as unknown[]).map((row) => {
      const r = row as {
        id: string;
        type: "item" | "payment";
        description: string;
        amount: number;
        created_at: string;
        added_by: string;
        store_id: string;
        stores: { name: string } | null;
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
        storeId: r.store_id,
        storeName: r.stores?.name ?? "Unknown Store",
      };
    });

    setEntries(mapped);
    setError(null);
    setLoading(false);
  };

  useEffect(() => {
    void fetchActivity();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [householdId]);

  return {
    entries,
    loading,
    error,
    refetch: () => void fetchActivity(),
  };
};
