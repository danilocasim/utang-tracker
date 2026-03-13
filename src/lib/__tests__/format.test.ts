/**
 * Tests for formatting utilities.
 *
 * Why: Amounts are stored in centavos (integers) to avoid floating-point
 * errors. We need reliable conversion between centavos and display strings,
 * and human-readable relative dates for activity timestamps.
 */

import {
  formatPeso,
  formatRelativeDate,
  groupByDate,
  parsePesoInput,
} from "../format";

describe("formatPeso", () => {
  it('should format 0 centavos as "₱0.00"', () => {
    expect(formatPeso(0)).toBe("₱0.00");
  });

  it('should format 100 centavos as "₱1.00"', () => {
    expect(formatPeso(100)).toBe("₱1.00");
  });

  it('should format 5550 centavos as "₱55.50"', () => {
    expect(formatPeso(5550)).toBe("₱55.50");
  });

  it('should format 9999999 centavos as "₱99,999.99"', () => {
    expect(formatPeso(9999999)).toBe("₱99,999.99");
  });

  it('should handle negative values (overpayment) as "-₱10.00"', () => {
    expect(formatPeso(-1000)).toBe("-₱10.00");
  });
});

describe("formatRelativeDate", () => {
  it('should return "Today" for today\'s date', () => {
    const today = new Date().toISOString();
    expect(formatRelativeDate(today)).toBe("Today");
  });

  it('should return "Yesterday" for yesterday\'s date', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(formatRelativeDate(yesterday.toISOString())).toBe("Yesterday");
  });

  it("should return formatted date for older dates", () => {
    const oldDate = "2025-01-15T10:00:00Z";
    const result = formatRelativeDate(oldDate);
    // Should be something like "Jan 15, 2025" — not "Today" or "Yesterday"
    expect(result).not.toBe("Today");
    expect(result).not.toBe("Yesterday");
    expect(result).toContain("2025");
  });
});

describe("parsePesoInput", () => {
  it('should parse "55.50" to 5550 centavos', () => {
    expect(parsePesoInput("55.50")).toBe(5550);
  });

  it('should parse "0.01" to 1 centavo', () => {
    expect(parsePesoInput("0.01")).toBe(1);
  });

  it('should parse "100" to 10000 centavos', () => {
    expect(parsePesoInput("100")).toBe(10000);
  });

  it("should return 0 for empty string", () => {
    expect(parsePesoInput("")).toBe(0);
  });

  it("should return 0 for non-numeric input", () => {
    expect(parsePesoInput("abc")).toBe(0);
  });

  it("should clamp to max 9999999 (₱99,999.99)", () => {
    expect(parsePesoInput("999999")).toBe(9999999);
  });
});

describe("groupByDate", () => {
  it("should return empty array for empty entries", () => {
    expect(groupByDate([])).toEqual([]);
  });

  it("should group entries from same day under one section", () => {
    const entries = [
      { id: "1", createdAt: "2026-03-13T10:00:00Z" },
      { id: "2", createdAt: "2026-03-13T14:00:00Z" },
    ];
    const sections = groupByDate(entries);
    expect(sections).toHaveLength(1);
    expect(sections[0]?.data).toHaveLength(2);
  });

  it("should create separate sections for different days", () => {
    const entries = [
      { id: "1", createdAt: "2026-03-13T10:00:00Z" },
      { id: "2", createdAt: "2026-03-12T10:00:00Z" },
    ];
    const sections = groupByDate(entries);
    expect(sections).toHaveLength(2);
  });

  it('should label today as "Today" and yesterday as "Yesterday"', () => {
    const now = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const entries = [
      { id: "1", createdAt: now.toISOString() },
      { id: "2", createdAt: yesterday.toISOString() },
    ];
    const sections = groupByDate(entries);
    expect(sections[0]?.title).toBe("Today");
    expect(sections[1]?.title).toBe("Yesterday");
  });

  describe("edge cases", () => {
    it("should handle entries exactly at midnight boundary", () => {
      // An entry at 00:00:00 on a given day should belong to that day
      const entries = [
        { id: "1", createdAt: "2026-03-13T00:00:00Z" },
        { id: "2", createdAt: "2026-03-12T23:59:59Z" },
      ];
      const sections = groupByDate(entries);
      expect(sections).toHaveLength(2);
      expect(sections[0]?.data).toHaveLength(1);
      expect(sections[0]?.data[0]?.id).toBe("1");
      expect(sections[1]?.data).toHaveLength(1);
      expect(sections[1]?.data[0]?.id).toBe("2");
    });

    it("should handle entries with same date different times", () => {
      // Entries on the same calendar day at different hours should group together
      const entries = [
        { id: "1", createdAt: "2026-03-13T23:59:59Z" },
        { id: "2", createdAt: "2026-03-13T12:00:00Z" },
        { id: "3", createdAt: "2026-03-13T00:00:01Z" },
      ];
      const sections = groupByDate(entries);
      expect(sections).toHaveLength(1);
      expect(sections[0]?.data).toHaveLength(3);
    });

    it("should preserve entry order within a date group", () => {
      // Input is assumed DESC order; entries within a group should stay in that order
      const entries = [
        { id: "a", createdAt: "2026-03-13T15:00:00Z" },
        { id: "b", createdAt: "2026-03-13T10:00:00Z" },
        { id: "c", createdAt: "2026-03-13T08:00:00Z" },
      ];
      const sections = groupByDate(entries);
      expect(sections).toHaveLength(1);
      expect(sections[0]?.data.map((e) => e.id)).toEqual(["a", "b", "c"]);
    });
  });
});
