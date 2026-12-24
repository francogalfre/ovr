import type { DestinationRequest, SpotRequest } from "@ovr/drawing/room/geometry";

import { toCanvasPoint } from "@/room/image";
import { CENTER_POINT } from "@/room/limits";

export function selectDestination({ view, videoSize, point }: DestinationRequest): SpotRequest {
  if (point === null || point === undefined) {
    return { view, point: CENTER_POINT };
  }

  return { view, point: toCanvasPoint({ point, videoSize, canvasSize: view.canvasSize }) };
}
