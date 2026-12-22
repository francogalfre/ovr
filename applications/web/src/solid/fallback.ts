import { describeSketchFailure } from "@/tools/reason";
import type { ToolDependencies } from "@/tools/schema";
import type { ObjectPlan, ShownObject } from "@/solid/schema";

export async function sketchUnbuiltObjects(
  plan: ObjectPlan,
  dependencies: ToolDependencies,
): Promise<ShownObject[]> {
  const unbuilt = plan.objects.filter((object) => object.source === null);
  const strokes = await requestStrokes(unbuilt, dependencies);

  return plan.objects.map((object) => ({
    ...object,
    strokes: object.source === null ? (strokes.shift() ?? []) : [],
  }));
}

async function requestStrokes(
  unbuilt: ObjectPlan["objects"],
  dependencies: ToolDependencies,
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
    const answer = await dependencies.findSketch({ provider, apiKey, drawings });

    return [...answer.drawings];
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    dependencies.logger?.warn("object.sketch.failed", {
      reason: describeSketchFailure(message).reason,
    });

    return [];
  }
}
