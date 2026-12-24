import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";

import { isStillWanted } from "@ovr/drawing/solid/wanted";
import type { ObjectRun, SignRequest, SlotEntry, TargetSlot } from "@ovr/drawing/solid/schema";
import { placeSketches } from "@ovr/drawing/screen/place";

export const PENDING_STROKES = [
  { path: "M24 50a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z", color: "white" },
  { path: "M46 50a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z", color: "white" },
  { path: "M68 50a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z", color: "white" },
] as const;

export const PENDING_TEXT = "…";

export function placeSigns(entries: readonly SlotEntry[], run: ObjectRun): SketchFigure[] {
  const { placement, at, size } = run.objectArguments;

  return placeSketches({
    pictures: entries.map(({ requested }) => ({
      subject: requested.name,
      label: requested.label,
      strokes: PENDING_STROKES,
    })),
    placement,
    at,
    size,
    isMirrored: run.dependencies.isMirrored,
    ...run.dependencies.readViewport(),
  });
}

export function addSign(sign: SignRequest, { dependencies }: ObjectRun): void {
  const { id, target, figure, isScreenWide } = sign;

  dependencies.drawingStore.addDrawing({
    id,
    kind: "figure",
    style: "normal",
    target,
    figures: [figure],
    isScreenPicture: isScreenWide,
  });
  dependencies.drawingStore.keepDrawing(id);
  dependencies.solidStore.addSign(id);
}

export function openTargetSlot({ id, target, point }: TargetSlot, run: ObjectRun): void {
  if (!isStillWanted(run)) {
    return;
  }

  const drawing: LabelDrawing = {
    id,
    kind: "label",
    style: "normal",
    target,
    point,
    text: PENDING_TEXT,
  };

  run.dependencies.drawingStore.addDrawing(drawing, run.located?.reference ?? null);
  run.dependencies.drawingStore.keepDrawing(id);
  run.dependencies.solidStore.addSign(id);
}
