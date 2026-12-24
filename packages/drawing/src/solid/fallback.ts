import type { RequestedObject } from "@ovr/contracts/object/schema";

import { reportFailure } from "@ovr/drawing/solid/reason";
import type { Deadline, ObjectRun, ShownObject } from "@ovr/drawing/solid/schema";
import { canStillAsk } from "@ovr/drawing/solid/wanted";

export async function sketchUnbuiltObject(
  requested: RequestedObject,
  run: ObjectRun,
  deadline: Deadline,
): Promise<ShownObject["strokes"]> {
  if (!canStillAsk(run)) {
    return [];
  }

  const { provider, apiKey } = run.dependencies;
  const drawing = {
    subject: requested.name,
    label: requested.label,
    emoji: requested.emoji,
    color: "white" as const,
  };

  try {
    const request = run.dependencies.findSketch({ provider, apiKey, drawings: [drawing] });
    const answer = await deadline.limit(request, 0);

    return answer.drawings[0] ?? [];
  } catch (error) {
    reportFailure(error instanceof Error ? error.message : "", run);

    return [];
  }
}
