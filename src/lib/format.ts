/**
 * Formatting utilities for currency, dates, and input parsing.
 *
 * Why: Amounts are stored in centavos (integers) to avoid floating-point
 * errors. These utilities handle the conversion between centavos and
 * display strings, plus human-readable relative dates for timestamps.
 */

/** Maximum amount in centavos: ₱99,999.99 */
const MAX_CENTAVOS = 9_999_999;

/**
 * Formats centavos as a Philippine Peso display string.
 *
 * Why: We store all amounts as integers (centavos) to avoid floating-point
 * precision issues. This function converts to a readable currency string
 * with thousands separators.
 *
 * @param centavos - Amount in centavos (e.g. 5550 = ₱55.50).
 * @returns Formatted string like "₱55.50" or "-₱10.00".
 */
export const formatPeso = (centavos: number): string => {
  const isNegative = centavos < 0;
  const abs = Math.abs(centavos);
  const pesos = abs / 100;

  const formatted = pesos.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return `${isNegative ? "-" : ""}₱${formatted}`;
};

/**
 * Formats an ISO date string as a relative date.
 *
 * Why: Users care about recency — "Today" and "Yesterday" are more
 * useful than raw dates for recent activity. Older dates get a
 * standard format.
 *
 * @param isoDate - ISO 8601 date string.
 * @returns "Today", "Yesterday", or formatted date like "Jan 15, 2025".
 */
export const formatRelativeDate = (isoDate: string): string => {
  const date = new Date(isoDate);
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (date >= startOfToday) {
    return "Today";
  }

  if (date >= startOfYesterday) {
    return "Yesterday";
  }

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

/**
 * Parses a user-entered peso string into centavos.
 *
 * Why: Users type amounts in pesos (e.g. "55.50") but we store in
 * centavos (5550). This function handles the conversion with input
 * validation and clamping to prevent unreasonable values.
 *
 * @param input - User-entered string (e.g. "55.50", "100", "abc").
 * @returns Amount in centavos, clamped to MAX_CENTAVOS. Returns 0 for invalid input.
 */
export const parsePesoInput = (input: string): number => {
  const trimmed = input.trim();

  if (trimmed.length === 0) {
    return 0;
  }

  const parsed = parseFloat(trimmed);

  if (isNaN(parsed) || parsed < 0) {
    return 0;
  }

  const centavos = Math.round(parsed * 100);

  return Math.min(centavos, MAX_CENTAVOS);
};

/** An item with a createdAt timestamp, used for date grouping. */
interface Dateable {
  createdAt: string;
}

/** A section of items grouped by date, for SectionList rendering. */
export interface DateSection<T extends Dateable> {
  title: string;
  data: T[];
}

/**
 * Groups a list of items by date into sections.
 *
 * Why: The store detail screen uses a SectionList with date headers
 * (e.g. "Today", "Yesterday", "Jan 15, 2025"). This function groups
 * entries by their calendar date and labels each section.
 *
 * @param items - Array of items with `createdAt` ISO strings. Assumes descending order.
 * @returns Array of sections with `title` and `data`.
 */
export const groupByDate = <T extends Dateable>(
  items: T[],
): DateSection<T>[] => {
  if (items.length === 0) return [];

  const sections: DateSection<T>[] = [];
  let currentKey = "";
  let currentSection: DateSection<T> | null = null;

  for (const item of items) {
    const dateKey = item.createdAt.slice(0, 10);

    if (dateKey !== currentKey) {
      currentKey = dateKey;
      currentSection = {
        title: formatRelativeDate(item.createdAt),
        data: [item],
      };
      sections.push(currentSection);
    } else {
      currentSection?.data.push(item);
    }
  }

  return sections;
};
