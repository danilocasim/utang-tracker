/**
 * Hook that wraps useLedger with Supabase Realtime subscriptions.
 *
 * Why: When another household member adds an item or payment, the
 * current user should see it immediately without manual refresh.
 * This hook subscribes to INSERT events on ledger_entries filtered
 * by store_id and calls refetch when new entries arrive.
 */
import { useEffect, useRef } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

import { supabase } from "../../../lib/supabase";
import { useLedger } from "./use-ledger";
import type { LedgerEntryWithProfile } from "./use-ledger";

/** Return type — same as useLedger. */
interface UseRealtimeLedgerResult {
  entries: LedgerEntryWithProfile[];
  balance: number;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Fetches ledger entries and subscribes to realtime changes.
 *
 * Why: Combines initial data fetch (useLedger) with a Supabase Realtime
 * channel that listens for INSERT events on the given store's entries.
 * When a new entry is detected, it triggers a full refetch to ensure
 * consistent ordering and balance computation.
 *
 * @param storeId - The store to watch, or null to skip.
 * @returns Same shape as useLedger — entries, balance, loading, error, refetch.
 */
export const useRealtimeLedger = (
  storeId: string | null,
): UseRealtimeLedgerResult => {
  const ledger = useLedger(storeId);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!storeId) return;

    const channel = supabase
      .channel(`ledger-${storeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ledger_entries",
          filter: `store_id=eq.${storeId}`,
        },
        () => {
          ledger.refetch();
        },
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  return ledger;
};
