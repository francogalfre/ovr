import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { ObjectArgumentsSchema } from "@ovr/contracts/object/schema";
import type { ObjectArguments } from "@ovr/contracts/object/schema";

import { placeObjectsInRoom } from "@/room/objects";
import { startDeadline } from "@/solid/deadline";
import { sketchUnbuiltObjects } from "@/solid/fallback";
import { locateObjectTargets } from "@/solid/locate";
import { planObjects } from "@/solid/plan";
import { describeObjects } from "@/solid/report";
import type { Deadline, LocatedObjects, PreparedObjects } from "@/solid/schema";
import { showObjects } from "@/solid/show";
import type { ToolDependencies } from "@/tools/schema";

const INVALID_ARGUMENTS_MESSAGE =
  "Object arguments are invalid. Send objects, each with a short name.";

const CLEARED_MESSAGE = "The screen was cleared before the objects were ready. Draw nothing else.";

export async function answerObjectToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = ObjectArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  return presentObjects(toolCall, parsedArguments.data, dependencies);
}

async function presentObjects(
  { callId, arguments: rawArguments }: LiveToolCall,
  objectArguments: ObjectArguments,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const clearCount = dependencies.solidStore.readClearCount();
  const startView = dependencies.room.readView();
  const deadline = startDeadline(dependencies.objectDeadlineInMilliseconds);
  const [{ objects, reason }, located] = await Promise.all([
    prepareObjects(objectArguments, dependencies, deadline),
    locateInTime(objectArguments, dependencies, deadline),
  ]);

  if (dependencies.solidStore.readClearCount() !== clearCount) {
    return { error: CLEARED_MESSAGE };
  }

  const request = { callId, objectArguments, rawArguments, objects, located, startView };
  const { remaining, inRoom, isWithoutSurface } = placeObjectsInRoom(request, dependencies);

  showObjects({ callId, objectArguments, objects: remaining, located }, dependencies);

  const { skippedNames } = objectArguments;

  return {
    ...describeObjects({ objects, located, reason, skippedNames }),
    ...(inRoom.length > 0 && { inRoom }),
    ...(isWithoutSurface && { noSurface: true }),
  };
}

async function prepareObjects(
  { objects }: ObjectArguments,
  dependencies: ToolDependencies,
  deadline: Deadline,
): Promise<PreparedObjects> {
  const plan = await planObjects(objects, dependencies, deadline);
  const shown = await sketchUnbuiltObjects(plan, dependencies, deadline);

  return { objects: shown, reason: plan.reason };
}

async function locateInTime(
  { objects }: ObjectArguments,
  dependencies: ToolDependencies,
  deadline: Deadline,
): Promise<LocatedObjects> {
  try {
    return await deadline.limit(locateObjectTargets(objects, dependencies), 0);
  } catch {
    dependencies.logger?.warn("object.target.failed", { reason: "deadline" });

    return { points: new Map(), reference: null };
  }
}
