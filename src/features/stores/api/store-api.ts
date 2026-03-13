/**
 * Store API — Supabase queries for store operations.
 *
 * Why: Centralizes all store-related database operations so hooks
 * and screens don't call Supabase directly. Validates input at the
 * boundary before hitting the database.
 */
import { supabase } from "../../../lib/supabase";
import type { Store } from "../../../types/database";

/** Result shape returned by store API functions. */
interface StoreResult {
  data: Store | null;
  error: string | null;
}

/** Params for creating a store. */
interface CreateStoreParams {
  name: string;
  householdId: string;
  userId: string;
  notes?: string;
}

/**
 * Creates a new store for the given household.
 *
 * Why: Validates the store name is non-empty before inserting.
 * Each store belongs to one household and tracks who created it.
 *
 * @param params - Store name, household ID, user ID, and optional notes.
 * @returns The created store or an error message.
 */
export const createStore = async (
  params: CreateStoreParams,
): Promise<StoreResult> => {
  const trimmedName = params.name.trim();

  if (trimmedName.length === 0) {
    return { data: null, error: "Store name is required" };
  }

  const { data, error } = await supabase
    .from("stores")
    .insert({
      name: trimmedName,
      household_id: params.householdId,
      created_by: params.userId,
      notes: params.notes ?? null,
    })
    .select()
    .single();

  const store = data as Store | null;

  if (error || !store) {
    return { data: null, error: error?.message ?? "Failed to create store" };
  }

  return { data: store, error: null };
};
