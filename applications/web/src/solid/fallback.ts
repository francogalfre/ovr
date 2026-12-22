import { describeSketchFailure } from "@/tools/reason";
import type { ToolDependencies } from "@/tools/schema";
import type { Deadline, ObjectPlan, ShownObject } from "@/solid/schema";

export async function sketchUnbuiltObjects(
  plan: ObjectPlan,
  dependencies: ToolDependencies,
  deadline: Deadline,
): Promise<ShownObject[]> {
  const unbuilt = plan.objects.filter((object) => object.model === null);
  const strokes = await requestStrokes(unbuilt, dependencies, deadline);

  return plan.objects.map((object) => ({
    ...object,
    strokes: object.model === null ? (strokes.shift() ?? []) : [],
  }));
}

async function requestStrokes(
  unbuilt: ObjectPlan["objects"],
  dependencies: ToolDependencies,
  deadline: Deadline,
): Promise<ShownObject["strokes"][]> {
  if (unbuilt.length === 0) {
    return [];
  }

  const { provider, apiKey } = dependencies;
  const drawings = unbuilt.map(({ requested }) => ({
    subject: requested.name,
    label: requested.label,
    emoji: requested.emoji,
    color: "white" as const,
  }));

  try {
    const request = dependencies.findSketch({ provider, apiKey, drawings });
    const answer = await deadline.limit(request, 0);

    return [...answer.drawings];
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    dependencies.logger?.warn("object.sketch.failed", {
      reason: describeSketchFailure(message).reason,
    });

    return [];
  }
}
