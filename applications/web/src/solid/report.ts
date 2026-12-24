import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import { normalizeTarget } from "@/overlay/targets";
import { DEADLINE_MESSAGE } from "@/solid/deadline";
import { RATE_LIMIT_REASON } from "@/solid/reason";
import type { ObjectRun, ObjectState } from "@/solid/schema";
import { UNSUPPORTED_MESSAGE } from "@/solid/support";

const UNBUILT_REASON = "some could not be shown in 3D";

const REPLACED_REASON = "the screen changed before they could be shown";

const BUILDING_NOTE =
  "The ones in building appear by themselves in 10 to 20 seconds. Say so and keep talking. Do not call again for them.";

const KNOWN_REASONS = [RATE_LIMIT_REASON, DEADLINE_MESSAGE, UNSUPPORTED_MESSAGE];

export function describeBuilding(names: readonly string[]): LiveToolOutput {
  return { building: [...names], note: BUILDING_NOTE };
}

export function describeObjects(run: ObjectRun): LiveToolOutput {
  const shown = listNames(run, "shown");
  const sketched = listNames(run, "sketched");
  const building = listNames(run, "building");
  const reason = describeReason(run);

  if (shown.length + sketched.length + building.length === 0) {
    return { error: `Could not show anything: ${reason ?? REPLACED_REASON}. Tell the user.` };
  }

  const missing = [
    ...listNames(run, "failed"),
    ...listNames(run, "replaced"),
    ...run.objectArguments.skippedNames,
  ];
  const output = { shown, sketched, missing, notSeen: listUnseenTargets(run) };
  const progress = building.length === 0 ? output : { ...output, ...describeBuilding(building) };

  return reason === null ? progress : { ...progress, reason };
}

export function describeFailures(failures: readonly string[]): string {
  return KNOWN_REASONS.find((reason) => failures.includes(reason)) ?? failures[0] ?? UNBUILT_REASON;
}

function describeReason({ referenceReason, failures }: ObjectRun): string | null {
  return referenceReason ?? (failures.length === 0 ? null : describeFailures(failures));
}

function listNames({ objectArguments, states }: ObjectRun, state: ObjectState): string[] {
  return objectArguments.objects
    .filter((_, index) => states[index] === state)
    .map((requested) => requested.name);
}

function listUnseenTargets({ objectArguments, located }: ObjectRun): string[] {
  return objectArguments.objects.flatMap(({ target }) =>
    target === undefined || located === null || located.points.has(normalizeTarget(target))
      ? []
      : [target],
  );
}
