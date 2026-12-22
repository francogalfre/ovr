import { SEARCH_MEMORY_IN_MILLISECONDS } from "@/find/limits";
import type { SearchMemory, SearchStore } from "@/find/schema";

export function createSearchStore(): SearchStore {
  let attemptCount = 0;
  let memory: SearchMemory | null = null;

  return {
    begin: () => {
      attemptCount += 1;

      const attempt = attemptCount;

      return () => attempt === attemptCount;
    },
    cancel: () => {
      attemptCount += 1;
      memory = null;
    },
    recall: (key, nowInMilliseconds) => {
      const isFresh =
        memory?.key === key &&
        nowInMilliseconds - memory.endedAtInMilliseconds < SEARCH_MEMORY_IN_MILLISECONDS;

      if (memory !== null && isFresh) {
        return memory;
      }

      return {
        key,
        missedCallCount: 0,
        askedFrame: null,
        endedAtInMilliseconds: nowInMilliseconds,
      };
    },
    remember: (nextMemory) => {
      memory = nextMemory;
    },
  };
}

export const searchStore = createSearchStore();
