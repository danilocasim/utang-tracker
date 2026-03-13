/**
 * Hook to fetch the current user's household.
 *
 * Why: Nearly every screen in the app group needs to know which household
 * the user belongs to. This hook queries household_members with a join
 * to households, so we get the full household object in one query.
 */
import { useEffect, useState, useCallback, useRef } from "react";

import { supabase } from "../../../lib/supabase";
import type { Household } from "../../../types/database";

/** Return type for useHousehold hook. */
interface UseHouseholdResult {
  household: Household | null;
  loading: boolean;
  refetch: () => Promise<void>;
}

/**
 * Fetches the household the given user belongs to.
 *
 * Why: We query household_members filtered by profile_id and join
 * households via the foreign key. In v1 a user belongs to at most
 * one household, so `.single()` is safe.
 *
 * Exposes `refetch` (returns a Promise) so callers (e.g. create/join
 * screens) can await the re-query before navigating.
 *
 * @param userId - The profile ID to look up membership for.
 * @returns Object with `household` (null if none), `loading` flag, and `refetch`.
 */
export const useHousehold = (userId: string | null): UseHouseholdResult => {
  const [household, setHousehold] = useState<Household | null>(null);
  const [loading, setLoading] = useState(true);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  const fetchHousehold = useCallback(async (): Promise<void> => {
    const uid = userIdRef.current;
    if (!uid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("household_members")
      .select("household_id, households(*)")
      .eq("profile_id", uid)
      .single();

    if (error || !data) {
      setHousehold(null);
    } else {
      const joined = data as unknown as {
        households: Household;
      };
      setHousehold(joined.households);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchHousehold();
  }, [userId, fetchHousehold]);

  return { household, loading, refetch: fetchHousehold };
};
