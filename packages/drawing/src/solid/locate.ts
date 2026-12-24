import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { RequestedObject } from "@ovr/contracts/object/schema";

import { normalizedPoint } from "@ovr/drawing/overlay/batch";
import { encodeImage } from "@ovr/drawing/overlay/encode";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import type { RoomView } from "@ovr/drawing/room/geometry";
import type { LocatedObjects } from "@ovr/drawing/solid/schema";
import type { ObjectDependencies } from "@ovr/drawing/object/schema";

export async function locateObjectTargets(
  objects: readonly RequestedObject[],
  dependencies: ObjectDependencies,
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
  dependencies: ObjectDependencies,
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
