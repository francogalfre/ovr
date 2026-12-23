import { findObjectModel } from "@ovr/contracts/object/models";
import type { RequestedObject } from "@ovr/contracts/object/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { sketchUnbuiltObject } from "@/solid/fallback";
import type { BuildContext, ShownObject, SolidSource } from "@/solid/schema";

export async function prepareObject(
  requested: RequestedObject,
  context: BuildContext,
): Promise<ShownObject> {
  const model = context.isSupported ? await buildModel(requested, context) : null;

  if (model !== null) {
    return { requested, model, strokes: [] };
  }

  return { requested, model, strokes: await sketchUnbuiltObject(requested, context) };
}

async function buildModel(
  requested: RequestedObject,
  context: BuildContext,
): Promise<ShownObject["model"]> {
  const { dependencies, deadline } = context;

  try {
    const source = await selectSource(requested, context);
    const build = dependencies.buildSolid(source);

    return await deadline.limit(build, deadline.sketchReserveInMilliseconds);
  } catch (error) {
    reportFailure(error instanceof Error ? error.message : "", context);

    return null;
  }
}

async function selectSource(
  { name, fromCamera }: RequestedObject,
  { dependencies, deadline, image }: BuildContext,
): Promise<SolidSource> {
  const path = fromCamera ? null : findObjectModel(name);

  if (path !== null) {
    return { kind: "model", path };
  }

  const { provider, apiKey } = dependencies;
  const request = dependencies.findScene({
    provider,
    apiKey,
    name,
    image: fromCamera ? image : null,
  });
  const pieces = await deadline.limit(request, deadline.sketchReserveInMilliseconds);

  return { kind: "pieces", pieces };
}

export function reportFailure(message: string, { dependencies, failures }: BuildContext): void {
  failures.push(message);
  (dependencies.logger ?? NOOP_LOGGER)
    .withScope("object")
    .warn("object.fallback", { reason: message });
}
