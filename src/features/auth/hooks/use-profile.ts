/**
 * Hook to fetch and update the current user's profile.
 *
 * Why: The settings screen (and future profile-aware components) need
 * to read and write profile fields like display_name and avatar_emoji.
 * This hook fetches the profile on mount and exposes an updateProfile
 * function for partial updates.
 */
import { useCallback, useEffect, useState } from "react";

import { supabase } from "../../../lib/supabase";
import type { Profile } from "../../../types/database";

/** Fields that can be updated on a profile. */
interface ProfileUpdate {
  display_name?: string;
  avatar_emoji?: string;
}

/** Return type for useProfile hook. */
export interface UseProfileReturn {
  profile: Profile | null;
  isLoading: boolean;
  error: string | null;
  updateProfile: (updates: ProfileUpdate) => Promise<void>;
}

/**
 * Fetches the current user's profile and provides an update function.
 *
 * Why: We get the user ID from `supabase.auth.getUser()`, then query
 * profiles by ID. The update function validates inputs (e.g. rejects
 * empty display_name) before sending to Supabase.
 *
 * @returns Profile data, loading state, error, and update function.
 */
export const useProfile = (): UseProfileReturn => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async (): Promise<void> => {
      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (userError || !userData.user) {
        setIsLoading(false);
        return;
      }

      setUserId(userData.user.id);

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userData.user.id)
        .single();

      if (profileError || !data) {
        setProfile(null);
      } else {
        setProfile(data as Profile);
      }

      setIsLoading(false);
    };

    void fetchProfile();
  }, []);

  const updateProfile = useCallback(
    async (updates: ProfileUpdate): Promise<void> => {
      setError(null);

      // Validate display_name is not empty
      if (
        updates.display_name !== undefined &&
        updates.display_name.trim().length === 0
      ) {
        setError("Display name cannot be empty");
        return;
      }

      if (!userId) {
        setError("Not authenticated");
        return;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", userId);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      // Optimistically update local state
      setProfile((prev) =>
        prev ? { ...prev, ...updates } : prev
      );
    },
    [userId]
  );

  return { profile, isLoading, error, updateProfile };
};
