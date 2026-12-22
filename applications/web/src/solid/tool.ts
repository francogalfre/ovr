import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { ObjectArgumentsSchema } from "@ovr/contracts/object/schema";
import type { ObjectArguments } from "@ovr/contracts/object/schema";

import { sketchUnbuiltObjects } from "@/solid/fallback";
import { locateObjectTargets } from "@/solid/locate";
import { planObjects } from "@/solid/plan";
import { describeObjects } from "@/solid/report";
import { showObjects } from "@/solid/show";
import type { ToolDependencies } from "@/tools/schema";

const INVALID_ARGUMENTS_MESSAGE =
  "Object arguments are invalid. Send objects, each with a short name.";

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
  const plan = await planObjects(objectArguments.objects, dependencies);
  const objects = await sketchUnbuiltObjects(plan, dependencies);
  const located = await locateObjectTargets(objects, dependencies);

  showObjects({ callId, objectArguments, objects, located }, dependencies);

  return describeObjects({
    objects,
    located,
    reason: plan.reason,
    skippedNames: objectArguments.skippedNames,
  });
}
