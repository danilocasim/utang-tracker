/**
 * Cache module — simple key-value persistence via AsyncStorage.
 *
 * Why: Offline-first requires storing fetched data locally so the app
 * can display previously loaded content when there's no network.
 * This module wraps AsyncStorage with JSON serialization and error
 * handling for corrupted data.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Writes data to AsyncStorage as JSON.
 *
 * Why: Supabase query results are serialized to JSON and stored under
 * a key like "stores:hh-1" or "ledger:s-1" so we can load them
 * instantly on the next app open.
 *
 * @param key - Cache key (e.g. "stores:hh-1").
 * @param data - Any JSON-serializable value.
 */
export const cacheData = async (key: string, data: unknown): Promise<void> => {
  await AsyncStorage.setItem(key, JSON.stringify(data));
};

/**
 * Reads and parses JSON data from AsyncStorage.
 *
 * Why: Returns null for missing keys and corrupted JSON rather than
 * throwing, so callers can fall back to a fresh network fetch.
 *
 * @param key - Cache key to read.
 * @returns Parsed data or null if missing/invalid.
 */
export const getCachedData = async <T>(key: string): Promise<T | null> => {
  const raw = await AsyncStorage.getItem(key);

  if (raw === null) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

/**
 * Removes a key from AsyncStorage.
 *
 * Why: Used when data is invalidated (e.g. store archived) or when
 * the user signs out and we want to clear their cached data.
 *
 * @param key - Cache key to remove.
 */
export const clearCache = async (key: string): Promise<void> => {
  await AsyncStorage.removeItem(key);
};
