import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { RequestedObject } from "@ovr/contracts/object/schema";

import { normalizeTarget } from "@/overlay/targets";
import { openRoomPlaceholder } from "@/room/place";
import { planRoomAnchors } from "@/room/plan";
import type {
  LocatedObjects,
  ObjectRun,
  RoomSlot,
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

export function openEarlySlots(entries: readonly SlotEntry[], run: ObjectRun): Slot[] {
  const roomSlots = openRoomSlots(entries, run, null);
  const roomIds = new Set(roomSlots.map((slot) => slot.id));
  const screenEntries = entries.filter((entry) => !roomIds.has(entry.id));
  const screenSlots = openScreenSlots(screenEntries, run);

  return sortSlots([...screenSlots, ...roomSlots]);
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
  early: readonly Slot[],
  entries: readonly SlotEntry[],
  run: ObjectRun,
): Slot[] {
  const targeted: Slot[] = [];

  for (const entry of entries) {
    const point = findPoint(entry.requested, run.located);

    if (point === undefined) {
      continue;
    }

    const roomSlot = openRoomTargetSlot(entry, point, run);

    if (roomSlot !== undefined) {
      targeted.push(roomSlot);
      continue;
    }

    targeted.push({
      kind: "target",
      id: entry.id,
      index: entry.index,
      target: entry.requested.target ?? "",
      point,
    });
  }

  const targetedIds = new Set(targeted.map((slot) => slot.id));
  const onScreen = entries.filter((entry) => !targetedIds.has(entry.id));
  const roomEarly = early.filter((slot): slot is RoomSlot => slot.kind === "room");
  const roomEarlyIds = new Set(roomEarly.map((slot) => slot.id));
  const screenOnScreen = onScreen.filter((entry) => !roomEarlyIds.has(entry.id));
  const screenEarly = early.filter((slot): slot is ScreenSlot => slot.kind === "screen");
  const isUnchanged = screenOnScreen.every(({ requested }) => requested.target === undefined);
  const screenSlots = isUnchanged ? screenEarly : openScreenSlots(screenOnScreen, run);

  for (const slot of targeted) {
    if (slot.kind === "target") {
      openTargetSlot(slot, run);
    }
  }

  return sortSlots([...screenSlots, ...roomEarly, ...targeted]);
}

function openRoomSlots(
  entries: readonly SlotEntry[],
  run: ObjectRun,
  points: ReadonlyMap<string, NormalizedPoint> | null,
): RoomSlot[] {
  if (!run.room.isOn) {
    return [];
  }

  const view = run.room.startView;

  if (view === null) {
    for (const entry of entries) {
      run.room.retry[entry.index] = true;
    }

    return [];
  }

  const plans = planRoomAnchors({
    entries,
    objectArguments: run.objectArguments,
    view,
    videoSize: run.dependencies.readViewport().videoSize,
    points,
  });
  const slots: RoomSlot[] = [];

  for (const entry of entries) {
    const plan = plans.get(entry.index);

    if (plan === undefined) {
      run.room.retry[entry.index] = true;
      continue;
    }

    const isOpened = openRoomPlaceholder({
      id: entry.id,
      callId: run.callId,
      requested: entry.requested,
      anchor: plan.anchor,
      dependencies: run.dependencies,
    });

    if (!isOpened) {
      run.room.retry[entry.index] = true;
      continue;
    }

    slots.push({
      kind: "room",
      id: entry.id,
      index: entry.index,
      anchor: plan.anchor,
      target: entry.requested.target,
      point: plan.point,
    });
  }

  return slots;
}

function openRoomTargetSlot(
  entry: SlotEntry,
  point: NormalizedPoint,
  run: ObjectRun,
): RoomSlot | undefined {
  if (entry.requested.target === undefined) {
    return undefined;
  }

  const points = new Map([[normalizeTarget(entry.requested.target), point]]);

  return openRoomSlots([entry], run, points)[0];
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

function sortSlots(slots: readonly Slot[]): Slot[] {
  return slots.toSorted((first, second) => first.index - second.index);
}
