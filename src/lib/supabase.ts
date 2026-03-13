import "react-native-url-polyfill/auto";

import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import type { Database } from "../types/database";

/**
 * Reads Supabase config from Expo's app config (extra).
 *
 * Why: We keep secrets out of source code by reading them from
 * environment variables via app.config.ts → Constants.expoConfig.extra.
 */
const getConfig = (): { url: string; anonKey: string } => {
  const url = Constants.expoConfig?.extra?.supabaseUrl;
  const anonKey = Constants.expoConfig?.extra?.supabaseAnonKey;

  if (typeof url !== "string" || url.length === 0) {
    throw new Error(
      "Missing EXPO_PUBLIC_SUPABASE_URL in app config. Set it in .env.local."
    );
  }

  if (typeof anonKey !== "string" || anonKey.length === 0) {
    throw new Error(
      "Missing EXPO_PUBLIC_SUPABASE_ANON_KEY in app config. Set it in .env.local."
    );
  }

  return { url, anonKey };
};

const { url, anonKey } = getConfig();

/**
 * Supabase client singleton.
 *
 * Why: A single client instance is shared across the app for auth,
 * database queries, and realtime subscriptions. AsyncStorage is used
 * for session persistence so users stay logged in across app restarts.
 */
export const supabase = createClient<Database>(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
