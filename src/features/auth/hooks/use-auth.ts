import { useState, useEffect, useCallback } from "react";
import type { Session, AuthError } from "@supabase/supabase-js";
import { supabase } from "../../../lib/supabase";

/** Auth status for the current user. */
export type AuthStatus = "loading" | "signed_in" | "signed_out";

/** Return type of the useAuth hook. */
export interface UseAuthReturn {
  session: Session | null;
  status: AuthStatus;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
}

/**
 * Hook that manages authentication state.
 *
 * Why: Centralizes all auth logic in one place. Every screen that needs
 * to know the auth state or trigger auth actions uses this hook.
 * Listens to Supabase onAuthStateChange for realtime session updates.
 */
export const useAuth = (): UseAuthReturn => {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setStatus(data.session ? "signed_in" : "signed_out");
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setStatus(newSession ? "signed_in" : "signed_out");
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<void> => {
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError) {
      setError(signInError.message);
    }
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string): Promise<void> => {
      setError(null);
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
      }
    },
    []
  );

  const signOut = useCallback(async (): Promise<void> => {
    setError(null);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
    }
  }, []);

  return { session, status, error, signIn, signUp, signOut };
};
