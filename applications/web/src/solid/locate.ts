import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";

import { normalizedPoint } from "@/overlay/batch";
import { encodeImage } from "@/overlay/encode";
import { normalizeTarget } from "@/overlay/targets";
import type { RoomView } from "@/room/schema/geometry";
import type { LocatedObjects } from "@/solid/schema";
import type { ToolDependencies } from "@/tools/schema";
import type { RequestedObject } from "@ovr/contracts/object/schema";

export async function locateObjectTargets(
  objects: readonly RequestedObject[],
  dependencies: ToolDependencies,
): Promise<LocatedObjects> {
  const labels = objects.flatMap(({ target }) => (target === undefined ? [] : [target]));

  if (labels.length === 0) {
    return { points: new Map(), reference: null, view: null };
  }

  try {
    return await findTargetPoints(labels, dependencies);
  } catch {
    dependencies.logger?.warn("object.target.failed", { targetCount: labels.length });

    return { points: new Map(), reference: null, view: null };
  }
}

async function findTargetPoints(
  labels: string[],
  dependencies: ToolDependencies,
): Promise<LocatedObjects> {
  const { provider, apiKey } = dependencies;
  const reference = dependencies.captureReference?.() ?? null;
  const picture = dependencies.capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
  const view: RoomView | null = dependencies.room.readView();
  const image = await encodeImage(await picture);
  const response = await dependencies.findPoints({
    provider,
    apiKey,
    image: image.base64,
    labels,
  });
  const points = new Map(
    response.found.map((found) => [normalizeTarget(found.label), normalizedPoint(found.point)]),
  );

  return { points, reference, view };
}
