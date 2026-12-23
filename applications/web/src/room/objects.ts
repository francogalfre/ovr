import { MAXIMUM_OBJECT_LABEL_LENGTH } from "@ovr/contracts/object/schema";
import { ObjectSizesSchema } from "@ovr/contracts/room/schema";

import { normalizeTarget } from "@/overlay/targets";
import { selectDestination } from "@/room/destination";
import { SIZE_IN_CENTIMETERS } from "@/room/limits";
import { selectUnitsPerMeter } from "@/room/scale";
import { addRoomObject, findRoomObjects } from "@/room/register";
import type { RoomObjects, RoomObjectsRequest, RoomPlacementPlan } from "@/room/schema/scene";
import { findSpot } from "@/room/spot";
import { spreadSideways, turnToward } from "@/room/spread";
import type { ShownObject } from "@/solid/schema";
import type { ToolDependencies } from "@/tools/schema";

const CENTIMETERS_PER_METER = 100;

export function placeObjectsInRoom(
  request: RoomObjectsRequest,
  dependencies: ToolDependencies,
): RoomObjects {
  const buildable = request.objects.filter((object) => object.model !== null);

  if (!dependencies.room.getState().isOn) {
    return { remaining: request.objects, inRoom: [], isWithoutSurface: false };
  }

  const plan = { request, buildable };
  const placed = buildable.filter((_object, index) => placeObject(plan, index, dependencies));

  return {
    remaining: request.objects.filter((object) => !placed.includes(object)),
    inRoom: placed.map((object) => object.requested.name),
    isWithoutSurface: placed.length < buildable.length,
  };
}

function placeObject(
  { request, buildable }: RoomPlacementPlan,
  index: number,
  dependencies: ToolDependencies,
): boolean {
  const object = buildable[index];

  if (object === undefined || object.model === null) {
    return false;
  }

  const { target, name, label } = object.requested;
  const located =
    target === undefined ? undefined : request.located.points.get(normalizeTarget(target));
  const view = located === undefined ? dependencies.room.readView() : request.startView;

  if (view === null) {
    return false;
  }

  const point = located ?? request.objectArguments.at;
  const { videoSize } = dependencies.readViewport();
  const spot = findSpot(selectDestination({ view, videoSize, point }));

  if (spot === null) {
    return false;
  }

  const unitsPerMeter = selectUnitsPerMeter(view, spot.spot[1]);
  const widths = readWidths(buildable, request, unitsPerMeter);
  const offset = located === undefined ? spreadSideways({ view, widths })[index] : undefined;
  const position = [
    spot.spot[0] + (offset?.[0] ?? 0),
    spot.spot[1],
    spot.spot[2] + (offset?.[2] ?? 0),
  ] as const;

  replaceEarlier(name, request.callId, dependencies);

  return addRoomObject(dependencies, {
    id: `${request.callId}-room-${index + 1}`,
    model: object.model,
    anchor: {
      kind: "room",
      name,
      label: label ?? name.slice(0, MAXIMUM_OBJECT_LABEL_LENGTH),
      spot: position,
      widthInUnits: widths[index] ?? 0,
      turn: turnToward(view.position, position),
    },
  });
}

function readWidths(
  objects: readonly ShownObject[],
  { rawArguments, objectArguments }: RoomObjectsRequest,
  unitsPerMeter: number,
): number[] {
  const sizes = ObjectSizesSchema.parse(rawArguments);

  return objects.map(({ requested }) => {
    const wanted = normalizeTarget(requested.name);
    const size = sizes.find((entry) => normalizeTarget(entry.name) === wanted);
    const centimeters = size?.centimeters ?? SIZE_IN_CENTIMETERS[objectArguments.size];

    return (centimeters / CENTIMETERS_PER_METER) * unitsPerMeter;
  });
}

function replaceEarlier(name: string, callId: string, dependencies: ToolDependencies): void {
  for (const { id } of findRoomObjects(dependencies, name)) {
    if (!id.startsWith(`${callId}-`)) {
      dependencies.drawingStore.removeDrawing(id);
    }
  }
}
