import { MAXIMUM_FACT_COUNT, MEMORY_VERSION } from "@ovr/contracts/memory/limits";
import type {
  MemoryFact,
  MemoryRecord,
  RememberArguments,
  StoredTask,
} from "@ovr/contracts/memory/schema";
import { StoredTaskSchema } from "@ovr/contracts/memory/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";

import type { MemorySnapshot } from "@/memory/schema";

export const EMPTY_SNAPSHOT: MemorySnapshot = {
  profile: {},
  facts: [],
  isPersistent: false,
  hasStorageFailed: false,
};

export function addRemembered(
  snapshot: MemorySnapshot,
  { fact, ...profile }: RememberArguments,
): MemorySnapshot {
  return {
    ...snapshot,
    profile: { ...snapshot.profile, ...profile },
    facts: addFact(snapshot.facts, fact),
  };
}

function addFact(facts: readonly MemoryFact[], fact: MemoryFact): readonly MemoryFact[] {
  const isKnown = facts.some((known) => known.toLowerCase() === fact.toLowerCase());

  return isKnown ? facts : [...facts, fact].slice(-MAXIMUM_FACT_COUNT);
}

export function buildRecord(
  { profile, facts }: MemorySnapshot,
  machine: TaskMachine | null,
): MemoryRecord {
  return { version: MEMORY_VERSION, profile, facts: [...facts], task: buildStoredTask(machine) };
}

function buildStoredTask(machine: TaskMachine | null): StoredTask | null {
  if (machine === null || machine.done) {
    return null;
  }

  const { task, stepIndex } = machine;

  return StoredTaskSchema.safeParse({ task, stepIndex }).data ?? null;
}
