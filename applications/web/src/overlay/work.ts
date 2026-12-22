import type { DrawingWork } from "@/overlay/contract";
import {
  DRAWING_DRAW_IN_IN_MILLISECONDS,
  DRAWING_FADE_OUT_IN_MILLISECONDS,
} from "@/overlay/limits";
import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

function isDrawInActive(
  entry: DrawingEntry,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): boolean {
  return (
    entry.isVisible &&
    !prefersReducedMotion &&
    nowInMilliseconds < entry.createdAtInMilliseconds + DRAWING_DRAW_IN_IN_MILLISECONDS
  );
}

function isPulseActive(
  entry: DrawingEntry,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): boolean {
  if (!entry.isVisible || prefersReducedMotion || entry.drawing.kind !== "ring") {
    return false;
  }

  if (entry.expiresAtInMilliseconds === null) {
    return true;
  }

  return nowInMilliseconds < entry.expiresAtInMilliseconds + DRAWING_FADE_OUT_IN_MILLISECONDS;
}

function isVisibilityFading(entry: DrawingEntry, nowInMilliseconds: number): boolean {
  const changedAtInMilliseconds = entry.visibilityChangedAtInMilliseconds;

  return (
    changedAtInMilliseconds !== undefined &&
    nowInMilliseconds < changedAtInMilliseconds + DRAWING_FADE_OUT_IN_MILLISECONDS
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
      isPulseActive(entry, nowInMilliseconds, prefersReducedMotion) ||
      isVisibilityFading(entry, nowInMilliseconds)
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
