import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { RequestedObject } from "@ovr/contracts/object/schema";

import { normalizeTarget } from "@/overlay/targets";
import type {
  LocatedObjects,
  ObjectRun,
  ScreenSlot,
  SignRequest,
  Slot,
  SlotEntry,
  TargetSlot,
} from "@/solid/schema";
import { PENDING_STROKES, PENDING_TEXT } from "@/solid/signs";
import { isStillWanted } from "@/solid/wanted";
import { isScreenPicture, removeScreenPictures } from "@/tools/pictures";
import { placeSketches } from "@/tools/place";

export function listEntries({ callId, objectArguments }: ObjectRun): SlotEntry[] {
  return objectArguments.objects.map((requested, index) => ({
    id: `${callId}-object-${index + 1}`,
    index,
    requested,
  }));
}

export function openScreenSlots(entries: readonly SlotEntry[], run: ObjectRun): ScreenSlot[] {
  if (entries.length === 0 || !isStillWanted(run) || hasNewerPicture(run)) {
    return [];
  }

  const figures = placeSigns(entries, run);
  const isScreenWide = run.objectArguments.at === null;

  if (isScreenWide && figures.length > 0) {
    removeScreenPictures(run.dependencies.drawingStore);
  }

  return entries.flatMap(({ id, index, requested }, position): ScreenSlot[] => {
    const figure = figures[position];

    if (figure === undefined) {
      return [];
    }

    addSign({ id, target: requested.name, figure, isScreenWide }, run);

    return [{ kind: "screen", id, index, figure }];
  });
}

export function settleSlots(
  early: readonly ScreenSlot[],
  entries: readonly SlotEntry[],
  run: ObjectRun,
): Slot[] {
  const targeted = entries.flatMap(({ id, index, requested }): TargetSlot[] => {
    const point = findPoint(requested, run.located);

    return point === undefined
      ? []
      : [{ kind: "target", id, index, target: requested.target ?? "", point }];
  });
  const targetedIds = new Set(targeted.map((slot) => slot.id));
  const onScreen = entries.filter((entry) => !targetedIds.has(entry.id));
  const isUnchanged = onScreen.every(({ requested }) => requested.target === undefined);
  const screenSlots = isUnchanged ? early : openScreenSlots(onScreen, run);

  targeted.forEach((slot) => openTargetSlot(slot, run));

  return [...screenSlots, ...targeted];
}

function hasNewerPicture({ callId, earlierDrawingIds, dependencies }: ObjectRun): boolean {
  return dependencies.drawingStore
    .getDrawings()
    .some(
      ({ drawing }) =>
        isScreenPicture(drawing) &&
        !earlierDrawingIds.has(drawing.id) &&
        !drawing.id.startsWith(`${callId}-`),
    );
}

function findPoint({ target }: RequestedObject, located: LocatedObjects | null) {
  return target === undefined ? undefined : located?.points.get(normalizeTarget(target));
}

function placeSigns(entries: readonly SlotEntry[], run: ObjectRun): SketchFigure[] {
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

function addSign(sign: SignRequest, { dependencies }: ObjectRun): void {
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

function openTargetSlot({ id, target, point }: TargetSlot, run: ObjectRun): void {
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
