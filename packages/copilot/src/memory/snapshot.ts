import { MAXIMUM_FACT_COUNT, MEMORY_VERSION } from "@ovr/contracts/memory/limits";
import { StoredTaskSchema } from "@ovr/contracts/memory/schema";
import type { MemoryFact, MemoryRecord, RememberArguments } from "@ovr/contracts/memory/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import type { BuiltRecord, MemorySnapshot } from "@ovr/copilot/memory/schema";

export const EMPTY_SNAPSHOT: MemorySnapshot = {
  profile: {},
  facts: [],
  isPersistent: false,
  hasStorageFailed: false,
  hasEraseFailed: false,
  hasRestoreFailed: false,
  isSavedMemoryUnread: false,
  isDeletedElsewhere: false,
  isTurningOn: false,
  isErasing: false,
  parkedTask: null,
};

export function addRemembered(
  snapshot: MemorySnapshot,
  { fact, ...profile }: RememberArguments,
): Pick<MemorySnapshot, "profile" | "facts"> {
  return {
    profile: { ...snapshot.profile, ...profile },
    facts: addFact(snapshot.facts, fact),
  };
}

export function mergeRecord(
  snapshot: MemorySnapshot,
  record: MemoryRecord,
): Pick<MemorySnapshot, "profile" | "facts"> {
  return {
    profile: { ...record.profile, ...snapshot.profile },
    facts: snapshot.facts.reduce(addFact, record.facts),
  };
}

function addFact(facts: readonly MemoryFact[], fact: MemoryFact): readonly MemoryFact[] {
  const isKnown = facts.some((known) => known.toLowerCase() === fact.toLowerCase());

  return isKnown ? facts : [...facts, fact].slice(-MAXIMUM_FACT_COUNT);
}

export function buildRecord(
  { profile, facts, parkedTask }: MemorySnapshot,
  machine: TaskMachine | null,
): BuiltRecord {
  const isInProgress = machine !== null && !machine.done;
  const stored = isInProgress
    ? StoredTaskSchema.safeParse({ task: machine.task, stepIndex: machine.stepIndex })
    : null;
  const task = machine === null ? parkedTask : (stored?.data ?? null);

  return {
    record: { version: MEMORY_VERSION, profile, facts: [...facts], task },
    isTaskLost: stored !== null && !stored.success,
  };
}
