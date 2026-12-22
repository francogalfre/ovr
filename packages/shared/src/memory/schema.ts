import type { MemoryFact, MemoryProfile } from "@ovr/contracts/memory/schema";

export type MemoryContextInput = {
  profile: MemoryProfile;
  facts: readonly MemoryFact[];
};
