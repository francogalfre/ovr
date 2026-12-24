import type { BoxDrawing, DrawingEntry } from "@ovr/contracts/overlay/drawing";

import { TURN_DEADBAND_IN_RADIANS, TURN_SWING_IN_MILLISECONDS } from "@ovr/drawing/overlay/limits";
import { measureAngleBetween } from "@ovr/drawing/overlay/turn";

export function readShownTurn(
  entry: DrawingEntry,
  turn: number,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): number {
  const { swing } = entry;

  if (swing === undefined || prefersReducedMotion) {
    return turn;
  }

  const elapsed = nowInMilliseconds - swing.startedAtInMilliseconds;
  const remaining = 1 - Math.min(Math.max(elapsed / TURN_SWING_IN_MILLISECONDS, 0), 1);

  return turn - measureAngleBetween(swing.turn, turn) * remaining ** 2;
}

export function swingBox(
  entry: DrawingEntry,
  next: BoxDrawing,
  nowInMilliseconds: number,
): DrawingEntry {
  const turn = entry.drawing.kind === "box" ? (entry.drawing.turn ?? 0) : 0;
  const change = measureAngleBetween(turn, next.turn ?? 0);

  if (Math.abs(change) < TURN_DEADBAND_IN_RADIANS) {
    return { ...entry, drawing: next.turn === undefined ? next : { ...next, turn } };
  }

  const shown = readShownTurn(entry, turn, nowInMilliseconds, false);

  return {
    ...entry,
    drawing: next,
    swing: { turn: shown, startedAtInMilliseconds: nowInMilliseconds },
  };
}
