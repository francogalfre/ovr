import type { RoomSpot, RoomVector, SpotRequest } from "@ovr/drawing/room/geometry";

import { castRay, measureDistance } from "@ovr/drawing/room/cast";
import { MAXIMUM_SPOT_DISTANCE_RATIO } from "@/room/limits";
import { estimateSurfaceHeight } from "@/room/surface";

export function findSpot({ view, point }: SpotRequest): RoomSpot | null {
  const height = estimateSurfaceHeight(view, point);

  if (height === null) {
    return null;
  }

  const { origin, direction } = castRay(view, point);
  const reach = (height - origin[1]) / direction[1];

  if (direction[1] >= 0 || reach <= 0) {
    return null;
  }

  const spot: RoomVector = [
    origin[0] + direction[0] * reach,
    height,
    origin[2] + direction[2] * reach,
  ];

  return limitDistance(spot, measureDistance(origin, spot), origin[1] - height);
}

function limitDistance(
  spot: RoomVector,
  distanceInUnits: number,
  dropInUnits: number,
): RoomSpot | null {
  const isTooFar = distanceInUnits > dropInUnits * MAXIMUM_SPOT_DISTANCE_RATIO;

  return isTooFar ? null : { spot, distanceInUnits };
}
