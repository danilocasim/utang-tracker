/**
 * Archive store — soft delete that hides a store from the home list.
 *
 * Why: We never destroy ledger data. Archiving sets is_archived=true
 * so the store disappears from the active list but all entries are
 * preserved for historical records. This is safer than deletion and
 * allows for future "unarchive" functionality.
 */
import { supabase } from "../../../lib/supabase";
import type { Store } from "../../../types/database";

/** Result shape for archive operation. */
interface ArchiveResult {
  data: Store | null;
  error: string | null;
}

/**
 * Sets is_archived=true on the given store.
 *
 * Why: Soft delete preserves all ledger history. The store and its
 * entries remain in the database but are filtered out of active queries.
 *
 * @param storeId - The store ID to archive.
 * @returns The updated store or an error message.
 */
export const archiveStore = async (storeId: string): Promise<ArchiveResult> => {
  const { data, error } = await supabase
    .from("stores")
    .update({ is_archived: true })
    .eq("id", storeId)
    .select()
    .single();

  if (error || !data) {
    return { data: null, error: error?.message ?? "Failed to archive store" };
  }

  return { data: data as Store, error: null };
};
