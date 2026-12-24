import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

import { DIAGRAM_DRAW_IN_MILLISECONDS } from "@ovr/drawing/diagram/limits";
import type { DrawingWork } from "@ovr/drawing/overlay/contract";
import {
  DRAWING_DRAW_IN_IN_MILLISECONDS,
  DRAWING_FADE_OUT_IN_MILLISECONDS,
  OUTLINE_MORPH_IN_MILLISECONDS,
  TURN_SWING_IN_MILLISECONDS,
} from "@ovr/drawing/overlay/limits";

function isDrawInActive(
  entry: DrawingEntry,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): boolean {
  const durationInMilliseconds =
    entry.drawing.kind === "diagram"
      ? DIAGRAM_DRAW_IN_MILLISECONDS
      : DRAWING_DRAW_IN_IN_MILLISECONDS;

  return (
    entry.isVisible &&
    !prefersReducedMotion &&
    nowInMilliseconds < entry.createdAtInMilliseconds + durationInMilliseconds
  );
}

function isVisibilityFading(entry: DrawingEntry, nowInMilliseconds: number): boolean {
  const changedAtInMilliseconds = entry.visibilityChangedAtInMilliseconds;

  return (
    changedAtInMilliseconds !== undefined &&
    nowInMilliseconds < changedAtInMilliseconds + DRAWING_FADE_OUT_IN_MILLISECONDS
  );
}

function isOutlineMorphing(
  entry: DrawingEntry,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): boolean {
  const { morph } = entry;

  return (
    morph !== undefined &&
    (entry.drawing.kind === "outline" || entry.drawing.kind === "box") &&
    entry.isVisible &&
    !prefersReducedMotion &&
    nowInMilliseconds < morph.startedAtInMilliseconds + OUTLINE_MORPH_IN_MILLISECONDS
  );
}

function isTurnSwinging(
  entry: DrawingEntry,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): boolean {
  const { swing } = entry;

  return (
    swing !== undefined &&
    entry.isVisible &&
    !prefersReducedMotion &&
    nowInMilliseconds < swing.startedAtInMilliseconds + TURN_SWING_IN_MILLISECONDS
  );
}

function computeExpirationWork(entry: DrawingEntry, nowInMilliseconds: number): DrawingWork {
  if (entry.expiresAtInMilliseconds === null) {
    return { shouldAnimate: false, nextTimeoutInMilliseconds: null };
  }

  const fadeEndInMilliseconds = entry.expiresAtInMilliseconds + DRAWING_FADE_OUT_IN_MILLISECONDS;

  if (nowInMilliseconds < entry.expiresAtInMilliseconds) {
    return {
      shouldAnimate: false,
      nextTimeoutInMilliseconds: entry.expiresAtInMilliseconds - nowInMilliseconds,
    };
  }

  if (nowInMilliseconds >= fadeEndInMilliseconds) {
    return { shouldAnimate: false, nextTimeoutInMilliseconds: null };
  }

  if (entry.isVisible) {
    return { shouldAnimate: true, nextTimeoutInMilliseconds: null };
  }

  return {
    shouldAnimate: false,
    nextTimeoutInMilliseconds: fadeEndInMilliseconds - nowInMilliseconds,
  };
}

export function computeNextDrawingWork(
  entries: readonly DrawingEntry[],
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): DrawingWork {
  let shouldAnimate = false;
  let nextTimeoutInMilliseconds: number | null = null;

  for (const entry of entries) {
    if (
      isDrawInActive(entry, nowInMilliseconds, prefersReducedMotion) ||
      isVisibilityFading(entry, nowInMilliseconds) ||
      isOutlineMorphing(entry, nowInMilliseconds, prefersReducedMotion) ||
      isTurnSwinging(entry, nowInMilliseconds, prefersReducedMotion)
    ) {
      shouldAnimate = true;
    }

    const expirationWork = computeExpirationWork(entry, nowInMilliseconds);

    if (expirationWork.shouldAnimate) {
      shouldAnimate = true;
    }

    if (expirationWork.nextTimeoutInMilliseconds !== null) {
      nextTimeoutInMilliseconds =
        nextTimeoutInMilliseconds === null
          ? expirationWork.nextTimeoutInMilliseconds
          : Math.min(nextTimeoutInMilliseconds, expirationWork.nextTimeoutInMilliseconds);
    }
  }

  return { shouldAnimate, nextTimeoutInMilliseconds };
}
