import { findObjectModel } from "@ovr/contracts/object/models";
import type { RequestedObject } from "@ovr/contracts/object/schema";

import { startDeadline } from "@ovr/drawing/solid/deadline";
import { sketchUnbuiltObject } from "@ovr/drawing/solid/fallback";
import { RATE_LIMIT_REASON, reportFailure } from "@ovr/drawing/solid/reason";
import type { Deadline, ObjectRun, ShownObject, SolidSource } from "@ovr/drawing/solid/schema";
import { canStillAsk } from "@ovr/drawing/solid/wanted";

const SKIPPED_REASON = "it was no longer wanted";

export function prepareObject(requested: RequestedObject, run: ObjectRun): Promise<ShownObject> {
  const needsScene = run.isSupported && selectModelPath(requested) === null;

  return needsScene
    ? run.dependencies.sceneQueue(() => attemptObject(requested, run))
    : attemptObject(requested, run);
}

async function attemptObject(requested: RequestedObject, run: ObjectRun): Promise<ShownObject> {
  const { objectDeadlineInMilliseconds, solidClock } = run.dependencies;
  const deadline = startDeadline(objectDeadlineInMilliseconds, solidClock);
  let failure: string | null = null;

  if (run.isSupported) {
    try {
      const model = await buildModel(requested, run, deadline);

      return { requested, model, strokes: [], failure };
    } catch (error) {
      failure = reportFailure(error instanceof Error ? error.message : "", run);
    }
  }

  const strokes = await sketchUnbuiltObject(requested, run, deadline);

  if (run.isRateLimited) {
    return { requested, model: null, strokes, failure: RATE_LIMIT_REASON };
  }

  return { requested, model: null, strokes, failure };
}

async function buildModel(
  requested: RequestedObject,
  run: ObjectRun,
  deadline: Deadline,
): Promise<NonNullable<ShownObject["model"]>> {
  const source = await selectSource(requested, run, deadline);
  const build = run.dependencies.buildSolid(source);

  return deadline.limit(build, deadline.sketchReserveInMilliseconds);
}

function selectModelPath({ name, fromCamera }: RequestedObject): string | null {
  return fromCamera ? null : findObjectModel(name);
}

async function selectSource(
  requested: RequestedObject,
  run: ObjectRun,
  deadline: Deadline,
): Promise<SolidSource> {
  const path = selectModelPath(requested);

  if (path !== null) {
    return { kind: "model", path };
  }

  const image = requested.fromCamera ? (await run.reference).image : null;

  if (!canStillAsk(run)) {
    throw new Error(run.isRateLimited ? RATE_LIMIT_REASON : SKIPPED_REASON);
  }

  const { provider, apiKey } = run.dependencies;
  const request = run.dependencies.findScene({ provider, apiKey, name: requested.name, image });
  const pieces = await deadline.limit(request, deadline.sketchReserveInMilliseconds);

  return { kind: "pieces", pieces };
}
