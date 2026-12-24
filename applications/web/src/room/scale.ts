import type { RoomView } from "@ovr/drawing/room/geometry";

import {
  CLOSE_SURFACE_DISTANCE_IN_METERS,
  CLOSE_SURFACE_HEIGHT_IN_METERS,
  HELD_CAMERA_HEIGHT_IN_METERS,
  MINIMUM_ROOM_POINT_COUNT,
  RAISED_SURFACE_RATIO,
} from "@/room/limits";

export function selectUnitsPerMeter(view: RoomView, surfaceHeight: number): number {
  const isCloseSurface = Math.abs(surfaceHeight) <= CLOSE_SURFACE_HEIGHT_IN_METERS;

  if (!isCloseSurface || hasRaisedSurface(view)) {
    return 1;
  }

  return HELD_CAMERA_HEIGHT_IN_METERS / CLOSE_SURFACE_DISTANCE_IN_METERS;
}

function hasRaisedSurface(view: RoomView): boolean {
  const minimumHeight = view.position[1] * RAISED_SURFACE_RATIO;
  const raisedPoints = view.points.filter(
    (point) => point[1] > minimumHeight && point[1] < view.position[1],
  );

  return raisedPoints.length >= MINIMUM_ROOM_POINT_COUNT;
}
