/**
 * Tests for the cache module.
 *
 * Why: Offline-first requires persisting fetched data in AsyncStorage.
 * The cache module provides a simple key-value API that handles
 * JSON serialization, missing keys, and corrupted data gracefully.
 */

// In-memory mock for AsyncStorage
const store: Record<string, string> = {};

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) => Promise.resolve(store[key] ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
      return Promise.resolve();
    }),
    clear: jest.fn(() => {
      Object.keys(store).forEach((k) => delete store[k]);
      return Promise.resolve();
    }),
  },
}));

import AsyncStorage from "@react-native-async-storage/async-storage";

import { cacheData, getCachedData, clearCache } from "../cache";

describe("cacheData", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
  });

  it("should write JSON to AsyncStorage with the given key", async () => {
    const data = [{ id: "1", name: "Store A" }];
    await cacheData("stores:hh-1", data);

    const stored = await AsyncStorage.getItem("stores:hh-1");
    expect(JSON.parse(stored!)).toEqual(data);
  });

  it("should overwrite existing data for the same key", async () => {
    await cacheData("stores:hh-1", [{ id: "1" }]);
    await cacheData("stores:hh-1", [{ id: "2" }]);

    const stored = await AsyncStorage.getItem("stores:hh-1");
    expect(JSON.parse(stored!)).toEqual([{ id: "2" }]);
  });
});

describe("getCachedData", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
  });

  it("should return parsed JSON from AsyncStorage", async () => {
    const data = { id: "s-1", name: "Test" };
    await AsyncStorage.setItem("test-key", JSON.stringify(data));

    const result = await getCachedData<typeof data>("test-key");
    expect(result).toEqual(data);
  });

  it("should return null when key does not exist", async () => {
    const result = await getCachedData("nonexistent-key");
    expect(result).toBeNull();
  });

  it("should return null when stored data is invalid JSON", async () => {
    await AsyncStorage.setItem("bad-json", "not-valid-json{{{");

    const result = await getCachedData("bad-json");
    expect(result).toBeNull();
  });
});

describe("clearCache", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
  });

  it("should remove the key from AsyncStorage", async () => {
    await AsyncStorage.setItem("to-delete", JSON.stringify({ data: true }));
    await clearCache("to-delete");

    const result = await AsyncStorage.getItem("to-delete");
    expect(result).toBeNull();
  });
});
