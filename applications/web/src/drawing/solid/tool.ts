import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { ObjectArgumentsSchema } from "@ovr/contracts/object/schema";
import type { ObjectArguments } from "@ovr/contracts/object/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";
import { isShowingAll, listRoomBuildingNames } from "@ovr/drawing/solid/jobs";
import { describeBuilding, describeObjects } from "@ovr/drawing/solid/report";
import type { ObjectRun } from "@ovr/drawing/solid/schema";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

import { buildObjects, startRun } from "@/drawing/solid/run";

const INVALID_ARGUMENTS_MESSAGE =
  "Object arguments are invalid. Send objects, each with a short name.";

const CLEARED_MESSAGE = "The screen was cleared before the objects were ready. Draw nothing else.";

export const ANSWER_WITHIN_IN_MILLISECONDS = 3000;

export async function answerObjectToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = ObjectArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  return presentObjects(toolCall.callId, parsedArguments.data, dependencies);
}

async function presentObjects(
  callId: string,
  objectArguments: ObjectArguments,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const objects = keepOneFromCamera(objectArguments.objects);

  if (isShowingAll(objects, dependencies)) {
    return describeBuilding(
      objects.map((requested) => requested.name),
      listRoomBuildingNames(objects, dependencies),
    );
  }

  const run = startRun(callId, { ...objectArguments, objects }, dependencies);
  const building = buildObjects(run).catch((error: Error) => logBrokenRun(error, run));

  await Promise.race([building, dependencies.solidClock.wait(ANSWER_WITHIN_IN_MILLISECONDS)]);
  run.hasAnswered = true;

  if (dependencies.solidStore.readClearCount() !== run.clearCount) {
    return { error: CLEARED_MESSAGE };
  }

  return describeObjects(run);
}

function logBrokenRun(error: Error, { callId, dependencies }: ObjectRun): void {
  (dependencies.logger ?? NOOP_LOGGER)
    .withScope("object")
    .warn("object.run.failed", { callId, reason: error.message });
}

function keepOneFromCamera(objects: ObjectArguments["objects"]): ObjectArguments["objects"] {
  const shownIndex = objects.findIndex((requested) => requested.fromCamera);

  return objects.map((requested, index) => ({ ...requested, fromCamera: index === shownIndex }));
}
