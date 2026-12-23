import type { Coordinates } from "@ovr/contracts/point/schema";
import type { DrawingEntry, ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import { buildCorrectionTarget, replaceOutline } from "@/contour/replace";
import type { CorrectionRequest, CorrectionState, OutlineTarget } from "@/contour/schema";
import { findEntry } from "@/contour/select";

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

  state.attemptsById.set(drawingId, (state.attemptsById.get(drawingId) ?? 0) + 1);
  const [outline] = await request.cut(frame.image, [target]);

  if (!isCurrentAttempt(request, state, token, drawingId, createdAtInMilliseconds)) {
    return;
  }

  if (outline === undefined || outline === null) {
    state.needsMotionIds.add(drawingId);
    return;
  }

  applyOutline(request, state, drawingId, frame.reference, outline);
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
