import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { RequestedObject } from "@ovr/contracts/object/schema";

import { normalizeTarget } from "@/overlay/targets";
import type {
  LocatedObjects,
  ScreenSlot,
  Slot,
  SlotEntry,
  SlotRequest,
  TargetSlot,
} from "@/solid/schema";
import { PENDING_STROKES, PENDING_TEXT } from "@/solid/signs";
import { removeScreenPictures } from "@/tools/pictures";
import { placeSketches } from "@/tools/place";
import type { ToolDependencies } from "@/tools/schema";

export function openSlots(request: SlotRequest, dependencies: ToolDependencies): Slot[] {
  const { callId, objectArguments, located } = request;
  const entries = objectArguments.objects.map((requested, index) => ({
    id: `${callId}-object-${index + 1}`,
    index,
    requested,
  }));
  const targeted = entries.flatMap(({ id, index, requested }): TargetSlot[] => {
    const point = findPoint(requested, located);

    return point === undefined
      ? []
      : [{ kind: "target", id, index, target: requested.target ?? "", point }];
  });
  const targetedIds = new Set(targeted.map((slot) => slot.id));
  const onScreen = entries.filter((entry) => !targetedIds.has(entry.id));
  const screenSlots = openScreenSlots(onScreen, request, dependencies);

  targeted.forEach((slot) => openTargetSlot(slot, request, dependencies));

  return [...screenSlots, ...targeted];
}

function findPoint({ target }: RequestedObject, located: LocatedObjects) {
  return target === undefined ? undefined : located.points.get(normalizeTarget(target));
}

function openScreenSlots(
  entries: readonly SlotEntry[],
  { objectArguments }: SlotRequest,
  dependencies: ToolDependencies,
): ScreenSlot[] {
  const figures = placeSketches({
    pictures: entries.map(({ requested }) => ({
      subject: requested.name,
      label: requested.label,
      strokes: PENDING_STROKES,
    })),
    placement: objectArguments.placement,
    at: objectArguments.at,
    size: objectArguments.size,
    isMirrored: dependencies.isMirrored,
    ...dependencies.readViewport(),
  });
  const isScreenPicture = objectArguments.at === null;

  if (isScreenPicture && figures.length > 0) {
    removeScreenPictures(dependencies.drawingStore);
  }

  return entries.flatMap(({ id, index, requested }, position): ScreenSlot[] => {
    const figure = figures[position];

    if (figure === undefined) {
      return [];
    }

    addSign(id, requested.name, figure, isScreenPicture, dependencies);

    return [{ kind: "screen", id, index, figure }];
  });
}

function addSign(
  id: string,
  target: string,
  figure: SketchFigure,
  isScreenPicture: boolean,
  dependencies: ToolDependencies,
): void {
  dependencies.drawingStore.addDrawing({
    id,
    kind: "figure",
    style: "normal",
    target,
    figures: [figure],
    isScreenPicture,
  });
  dependencies.drawingStore.keepDrawing(id);
}

function openTargetSlot(
  { id, target, point }: TargetSlot,
  { located }: SlotRequest,
  dependencies: ToolDependencies,
): void {
  const drawing: LabelDrawing = {
    id,
    kind: "label",
    style: "normal",
    target,
    point,
    text: PENDING_TEXT,
  };

  dependencies.drawingStore.addDrawing(drawing, located.reference);
  dependencies.drawingStore.keepDrawing(id);
}
