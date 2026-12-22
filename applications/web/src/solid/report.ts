import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import { normalizeTarget } from "@/overlay/targets";
import type { ShownObject, ReportRequest } from "@/solid/schema";

export function describeObjects(request: ReportRequest): LiveToolOutput {
  const { objects, reason, skippedNames } = request;
  const shown = listNames(objects.filter((object) => object.source !== null));
  const sketched = listNames(
    objects.filter((object) => object.source === null && object.strokes.length > 0),
  );
  const missing = listNames(
    objects.filter((object) => object.source === null && object.strokes.length === 0),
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

function listNames(objects: readonly ShownObject[]): string[] {
  return objects.map((object) => object.requested.name);
}

function listUnseenTargets({ objects, located }: ReportRequest): string[] {
  return objects.flatMap(({ requested: { target } }) =>
    target === undefined || located.points.has(normalizeTarget(target)) ? [] : [target],
  );
}
