import type { RequestedObject } from "@ovr/contracts/object/schema";

import type { BuildContext, ShownObject } from "@/solid/schema";
import { describeSketchFailure } from "@/tools/reason";

export async function sketchUnbuiltObject(
  requested: RequestedObject,
  { dependencies, deadline }: BuildContext,
): Promise<ShownObject["strokes"]> {
  const { provider, apiKey } = dependencies;
  const drawing = {
    subject: requested.name,
    label: requested.label,
    emoji: requested.emoji,
    color: "white" as const,
  };

  try {
    const request = dependencies.findSketch({ provider, apiKey, drawings: [drawing] });
    const answer = await deadline.limit(request, 0);

    return answer.drawings[0] ?? [];
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    dependencies.logger?.warn("object.sketch.failed", {
      reason: describeSketchFailure(message).reason,
    });

    return [];
  }
}
