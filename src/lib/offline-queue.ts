/**
 * Offline write queue — persists pending Supabase operations in AsyncStorage.
 *
 * Why: When the device is offline, writes (add item, add payment) are
 * queued locally and replayed in FIFO order when connectivity returns.
 * The queue survives app restarts because it's backed by AsyncStorage.
 * Failed operations stay in the queue for automatic retry.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { supabase } from "./supabase";

/** Key used to store the queue in AsyncStorage. */
const QUEUE_KEY = "offline_queue";

/** A single queued database operation. */
export interface QueuedOperation {
  id: string;
  table: string;
  type: "insert";
  data: Record<string, unknown>;
  createdAt: string;
}

/** Params for queueing an operation (id and createdAt are auto-generated). */
interface QueueOperationParams {
  table: string;
  type: "insert";
  data: Record<string, unknown>;
}

/**
 * Generates a simple unique ID for queue entries.
 *
 * Why: Each queued operation needs a unique identifier so we can
 * selectively remove successful operations after processing.
 * Uses timestamp + random suffix — sufficient for a local queue.
 */
const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

/**
 * Reads the current queue from AsyncStorage.
 *
 * Why: Called before every queue mutation to get the latest state.
 * Returns an empty array if the key doesn't exist or has invalid JSON.
 */
const readQueue = async (): Promise<QueuedOperation[]> => {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);

  if (raw === null) {
    return [];
  }

  try {
    return JSON.parse(raw) as QueuedOperation[];
  } catch {
    return [];
  }
};

/**
 * Writes the queue array back to AsyncStorage.
 *
 * Why: Persists the queue after every mutation (add, remove) so it
 * survives app restarts and process kills.
 */
const writeQueue = async (queue: QueuedOperation[]): Promise<void> => {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
};

/**
 * Adds an operation to the offline queue.
 *
 * Why: When the user adds an item or payment while offline, we
 * append it to the queue. The operation will be replayed when
 * the device reconnects.
 *
 * @param params - The table, operation type, and row data.
 */
export const queueOperation = async (
  params: QueueOperationParams,
): Promise<void> => {
  const queue = await readQueue();

  const op: QueuedOperation = {
    id: generateId(),
    table: params.table,
    type: params.type,
    data: params.data,
    createdAt: new Date().toISOString(),
  };

  queue.push(op);
  await writeQueue(queue);
};

/**
 * Processes all pending operations in FIFO order.
 *
 * Why: Called when the device comes back online. Each operation is
 * attempted via Supabase insert. Successful ops are removed from
 * the queue; failed ops stay for the next retry cycle. This makes
 * the queue resilient to partial network failures.
 */
export const processQueue = async (): Promise<void> => {
  const queue = await readQueue();

  if (queue.length === 0) {
    return;
  }

  const failed: QueuedOperation[] = [];

  for (const op of queue) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic table name
    const { error } = await (supabase.from(op.table) as any)
      .insert(op.data)
      .select()
      .single();

    if (error) {
      failed.push(op);
    }
  }

  await writeQueue(failed);
};

/**
 * Returns the number of pending operations in the queue.
 *
 * Why: Used to show a badge or count in the UI indicating how many
 * operations are waiting to sync.
 *
 * @returns Number of queued operations.
 */
export const getPendingCount = async (): Promise<number> => {
  const queue = await readQueue();
  return queue.length;
};
