import type { Drawing } from "@/overlay/schema";
import { POINT_RETRY_INTERVAL_IN_MILLISECONDS } from "@/tracking/limits";
import type { PointRetry, PointRetryRequest } from "@/tracking/schema";

export function createPointRetry(request: PointRetryRequest): PointRetry {
  const lastRequestAtByDrawingId = new Map<string, number>();

  function requestIfAllowed(drawing: Drawing): void {
    const nowInMilliseconds = request.nowInMilliseconds();
    const lastRequestAtInMilliseconds = lastRequestAtByDrawingId.get(drawing.id);

    if (
      lastRequestAtInMilliseconds !== undefined &&
      nowInMilliseconds - lastRequestAtInMilliseconds < POINT_RETRY_INTERVAL_IN_MILLISECONDS
    ) {
      return;
    }

    lastRequestAtByDrawingId.set(drawing.id, nowInMilliseconds);
    request.requestPoint({ drawingId: drawing.id, drawing });
  }

  function forgetDrawing(drawingId: string): void {
    lastRequestAtByDrawingId.delete(drawingId);
  }

  return { requestIfAllowed, forgetDrawing };
}
