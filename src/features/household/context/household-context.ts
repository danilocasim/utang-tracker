/**
 * HouseholdContext — shares household state across the (app) group.
 *
 * Why: The (app)/_layout checks household membership and child screens
 * (create/join) need to trigger a refetch after the user creates or
 * joins a household. A context avoids prop-drilling through layouts.
 */
import React, { createContext, useContext } from "react";
import type { Household } from "../../../types/database";

interface HouseholdContextValue {
  household: Household | null;
  loading: boolean;
  refetch: () => Promise<void>;
}

const HouseholdContext = createContext<HouseholdContextValue>({
  household: null,
  loading: true,
  refetch: async () => {},
});

/** Provider component — wraps children with household state. */
export const HouseholdProvider = HouseholdContext.Provider;

/**
 * Access the current household from any screen within the (app) group.
 *
 * @returns The household context value with `household`, `loading`, and `refetch`.
 */
export const useHouseholdContext = (): HouseholdContextValue =>
  useContext(HouseholdContext);
