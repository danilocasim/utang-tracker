/**
 * Hook to fetch all members of a household.
 *
 * Why: The members screen needs to display every user in the household
 * with their profile info (name, avatar) and role (admin/member).
 * We join household_members with profiles via the foreign key.
 */
import { useEffect, useState } from "react";

import { supabase } from "../../../lib/supabase";
import type { Profile, HouseholdMember } from "../../../types/database";

/** A household member with their profile data joined in. */
export interface MemberWithProfile extends HouseholdMember {
  profiles: Profile;
}

/** Return type for useMembers hook. */
export interface UseMembersReturn {
  members: MemberWithProfile[];
  isLoading: boolean;
  error: string | null;
}

/**
 * Fetches all members of the given household with profile joins.
 *
 * Why: We query household_members filtered by household_id and join
 * profiles via the FK. Ordered by joined_at so the creator (admin)
 * typically appears first.
 *
 * @param householdId - The household to fetch members for.
 * @returns Members array, loading flag, and error.
 */
export const useMembers = (householdId: string | null): UseMembersReturn => {
  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!householdId) {
      setIsLoading(false);
      return;
    }

    const fetchMembers = async (): Promise<void> => {
      const { data, error: fetchError } = await supabase
        .from("household_members")
        .select("*, profiles(*)")
        .eq("household_id", householdId);

      if (fetchError) {
        setError(fetchError.message);
        setMembers([]);
      } else {
        setMembers((data as unknown as MemberWithProfile[]) ?? []);
      }

      setIsLoading(false);
    };

    void fetchMembers();
  }, [householdId]);

  return { members, isLoading, error };
};
