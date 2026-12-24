import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import { DEADLINE_MESSAGE } from "@ovr/drawing/solid/deadline";
import { RATE_LIMIT_REASON } from "@ovr/drawing/solid/reason";
import type { ObjectRun, ObjectState } from "@ovr/drawing/solid/schema";
import { UNSUPPORTED_MESSAGE } from "@ovr/drawing/solid/support";

const UNBUILT_REASON = "some could not be shown in 3D";

const REPLACED_REASON = "the screen changed before they could be shown";

const BUILDING_NOTE =
  "The ones in building appear by themselves in 10 to 20 seconds. Say so and keep talking. Do not call again for them.";

const ROOM_BUILDING_NOTE =
  "The ones in buildingInRoom will stay in the room when they appear in 10 to 20 seconds. Say so and keep talking. Do not call again for them.";

const KNOWN_REASONS = [RATE_LIMIT_REASON, DEADLINE_MESSAGE, UNSUPPORTED_MESSAGE];

export function describeBuilding(
  names: readonly string[],
  inRoomNames: readonly string[] = [],
): LiveToolOutput {
  const hasRoomBuilds = inRoomNames.length > 0;
  const output: LiveToolOutput = {
    building: [...names],
    note: hasRoomBuilds ? ROOM_BUILDING_NOTE : BUILDING_NOTE,
  };

  if (hasRoomBuilds) {
    output.buildingInRoom = [...inRoomNames];
  }

  return output;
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
  const inRoom = listRoomNames(run, "shown");
  const buildingInRoom = listRoomNames(run, "building");
  const output: LiveToolOutput = {
    shown,
    sketched,
    missing,
    notSeen: listUnseenTargets(run),
  };

  if (inRoom.length > 0) {
    output.inRoom = inRoom;
  }

  if (run.room.noSurface) {
    output.noSurface = true;
  }
  const progress =
    building.length === 0 ? output : { ...output, ...describeBuilding(building, buildingInRoom) };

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

function listRoomNames(run: ObjectRun, state: ObjectState): string[] {
  const { objectArguments, states, callId, dependencies } = run;
  const drawnIds = new Set(
    dependencies.drawingStore.getDrawings().map(({ drawing }) => drawing.id),
  );
  const isRoomOn = dependencies.room.getState().isOn;

  return objectArguments.objects.flatMap((requested, index) => {
    if (states[index] !== state) {
      return [];
    }

    const id = `${callId}-object-${index + 1}`;
    const solid = dependencies.solidStore.findSolid(id);
    const anchor = solid?.anchor;

    if (anchor?.kind !== "room" || !drawnIds.has(id)) {
      return [];
    }

    if (state === "shown") {
      return anchor.isBuilding === true ? [] : [requested.name];
    }

    return anchor.isBuilding === true && isRoomOn ? [requested.name] : [];
  });
}

function listUnseenTargets({ objectArguments, located }: ObjectRun): string[] {
  return objectArguments.objects.flatMap(({ target }) =>
    target === undefined || located === null || located.points.has(normalizeTarget(target))
      ? []
      : [target],
  );
}
