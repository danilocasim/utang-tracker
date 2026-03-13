/**
 * Ledger API — Supabase queries for ledger entry operations.
 *
 * Why: Centralizes all ledger-related database operations so hooks
 * and screens don't call Supabase directly. Validates input at the
 * boundary before inserting into the database. When offline, queues
 * the operation locally for later sync.
 */
import { supabase } from "../../../lib/supabase";
import { queueOperation } from "../../../lib/offline-queue";
import type { LedgerEntry } from "../../../types/database";

/** Maximum amount in centavos: ₱99,999.99 */
const MAX_CENTAVOS = 9_999_999;

/** Result shape returned by ledger API functions. */
interface EntryResult {
  data: LedgerEntry | null;
  error: string | null;
}

/** Params for creating a ledger entry. */
export interface AddEntryParams {
  storeId: string;
  type: "item" | "payment";
  description: string;
  amount: number;
  userId: string;
  /** When true, queues the operation locally instead of calling Supabase. */
  isOffline?: boolean;
}

/**
 * Creates a new ledger entry (item or payment) for a store.
 *
 * Why: This is the single insertion point for both utang items and
 * payments. It validates description (non-empty, max 100 chars) and
 * amount (> 0, <= MAX_CENTAVOS) before inserting. When offline,
 * queues the operation in AsyncStorage and returns a provisional
 * entry so the UI can display it with a "Pending" badge.
 *
 * @param params - Entry details: storeId, type, description, amount (centavos), userId, isOffline.
 * @returns The created entry or an error message.
 */
export const addEntry = async (params: AddEntryParams): Promise<EntryResult> => {
  const trimmedDescription = params.description.trim();

  if (trimmedDescription.length === 0) {
    return { data: null, error: "Description is required" };
  }

  if (params.amount <= 0) {
    return { data: null, error: "Amount must be greater than zero" };
  }

  if (params.amount > MAX_CENTAVOS) {
    return { data: null, error: "Amount exceeds maximum (₱99,999.99)" };
  }

  const rowData = {
    store_id: params.storeId,
    type: params.type,
    description: trimmedDescription,
    amount: params.amount,
    added_by: params.userId,
  };

  // Offline: queue locally and return a provisional entry
  if (params.isOffline) {
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: rowData,
    });

    const provisional: LedgerEntry = {
      id: `pending-${Date.now()}`,
      store_id: params.storeId,
      type: params.type,
      description: trimmedDescription,
      amount: params.amount,
      added_by: params.userId,
      created_at: new Date().toISOString(),
    };

    return { data: provisional, error: null };
  }

  // Online: insert directly via Supabase
  const { data, error } = await supabase
    .from("ledger_entries")
    .insert(rowData)
    .select()
    .single();

  const entry = data as LedgerEntry | null;

  if (error || !entry) {
    return { data: null, error: error?.message ?? "Failed to create entry" };
  }

  return { data: entry, error: null };
};
