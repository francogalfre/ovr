import { MAXIMUM_OBJECT_LABEL_LENGTH } from "@ovr/contracts/object/schema";
import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { normalizeTarget } from "@/overlay/targets";
import type {
  FillRequest,
  ObjectRun,
  ObjectState,
  ScreenSlot,
  ShownObject,
  Slot,
  Solid,
  TargetSlot,
} from "@/solid/schema";
import { isStillWanted } from "@/solid/wanted";
import { placeSketches } from "@/tools/place";

const TARGET_SIDE_RATIOS = { small: 0.12, medium: 0.18, large: 0.26 } as const;

const OBJECT_ID_MARKER = "-object-";

export function fillSlot(request: FillRequest): ObjectState {
  const { slot, object, run } = request;
  const entry = findEntry(slot?.id, run);

  if (slot === undefined || entry === undefined) {
    return "replaced";
  }

  run.dependencies.solidStore.removeSign(slot.id);

  if (isOutdated(request, slot)) {
    run.dependencies.drawingStore.removeDrawing(slot.id);

    return "replaced";
  }

  if (object.model === null && object.strokes.length === 0) {
    run.dependencies.drawingStore.removeDrawing(slot.id);

    return "failed";
  }

  if (slot.kind === "screen") {
    fillScreenSlot(slot, entry, object, run);
  } else {
    fillTargetSlot(slot, entry, object, run);
  }

  return object.model === null ? "sketched" : "shown";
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
  { model, strokes }: ShownObject,
  { dependencies }: ObjectRun,
): void {
  if (drawing.kind !== "figure") {
    return;
  }

  if (model !== null) {
    dependencies.solidStore.addSolid(slot.id, { model, anchor: { kind: "figure" } });
  }

  dependencies.drawingStore.updateDrawing({
    ...drawing,
    figures: [{ ...slot.figure, strokes }],
  });
}

function fillTargetSlot(
  slot: TargetSlot,
  { drawing }: DrawingEntry,
  object: ShownObject,
  run: ObjectRun,
): void {
  if (drawing.kind !== "label") {
    return;
  }

  if (object.model === null) {
    replaceWithSketch(slot.id, drawing.point, object, run);

    return;
  }

  const { label, name } = object.requested;
  const sideRatio = TARGET_SIDE_RATIOS[run.objectArguments.size];
  const solid: Solid = {
    model: object.model,
    anchor: { kind: "point", target: slot.target, sideRatio },
  };

  removeOtherObjectsAt(slot, run);
  run.dependencies.solidStore.addSolid(slot.id, solid);
  run.dependencies.drawingStore.updateDrawing({
    ...drawing,
    text: label ?? name.slice(0, MAXIMUM_OBJECT_LABEL_LENGTH),
  });
}

function replaceWithSketch(
  id: string,
  at: NormalizedPoint,
  { requested, strokes }: ShownObject,
  { dependencies, objectArguments }: ObjectRun,
): void {
  const [figure] = placeSketches({
    pictures: [{ subject: requested.name, label: requested.label, strokes }],
    placement: objectArguments.placement,
    at,
    size: objectArguments.size,
    isMirrored: dependencies.isMirrored,
    ...dependencies.readViewport(),
  });

  dependencies.drawingStore.removeDrawing(id);

  if (figure !== undefined) {
    dependencies.drawingStore.addDrawing({
      id,
      kind: "figure",
      style: "normal",
      target: requested.name,
      figures: [figure],
    });
    dependencies.drawingStore.keepDrawing(id);
  }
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
