import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import { attemptCorrection } from "@ovr/vision/contour/attempt";
import {
  CORRECTION_SAMPLE_INTERVAL_IN_MILLISECONDS,
  CORRECTION_STEADY_IN_MILLISECONDS,
} from "@ovr/vision/contour/limits";
import type {
  CorrectionRequest,
  CorrectionState,
  OutlineCorrection,
} from "@ovr/vision/contour/schema";
import { findCandidate, hasPendingMark, pruneRemovedMarks } from "@ovr/vision/contour/select";
import { hasViewMoved } from "@ovr/vision/contour/steady";

export function createOutlineCorrection(request: CorrectionRequest): OutlineCorrection {
  const state: CorrectionState = {
    steadySinceInMilliseconds: null,
    previousView: null,
    attemptsById: new Map(),
    doneIds: new Set(),
    needsMotionIds: new Set(),
    retryAtInMilliseconds: null,
    isRequestInFlight: false,
    isCorrectionEnded: false,
    isStopped: false,
    requestToken: 0,
    stopSchedule: null,
  };
  const unsubscribe = request.drawingStore.subscribe(() => synchronizeCorrection(request, state));

  synchronizeCorrection(request, state);

  return {
    stop: () => stopCorrection(state, unsubscribe),
  };
}

function startSampling(request: CorrectionRequest, state: CorrectionState): void {
  state.stopSchedule = request.schedule(() => {
    void sampleView(request, state);
  }, CORRECTION_SAMPLE_INTERVAL_IN_MILLISECONDS);
  state.steadySinceInMilliseconds = null;
  state.previousView = null;
}

function stopSampling(state: CorrectionState): void {
  state.stopSchedule?.();
  state.stopSchedule = null;
  state.steadySinceInMilliseconds = null;
  state.previousView = null;
}

function synchronizeCorrection(request: CorrectionRequest, state: CorrectionState): void {
  if (state.isStopped) {
    return;
  }

  pruneRemovedMarks(request, state);

  if (state.isCorrectionEnded || !request.isCorrectionAvailable()) {
    state.isCorrectionEnded = true;

    if (state.stopSchedule !== null) {
      stopSampling(state);
    }

    return;
  }

  const isPending = hasPendingMark(request, state);

  if (isPending && state.stopSchedule === null) {
    startSampling(request, state);
    return;
  }

  if (!isPending && state.stopSchedule !== null) {
    stopSampling(state);
  }
}

function isViewSteady(
  state: CorrectionState,
  view: ReferenceFrame,
  nowInMilliseconds: number,
): boolean {
  const previous = state.previousView;

  state.previousView = view;

  if (previous === null) {
    state.steadySinceInMilliseconds = nowInMilliseconds;
    return false;
  }

  if (hasViewMoved(previous, view)) {
    state.steadySinceInMilliseconds = nowInMilliseconds;
    state.needsMotionIds.clear();
    return false;
  }

  if (state.steadySinceInMilliseconds === null) {
    state.steadySinceInMilliseconds = nowInMilliseconds;
  }

  return nowInMilliseconds - state.steadySinceInMilliseconds >= CORRECTION_STEADY_IN_MILLISECONDS;
}

async function sampleView(request: CorrectionRequest, state: CorrectionState): Promise<void> {
  if (state.isStopped || state.stopSchedule === null || state.isRequestInFlight) {
    return;
  }

  if (!request.isCorrectionAvailable()) {
    state.isCorrectionEnded = true;
    synchronizeCorrection(request, state);
    return;
  }

  const nowInMilliseconds = request.nowInMilliseconds();

  if (state.retryAtInMilliseconds !== null && nowInMilliseconds < state.retryAtInMilliseconds) {
    return;
  }

  const view = request.captureView();

  if (view === null) {
    state.previousView = null;
    state.steadySinceInMilliseconds = null;
    return;
  }

  if (!isViewSteady(state, view, nowInMilliseconds)) {
    return;
  }

  const entry = findCandidate(request, state);

  if (entry === null) {
    return;
  }

  try {
    await attemptCorrection(request, state, entry, nowInMilliseconds);
  } finally {
    synchronizeCorrection(request, state);
  }
}

function stopCorrection(state: CorrectionState, unsubscribe: () => void): void {
  state.isStopped = true;
  state.requestToken += 1;
  stopSampling(state);
  unsubscribe();
}
