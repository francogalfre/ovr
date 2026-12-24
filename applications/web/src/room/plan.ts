import { MAXIMUM_OBJECT_LABEL_LENGTH } from "@ovr/contracts/object/schema";
import type { RequestedObject } from "@ovr/contracts/object/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import type { RoomAnchor, RoomVector } from "@ovr/drawing/room/geometry";

import { selectDestination } from "@/room/destination";
import { SIZE_IN_CENTIMETERS } from "@/room/limits";
import type { RoomPlanRequest, RoomPlannedSpot, RoomSlotPlan } from "@/room/schema/scene";
import { selectUnitsPerMeter } from "@/room/scale";
import { findSpot } from "@/room/spot";
import { spreadSideways, turnToward } from "@/room/spread";

const CENTIMETERS_PER_METER = 100;

export function planRoomAnchors(request: RoomPlanRequest): Map<number, RoomSlotPlan> {
  const planned = planSpots(request);
  const plans = new Map<number, RoomSlotPlan>();

  if (planned.length === 0) {
    return plans;
  }

  const widths = readWidths(request, planned[0]?.unitsPerMeter ?? 1);
  const offsets = spreadSideways({ view: request.view, widths });

  for (const item of planned) {
    const { entry, point, spot, unitsPerMeter } = item;
    const offset = entry.requested.target === undefined ? offsets[entry.index] : undefined;
    const position: RoomVector = [
      spot.spot[0] + (offset?.[0] ?? 0),
      spot.spot[1],
      spot.spot[2] + (offset?.[2] ?? 0),
    ];
    const anchor: RoomAnchor = {
      kind: "room",
      name: entry.requested.name,
      label: entry.requested.label ?? entry.requested.name.slice(0, MAXIMUM_OBJECT_LABEL_LENGTH),
      spot: position,
      widthInUnits: readWidth(entry.requested, request, unitsPerMeter),
      turn: turnToward(request.view.position, position),
      isBuilding: true,
    };

    if (entry.requested.target !== undefined) {
      anchor.target = entry.requested.target;
    }

    plans.set(entry.index, { anchor, point });
  }

  return plans;
}

function planSpots(request: RoomPlanRequest): RoomPlannedSpot[] {
  const { entries, objectArguments, view, videoSize, points } = request;

  return entries.flatMap((entry) => {
    const target = entry.requested.target;
    let point = objectArguments.at;

    if (target !== undefined) {
      const found = points?.get(normalizeTarget(target));

      if (found === undefined) {
        return [];
      }

      point = found;
    }

    const spot = findSpot(selectDestination({ view, videoSize, point }));

    return spot === null
      ? []
      : [
          {
            entry,
            point: target === undefined ? null : point,
            spot,
            unitsPerMeter: selectUnitsPerMeter(view, spot.spot[1]),
          },
        ];
  });
}

function readWidths({ objectArguments }: RoomPlanRequest, unitsPerMeter: number): number[] {
  return objectArguments.objects.map((requested) =>
    readWidth(requested, { objectArguments }, unitsPerMeter),
  );
}

function readWidth(
  requested: RequestedObject,
  { objectArguments }: Pick<RoomPlanRequest, "objectArguments">,
  unitsPerMeter: number,
): number {
  const centimeters = requested.centimeters ?? SIZE_IN_CENTIMETERS[objectArguments.size];

  return (centimeters / CENTIMETERS_PER_METER) * unitsPerMeter;
}
