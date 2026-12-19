import { describe, expect, test } from "bun:test";

import { POINT_RETRY_INTERVAL_IN_MILLISECONDS } from "@/tracking/limits";
import { createPointRetry } from "@/tracking/retry";

import { createRingDrawing } from "@tests/overlay/fakes";

describe("createPointRetry", () => {
  test("asks at most once every two seconds per drawing", () => {
    let nowInMilliseconds = 0;
    const requestedDrawingIds: string[] = [];
    const pointRetry = createPointRetry({
      requestPoint: (request) => requestedDrawingIds.push(request.drawingId),
      nowInMilliseconds: () => nowInMilliseconds,
    });
    const drawing = createRingDrawing();

    pointRetry.requestIfAllowed(drawing);
    nowInMilliseconds = POINT_RETRY_INTERVAL_IN_MILLISECONDS - 1;
    pointRetry.requestIfAllowed(drawing);

    expect(requestedDrawingIds).toEqual(["ring-1"]);

    nowInMilliseconds = POINT_RETRY_INTERVAL_IN_MILLISECONDS;
    pointRetry.requestIfAllowed(drawing);

    expect(requestedDrawingIds).toEqual(["ring-1", "ring-1"]);
  });

  test("forgets the throttle when a drawing is removed", () => {
    let nowInMilliseconds = 0;
    const requestedDrawingIds: string[] = [];
    const pointRetry = createPointRetry({
      requestPoint: (request) => requestedDrawingIds.push(request.drawingId),
      nowInMilliseconds: () => nowInMilliseconds,
    });
    const drawing = createRingDrawing();

    pointRetry.requestIfAllowed(drawing);
    pointRetry.forgetDrawing(drawing.id);
    pointRetry.requestIfAllowed(drawing);

    expect(requestedDrawingIds).toEqual(["ring-1", "ring-1"]);
  });
});
