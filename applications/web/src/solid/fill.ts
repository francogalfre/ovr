import { MAXIMUM_OBJECT_LABEL_LENGTH } from "@ovr/contracts/object/schema";
import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import type {
  FillRequest,
  ObjectRun,
  ObjectState,
  RoomSlot,
  ScreenSlot,
  ShownObject,
  Slot,
  Solid,
  TargetSlot,
} from "@ovr/drawing/solid/schema";
import { isStillWanted } from "@ovr/drawing/solid/wanted";
import { placeSketches } from "@ovr/drawing/screen/place";

const TARGET_SIDE_RATIOS = { small: 0.12, medium: 0.18, large: 0.26 } as const;

const OBJECT_ID_MARKER = "-object-";

export async function fillSlot(request: FillRequest): Promise<ObjectState> {
  const { slot, entryId, shown, run } = request;
  const entry = findEntry(slot?.id, run);

  run.dependencies.solidStore.removeSign(entryId);

  if (slot === undefined || entry === undefined) {
    return fillMissingSlot(request);
  }

  if (slot.kind === "room") {
    return fillRoomSlotLazily(request, slot);
  }

  if (isOutdated(request, slot)) {
    run.dependencies.drawingStore.removeDrawing(slot.id);

    return "replaced";
  }

  if (shown.model === null && shown.strokes.length === 0) {
    run.dependencies.drawingStore.removeDrawing(slot.id);

    return "failed";
  }

  return retryOrFill(request, slot, entry);
}

async function fillMissingSlot(request: FillRequest): Promise<ObjectState> {
  const { slot, entryId, run } = request;

  if (slot?.kind === "room" && run.dependencies.room.getState().isOn) {
    const { removeRoomObject } = await import("@/room/place");

    removeRoomObject(entryId, run.dependencies);

    return "replaced";
  }

  if (slot?.kind === "room") {
    return fillRoomSlotLazily(request, slot);
  }

  return "replaced";
}

async function fillRoomSlotLazily(request: FillRequest, slot: RoomSlot): Promise<ObjectState> {
  const { fillRoomSlot } = await import("@/room/fill");

  return fillRoomSlot(request, slot);
}

async function retryOrFill(
  request: FillRequest,
  slot: ScreenSlot | TargetSlot,
  entry: DrawingEntry,
): Promise<ObjectState> {
  const retried = await retryRoomPlacement(request, slot);

  if (retried !== null) {
    return retried;
  }

  return slot.kind === "screen"
    ? fillScreenSlot(slot, entry, request.shown, request.run)
    : fillTargetSlot(slot, entry, request.shown, request.run);
}

async function retryRoomPlacement(
  request: FillRequest,
  slot: ScreenSlot | TargetSlot,
): Promise<ObjectState | null> {
  const { run, shown } = request;

  if (
    run.room.retry[slot.index] !== true ||
    shown.model === null ||
    !run.dependencies.room.getState().isOn
  ) {
    return null;
  }

  const roomFill = await import("@/room/fill");

  return roomFill.retryRoomPlacement(request, slot);
}

function findEntry(id: string | undefined, { dependencies }: ObjectRun): DrawingEntry | undefined {
  return dependencies.drawingStore.getDrawings().find((entry) => entry.drawing.id === id);
}

function isOutdated({ job, entryId, run }: FillRequest, slot: Slot): boolean {
  const isTakenOver = job.slotId !== entryId;
  const isBehind = slot.kind === "target" && hasNewerObjectAt(slot, run);

  return isTakenOver || isBehind || !isStillWanted(run);
}

function hasNewerObjectAt(slot: TargetSlot, run: ObjectRun): boolean {
  const target = normalizeTarget(slot.target);

  return run.dependencies.drawingStore
    .getDrawings()
    .some(
      ({ drawing }) =>
        drawing.kind === "label" &&
        drawing.id.includes(OBJECT_ID_MARKER) &&
        normalizeTarget(drawing.target) === target &&
        !run.earlierDrawingIds.has(drawing.id) &&
        !drawing.id.startsWith(`${run.callId}-`),
    );
}

function fillScreenSlot(
  slot: ScreenSlot,
  { drawing }: DrawingEntry,
  shown: ShownObject,
  { dependencies }: ObjectRun,
): ObjectState {
  if (drawing.kind !== "figure") {
    dependencies.drawingStore.removeDrawing(slot.id);

    return "replaced";
  }

  if (shown.model !== null) {
    dependencies.solidStore.addSolid(slot.id, { model: shown.model, anchor: { kind: "figure" } });
  }

  dependencies.drawingStore.updateDrawing({
    ...drawing,
    figures: [{ ...slot.figure, strokes: shown.strokes }],
  });

  return shown.model === null ? "sketched" : "shown";
}

function fillTargetSlot(
  slot: TargetSlot,
  { drawing }: DrawingEntry,
  shown: ShownObject,
  run: ObjectRun,
): ObjectState {
  if (drawing.kind !== "label") {
    run.dependencies.drawingStore.removeDrawing(slot.id);

    return "replaced";
  }

  if (shown.model === null) {
    const isSketchAdded = replaceWithSketch(slot.id, drawing.point, shown, run);

    return isSketchAdded ? "sketched" : "failed";
  }

  const { label, name } = shown.requested;
  const sideRatio = TARGET_SIDE_RATIOS[run.objectArguments.size];
  const solid: Solid = {
    model: shown.model,
    anchor: { kind: "point", target: slot.target, sideRatio },
  };

  removeOtherObjectsAt(slot, run);
  run.dependencies.solidStore.addSolid(slot.id, solid);
  run.dependencies.drawingStore.updateDrawing({
    ...drawing,
    text: label ?? name.slice(0, MAXIMUM_OBJECT_LABEL_LENGTH),
  });

  return "shown";
}

function replaceWithSketch(
  id: string,
  at: NormalizedPoint,
  { requested, strokes }: ShownObject,
  { dependencies, objectArguments }: ObjectRun,
): boolean {
  const [figure] = placeSketches({
    pictures: [{ subject: requested.name, label: requested.label, strokes }],
    placement: objectArguments.placement,
    at,
    size: objectArguments.size,
    isMirrored: dependencies.isMirrored,
    ...dependencies.readViewport(),
  });

  dependencies.drawingStore.removeDrawing(id);

  if (figure === undefined) {
    return false;
  }

  dependencies.drawingStore.addDrawing({
    id,
    kind: "figure",
    style: "normal",
    target: requested.name,
    figures: [figure],
  });
  dependencies.drawingStore.keepDrawing(id);

  return true;
}

function removeOtherObjectsAt(slot: TargetSlot, { dependencies }: ObjectRun): void {
  const target = normalizeTarget(slot.target);

  for (const id of dependencies.solidStore.listSolidIds()) {
    const anchor = dependencies.solidStore.findSolid(id)?.anchor;

    if (anchor?.kind === "point" && normalizeTarget(anchor.target) === target && id !== slot.id) {
      dependencies.drawingStore.removeDrawing(id);
    }
  }
}
