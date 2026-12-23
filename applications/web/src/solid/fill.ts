import { MAXIMUM_OBJECT_LABEL_LENGTH } from "@ovr/contracts/object/schema";
import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { normalizeTarget } from "@/overlay/targets";
import type { FillRequest, ScreenSlot, ShownObject, Solid, TargetSlot } from "@/solid/schema";
import { placeSketches } from "@/tools/place";
import type { ToolDependencies } from "@/tools/schema";

const TARGET_SIDE_RATIOS = { small: 0.12, medium: 0.18, large: 0.26 } as const;

export function fillSlot(request: FillRequest, dependencies: ToolDependencies): boolean {
  const { slot, object } = request;
  const entry = findEntry(slot.id, dependencies);

  if (entry === undefined) {
    return false;
  }

  if (object.model === null && object.strokes.length === 0) {
    dependencies.drawingStore.removeDrawing(slot.id);

    return false;
  }

  if (slot.kind === "screen") {
    fillScreenSlot(slot, entry, object, dependencies);
  } else {
    fillTargetSlot(slot, entry, request, dependencies);
  }

  return true;
}

function findEntry(id: string, dependencies: ToolDependencies): DrawingEntry | undefined {
  return dependencies.drawingStore.getDrawings().find((entry) => entry.drawing.id === id);
}

function fillScreenSlot(
  slot: ScreenSlot,
  { drawing }: DrawingEntry,
  { model, strokes }: ShownObject,
  dependencies: ToolDependencies,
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
  { object, objectArguments }: FillRequest,
  dependencies: ToolDependencies,
): void {
  if (drawing.kind !== "label") {
    return;
  }

  if (object.model === null) {
    replaceWithSketch(slot.id, drawing.point, { slot, object, objectArguments }, dependencies);

    return;
  }

  const { label, name } = object.requested;
  const sideRatio = TARGET_SIDE_RATIOS[objectArguments.size];
  const solid: Solid = {
    model: object.model,
    anchor: { kind: "point", target: slot.target, sideRatio },
  };

  removeOtherObjectsAt(slot, dependencies);
  dependencies.solidStore.addSolid(slot.id, solid);
  dependencies.drawingStore.updateDrawing({
    ...drawing,
    text: label ?? name.slice(0, MAXIMUM_OBJECT_LABEL_LENGTH),
  });
}

function replaceWithSketch(
  id: string,
  at: NormalizedPoint,
  { object, objectArguments }: FillRequest,
  dependencies: ToolDependencies,
): void {
  const [figure] = placeSketches({
    pictures: [
      { subject: object.requested.name, label: object.requested.label, strokes: object.strokes },
    ],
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
      target: object.requested.name,
      figures: [figure],
    });
    dependencies.drawingStore.keepDrawing(id);
  }
}

function removeOtherObjectsAt(slot: TargetSlot, dependencies: ToolDependencies): void {
  const target = normalizeTarget(slot.target);

  for (const id of dependencies.solidStore.listSolidIds()) {
    const anchor = dependencies.solidStore.findSolid(id)?.anchor;

    if (anchor?.kind === "point" && normalizeTarget(anchor.target) === target && id !== slot.id) {
      dependencies.drawingStore.removeDrawing(id);
    }
  }
}
