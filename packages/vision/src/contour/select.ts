import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

import {
  MAXIMUM_CORRECTION_ATTEMPT_COUNT,
  MINIMUM_CORRECTION_MATCH_SHARE,
} from "@ovr/vision/contour/limits";
import type { CorrectionRequest, CorrectionState } from "@ovr/vision/contour/schema";

export function hasEnoughMatchedPatches(entry: DrawingEntry): boolean {
  return (entry.matchedShare ?? 1) >= MINIMUM_CORRECTION_MATCH_SHARE;
}

function isCorrectionEntry(entry: DrawingEntry): boolean {
  if (!entry.isVisible) {
    return false;
  }

  const { drawing } = entry;

  return (
    drawing.kind === "outline" || (drawing.kind === "box" && drawing.canBecomeOutline === true)
  );
}

function hasAttemptsLeft(entry: DrawingEntry, state: CorrectionState): boolean {
  if (state.doneIds.has(entry.drawing.id)) {
    return false;
  }

  return (state.attemptsById.get(entry.drawing.id) ?? 0) < MAXIMUM_CORRECTION_ATTEMPT_COUNT;
}

export function hasPendingMark(request: CorrectionRequest, state: CorrectionState): boolean {
  return request.drawingStore
    .getDrawings()
    .some((entry) => isCorrectionEntry(entry) && hasAttemptsLeft(entry, state));
}

export function findCandidate(
  request: CorrectionRequest,
  state: CorrectionState,
): DrawingEntry | null {
  return (
    request.drawingStore
      .getDrawings()
      .find(
        (entry) =>
          isCorrectionEntry(entry) &&
          hasEnoughMatchedPatches(entry) &&
          hasAttemptsLeft(entry, state) &&
          !state.needsMotionIds.has(entry.drawing.id),
      ) ?? null
  );
}

export function findEntry(request: CorrectionRequest, drawingId: string): DrawingEntry | undefined {
  return request.drawingStore.getDrawings().find((entry) => entry.drawing.id === drawingId);
}

export function pruneRemovedMarks(request: CorrectionRequest, state: CorrectionState): void {
  const currentIds = new Set(request.drawingStore.getDrawings().map((entry) => entry.drawing.id));

  for (const drawingId of state.attemptsById.keys()) {
    if (!currentIds.has(drawingId)) {
      state.attemptsById.delete(drawingId);
    }
  }

  for (const drawingId of state.doneIds) {
    if (!currentIds.has(drawingId)) {
      state.doneIds.delete(drawingId);
    }
  }

  for (const drawingId of state.needsMotionIds) {
    if (!currentIds.has(drawingId)) {
      state.needsMotionIds.delete(drawingId);
    }
  }
}
