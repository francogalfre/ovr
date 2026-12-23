import { toCanvasPoint } from "@/room/image";
import { CENTER_POINT } from "@/room/limits";
import type { DestinationRequest, SpotRequest } from "@/room/schema/geometry";

export function selectDestination({ view, videoSize, point }: DestinationRequest): SpotRequest {
  if (point === null || point === undefined) {
    return { view, point: CENTER_POINT };
  }

  return { view, point: toCanvasPoint({ point, videoSize, canvasSize: view.canvasSize }) };
}
