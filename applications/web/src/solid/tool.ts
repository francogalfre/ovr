import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { ObjectArgumentsSchema } from "@ovr/contracts/object/schema";
import type { ObjectArguments } from "@ovr/contracts/object/schema";

import { startDeadline } from "@/solid/deadline";
import { fillSlot } from "@/solid/fill";
import { locateObjectTargets } from "@/solid/locate";
import { prepareObject, reportFailure } from "@/solid/plan";
import { captureReferencePicture } from "@/solid/reference";
import { describeFailures, describeObjects } from "@/solid/report";
import type { BuildContext, Deadline, LocatedObjects, ShownObject, Slot } from "@/solid/schema";
import { openSlots } from "@/solid/slots";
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

  return presentObjects(toolCall.callId, parsedArguments.data, dependencies);
}

async function presentObjects(
  callId: string,
  objectArguments: ObjectArguments,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const clearCount = dependencies.solidStore.readClearCount();
  const deadline = startDeadline(dependencies.objectDeadlineInMilliseconds);
  const reference = await captureReferencePicture(objectArguments.objects, dependencies);
  const context = createContext(dependencies, deadline, reference.image);
  const pending = objectArguments.objects.map((requested) => prepareObject(requested, context));
  const located = await locateInTime(objectArguments, dependencies, deadline);

  if (dependencies.solidStore.readClearCount() !== clearCount) {
    return { error: CLEARED_MESSAGE };
  }

  const slots = openSlots({ callId, objectArguments, located }, dependencies);
  const objects = await fillSlots(slots, pending, objectArguments, dependencies);

  if (dependencies.solidStore.readClearCount() !== clearCount) {
    return { error: CLEARED_MESSAGE };
  }

  const isIncomplete = objects.some((object) => object.model === null);

  return describeObjects({
    objects,
    located,
    reason: reference.reason ?? (isIncomplete ? describeFailures(context.failures) : null),
    skippedNames: objectArguments.skippedNames,
  });
}

function createContext(
  dependencies: ToolDependencies,
  deadline: Deadline,
  image: string | null,
): BuildContext {
  const context = { dependencies, deadline, failures: [], image, isSupported: true };

  try {
    dependencies.checkSolidSupport();
  } catch (error) {
    context.isSupported = false;
    reportFailure(error instanceof Error ? error.message : "", context);
  }

  return context;
}

async function fillSlots(
  slots: readonly Slot[],
  pending: readonly Promise<ShownObject>[],
  objectArguments: ObjectArguments,
  dependencies: ToolDependencies,
): Promise<ShownObject[]> {
  const filled = pending.map(async (preparing, index) => {
    const object = await preparing;
    const slot = slots.find((candidate) => candidate.index === index);

    if (slot !== undefined) {
      fillSlot({ slot, object, objectArguments }, dependencies);
    }

    return object;
  });

  return Promise.all(filled);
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
