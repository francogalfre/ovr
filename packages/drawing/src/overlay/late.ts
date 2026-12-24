/*
 * Marks that were still being located when the tool answered. They appear by
 * themselves unless the screen, the camera, the session or a newer mark moved on.
 */
import type { Drawing } from "@ovr/contracts/overlay/drawing";

import { addDrawings } from "@ovr/drawing/overlay/add";
import { buildDrawingBatch } from "@ovr/drawing/overlay/batch";
import { selectOverlayNotices } from "@ovr/drawing/overlay/messages";
import type { LateMarks } from "@ovr/drawing/overlay/contract";
import type { LocatedTargets } from "@ovr/drawing/overlay/schema";

export async function finishLate(
  marks: LateMarks,
  locating: Promise<LocatedTargets>,
  clearCount: number | undefined,
): Promise<void> {
  try {
    const located = await locating;

    if (!isStale(marks, clearCount)) {
      showLate(marks, located);
    }
  } catch (error) {
    marks.logger.warn("overlay.late.failed", {
      callId: marks.callId,
      reason: error instanceof Error ? error.message : "",
    });

    if (!isStale(marks, clearCount)) {
      announceUnmarked(marks, marks.targets);
    }
  }
}

function isStale({ dependencies }: LateMarks, clearCount: number | undefined): boolean {
  return (
    dependencies.isCurrentSession?.() === false ||
    dependencies.isSameCamera?.() === false ||
    dependencies.solidStore?.readClearCount() !== clearCount
  );
}

function showLate(marks: LateMarks, { points, reference }: LocatedTargets): void {
  const { callId, items, claims, sequence, dependencies } = marks;
  const batch = buildDrawingBatch(callId, items, points, []);
  const drawings = batch.drawings.filter((drawing) => isWanted(marks, drawing));

  if (drawings.length > 0) {
    const addition = { drawings, reference, shouldKeep: marks.shouldKeep };

    addDrawings(addition, dependencies.drawingStore, marks.span);
    claims.record(
      sequence,
      drawings.map((drawing) => drawing.target),
    );
    marks.logger.info("overlay.marked", marks.describeMarked(true));
  }

  announceUnmarked(
    marks,
    batch.missing.filter((target) => !claims.isOutdated(sequence, target)),
  );
}

function isWanted({ claims, sequence }: LateMarks, drawing: Drawing): boolean {
  return !claims.isOutdated(sequence, drawing.target);
}

function announceUnmarked({ dependencies }: LateMarks, targets: readonly string[]): void {
  if (targets.length === 0) {
    return;
  }

  const notices = selectOverlayNotices(dependencies.language ?? "");

  dependencies.showNotice?.(`${notices.unmarked}: ${targets.join(", ")}.`);
}
