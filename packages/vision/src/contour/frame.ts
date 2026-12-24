import { COORDINATE_MAXIMUM } from "@ovr/contracts/point/limits";
import type { Coordinates } from "@ovr/contracts/point/schema";

import type { Position, ViewRequest, WorkingView } from "@ovr/vision/contour/schema";

export function toFrameCoordinates(
  corner: Position,
  view: WorkingView,
  request: ViewRequest,
): Coordinates {
  const { crop, width, height } = view;
  const x = crop.left + (corner.x * (crop.right - crop.left)) / width;
  const y = crop.top + (corner.y * (crop.bottom - crop.top)) / height;

  return [
    Math.round((y / request.imageHeight) * COORDINATE_MAXIMUM),
    Math.round((x / request.imageWidth) * COORDINATE_MAXIMUM),
  ];
}

export function toFrameRing(
  ring: readonly Position[],
  view: WorkingView,
  request: ViewRequest,
): Coordinates[] {
  return ring.map((corner) => toFrameCoordinates(corner, view, request));
}

export function toWorkingPosition(
  [frameY, frameX]: Coordinates,
  view: WorkingView,
  request: ViewRequest,
): Position {
  const { crop, width, height } = view;
  const x = (frameX / COORDINATE_MAXIMUM) * request.imageWidth;
  const y = (frameY / COORDINATE_MAXIMUM) * request.imageHeight;

  return {
    x: ((x - crop.left) * width) / (crop.right - crop.left),
    y: ((y - crop.top) * height) / (crop.bottom - crop.top),
  };
}

export function toWorkingRing(
  ring: readonly Coordinates[],
  view: WorkingView,
  request: ViewRequest,
): Position[] {
  return ring.map((corner) => toWorkingPosition(corner, view, request));
}
