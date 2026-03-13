/**
 * Tests for the archiveStore function.
 *
 * Why: Archive is a soft delete — sets is_archived=true but preserves
 * all data. We must verify it does NOT delete the store and only
 * flips the boolean.
 */

const mockFrom = jest.fn();
const mockUpdate = jest.fn();
const mockEq = jest.fn();
const mockSelect = jest.fn();
const mockSingle = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (table: string) => {
      mockFrom(table);
      return {
        update: (data: unknown) => {
          mockUpdate(data);
          return {
            eq: (...args: unknown[]) => {
              mockEq(...args);
              return {
                select: (...selArgs: unknown[]) => {
                  mockSelect(...selArgs);
                  return {
                    single: () => mockSingle(),
                  };
                },
              };
            },
          };
        },
      };
    },
  },
}));

import { archiveStore } from "../use-archive-store";

describe("archiveStore", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should set is_archived to true on the store", async () => {
    mockSingle.mockResolvedValue({
      data: { id: "s-1", name: "Aling Nena", is_archived: true },
      error: null,
    });

    const result = await archiveStore("s-1");

    expect(result.error).toBeNull();
    expect(mockFrom).toHaveBeenCalledWith("stores");
    expect(mockUpdate).toHaveBeenCalledWith({ is_archived: true });
    expect(mockEq).toHaveBeenCalledWith("id", "s-1");
  });

  it("should not delete the store data", async () => {
    mockSingle.mockResolvedValue({
      data: { id: "s-1", name: "Aling Nena", is_archived: true },
      error: null,
    });

    const result = await archiveStore("s-1");

    // Store should still exist with data — only is_archived changed
    expect(result.data).toEqual(
      expect.objectContaining({
        id: "s-1",
        name: "Aling Nena",
        is_archived: true,
      })
    );
    // No delete call should have been made
    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });
});
