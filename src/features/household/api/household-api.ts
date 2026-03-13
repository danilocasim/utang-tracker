/**
 * Household API — Supabase queries for household operations.
 *
 * Why: Centralizes all household-related database operations so hooks
 * and screens don't call Supabase directly. This makes testing easier
 * (mock one import) and keeps query logic in one place.
 */
import { supabase } from "../../../lib/supabase";
import { generateInviteCode } from "../utils/invite-code";
import type { Household } from "../../../types/database";

/** Result shape returned by household API functions. */
interface HouseholdResult {
  data: Household | null;
  error: string | null;
}

/**
 * Creates a new household and adds the creator as admin.
 *
 * Why: Two sequential inserts — households then household_members.
 * Supabase client doesn't support multi-table transactions, but
 * the inserts are safe: if the member insert fails, the household
 * exists but is orphaned (can be cleaned up or retried).
 *
 * @param name - Display name for the household (e.g. "Dela Cruz Family").
 * @param userId - The profile ID of the creating user.
 * @returns The created household or an error message.
 */
export const createHousehold = async (
  name: string,
  userId: string,
): Promise<HouseholdResult> => {
  const inviteCode = generateInviteCode();

  const { data, error: householdError } = await supabase
    .from("households")
    .insert({
      name,
      created_by: userId,
      invite_code: inviteCode,
    })
    .select()
    .single();

  const household = data as Household | null;

  if (householdError || !household) {
    return {
      data: null,
      error: householdError?.message ?? "Failed to create household",
    };
  }

  const { error: memberError } = await supabase
    .from("household_members")
    .insert({
      household_id: household.id,
      profile_id: userId,
      role: "admin" as const,
    });

  if (memberError) {
    return { data: null, error: memberError.message };
  }

  return { data: household, error: null };
};

/**
 * Joins an existing household by invite code.
 *
 * Why: Looks up the household by invite_code, then inserts
 * the user as a "member" role in household_members.
 *
 * @param inviteCode - The 6-character code shared by the household admin.
 * @param userId - The profile ID of the joining user.
 * @returns The joined household or an error message.
 */
export const joinHousehold = async (
  inviteCode: string,
  userId: string,
): Promise<HouseholdResult> => {
  const { data, error: lookupError } = await supabase
    .from("households")
    .select("*")
    .eq("invite_code", inviteCode)
    .single();

  const household = data as Household | null;

  if (lookupError || !household) {
    return { data: null, error: "Invalid invite code" };
  }

  const { error: memberError } = await supabase
    .from("household_members")
    .insert({
      household_id: household.id,
      profile_id: userId,
      role: "member" as const,
    });

  if (memberError) {
    return { data: null, error: memberError.message };
  }

  return { data: household, error: null };
};
