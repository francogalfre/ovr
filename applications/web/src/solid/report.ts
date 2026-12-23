import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import { normalizeTarget } from "@/overlay/targets";
import { DEADLINE_MESSAGE } from "@/solid/deadline";
import type { ShownObject, ReportRequest } from "@/solid/schema";
import { UNSUPPORTED_MESSAGE } from "@/solid/support";

const UNBUILT_REASON = "some could not be shown in 3D";

const KNOWN_REASONS = [DEADLINE_MESSAGE, UNSUPPORTED_MESSAGE];

export function describeObjects(request: ReportRequest): LiveToolOutput {
  const { objects, reason, skippedNames } = request;
  const shown = listNames(objects.filter((object) => object.model !== null));
  const sketched = listNames(
    objects.filter((object) => object.model === null && object.strokes.length > 0),
  );
  const missing = listNames(
    objects.filter((object) => object.model === null && object.strokes.length === 0),
  );

  if (shown.length === 0 && sketched.length === 0) {
    return { error: `Could not show anything: ${reason ?? "nothing to draw"}. Tell the user.` };
  }

  const output = {
    shown,
    sketched,
    missing: [...missing, ...skippedNames],
    notSeen: listUnseenTargets(request),
  };

  return reason === null ? output : { ...output, reason };
}

export function describeFailures(failures: readonly string[]): string {
  return KNOWN_REASONS.find((reason) => failures.includes(reason)) ?? failures[0] ?? UNBUILT_REASON;
}

function listNames(objects: readonly ShownObject[]): string[] {
  return objects.map((object) => object.requested.name);
}

function listUnseenTargets({ objects, located }: ReportRequest): string[] {
  return objects.flatMap(({ requested: { target } }) =>
    target === undefined || located.points.has(normalizeTarget(target)) ? [] : [target],
  );
}
