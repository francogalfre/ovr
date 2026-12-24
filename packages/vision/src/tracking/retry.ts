import type { Drawing } from "@ovr/contracts/overlay/drawing";

import {
  MAXIMUM_POINT_RETRY_COUNT,
  POINT_RETRY_DELAY_IN_MILLISECONDS,
  POINT_RETRY_INTERVAL_IN_MILLISECONDS,
} from "@ovr/vision/tracking/limits";
import type { PointRetry, PointRetryRequest, PointRetryState } from "@ovr/vision/tracking/schema";

function canRequest(state: PointRetryState, drawingId: string, nowInMilliseconds: number): boolean {
  const lostSinceInMilliseconds = state.lostSinceById.get(drawingId) ?? nowInMilliseconds;

  return (
    !state.isRequestInFlight &&
    (state.attemptCountById.get(drawingId) ?? 0) < MAXIMUM_POINT_RETRY_COUNT &&
    nowInMilliseconds - lostSinceInMilliseconds >= POINT_RETRY_DELAY_IN_MILLISECONDS &&
    nowInMilliseconds - state.lastRequestAtInMilliseconds >= POINT_RETRY_INTERVAL_IN_MILLISECONDS
  );
}

function considerDrawing(
  state: PointRetryState,
  request: PointRetryRequest,
  drawing: Drawing,
): void {
  if (drawing.kind === "figure") {
    return;
  }

  const nowInMilliseconds = request.nowInMilliseconds();

  if (!state.lostSinceById.has(drawing.id)) {
    state.lostSinceById.set(drawing.id, nowInMilliseconds);
  }

  if (!canRequest(state, drawing.id, nowInMilliseconds)) {
    return;
  }

  state.attemptCountById.set(drawing.id, (state.attemptCountById.get(drawing.id) ?? 0) + 1);
  state.lastRequestAtInMilliseconds = nowInMilliseconds;
  state.isRequestInFlight = true;

  function release(): void {
    state.isRequestInFlight = false;
  }

  void request.requestPoint(drawing).then(release, release);
}

export function createPointRetry(request: PointRetryRequest): PointRetry {
  const state: PointRetryState = {
    lostSinceById: new Map(),
    attemptCountById: new Map(),
    lastRequestAtInMilliseconds: Number.NEGATIVE_INFINITY,
    isRequestInFlight: false,
  };

  return {
    considerLostDrawing: (drawing) => considerDrawing(state, request, drawing),
    forgetLoss: (drawingId) => {
      state.lostSinceById.delete(drawingId);
    },
    forgetDrawing: (drawingId) => {
      state.lostSinceById.delete(drawingId);
      state.attemptCountById.delete(drawingId);
    },
  };
}
