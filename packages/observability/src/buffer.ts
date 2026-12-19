import type { LogSink, ObservabilityRecord } from "@ovr/observability/schema";

export type RecordBuffer = LogSink & {
  getCount: () => number;
  getRecords: () => readonly ObservabilityRecord[];
  subscribe: (listener: () => void) => () => void;
  clear: () => void;
};

const MINIMUM_RECORD_CAPACITY = 1;

export function createRecordBuffer(maximumRecordCount: number): RecordBuffer {
  const capacity = Math.max(MINIMUM_RECORD_CAPACITY, Math.floor(maximumRecordCount));
  const listeners = new Set<() => void>();
  let records: ObservabilityRecord[] = [];

  function notify(): void {
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        continue;
      }
    }
  }

  function write(record: ObservabilityRecord): void {
    records.push(record);

    if (records.length > capacity) {
      records = records.slice(records.length - capacity);
    }

    notify();
  }

  function getCount(): number {
    return records.length;
  }

  function getRecords(): readonly ObservabilityRecord[] {
    return [...records];
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    return function unsubscribe(): void {
      listeners.delete(listener);
    };
  }

  function clear(): void {
    if (records.length === 0) {
      return;
    }

    records = [];
    notify();
  }

  return { write, getCount, getRecords, subscribe, clear };
}
