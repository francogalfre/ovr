import { findObjectModel } from "@ovr/contracts/object/models";
import type { RequestedObject } from "@ovr/contracts/object/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import type { ObjectPlan, PlannedObject, SolidSource } from "@/solid/schema";
import type { ToolDependencies } from "@/tools/schema";

const EMPTY_SCENE_REASON = "some could not be built from solids";

const UNSUPPORTED_REASON = "3D does not work on this device";

export async function planObjects(
  requested: readonly RequestedObject[],
  dependencies: ToolDependencies,
): Promise<ObjectPlan> {
  const ready = requested.map(planReadyObject);
  const built = await buildMissingObjects(ready, dependencies);

  if (built.objects.every((object) => object.source === null)) {
    return built;
  }

  try {
    await dependencies.prepareSolids();

    return built;
  } catch {
    return {
      objects: built.objects.map((object) => ({ requested: object.requested, source: null })),
      reason: UNSUPPORTED_REASON,
    };
  }
}

function planReadyObject(requested: RequestedObject): PlannedObject {
  const path = findObjectModel(requested.emoji);
  const source: SolidSource | null = path === null ? null : { kind: "model", path };

  return { requested, source };
}

async function buildMissingObjects(
  planned: readonly PlannedObject[],
  dependencies: ToolDependencies,
): Promise<ObjectPlan> {
  const names = planned
    .filter((object) => object.source === null)
    .map((object) => object.requested.name);

  if (names.length === 0) {
    return { objects: [...planned], reason: null };
  }

  try {
    return await requestPieces(planned, names, dependencies);
  } catch (error) {
    const reason = error instanceof Error ? error.message : EMPTY_SCENE_REASON;

    (dependencies.logger ?? NOOP_LOGGER).withScope("object").warn("object.fallback", { reason });

    return { objects: [...planned], reason };
  }
}

async function requestPieces(
  planned: readonly PlannedObject[],
  names: readonly string[],
  dependencies: ToolDependencies,
): Promise<ObjectPlan> {
  const { provider, apiKey } = dependencies;
  const answer = await dependencies.findScene({ provider, apiKey, names });
  const scenes = [...answer.objects];
  const objects = planned.map((object): PlannedObject => {
    if (object.source !== null) {
      return object;
    }

    const pieces = scenes.shift() ?? [];

    const source: SolidSource | null = pieces.length === 0 ? null : { kind: "pieces", pieces };

    return { requested: object.requested, source };
  });
  const isIncomplete = objects.some((object) => object.source === null);

  return { objects, reason: isIncomplete ? EMPTY_SCENE_REASON : null };
}
