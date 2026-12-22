import { FindArgumentsSchema } from "@ovr/contracts/find/schema";
import type { FindThing } from "@ovr/contracts/find/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { normalizeTarget } from "@/overlay/targets";
import { MAXIMUM_SEARCH_CALL_COUNT } from "@/find/limits";
import { markFound } from "@/find/mark";
import { describeSearch } from "@/find/reply";
import type { SearchMemory, SearchReport, SearchTarget } from "@/find/schema";
import { searchForTargets } from "@/find/search";
import type { ToolDependencies } from "@/tools/schema";

const INVALID_ARGUMENTS_MESSAGE = "Send things: 1 to 3 objects, each with a short name.";

export async function answerFindToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = FindArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  const { searchStore, searchClock } = dependencies;
  const targets = buildTargets(parsedArguments.data.things);
  const key = targets
    .map((target) => normalizeTarget(target.label))
    .toSorted()
    .join("|");
  const memory = searchStore.recall(key, searchClock.now());
  const isLatest = searchStore.begin();
  const { askedFrame } = memory;
  const report = await searchForTargets({ targets, dependencies, isLatest, askedFrame });

  return finishSearch(toolCall.callId, report, memory, dependencies);
}

function buildTargets(things: readonly FindThing[]): SearchTarget[] {
  const targets = things.map(({ name, description }) => ({
    name,
    label: description ? `${name} (${description})` : name,
  }));

  return [...new Map(targets.map((target) => [normalizeTarget(target.label), target])).values()];
}

function finishSearch(
  callId: string,
  { outcome, askedFrame }: SearchReport,
  memory: SearchMemory,
  dependencies: ToolDependencies,
): LiveToolOutput {
  const logger = (dependencies.logger ?? NOOP_LOGGER).withScope("find");

  logger.info("find.ended", { callId, outcome: outcome.kind });

  if (outcome.kind === "stopped") {
    return describeSearch(outcome, 0);
  }

  if (outcome.kind === "found") {
    markFound(callId, outcome, dependencies.drawingStore);
  }

  const missedCallCount = outcome.kind === "missed" ? memory.missedCallCount + 1 : 0;
  const hasGivenUp = missedCallCount >= MAXIMUM_SEARCH_CALL_COUNT;

  dependencies.searchStore.remember({
    key: memory.key,
    missedCallCount: hasGivenUp ? 0 : missedCallCount,
    askedFrame: outcome.kind === "missed" && !hasGivenUp ? askedFrame : null,
    endedAtInMilliseconds: dependencies.searchClock.now(),
  });

  return describeSearch(outcome, missedCallCount);
}
