import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";

import { normalizedPoint } from "@/overlay/batch";
import { encodeImage } from "@/overlay/encode";
import { normalizeTarget } from "@/overlay/targets";
import type { ShownObject, LocatedObjects } from "@/solid/schema";
import type { ToolDependencies } from "@/tools/schema";

export async function locateObjectTargets(
  objects: readonly ShownObject[],
  dependencies: ToolDependencies,
): Promise<LocatedObjects> {
  const labels = objects.flatMap(({ requested, source }) =>
    source === null || requested.target === undefined ? [] : [requested.target],
  );

  if (labels.length === 0) {
    return { points: new Map(), reference: null };
  }

  try {
    return await findTargetPoints(labels, dependencies);
  } catch {
    dependencies.logger?.warn("object.target.failed", { targetCount: labels.length });

    return { points: new Map(), reference: null };
  }
}

async function findTargetPoints(
  labels: string[],
  dependencies: ToolDependencies,
): Promise<LocatedObjects> {
  const { provider, apiKey } = dependencies;
  const reference = dependencies.captureReference?.() ?? null;
  const image = await encodeImage(await dependencies.capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS));
  const response = await dependencies.findPoints({
    provider,
    apiKey,
    image: image.base64,
    labels,
  });
  const points = new Map(
    response.found.map((found) => [normalizeTarget(found.label), normalizedPoint(found.point)]),
  );

  return { points, reference };
}
