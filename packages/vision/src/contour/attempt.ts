import type { Coordinates } from "@ovr/contracts/point/schema";
import type { DrawingEntry, ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import {
  CORRECTION_MODEL_RETRY_IN_MILLISECONDS,
  OUTLINE_DEADLINE_IN_MILLISECONDS,
} from "@ovr/vision/contour/limits";
import { buildCorrectionTarget, replaceOutline } from "@ovr/vision/contour/replace";
import type {
  CorrectionRequest,
  CorrectionResult,
  CorrectionState,
  OutlineTarget,
} from "@ovr/vision/contour/schema";
import { findEntry, hasEnoughMatchedPatches } from "@ovr/vision/contour/select";

function isCurrentAttempt(
  request: CorrectionRequest,
  state: CorrectionState,
  token: number,
  drawingId: string,
  createdAtInMilliseconds: number,
): boolean {
  const entry = findEntry(request, drawingId);

  return (
    !state.isStopped &&
    state.requestToken === token &&
    entry !== undefined &&
    entry.isVisible &&
    hasEnoughMatchedPatches(entry) &&
    entry.createdAtInMilliseconds === createdAtInMilliseconds
  );
}

function resetView(state: CorrectionState): void {
  state.previousView = null;
  state.steadySinceInMilliseconds = null;
}

function applyOutline(
  request: CorrectionRequest,
  state: CorrectionState,
  drawingId: string,
  frame: ReferenceFrame,
  outline: readonly Coordinates[],
): void {
  const current = findEntry(request, drawingId);
  const replaced = current === undefined ? null : replaceOutline(current.drawing, outline);

  if (replaced === null) {
    return;
  }

  state.doneIds.add(drawingId);
  state.needsMotionIds.delete(drawingId);
  request.drawingStore.addDrawing(replaced, frame);
}

function applyCorrectionResult(
  request: CorrectionRequest,
  state: CorrectionState,
  drawingId: string,
  reference: ReferenceFrame,
  result: CorrectionResult,
): void {
  if (result.kind === "pending") {
    if (!state.isCorrectionEnded) {
      state.retryAtInMilliseconds =
        request.nowInMilliseconds() + CORRECTION_MODEL_RETRY_IN_MILLISECONDS;
    }

    return;
  }

  state.retryAtInMilliseconds = null;

  if (result.kind === "stopped") {
    state.isCorrectionEnded = true;
    return;
  }

  state.attemptsById.set(drawingId, (state.attemptsById.get(drawingId) ?? 0) + 1);

  if (result.kind === "unchanged") {
    state.needsMotionIds.add(drawingId);
    return;
  }

  applyOutline(request, state, drawingId, reference, result.outline);
}

async function runAttempt(
  request: CorrectionRequest,
  state: CorrectionState,
  entry: DrawingEntry,
  target: OutlineTarget,
  token: number,
): Promise<void> {
  const drawingId = entry.drawing.id;
  const createdAtInMilliseconds = entry.createdAtInMilliseconds;
  const frame = await request.captureFrame();

  if (!isCurrentAttempt(request, state, token, drawingId, createdAtInMilliseconds)) {
    return;
  }

  if (frame === null) {
    resetView(state);
    return;
  }

  const startedAtInMilliseconds = request.nowInMilliseconds();
  const result = await request.correct(frame.image, target);
  const elapsedInMilliseconds = request.nowInMilliseconds() - startedAtInMilliseconds;

  if (!isCurrentAttempt(request, state, token, drawingId, createdAtInMilliseconds)) {
    return;
  }

  if (elapsedInMilliseconds > OUTLINE_DEADLINE_IN_MILLISECONDS) {
    state.isCorrectionEnded = true;
  }

  applyCorrectionResult(request, state, drawingId, frame.reference, result);
}

export async function attemptCorrection(
  request: CorrectionRequest,
  state: CorrectionState,
  entry: DrawingEntry,
  nowInMilliseconds: number,
): Promise<void> {
  const target = buildCorrectionTarget(entry.drawing);

  if (target === null) {
    state.doneIds.add(entry.drawing.id);
    return;
  }

  state.isRequestInFlight = true;
  state.requestToken += 1;
  state.steadySinceInMilliseconds = nowInMilliseconds;

  const token = state.requestToken;

  try {
    await runAttempt(request, state, entry, target, token);
  } finally {
    if (state.requestToken === token) {
      state.isRequestInFlight = false;
    }
  }
}
