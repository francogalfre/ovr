import { findObjectModel } from "@ovr/contracts/object/models";
import type { Piece } from "@ovr/contracts/object/scene";
import type { RequestedObject } from "@ovr/contracts/object/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { DEADLINE_MESSAGE } from "@/solid/deadline";
import { UNSUPPORTED_MESSAGE } from "@/solid/support";
import type { BuildPorts, Deadline, ObjectPlan, PlannedObject, SolidSource } from "@/solid/schema";
import type { ToolDependencies } from "@/tools/schema";

const UNBUILT_REASON = "some could not be shown in 3D";

const KNOWN_REASONS = [DEADLINE_MESSAGE, UNSUPPORTED_MESSAGE];

export async function planObjects(
  requested: readonly RequestedObject[],
  dependencies: ToolDependencies,
  deadline: Deadline,
): Promise<ObjectPlan> {
  const failures: string[] = [];

  if (!isSupported(dependencies, failures)) {
    const objects = requested.map((object) => ({ requested: object, model: null }));

    return { objects, reason: describeReason(failures) };
  }

  const paths = requested.map(({ emoji }) => findObjectModel(emoji));
  const names = requested.flatMap(({ name }, index) => (paths[index] === null ? [name] : []));
  const scenes = requestScenes(names, dependencies, deadline, failures);
  let sceneCount = 0;

  const objects = await Promise.all(
    requested.map((object, index): Promise<PlannedObject> => {
      const path = paths[index] ?? null;
      const source =
        path === null
          ? selectPieces(scenes, sceneCount++)
          : Promise.resolve<SolidSource>({ kind: "model", path });

      return buildObject(object, source, { dependencies, deadline, failures });
    }),
  );
  const isIncomplete = objects.some((object) => object.model === null);

  return { objects, reason: isIncomplete ? describeReason(failures) : null };
}

function isSupported(dependencies: ToolDependencies, failures: string[]): boolean {
  try {
    dependencies.checkSolidSupport();

    return true;
  } catch (error) {
    reportFailure(error instanceof Error ? error.message : "", dependencies, failures);

    return false;
  }
}

async function requestScenes(
  names: readonly string[],
  dependencies: ToolDependencies,
  deadline: Deadline,
  failures: string[],
): Promise<readonly (readonly Piece[])[]> {
  if (names.length === 0) {
    return [];
  }

  const { provider, apiKey } = dependencies;

  try {
    const request = dependencies.findScene({ provider, apiKey, names });
    const answer = await deadline.limit(request, deadline.sketchReserveInMilliseconds);

    return answer.objects;
  } catch (error) {
    reportFailure(error instanceof Error ? error.message : "", dependencies, failures);

    return [];
  }
}

async function selectPieces(
  scenes: Promise<readonly (readonly Piece[])[]>,
  index: number,
): Promise<SolidSource | null> {
  const pieces = (await scenes)[index] ?? [];

  return pieces.length === 0 ? null : { kind: "pieces", pieces };
}

async function buildObject(
  requested: RequestedObject,
  pendingSource: Promise<SolidSource | null>,
  { dependencies, deadline, failures }: BuildPorts,
): Promise<PlannedObject> {
  const source = await pendingSource;

  if (source === null) {
    return { requested, model: null };
  }

  try {
    const build = dependencies.buildSolid(source);
    const model = await deadline.limit(build, deadline.sketchReserveInMilliseconds);

    return { requested, model };
  } catch (error) {
    reportFailure(error instanceof Error ? error.message : "", dependencies, failures);

    return { requested, model: null };
  }
}

function reportFailure(message: string, dependencies: ToolDependencies, failures: string[]): void {
  failures.push(message);
  (dependencies.logger ?? NOOP_LOGGER)
    .withScope("object")
    .warn("object.fallback", { reason: message });
}

function describeReason(failures: readonly string[]): string {
  return KNOWN_REASONS.find((reason) => failures.includes(reason)) ?? failures[0] ?? UNBUILT_REASON;
}
