import {
  DRAWING_ENTRANCE_INITIAL_SCALE,
  DRAWING_ENTRANCE_IN_MILLISECONDS,
  DRAWING_FADE_IN_MILLISECONDS,
} from "@/overlay/limits";
import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { DrawingAppearance } from "@/overlay/schema";

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function computeEntranceProgress(
  elapsedInMilliseconds: number,
  prefersReducedMotion: boolean,
): number {
  if (prefersReducedMotion) {
    return 1;
  }

  const linearProgress = clamp(elapsedInMilliseconds / DRAWING_ENTRANCE_IN_MILLISECONDS, 0, 1);

  return 1 - (1 - linearProgress) ** 3;
}

function computeFadeOpacity(entry: DrawingEntry, nowInMilliseconds: number): number {
  if (entry.expiresAtInMilliseconds === null) {
    return 1;
  }

  const elapsedSinceExpirationInMilliseconds = nowInMilliseconds - entry.expiresAtInMilliseconds;

  if (elapsedSinceExpirationInMilliseconds <= 0) {
    return 1;
  }

  const fadeProgress = clamp(
    elapsedSinceExpirationInMilliseconds / DRAWING_FADE_IN_MILLISECONDS,
    0,
    1,
  );

  return 1 - fadeProgress;
}

export function computeDrawingAppearance(
  entry: DrawingEntry,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): DrawingAppearance {
  const elapsedInMilliseconds = nowInMilliseconds - entry.createdAtInMilliseconds;
  const entranceProgress = computeEntranceProgress(elapsedInMilliseconds, prefersReducedMotion);
  const fadeOpacity = computeFadeOpacity(entry, nowInMilliseconds);

  return {
    opacity: entranceProgress * fadeOpacity,
    scale: DRAWING_ENTRANCE_INITIAL_SCALE + (1 - DRAWING_ENTRANCE_INITIAL_SCALE) * entranceProgress,
  };
}
