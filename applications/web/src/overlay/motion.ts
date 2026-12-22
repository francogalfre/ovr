import {
  DRAWING_DRAW_IN_IN_MILLISECONDS,
  DRAWING_ENTRANCE_INITIAL_SCALE,
  DRAWING_FADE_OUT_IN_MILLISECONDS,
  RING_PULSE_AMPLITUDE,
  RING_PULSE_PERIOD_IN_MILLISECONDS,
} from "@/overlay/limits";
import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { DrawingAppearance } from "@/overlay/schema";

const FULL_CIRCLE_IN_RADIANS = Math.PI * 2;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function computeDrawInProgress(
  elapsedInMilliseconds: number,
  prefersReducedMotion: boolean,
): number {
  if (prefersReducedMotion) {
    return 1;
  }

  const linearProgress = clamp(elapsedInMilliseconds / DRAWING_DRAW_IN_IN_MILLISECONDS, 0, 1);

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
    elapsedSinceExpirationInMilliseconds / DRAWING_FADE_OUT_IN_MILLISECONDS,
    0,
    1,
  );

  return 1 - fadeProgress;
}

function computeVisibilityOpacity(entry: DrawingEntry, nowInMilliseconds: number): number {
  const changedAtInMilliseconds = entry.visibilityChangedAtInMilliseconds;

  if (changedAtInMilliseconds === undefined) {
    return entry.isVisible ? 1 : 0;
  }

  const progress = clamp(
    (nowInMilliseconds - changedAtInMilliseconds) / DRAWING_FADE_OUT_IN_MILLISECONDS,
    0,
    1,
  );

  return entry.isVisible ? progress : 1 - progress;
}

export function computeDrawingAppearance(
  entry: DrawingEntry,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): DrawingAppearance {
  const elapsedInMilliseconds = nowInMilliseconds - entry.createdAtInMilliseconds;
  const progress = computeDrawInProgress(elapsedInMilliseconds, prefersReducedMotion);
  const fadeOpacity = computeFadeOpacity(entry, nowInMilliseconds);

  return {
    opacity: progress * fadeOpacity * computeVisibilityOpacity(entry, nowInMilliseconds),
    scale: DRAWING_ENTRANCE_INITIAL_SCALE + (1 - DRAWING_ENTRANCE_INITIAL_SCALE) * progress,
    progress,
  };
}

export function computeRingRadiusScale(
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): number {
  if (prefersReducedMotion) {
    return 1;
  }

  const phase =
    (nowInMilliseconds % RING_PULSE_PERIOD_IN_MILLISECONDS) / RING_PULSE_PERIOD_IN_MILLISECONDS;

  return 1 + RING_PULSE_AMPLITUDE * Math.sin(phase * FULL_CIRCLE_IN_RADIANS);
}
