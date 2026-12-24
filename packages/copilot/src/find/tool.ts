import { FindArgumentsSchema } from "@ovr/contracts/find/schema";
import type { FindThing } from "@ovr/contracts/find/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { NOOP_LOGGER } from "@ovr/observability/logger";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import { MAXIMUM_SEARCH_CALL_COUNT } from "@ovr/copilot/find/limits";
import { markFound } from "@ovr/copilot/find/mark";
import { describeSearch } from "@ovr/copilot/find/reply";
import type { FinishedSearch, SearchOutcome, SearchTarget } from "@ovr/copilot/find/schema";
import { searchForTargets } from "@ovr/copilot/find/search";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

const INVALID_ARGUMENTS_MESSAGE = "Send things: 1 to 3 objects, each with a short name.";

export async function answerFindToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = FindArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  const { searchStore } = dependencies;
  const targets = buildTargets(parsedArguments.data.things);
  const key = targets
    .map((target) => normalizeTarget(target.label))
    .toSorted()
    .join("|");
  const isLatest = searchStore.begin();
  const outcome = await searchForTargets({ key, targets, ports: dependencies, isLatest });

  return finishSearch({ callId: toolCall.callId, key, outcome }, dependencies);
}

function buildTargets(things: readonly FindThing[]): SearchTarget[] {
  const targets = things.map(({ name, description }) => ({
    name,
    label: description ? `${name} (${description})` : name,
  }));

  return [...new Map(targets.map((target) => [normalizeTarget(target.label), target])).values()];
}

function finishSearch(
  { callId, key, outcome }: FinishedSearch,
  dependencies: ToolDependencies,
): LiveToolOutput {
  const logger = (dependencies.logger ?? NOOP_LOGGER).withScope("find");

  logger.info("find.ended", { callId, outcome: outcome.kind });

  if (outcome.kind === "stopped" || outcome.kind === "limited") {
    return describeSearch(outcome, 0);
  }

  if (outcome.kind === "found") {
    markFound(callId, outcome, dependencies.drawingStore);
    dependencies.searchStore.forgetView();
  }

  return describeSearch(outcome, countMissedCall(key, outcome, dependencies));
}

function countMissedCall(
  key: string,
  outcome: SearchOutcome,
  { searchStore, searchClock }: ToolDependencies,
): number {
  const now = searchClock.now();
  const isUnmarkedCall = outcome.kind === "missed" || outcome.kind === "unmarked";
  const count = isUnmarkedCall ? searchStore.countMissedCalls(key, now) + 1 : 0;
  const hasGivenUp = count >= MAXIMUM_SEARCH_CALL_COUNT;

  searchStore.recordMissedCalls({
    key,
    count: hasGivenUp ? 0 : count,
    endedAtInMilliseconds: now,
  });

  return count;
}
